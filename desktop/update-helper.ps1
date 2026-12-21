param([Parameter(Mandatory = $true)][string]$PlanPath)
$ErrorActionPreference = 'Stop'
$updatePlan = $null
$launched = $null
$replaced = $false
$backupCreated = $false
$applicationExited = $false
$failureCode = 'prepare_failed'
$utf8 = New-Object System.Text.UTF8Encoding($false)
function FullPath([string]$value) { return [System.IO.Path]::GetFullPath($value) }
function SamePath([string]$left, [string]$right) { return [string]::Equals((FullPath $left), (FullPath $right), [StringComparison]::OrdinalIgnoreCase) }
function FileHash([string]$file) {
    $stream = [IO.File]::Open($file, [IO.FileMode]::Open, [IO.FileAccess]::Read, [IO.FileShare]::Read)
    $algorithm = [Security.Cryptography.SHA256]::Create()
    try { return [BitConverter]::ToString($algorithm.ComputeHash($stream)).Replace('-', '').ToLowerInvariant() }
    finally { $stream.Dispose(); $algorithm.Dispose() }
}
function WriteJson([string]$file, $value) {
    $temporary = $file + '.tmp'
    [IO.File]::WriteAllText($temporary, ($value | ConvertTo-Json -Depth 6 -Compress), $utf8)
    Move-Item -LiteralPath $temporary -Destination $file -Force
}
function WriteResult([string]$status, [string]$code) {
    $value = @{ id = $updatePlan.id; version = $updatePlan.version; status = $status; code = $code; completedAt = [DateTime]::UtcNow.ToString('o') }
    WriteJson (Join-Path $jobDirectory 'result.json') $value
    WriteJson (Join-Path $updatesRoot 'last-result.json') $value
}
function StopNewProcess {
    if ($null -ne $launched) {
        try { & (Join-Path $env:SystemRoot 'System32\taskkill.exe') /PID ([string]$launched.Id) /T /F *> $null } catch {}
        Start-Sleep -Milliseconds 300
    }
}
function LaunchApp([bool]$withHealth, [string]$applicationPath = $target) {
    $values = @($updatePlan.arguments)
    if (-not $withHealth) { $values = @($values | Where-Object { -not $_.StartsWith('--controls-life-update-id=') }) }
    $quoted = @()
    foreach ($argument in $values) {
        if ($argument.Contains('"') -or $argument.Contains("`n") -or $argument.Contains("`r")) { throw 'Invalid argument' }
        $quoted += '"' + ($argument -replace '(\\+)$', '$1$1') + '"'
    }
    $start = New-Object Diagnostics.ProcessStartInfo
    $start.FileName = $applicationPath
    $start.Arguments = $quoted -join ' '
    $start.WorkingDirectory = $targetDirectory
    $start.UseShellExecute = $false
    $start.CreateNoWindow = $true
    $start.WindowStyle = [Diagnostics.ProcessWindowStyle]::Hidden
    return [Diagnostics.Process]::Start($start)
}
try {
    $planFile = FullPath $PlanPath
    $jobDirectory = [IO.Path]::GetDirectoryName($planFile)
    $updatesRoot = [IO.Path]::GetDirectoryName($jobDirectory)
    $updatePlan = Get-Content -LiteralPath $planFile -Raw -Encoding UTF8 | ConvertFrom-Json
    if ($updatePlan.schemaVersion -ne 1 -or $updatePlan.id -notmatch '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$' -or [IO.Path]::GetFileName($jobDirectory) -ne $updatePlan.id) { throw 'Invalid plan' }
    if ($updatePlan.version -notmatch '^\d+\.\d+\.\d+$' -or $updatePlan.sha256 -notmatch '^[a-f0-9]{64}$' -or $updatePlan.originalSha256 -notmatch '^[a-f0-9]{64}$') { throw 'Invalid version or hash' }
    $source = FullPath $updatePlan.source
    if (-not (SamePath $source (Join-Path $jobDirectory 'download.exe'))) { throw 'Invalid source' }
    $target = FullPath $updatePlan.target
    $targetDirectory = [IO.Path]::GetDirectoryName($target)
    if ([IO.Path]::GetExtension($target) -ne '.exe' -or (SamePath $target $source)) { throw 'Invalid target' }
    $newSibling = Join-Path $targetDirectory ('.controls-life-update-' + $updatePlan.id + '.exe')
    $backup = Join-Path $targetDirectory ([IO.Path]::GetFileNameWithoutExtension($target) + '.previous.exe')
    $discard = Join-Path $targetDirectory ('.controls-life-discard-' + $updatePlan.id + '.exe')
    foreach ($sibling in @($newSibling, $backup, $discard)) { if (-not (SamePath ([IO.Path]::GetDirectoryName($sibling)) $targetDirectory)) { throw 'Invalid sibling' } }
    if ((FileHash $source) -ne $updatePlan.sha256) { throw 'Invalid download' }
    $downloadInfo = [Diagnostics.FileVersionInfo]::GetVersionInfo($source)
    $downloadVersion = $downloadInfo.ProductVersion -replace '^(\d+\.\d+\.\d+)\.0$', '$1'
    if ($downloadInfo.ProductName -ne 'Controls Life' -or $downloadVersion -ne $updatePlan.version) { throw 'Downloaded executable version mismatch' }
    if ($updatePlan.currentVersion) {
        $currentInfo = [Diagnostics.FileVersionInfo]::GetVersionInfo($target)
        $currentVersion = $currentInfo.ProductVersion -replace '^(\d+\.\d+\.\d+)\.0$', '$1'
        if ($currentInfo.ProductName -ne 'Controls Life' -or $currentVersion -ne $updatePlan.currentVersion) { throw 'Current executable version mismatch' }
    }
    $healthTimeout = [Math]::Min(180, [Math]::Max(1, [int]$updatePlan.healthTimeoutSeconds))
    $exitTimeout = [Math]::Min(180, [Math]::Max(1, [int]$updatePlan.exitTimeoutSeconds))
    WriteJson (Join-Path $jobDirectory 'installer-ready.json') @{ id = $updatePlan.id }
    $failureCode = 'exit_timeout'
    $deadline = [DateTime]::UtcNow.AddSeconds($exitTimeout)
    while (@(Get-Process -Id @([int]$updatePlan.appPid, [int]$updatePlan.parentPid) -ErrorAction SilentlyContinue).Count -gt 0) {
        if ([DateTime]::UtcNow -ge $deadline) { throw 'Application did not exit' }
        Start-Sleep -Milliseconds 200
    }
    $applicationExited = $true
    $failureCode = 'replace_failed'
    if ((FileHash $target) -ne $updatePlan.originalSha256) { throw 'Application changed during update' }
    Copy-Item -LiteralPath $source -Destination $newSibling -ErrorAction Stop
    if ((FileHash $newSibling) -ne $updatePlan.sha256) { throw 'Invalid staged copy' }
    Copy-Item -LiteralPath $target -Destination $backup -Force
    if ((FileHash $backup) -ne $updatePlan.originalSha256) { throw 'Invalid backup' }
    $backupCreated = $true
    [IO.File]::Replace($newSibling, $target, $backup)
    $replaced = $true
    $failureCode = 'launch_failed'
    $launched = LaunchApp $true
    $failureCode = 'health_timeout'
    $deadline = [DateTime]::UtcNow.AddSeconds($healthTimeout)
    $healthy = $false
    while ([DateTime]::UtcNow -lt $deadline) {
        $healthFile = Join-Path $jobDirectory 'health.json'
        if (Test-Path -LiteralPath $healthFile -PathType Leaf) {
            try {
                $health = Get-Content -LiteralPath $healthFile -Raw -Encoding UTF8 | ConvertFrom-Json
                if ($health.id -eq $updatePlan.id -and $health.version -eq $updatePlan.version -and $health.status -eq 'ready') { $healthy = $true; break }
            } catch {}
        }
        $launched.Refresh()
        if ($launched.HasExited) { break }
        Start-Sleep -Milliseconds 250
    }
    if (-not $healthy) { throw 'New application did not become ready' }
    WriteResult 'success' 'ok'
} catch {
    if ($null -ne $updatePlan -and $updatePlan.id -match '^[a-f0-9-]{36}$') {
        if (-not $replaced -and $backupCreated) { try { $replaced = (FileHash $target) -eq $updatePlan.sha256 } catch {} }
        if ($replaced) {
            StopNewProcess
            try {
                if ($backupCreated -and (FileHash $target) -eq $updatePlan.sha256 -and (FileHash $backup) -eq $updatePlan.originalSha256) {
                    Copy-Item -LiteralPath $backup -Destination $newSibling -Force
                    [IO.File]::Replace($newSibling, $target, $discard)
                } else { throw 'Recovery copy invalid' }
            } catch { $failureCode = 'rollback_failed' }
        }
        try { WriteResult 'failed' $failureCode } catch {}
        if ($applicationExited) { try { if ($failureCode -eq 'rollback_failed' -and $backupCreated -and (FileHash $backup) -eq $updatePlan.originalSha256) { $null = LaunchApp $false $backup } else { $null = LaunchApp $false } } catch {} }
    }
} finally {
    if ($null -ne $updatePlan -and $updatePlan.id -match '^[a-f0-9-]{36}$') {
        try { if ($discard -and (SamePath ([IO.Path]::GetDirectoryName($discard)) $targetDirectory) -and (Test-Path -LiteralPath $discard -PathType Leaf)) { Remove-Item -LiteralPath $discard -Force } } catch {}
        try { if ($newSibling -and (Test-Path -LiteralPath $newSibling -PathType Leaf)) { Remove-Item -LiteralPath $newSibling -Force } } catch {}
        try { if ($source -and (SamePath $source (Join-Path $jobDirectory 'download.exe')) -and (Test-Path -LiteralPath $source -PathType Leaf)) { Remove-Item -LiteralPath $source -Force } } catch {}
    }
}
