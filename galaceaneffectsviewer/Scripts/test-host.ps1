<#
.SYNOPSIS
  Real QuickLook host smoke test for QuickLook.Plugin.GalaceanEffectsViewer.

.DESCRIPTION
  Drives the already-running, installed QuickLook host through its named pipe
  (QuickLook.App.Pipe.<current user SID>) and verifies that the plugin takes
  over Galacean Effects JSON/ZIP files while ignoring ordinary files.
  Requires: QuickLook running, the plugin installed under its data root.

  No arguments: generates the find-flower ZIP fixture from Samples, then tests
  scene JSON, scene ZIP, an ordinary JSON (negative) and a text file (negative).

.NOTES
  Exit code 0 = no failures, 1 = at least one failure.
#>
param(
    [string]$ExpectedTitle = 'Galacean Effects',
    [string[]]$PositivePaths = @(),
    [string[]]$NegativePaths = @(),
    [string]$ScreenshotDir = (Join-Path $env:TEMP 'galacean-host-smoke-shots'),
    [int]$RenderWaitMs = 7000
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$repoRoot = Split-Path -Parent $PSScriptRoot

$fixtureDir = Join-Path $env:TEMP 'galacean-host-fixtures'
if (-not (Test-Path -LiteralPath $fixtureDir)) { New-Item -ItemType Directory -Path $fixtureDir -Force | Out-Null }

if ($PositivePaths.Count -eq 0) {
    $sampleJson = Join-Path $repoRoot 'Samples\find-flower\flower.json'
    if (-not (Test-Path -LiteralPath $sampleJson)) { throw "Sample not found: $sampleJson" }
    $sampleZip = Join-Path $fixtureDir 'find-flower.zip'
    Remove-Item -LiteralPath $sampleZip -ErrorAction SilentlyContinue
    Compress-Archive -Path (Join-Path $repoRoot 'Samples\find-flower\*') -DestinationPath $sampleZip
    $PositivePaths = @($sampleJson, $sampleZip)
}
if ($NegativePaths.Count -eq 0) {
    $ordinaryJson = Join-Path $fixtureDir 'ordinary.json'
    [System.IO.File]::WriteAllText($ordinaryJson, '{"hello":"world"}', (New-Object System.Text.UTF8Encoding($false)))
    $ordinaryTxt = Join-Path $fixtureDir 'ordinary.txt'
    [System.IO.File]::WriteAllText($ordinaryTxt, 'just a text file', (New-Object System.Text.UTF8Encoding($false)))
    $NegativePaths = @($ordinaryJson, $ordinaryTxt)
}

$csharp = @"
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Text;

public static class QlHostWinGalacean
{
    public delegate bool EnumProc(IntPtr hWnd, IntPtr lParam);
    [DllImport("user32.dll")] static extern bool EnumWindows(EnumProc cb, IntPtr lParam);
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint pid);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr hWnd);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr hWnd, StringBuilder sb, int max);
    [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr hWnd, out RECT r);
    [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr hwnd, IntPtr hdc, uint flags);
    [StructLayout(LayoutKind.Sequential)] struct RECT { public int L, T, R, B; }

    public static string Title(IntPtr h)
    {
        var sb = new StringBuilder(512);
        GetWindowText(h, sb, 512);
        return sb.ToString();
    }

    public static string[] VisibleTitles(uint pid)
    {
        var list = new List<string>();
        EnumWindows((h, l) =>
        {
            uint p; GetWindowThreadProcessId(h, out p);
            if (p == pid && IsWindowVisible(h)) list.Add(Title(h));
            return true;
        }, IntPtr.Zero);
        return list.ToArray();
    }

    public static IntPtr FindVisibleContaining(uint pid, string keyword)
    {
        IntPtr found = IntPtr.Zero;
        EnumWindows((h, l) =>
        {
            uint p; GetWindowThreadProcessId(h, out p);
            if (p != pid || !IsWindowVisible(h)) return true;
            if (Title(h).IndexOf(keyword, StringComparison.OrdinalIgnoreCase) >= 0)
            {
                found = h;
                return false;
            }
            return true;
        }, IntPtr.Zero);
        return found;
    }

    public static int[] Rect(IntPtr h)
    {
        RECT r;
        GetWindowRect(h, out r);
        return new int[] { r.L, r.T, r.R, r.B };
    }
}
"@
if (-not ('QlHostWinGalacean' -as [type])) { Add-Type -TypeDefinition $csharp }

$script:results = @()
$sid = [System.Security.Principal.WindowsIdentity]::GetCurrent().User.Value
$pipeName = "QuickLook.App.Pipe.$sid"

function Add-Result([string]$name, [string]$status, [string]$detail) {
    $color = 'Gray'
    if ($status -eq 'PASS') { $color = 'Green' }
    elseif ($status -eq 'FAIL') { $color = 'Red' }
    Write-Host ("{0,-5} {1,-22} {2}" -f $status, $name, $detail) -ForegroundColor $color
    $script:results += [pscustomobject]@{ Name = $name; Status = $status; Detail = $detail }
}

function Get-QlPid {
    $p = Get-Process QuickLook -ErrorAction SilentlyContinue | Select-Object -First 1
    if (-not $p) { throw 'QuickLook is not running. Start QuickLook from the tray first.' }
    return [uint32]$p.Id
}

