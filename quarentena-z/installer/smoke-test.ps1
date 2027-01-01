# Instala e remove de verdade (em modo silencioso) e fotografa as telas do instalador. Roda no CI do Windows.
$ErrorActionPreference = 'Stop'
$setup = (Get-ChildItem dist -Filter '*Setup*.exe' | Select-Object -First 1).FullName
$dir = Join-Path $env:LOCALAPPDATA 'Programs\Quarentena Z'
$exe = Join-Path $dir 'Quarentena Z.exe'
$save = Join-Path $env:APPDATA 'Quarentena Z\cloud\savegame.json'
New-Item -ItemType Directory -Force (Split-Path $save), dist\telas | Out-Null
Set-Content $save 'SAVE'

$p = Start-Process $setup -ArgumentList '/S' -Wait -PassThru
if ($p.ExitCode -ne 0) { throw "instalador saiu com $($p.ExitCode)" }
if ((Get-FileHash $exe).Hash -ne (Get-FileHash 'dist\win-unpacked\Quarentena Z.exe').Hash) { throw 'executavel instalado difere do original' }
if (-not (Test-Path (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Quarentena Z.lnk'))) { throw 'sem atalho na area de trabalho' }

Start-Process (Join-Path $dir 'Uninstall Quarentena Z.exe') -ArgumentList '/S' -Wait
for ($i = 0; $i -lt 60 -and (Test-Path $exe); $i++) { Start-Sleep 1 }
if (Test-Path $exe) { throw 'o desinstalador nao removeu o jogo' }
if (-not (Test-Path $save)) { throw 'o progresso salvo foi apagado' }
Write-Host 'instalacao e remocao OK'

# fotos das telas (so para conferencia; se a maquina nao tiver tela, segue sem elas)
try {
  Add-Type -AssemblyName System.Windows.Forms, System.Drawing
  function Foto($nome) {
    $b = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
    $img = New-Object System.Drawing.Bitmap $b.Width, $b.Height
    [System.Drawing.Graphics]::FromImage($img).CopyFromScreen($b.Location, [System.Drawing.Point]::Empty, $b.Size)
    $img.Save((Join-Path (Resolve-Path dist\telas) "$nome.png"))
  }
  $w = Start-Process $setup -PassThru
  Start-Sleep 8; Foto 'inicio'
  (New-Object -ComObject WScript.Shell).AppActivate($w.Id) | Out-Null
  [System.Windows.Forms.SendKeys]::SendWait('{ENTER}')
  Start-Sleep 3; Foto 'copiando'
  Start-Sleep 45; Foto 'final'
  Stop-Process -Id $w.Id -ErrorAction SilentlyContinue
} catch { Write-Host "sem fotos: $_" }
