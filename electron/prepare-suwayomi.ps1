param(
  [string]$SourceJar = "$env:USERPROFILE\suwayomi\Suwayomi-Server.jar"
)

$ErrorActionPreference = "Stop"
$dest = Join-Path $PSScriptRoot "resources\suwayomi"
New-Item -ItemType Directory -Force -Path $dest | Out-Null
$target = Join-Path $dest "Suwayomi-Server.jar"

if (Test-Path $SourceJar) {
  Copy-Item $SourceJar $target -Force
  Write-Host "Disalin dari $SourceJar"
} else {
  Write-Host "Mengunduh Suwayomi-Server terbaru..."
  $release = Invoke-RestMethod "https://api.github.com/repos/Suwayomi/Suwayomi-Server/releases/latest"
  $asset = $release.assets | Where-Object { $_.name -like "*.jar" } | Select-Object -First 1
  if (-not $asset) { throw "Asset jar tidak ditemukan di release terbaru." }
  Invoke-WebRequest $asset.browser_download_url -OutFile $target
  Write-Host "Diunduh: $($asset.name)"
}

$size = [math]::Round((Get-Item $target).Length / 1MB, 1)
Write-Host "Siap: $target ($size MB)"
