#!/usr/bin/env bash
# Real-time headless screenshots (IndexedDB, WebGL, pdf.js and workers all run; audio muted):
#   WAIT_TITLE=ready: bash tools/headless-shot.sh <url> <out.png> [width height]   |   ... --list <file> <outdir>
#
# Details
#   - The URL may be a full http URL or a path under the worktree ("test/sewing.gallery.html?card=step");
#     paths are served from http://localhost:$PORT (default 8766, the dev server must be running).
#   - The viewport is set exactly with the DevTools protocol (Emulation.setDeviceMetricsOverride), so
#     phone sizes below 500 px work (375 x 812, 320 x 568 ...). Default 375 x 812.
#   - It waits until the page says it is ready, then waits SETTLE ms more and captures the viewport:
#       WAIT_TITLE=ready:   document.title starts with this (the gallery pages set "ready: <card>": use it there;
#                           "failed: ..." also ends the wait), or
#       WAIT_SELECTOR=css   a selector that matches a visible element; neither set: the load event.
#     TIMEOUT (seconds, default 120) caps the wait; the picture is still taken.
#   - --list: one shot per line "name|url|width|height" (blank lines and # comments skipped),
#     saved as <outdir>/<name>.png, all in ONE browser (much faster for a batch).
#   - One line per shot on stdout: "name : <document.title> <body[data-report]>".
#   - Every run: its own throwaway profile under $TEMP, --mute-audio, and the browser's whole process
#     tree is killed and the profile deleted at the end (Ctrl-C included, as far as PowerShell lets it).
#   - Never write the PNGs into the repo: give an out path in your own temp directory.
# Settings (environment): PORT, WAIT_TITLE, WAIT_SELECTOR, TIMEOUT, SETTLE (ms, default 300),
#   SCALE (deviceScaleFactor, default 1), CHROME (path; Edge is used when Chrome is missing).
# Owner: sew-ux (wave L). Built on the same DevTools-over-PowerShell approach as tools/cdp-page.ps1.
set -u
PORT="${PORT:-8766}"
here="$(cd "$(dirname "$0")" && pwd)"

