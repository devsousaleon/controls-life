param([Parameter(Mandatory = $true)][string]$PlanPath, [Parameter(Mandatory = $true)][int]$HelperId)
# Mostra o andamento enquanto o programa está fechado. Roda separada do auxiliar: se ela falhar, a atualização continua.
$ErrorActionPreference = 'Stop'
$jobDirectory = [IO.Path]::GetDirectoryName([IO.Path]::GetFullPath($PlanPath))
try {
    $helper = Get-Process -Id $HelperId
    $plan = [IO.File]::ReadAllText($PlanPath) | ConvertFrom-Json
    Add-Type -AssemblyName PresentationFramework, PresentationCore, WindowsBase
    [xml]$layout = @'
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        Title="Atualizando Controls Life" Width="460" SizeToContent="Height" WindowStyle="None" ResizeMode="CanMinimize"
        WindowStartupLocation="CenterScreen" ShowActivated="False" FontFamily="Segoe UI" FontSize="14" UseLayoutRounding="True">
  <Border Name="Frame" BorderThickness="1" Padding="32,30,32,28">
    <StackPanel>
      <Image Name="Logo" Width="72" Height="72" Margin="0,0,0,18" />
      <TextBlock Name="Heading" FontSize="20" FontWeight="SemiBold" TextAlignment="Center" TextWrapping="Wrap" />
      <TextBlock Name="Detail" Margin="0,8,0,0" LineHeight="21" TextAlignment="Center" TextWrapping="Wrap" />
      <Border Name="Track" Height="4" Margin="0,22,0,0" CornerRadius="2" ClipToBounds="True">
        <Border Name="Bar" Width="120" CornerRadius="2" HorizontalAlignment="Left">
          <Border.RenderTransform><TranslateTransform x:Name="Slide" X="-120" /></Border.RenderTransform>
        </Border>
      </Border>
      <Button Name="CloseButton" Content="Fechar" Margin="0,22,0,0" Padding="22,7" HorizontalAlignment="Center" Visibility="Collapsed" />
    </StackPanel>
  </Border>
</Window>
'@
    $window = [Windows.Markup.XamlReader]::Load((New-Object Xml.XmlNodeReader $layout))
    $ui = @{}
    foreach ($name in @('Frame', 'Logo', 'Heading', 'Detail', 'Track', 'Bar', 'Slide', 'CloseButton')) { $ui[$name] = $window.FindName($name) }
    function Brush([string]$name, [string]$fallback) {
        $value = [string]$plan.window.$name
        if ($value -notmatch '^#[0-9a-fA-F]{6}$') { $value = $fallback }
        return (New-Object Windows.Media.BrushConverter).ConvertFromString($value)
    }
    $ui.Frame.Background = Brush 'background' '#141918'
    $ui.Frame.BorderBrush = Brush 'line' '#36413d'
    $ui.Track.Background = Brush 'line' '#36413d'
    $ui.Heading.Foreground = Brush 'text' '#edf1ef'
    $ui.Detail.Foreground = Brush 'muted' '#a3b0ab'
    $ui.Bar.Background = Brush 'accent' '#57c795'
    try {
        $image = New-Object Windows.Media.Imaging.BitmapImage
        $image.BeginInit(); $image.CacheOption = 'OnLoad'; $image.UriSource = New-Object Uri (Join-Path $jobDirectory 'icone.png'); $image.EndInit()
        $ui.Logo.Source = $image; $window.Icon = $image
    } catch { $ui.Logo.Visibility = 'Collapsed' }
    if ([Windows.SystemParameters]::ClientAreaAnimation) {
        $slide = New-Object Windows.Media.Animation.DoubleAnimation -120, 396, (New-Object Windows.Duration ([TimeSpan]::FromSeconds(1.6)))
        $slide.RepeatBehavior = [Windows.Media.Animation.RepeatBehavior]::Forever
        $ui.Slide.BeginAnimation([Windows.Media.TranslateTransform]::XProperty, $slide)
    } else { $ui.Track.Visibility = 'Collapsed' }

    $texts = @{
        close   = @('Fechando o Controls Life', 'A atualização começa assim que o programa fechar.')
        install = @(('Instalando a versão ' + $plan.version), 'Isso costuma levar menos de um minuto. O Controls Life abre sozinho no final.')
        open    = @('Abrindo a nova versão', 'A primeira abertura depois de atualizar pode demorar um pouco mais.')
        restore = @('Voltando à versão anterior', 'Não foi possível concluir a atualização. Seus dados estão preservados.')
        reopen  = @('Reabrindo o Controls Life', 'A atualização não foi concluída. Seus dados estão preservados.')
        failed  = @('Não foi possível atualizar', 'Baixe e instale o Controls Life novamente. Seus dados estão preservados.')
    }
    $state = @{ phase = ''; since = [DateTime]::UtcNow; appeared = $false; allowClose = $false }
    function Finish { $state.allowClose = $true; $timer.Stop(); $window.Close(); [Windows.Threading.Dispatcher]::CurrentDispatcher.InvokeShutdown() }
    function Reveal {
        if ($window.IsVisible) { return }
        # Fica à frente das outras janelas ao aparecer, sem tomar o teclado de quem está usando outro programa.
        $window.Topmost = $true; $window.Show(); $window.Topmost = $false
    }
    # O programa aberto já mostra a própria tela de abertura.
    function AppAppeared([int]$id) {
        $process = Get-Process -Id $id -ErrorAction SilentlyContinue
        return $null -ne $process -and $process.MainWindowHandle -ne [IntPtr]::Zero
    }
    function ReadProgress {
        $file = Join-Path $jobDirectory 'progress.json'
        if (-not [IO.File]::Exists($file)) { return $null }
        try {
            $stream = New-Object IO.FileStream $file, ([IO.FileMode]::Open), ([IO.FileAccess]::Read), ([IO.FileShare]'ReadWrite, Delete')
            try { return (New-Object IO.StreamReader $stream).ReadToEnd() | ConvertFrom-Json } finally { $stream.Dispose() }
        } catch { return $null }
    }
    $timer = New-Object Windows.Threading.DispatcherTimer
    $timer.Interval = [TimeSpan]::FromMilliseconds(150)
    $timer.Add_Tick({
        try {
            $progress = ReadProgress
            if ($null -ne $progress -and $progress.phase -ne $state.phase) {
                $state.phase = [string]$progress.phase; $state.since = [DateTime]::UtcNow; $state.appeared = $false
                if ($texts.ContainsKey($state.phase)) {
                    $ui.Heading.Text = $texts[$state.phase][0]; $ui.Detail.Text = $texts[$state.phase][1]
                    if ($state.phase -eq 'failed') { $ui.Track.Visibility = 'Collapsed'; $ui.CloseButton.Visibility = 'Visible'; $state.allowClose = $true }
                    if (@('open', 'reopen') -notcontains $state.phase) { Reveal }
                }
            }
            if ($state.phase -eq 'failed') { return }
            if ($state.phase -eq 'done') { Finish; return }
            if (@('open', 'reopen') -contains $state.phase) {
                if (AppAppeared $progress.pid) { $state.appeared = $true; if ($state.phase -eq 'reopen') { Finish; return }; if ($window.IsVisible) { $window.Hide() } }
                elseif ($state.phase -eq 'reopen' -and ([DateTime]::UtcNow -gt $state.since.AddSeconds(20) -or -not (Get-Process -Id $progress.pid -ErrorAction SilentlyContinue))) { Finish; return }
                # Num computador lento, esta janela pode ter carregado só depois da instalação.
                elseif (-not $state.appeared -and [DateTime]::UtcNow -gt $state.since.AddSeconds(1) -and (Get-Process -Id $progress.pid -ErrorAction SilentlyContinue)) { Reveal }
            }
            if ($helper.HasExited -and $state.phase -ne 'reopen') { Finish }
        } catch { [IO.File]::WriteAllText((Join-Path $jobDirectory 'window-error.log'), $_.Exception.ToString()); Finish }
    })
    # Fechar a janela não cancela a instalação em andamento, então ela só é minimizada.
    $window.Add_Closing({ if (-not $state.allowClose) { $_.Cancel = $true; $window.WindowState = 'Minimized' } })
    $window.Add_Closed({ [Windows.Threading.Dispatcher]::CurrentDispatcher.InvokeShutdown() })
    $window.Add_MouseLeftButtonDown({ try { $window.DragMove() } catch {} })
    $ui.CloseButton.Add_Click({ $window.Close() })
    $timer.Start()
    [Windows.Threading.Dispatcher]::Run()
} catch {
    try { [IO.File]::WriteAllText((Join-Path $jobDirectory 'window-error.log'), $_.Exception.ToString()) } catch {}
}