function Send-QuickLookMessage([string]$message, [string]$path = '', [string]$options = '') {
    $client = New-Object System.IO.Pipes.NamedPipeClientStream('.', $pipeName, [System.IO.Pipes.PipeDirection]::Out)
    try {
        $client.Connect(3000)
        # UTF-8 without BOM: a BOM would prefix the first message and QuickLook would ignore it
        $writer = New-Object System.IO.StreamWriter($client, (New-Object System.Text.UTF8Encoding($false)))
        try { $writer.WriteLine("$message|$path|$options"); $writer.Flush() } finally { $writer.Dispose() }
    } finally { $client.Dispose() }
}

function Save-WindowShot([IntPtr]$hwnd, [string]$path) {
    $r = [QlHostWinGalacean]::Rect($hwnd)
    $w = $r[2] - $r[0]
    $h = $r[3] - $r[1]
    if ($w -le 0 -or $h -le 0) { return $false }
    $dir = Split-Path -Parent $path
    if ($dir -and -not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir -Force | Out-Null }
    $bmp = New-Object System.Drawing.Bitmap $w, $h
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    try {
        $dc = $g.GetHdc()
        try {
            if (-not [QlHostWinGalacean]::PrintWindow($hwnd, $dc, 2)) { return $false }
        } finally { $g.ReleaseHdc($dc) }
        $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
        return $true
    } finally { $g.Dispose(); $bmp.Dispose() }
}

function Close-QuickLookPreview {
    for ($i = 0; $i -lt 3; $i++) {
        $qlPid = Get-QlPid
        if ([QlHostWinGalacean]::VisibleTitles($qlPid).Length -eq 0) { return $true }
        Send-QuickLookMessage 'QuickLook.App.PipeMessages.Close'
        Start-Sleep -Milliseconds 400
    }
    return ([QlHostWinGalacean]::VisibleTitles((Get-QlPid)).Length -eq 0)
}

function Invoke-PreviewCase {
    param([string]$Name, [string]$Path, [string]$Expect = 'hit')
    $qlPid = Get-QlPid
    try {
        Close-QuickLookPreview | Out-Null
        Send-QuickLookMessage 'QuickLook.App.PipeMessages.Toggle' $Path ''

        if ($Expect -eq 'hit') {
            $target = [IntPtr]::Zero
            $sw = [System.Diagnostics.Stopwatch]::StartNew()
            while ($sw.ElapsedMilliseconds -lt 6000) {
                $target = [QlHostWinGalacean]::FindVisibleContaining($qlPid, $ExpectedTitle)
                if ($target -ne [IntPtr]::Zero) { break }
                Start-Sleep -Milliseconds 150
            }
            if ($target -eq [IntPtr]::Zero) {
                $titles = [QlHostWinGalacean]::VisibleTitles($qlPid) -join ' | '
                throw "Expected preview did not appear within 6s. Visible QuickLook windows: [$titles]"
            }
            Start-Sleep -Milliseconds $RenderWaitMs
            $title = [QlHostWinGalacean]::Title($target)
            $shot = Join-Path $ScreenshotDir ($Name + '.png')
            $saved = Save-WindowShot $target $shot
            $closed = Close-QuickLookPreview
            $detail = "title='$title'"
            if ($saved) { $detail += "; screenshot=$shot" }
            if (-not $closed) { $detail += '; WARN preview did not close' }
            Add-Result $Name 'PASS' $detail
        }
        else {
            $sw = [System.Diagnostics.Stopwatch]::StartNew()
            while ($sw.ElapsedMilliseconds -lt 1500) {
                if ([QlHostWinGalacean]::FindVisibleContaining($qlPid, $ExpectedTitle) -ne [IntPtr]::Zero) { break }
                Start-Sleep -Milliseconds 150
            }
            $hit = [QlHostWinGalacean]::FindVisibleContaining($qlPid, $ExpectedTitle)
            Close-QuickLookPreview | Out-Null
            if ($hit -ne [IntPtr]::Zero) { throw "Own plugin handled a path it should ignore: $Path" }
            Add-Result $Name 'PASS' 'not handled by this plugin'
        }
    }
    catch {
        Add-Result $Name 'FAIL' $_.Exception.Message
        try { Close-QuickLookPreview | Out-Null } catch { }
    }
}

try {
    $script:index = 0
    foreach ($p in $PositivePaths) {
        if (-not (Test-Path -LiteralPath $p)) { throw "Positive path not found: $p" }
        $script:index++
        Invoke-PreviewCase ("positive-{0}" -f $script:index) (Resolve-Path -LiteralPath $p).Path 'hit'
    }
    foreach ($p in $NegativePaths) {
        if (-not (Test-Path -LiteralPath $p)) { throw "Negative path not found: $p" }
        $script:index++
        Invoke-PreviewCase ("negative-{0}" -f $script:index) (Resolve-Path -LiteralPath $p).Path 'miss'
    }
} finally {
    try { Close-QuickLookPreview | Out-Null } catch { }
}

$failed = @($script:results | Where-Object { $_.Status -ne 'PASS' }).Count
Write-Host ''
Write-Host ("TOTAL pass={0} fail={1}" -f ($script:results.Count - $failed), $failed)
if ($failed -gt 0) { exit 1 }
exit 0