if [ "${1:-}" = "--list" ]; then
  [ $# -ge 3 ] || { echo "usage: $0 --list <file> <outdir>" >&2; exit 2; }
  list="$2"; outdir="$3"; tmplist=""
else
  [ $# -ge 2 ] || { echo "usage: $0 <url> <out.png> [width height]  |  $0 --list <file> <outdir>" >&2; exit 2; }
  url="$1"; out="$2"; w="${3:-375}"; h="${4:-812}"
  outdir="$(dirname "$out")"; name="$(basename "$out" .png)"
  mkdir -p "$outdir"
  tmplist="$(mktemp)"; list="$tmplist"
  printf '%s|%s|%s|%s\n' "$name" "$url" "$w" "$h" > "$list"
fi
mkdir -p "$outdir"

ps1="$(mktemp --suffix=.ps1)"
trap 'rm -f "$ps1" ${tmplist:+"$tmplist"}' EXIT
cat > "$ps1" <<'PS'
param([string]$List, [string]$Out, [int]$Port, [int]$Timeout, [int]$Settle, [double]$Scale,
      [string]$WaitTitle, [string]$WaitSelector, [string]$Chrome)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
if (-not $Chrome -or -not (Test-Path $Chrome)) {
  foreach ($c in @('C:\Program Files\Google\Chrome\Application\chrome.exe', 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe')) { if (Test-Path $c) { $Chrome = $c; break } }
}
$work = Join-Path $env:TEMP ('headless-shot-' + [guid]::NewGuid().ToString('N').Substring(0, 10))
$profileDir = Join-Path $work 'profile'
New-Item -ItemType Directory -Force $profileDir | Out-Null
$flags = @('--headless=new', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--disable-extensions',
  '--disable-sync', '--disable-background-networking', '--disable-component-update', '--hide-scrollbars',
  '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows',
  '--window-size=1280,900', '--remote-debugging-port=0', ('--user-data-dir="' + $profileDir + '"'), 'about:blank')
$browser = Start-Process -FilePath $Chrome -ArgumentList $flags -PassThru -WindowStyle Hidden
$ws = $null
try {
  $portFile = Join-Path $profileDir 'DevToolsActivePort'
  $deadline = (Get-Date).AddSeconds(30)
  $dport = $null
  while (-not $dport -and (Get-Date) -lt $deadline) {
    if (Test-Path $portFile) { try { $dport = (Get-Content $portFile -ErrorAction Stop | Select-Object -First 1).Trim() } catch {} }
    if (-not $dport) { Start-Sleep -Milliseconds 200 }
  }
  if (-not $dport) { throw 'the browser gave no DevTools port' }
  $wsUrl = $null
  while (-not $wsUrl -and (Get-Date) -lt $deadline) {
    try { $wsUrl = ((Invoke-RestMethod -UseBasicParsing -TimeoutSec 5 "http://127.0.0.1:$dport/json/list") | Where-Object { $_.type -eq 'page' } | Select-Object -First 1).webSocketDebuggerUrl } catch {}
    if (-not $wsUrl) { Start-Sleep -Milliseconds 300 }
  }
  if (-not $wsUrl) { throw 'no page target' }
  $ws = New-Object System.Net.WebSockets.ClientWebSocket
  $ws.ConnectAsync([Uri]$wsUrl, [Threading.CancellationToken]::None).Wait(10000) | Out-Null
  $script:id = 0
  $buf = New-Object byte[] 1048576
  function Send-Cdp($method, $params, [int]$waitMs = 30000) {
    $script:id++; $myId = $script:id
    $req = @{ id = $myId; method = $method; params = $params } | ConvertTo-Json -Compress -Depth 6
    $bytes = [Text.Encoding]::UTF8.GetBytes($req)
    $ws.SendAsync((New-Object ArraySegment[byte] -ArgumentList @(, $bytes)), 'Text', $true, [Threading.CancellationToken]::None).Wait() | Out-Null
    $cts = New-Object Threading.CancellationTokenSource $waitMs
    while ($true) {
      $mem = New-Object IO.MemoryStream
      do { $r = $ws.ReceiveAsync((New-Object ArraySegment[byte] -ArgumentList @(, $buf)), $cts.Token).GetAwaiter().GetResult(); $mem.Write($buf, 0, $r.Count) } while (-not $r.EndOfMessage)
      $msg = [Text.Encoding]::UTF8.GetString($mem.ToArray()) | ConvertFrom-Json
      if ($msg.id -eq $myId) { return $msg }
    }
  }
  function Eval([string]$js) {
    try { return [string](Send-Cdp 'Runtime.evaluate' @{ expression = $js; returnByValue = $true } 8000).result.result.value } catch { return '' }
  }
  $selJs = ($WaitSelector -replace "\\", "\\\\" -replace "'", "\'")
  foreach ($ln in (Get-Content $List)) {
    if (-not $ln.Trim() -or $ln.TrimStart().StartsWith('#')) { continue }
    $f = $ln.Split('|'); $name = $f[0].Trim(); $url = $f[1].Trim(); $w = [int]$f[2]; $h = [int]$f[3]
    if ($url -notmatch '^[a-z]+:') { $url = "http://localhost:$Port/" + $url.TrimStart('/') }
    Send-Cdp 'Emulation.setDeviceMetricsOverride' @{ width = $w; height = $h; deviceScaleFactor = $Scale; mobile = $false } | Out-Null
    Send-Cdp 'Page.navigate' @{ url = $url } | Out-Null
    $t0 = Get-Date; $title = ''
    Start-Sleep -Milliseconds 300
    while (((Get-Date) - $t0).TotalSeconds -lt $Timeout) {
      $title = Eval 'document.title'
      if ($WaitTitle) {
        if ($title.StartsWith($WaitTitle) -or $title.StartsWith('failed')) { break }
      } elseif ($WaitSelector) {
        if ((Eval "(function(){var n=document.querySelector('$selJs');return n&&n.getClientRects().length?'1':''})()") -eq '1') { break }
      } elseif ((Eval 'document.readyState') -eq 'complete') { break }
      Start-Sleep -Milliseconds 400
    }
    Start-Sleep -Milliseconds $Settle
    $rep = Eval "(document.body&&document.body.getAttribute('data-report'))||''"
    $shot = Send-Cdp 'Page.captureScreenshot' @{ format = 'png'; captureBeyondViewport = $false; clip = @{ x = 0; y = 0; width = $w; height = $h; scale = 1 } } 60000
    [IO.File]::WriteAllBytes((Join-Path $Out ($name + '.png')), [Convert]::FromBase64String($shot.result.data))
    [Console]::Out.WriteLine("$name : $title $rep")
  }
  $code = 0
} catch {
  [Console]::Error.WriteLine('headless-shot: ' + $_.Exception.Message)
  $code = 2
} finally {
  if ($ws) { try { $ws.Abort() } catch {}; try { $ws.Dispose() } catch {} }
  if ($browser) { $ErrorActionPreference = 'SilentlyContinue'; try { & taskkill.exe /PID $browser.Id /T /F *> $null } catch {} }
  try {
    Get-CimInstance Win32_Process -Filter "Name='chrome.exe' OR Name='msedge.exe'" |
      Where-Object { $_.CommandLine -and $_.CommandLine.IndexOf($work, [StringComparison]::OrdinalIgnoreCase) -ge 0 } |
      ForEach-Object { try { Stop-Process -Id $_.ProcessId -Force -ErrorAction Stop } catch {} }
  } catch {}
  for ($i = 0; $i -lt 40 -and (Test-Path $work); $i++) { try { Remove-Item -Recurse -Force $work -ErrorAction Stop } catch { Start-Sleep -Milliseconds 250 } }
}
exit $code
PS

wt="${WAIT_TITLE:-}"
[ -n "${WAIT_SELECTOR:-}" ] && wt=""
powershell -NoProfile -ExecutionPolicy Bypass -File "$(cygpath -w "$ps1")" \
  -List "$(cygpath -w "$list")" -Out "$(cygpath -w "$outdir")" -Port "$PORT" \
  -Timeout "${TIMEOUT:-120}" -Settle "${SETTLE:-300}" -Scale "${SCALE:-1}" \
  -WaitTitle "$wt" -WaitSelector "${WAIT_SELECTOR:-}" -Chrome "${CHROME:-}"
