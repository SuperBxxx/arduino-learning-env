# 把手机拍的物件照片处理成页面能用的 900×675 JPG
# 用法：powershell -File tools\prepare-photos.ps1 -Source "D:\照片\arduino"
param(
  [Parameter(Mandatory = $true)][string]$Source,
  [string]$Out = "",
  [int]$Width = 900,
  [int]$Height = 675,
  [int]$Quality = 88
)

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
if (-not $Out) { $Out = Join-Path $root "assets\parts" }
New-Item -ItemType Directory -Force -Path $Out | Out-Null

$ids = @('uno', 'led_red', 'r220', 'r10k', 'button', 'ldr')
$files = Get-ChildItem -Path $Source -File -ErrorAction Stop |
  Where-Object { $_.Extension -match '^\.(jpg|jpeg|png|bmp)$' }

if (-not $files) {
  Write-Host "在 $Source 里没找到 jpg/png/bmp 图片。" -ForegroundColor Yellow
  exit 1
}

$done = 0
$skipped = @()

foreach ($f in $files) {
  $id = $f.BaseName.ToLower()
  if ($ids -notcontains $id) { $skipped += $f.Name; continue }

  $img = [System.Drawing.Image]::FromFile($f.FullName)
  try {
    $bmp = New-Object System.Drawing.Bitmap $Width, $Height
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    try {
      $g.Clear([System.Drawing.Color]::White)
      $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
      $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality

      $scale = [Math]::Min($Width / $img.Width, $Height / $img.Height)
      $w = [int][Math]::Round($img.Width * $scale)
      $h = [int][Math]::Round($img.Height * $scale)
      $x = [int](($Width - $w) / 2)
      $y = [int](($Height - $h) / 2)

      $g.DrawImage($img, $x, $y, $w, $h)
    } finally { $g.Dispose() }

    $target = Join-Path $Out "$id.jpg"
    $bmp.Save($target, [System.Drawing.Imaging.ImageFormat]::Jpeg)
    $bmp.Dispose()
    $size = [Math]::Round((Get-Item $target).Length / 1KB)
    Write-Host ("  OK  {0}.jpg  <-  {1}  ({2} KB)" -f $id, $f.Name, $size) -ForegroundColor Green
    $done++
  } finally { $img.Dispose() }
}

if ($skipped) {
  Write-Host ""
  Write-Host "跳过了这些（文件名必须是部件 id）：" -ForegroundColor Yellow
  $skipped | ForEach-Object { Write-Host "  - $_" }
  Write-Host ("  可用的 id：" + ($ids -join ", "))
}

Write-Host ""
if ($done) {
  Write-Host "处理完 $done 张，刷新页面就能看到。" -ForegroundColor Cyan
} else {
  Write-Host "一张都没处理。检查文件名是不是 uno / led_red / r220 / r10k / button / ldr。" -ForegroundColor Yellow
  exit 1
}
