param(
  [int]$PerQuery = 6,
  [string]$Out = "E:\aduino\shots\cand"
)

$ErrorActionPreference = "Continue"
New-Item -ItemType Directory -Force -Path $Out | Out-Null

$queries = [ordered]@{
  uno     = "arduino uno r3 board top view"
  led_red = "5mm red led diode isolated"
  r220    = "carbon film resistor 220 ohm"
  r10k    = "carbon film resistor 10k ohm"
  button  = "tactile push button switch 4 pin"
  ldr     = "photoresistor ldr 5528"
}

$ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36"
$manifest = @()

foreach ($id in $queries.Keys) {
  $q = [uri]::EscapeDataString($queries[$id])
  $url = "https://www.bing.com/images/search?q=$q&form=HDRSC2&first=1"
  try {
    $html = (Invoke-WebRequest -Uri $url -TimeoutSec 25 -UseBasicParsing -Headers @{ "User-Agent" = $ua }).Content
  } catch {
    Write-Host ("search failed: " + $id)
    continue
  }

  $urls = [regex]::Matches($html, 'murl&quot;:&quot;(https?://[^&]+?)&quot;') |
    ForEach-Object { $_.Groups[1].Value } |
    Where-Object { $_ -match '\.(jpg|jpeg|png)' } |
    Select-Object -Unique -First $PerQuery

  $n = 0
  foreach ($u in $urls) {
    $n++
    $ext = if ($u -match '\.png') { "png" } else { "jpg" }
    $file = Join-Path $Out ("{0}_{1}.{2}" -f $id, $n, $ext)
    try {
      Invoke-WebRequest -Uri $u -OutFile $file -TimeoutSec 12 -UseBasicParsing -Headers @{ "User-Agent" = $ua; "Referer" = "https://www.bing.com/" }
      $len = (Get-Item $file).Length
      if ($len -lt 8000) { Remove-Item $file; continue }
      $manifest += [pscustomobject]@{ id = $id; n = $n; file = $file; bytes = $len; src = $u }
      Write-Host ("  {0}_{1}  {2} KB" -f $id, $n, [int]($len / 1KB))
    } catch { }
  }
}

$manifest | ConvertTo-Json -Depth 4 | Set-Content -Path (Join-Path $Out "manifest.json") -Encoding UTF8
Write-Host ""
Write-Host ("downloaded: " + $manifest.Count + " files")
