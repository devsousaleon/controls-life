param([Parameter(Mandatory = $true)][string]$PlanPath)
$ErrorActionPreference = 'Stop'
$updatePlan = $null
$launched = $null
$installStarted = $false
$applicationExited = $false
$previousInstaller = $null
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
function ProductVersion([string]$file) {
    $info = [Diagnostics.FileVersionInfo]::GetVersionInfo($file)
    if ($info.ProductName -ne 'Controls Life') { return $null }
    return $info.ProductVersion -replace '^(\d+\.\d+\.\d+)\.0$', '$1'
}
function WriteJson([string]$file, $value) {
    $temporary = $file + '.tmp'
    [IO.File]::WriteAllText($temporary, ($value | ConvertTo-Json -Depth 6 -Compress), $utf8)
    Move-Item -LiteralPath $temporary -Destination $file -Force
}
function WriteResult([string]$status, [string]$code) {
    $value = @{ id = $updatePlan.id; version = $updatePlan.version; status = $status; code = $code; completedAt = [DateTime]::UtcNow.ToString('o') }
    WriteJson (Join-Path $jobDirectory 'result.json') $value
    WriteJson (Join-Path $updatesRoot 'ultimo-resultado.json') $value
}
# The progress window is optional: nothing here may interrupt the update.
function ShowPhase([string]$phase, $process) {
    if (-not $updatePlan.window) { return }
    $value = @{ phase = $phase }
    if ($null -ne $process) { $value.pid = $process.Id }
    for ($attempt = 0; $attempt -lt 5; $attempt++) {
        try { WriteJson (Join-Path $jobDirectory 'progress.json') $value; return } catch { Start-Sleep -Milliseconds 50 }
    }
}
function OpenProgressWindow {
    if (-not $updatePlan.window) { return }
    try {
        $script = Join-Path $jobDirectory 'janela.ps1'
        $powershell = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
        $null = StartProgram $powershell ('-NoProfile -NonInteractive -STA -ExecutionPolicy Bypass -File "' + $script + '" -PlanPath "' + $planFile + '" -HelperId ' + $PID)
    } catch {}
}
function InstalledApp {
    $entry = Get-ItemProperty -LiteralPath ('HKCU:\' + $updatePlan.registryKey) -ErrorAction SilentlyContinue
    if ($null -eq $entry -or -not $entry.InstallLocation) { return $null }
    $file = Join-Path $entry.InstallLocation 'Controls Life.exe'
    if (Test-Path -LiteralPath $file -PathType Leaf) { return $file }
    return $null
}
function StartProgram([string]$file, [string]$arguments) {
    $start = New-Object Diagnostics.ProcessStartInfo
    $start.FileName = $file
    $start.Arguments = $arguments
    $start.WorkingDirectory = [IO.Path]::GetDirectoryName($file)
    $start.UseShellExecute = $false
    $start.CreateNoWindow = $true
    return [Diagnostics.Process]::Start($start)
}
function RunInstaller([string]$file) {
    $process = StartProgram $file '/S --updated'
    if (-not $process.WaitForExit($installTimeout * 1000)) {
        try { & (Join-Path $env:SystemRoot 'System32\taskkill.exe') /PID ([string]$process.Id) /T /F *> $null } catch {}
        throw 'Installer timed out'
    }
    if ($process.ExitCode -ne 0) { throw ('Installer exit code ' + $process.ExitCode) }
}
function StopNewProcess {
    if ($null -eq $launched -or $launched.HasExited) { return }
    try { & (Join-Path $env:SystemRoot 'System32\taskkill.exe') /PID ([string]$launched.Id) /T /F *> $null } catch {}
    $null = $launched.WaitForExit(10000)
    Start-Sleep -Milliseconds 500
}
function LaunchApp([bool]$withHealth, [string]$application) {
    $values = @($updatePlan.arguments)
    if (-not $withHealth) { $values = @($values | Where-Object { -not $_.StartsWith('--atualizacao-id=') }) }
    $quoted = @()
    foreach ($argument in $values) {
        if ($argument.Contains('"') -or $argument.Contains("`n") -or $argument.Contains("`r")) { throw 'Invalid argument' }
        $quoted += '"' + ($argument -replace '(\\+)$', '$1$1') + '"'
    }
    return StartProgram $application ($quoted -join ' ')
}
try {
    $planFile = FullPath $PlanPath
    $jobDirectory = [IO.Path]::GetDirectoryName($planFile)
    $updatesRoot = [IO.Path]::GetDirectoryName($jobDirectory)
    $updatePlan = Get-Content -LiteralPath $planFile -Raw -Encoding UTF8 | ConvertFrom-Json
    if ($updatePlan.id -notmatch '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$' -or [IO.Path]::GetFileName($jobDirectory) -ne $updatePlan.id) { throw 'Invalid plan' }
    if ($updatePlan.version -notmatch '^\d+\.\d+\.\d+$' -or $updatePlan.sha256 -notmatch '^[a-f0-9]{64}$' -or $updatePlan.registryKey -notmatch '^Software\\[\w-]+$') { throw 'Invalid version, hash or key' }
    OpenProgressWindow
    $source = FullPath $updatePlan.source
    if (-not (SamePath $source (Join-Path $jobDirectory 'download.exe'))) { throw 'Invalid source' }
    $target = FullPath $updatePlan.target
    if ((FileHash $source) -ne $updatePlan.sha256) { throw 'Invalid download' }
    if ((ProductVersion $source) -ne $updatePlan.version) { throw 'Downloaded installer version mismatch' }
    if ($updatePlan.currentVersion -and (ProductVersion $target) -ne $updatePlan.currentVersion) { throw 'Current executable version mismatch' }
    $healthTimeout = [Math]::Min(600, [Math]::Max(1, [int]$updatePlan.healthTimeoutSeconds))
    $exitTimeout = [Math]::Min(180, [Math]::Max(1, [int]$updatePlan.exitTimeoutSeconds))
    $installTimeout = [Math]::Min(900, [Math]::Max(1, [int]$updatePlan.installTimeoutSeconds))
    ShowPhase 'close'
    WriteJson (Join-Path $jobDirectory 'ready.json') @{ id = $updatePlan.id }
    $failureCode = 'exit_timeout'
    $deadline = [DateTime]::UtcNow.AddSeconds($exitTimeout)
    while (@(Get-Process -Id $updatePlan.appPid -ErrorAction SilentlyContinue).Count -gt 0) {
        if ([DateTime]::UtcNow -ge $deadline) { throw 'Application did not exit' }
        Start-Sleep -Milliseconds 200
    }
    $applicationExited = $true
    ShowPhase 'install'
    $failureCode = 'install_failed'
    $before = InstalledApp
    if ($before -and $updatePlan.cachedInstaller -and (Test-Path -LiteralPath $updatePlan.cachedInstaller -PathType Leaf)) {
        # The installer replaces its cached copy, so keep the one that matches the installed version.
        $installedVersion = ProductVersion $before
        if ($installedVersion -and (ProductVersion $updatePlan.cachedInstaller) -eq $installedVersion) {
            $copy = Join-Path $jobDirectory 'previous.exe'
            Copy-Item -LiteralPath $updatePlan.cachedInstaller -Destination $copy -Force
            $previousInstaller = $copy
        }
    }
    if ((FileHash $source) -ne $updatePlan.sha256) { throw 'Download changed before installing' }
    $installStarted = $true
    RunInstaller $source
    $application = InstalledApp
    if (-not $application -or (ProductVersion $application) -ne $updatePlan.version) { throw 'Installed version mismatch' }
    $failureCode = 'launch_failed'
    $launched = LaunchApp $true $application
    ShowPhase 'open' $launched
    $failureCode = 'health_timeout'
    $deadline = [DateTime]::UtcNow.AddSeconds($healthTimeout)
    $healthFile = Join-Path $jobDirectory 'health.json'
    $outcome = $null
    while ($null -eq $outcome -and [DateTime]::UtcNow -lt $deadline) {
        $exited = $launched.HasExited
        if (Test-Path -LiteralPath $healthFile -PathType Leaf) {
            try {
                $health = Get-Content -LiteralPath $healthFile -Raw -Encoding UTF8 | ConvertFrom-Json
                if ($health.id -eq $updatePlan.id -and $health.version -eq $updatePlan.version -and $health.status -eq 'ready') { $outcome = 'ok'; break }
            } catch {}
        }
        if ($exited) {
            # Closed normally by the user before finishing: this is not a broken version.
            if ($launched.ExitCode -eq 0) { $outcome = 'closed'; break }
            $failureCode = 'crashed'
            throw ('New application exit code ' + $launched.ExitCode)
        }
        Start-Sleep -Milliseconds 250
    }
    if ($null -eq $outcome) { throw 'New application did not become ready' }
    WriteResult 'success' $outcome
    ShowPhase 'done'
} catch {
    if ($null -ne $updatePlan -and $updatePlan.id -match '^[a-f0-9-]{36}$') {
        try { [IO.File]::WriteAllText((Join-Path $jobDirectory 'failure.log'), $failureCode + ': ' + $_.Exception.ToString() + [Environment]::NewLine + $_.ScriptStackTrace, $utf8) } catch {}
        if ($installStarted) {
            StopNewProcess
            ShowPhase 'restore'
            try {
                if ($previousInstaller) {
                    RunInstaller $previousInstaller
                    $restored = InstalledApp
                    if (-not $restored -or (ProductVersion $restored) -ne (ProductVersion $previousInstaller)) { throw 'Previous version was not restored' }
                } else { throw 'No previous installer available' }
            } catch {
                $failureCode = 'rollback_failed'
                try { [IO.File]::AppendAllText((Join-Path $jobDirectory 'failure.log'), [Environment]::NewLine + 'rollback: ' + $_.Exception.ToString(), $utf8) } catch {}
            }
        }
        try { WriteResult 'failed' $failureCode } catch {}
        if ($applicationExited) {
            $reopened = $null
            try {
                $reopen = InstalledApp
                if ($reopen) { $reopened = LaunchApp $false $reopen }
            } catch {}
            if ($null -ne $reopened) { ShowPhase 'reopen' $reopened } else { ShowPhase 'failed' }
        } else { ShowPhase 'done' }
    }
} finally {
    if ($null -ne $updatePlan -and $updatePlan.id -match '^[a-f0-9-]{36}$') {
        foreach ($file in @($source, $previousInstaller)) {
            try { if ($file -and (SamePath ([IO.Path]::GetDirectoryName($file)) $jobDirectory) -and (Test-Path -LiteralPath $file -PathType Leaf)) { Remove-Item -LiteralPath $file -Force } } catch {}
        }
    }
}
