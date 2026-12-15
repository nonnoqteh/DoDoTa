$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

# 1. If an offline installer already exists, run it immediately with zero network access
$ExistingSetup = Get-ChildItem -Path (Join-Path $Root 'installer') -Filter 'DoDoTa-Setup-*.exe' -ErrorAction SilentlyContinue |
  Sort-Object LastWriteTime -Descending | Select-Object -First 1
if ($ExistingSetup) {
  Write-Host "Running offline installer: $($ExistingSetup.Name)" -ForegroundColor Green
  Start-Process -FilePath $ExistingSetup.FullName -Wait
  exit 0
}

# 2. Otherwise, check local build tools (no automatic internet downloads unless --build is passed)
$env:Path += ";$env:USERPROFILE\.cargo\bin;C:\Program Files (x86)\NSIS;C:\Program Files\NSIS"
$Missing = @()
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { $Missing += 'Node.js' }
if (-not (Get-Command cargo -ErrorAction SilentlyContinue)) { $Missing += 'Rust (cargo)' }
if (-not (Get-Command makensis -ErrorAction SilentlyContinue)) { $Missing += 'NSIS (makensis)' }

if ($Missing.Count -gt 0) {
  Write-Host "No pre-built DoDoTa-Setup-*.exe found in installer\." -ForegroundColor Yellow
  Write-Host "To compile the offline installer from source once, these tools are required: $($Missing -join ', ')" -ForegroundColor Yellow
  Write-Host "After building once, DoDoTa-Setup-*.exe is 100% offline and needs no tools on any PC." -ForegroundColor Cyan
  exit 1
}

if (-not (Test-Path (Join-Path $Root 'node_modules'))) {
  Write-Host "Installing npm dependencies..." -ForegroundColor Cyan
  npm install
}

npm test
npm run build

$DistWin = Join-Path $Root 'dist-win'
New-Item -ItemType Directory -Force -Path $DistWin | Out-Null
Copy-Item -Force (Join-Path $Root 'src-tauri\target\release\DoDoTa.exe') $DistWin
$Wv2 = Join-Path $Root 'src-tauri\target\release\WebView2Loader.dll'
if (Test-Path $Wv2) { Copy-Item -Force $Wv2 $DistWin }

$Pkg = Get-Content (Join-Path $Root 'package.json') -Raw | ConvertFrom-Json
$Ver = $Pkg.version

Push-Location (Join-Path $Root 'installer')
try {
  makensis "/DVER=$Ver" setup.nsi
  makensis "/DVER=$Ver" portable.nsi
} finally {
  Pop-Location
}

$SetupExe = Join-Path $Root "installer\DoDoTa-Setup-$Ver.exe"
if (Test-Path $SetupExe) {
  Write-Host "Offline installer ready! Launching $SetupExe..." -ForegroundColor Green
  Start-Process -FilePath $SetupExe -Wait
} else {
  Write-Host "Installer not found at $SetupExe" -ForegroundColor Red
  exit 1
}
