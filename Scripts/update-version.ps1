# Update version from git tag
# Usage: powershell -File Scripts/update-version.ps1

$ErrorActionPreference = "Stop"

$tag = git describe --always --tags "--abbrev=0" 2>$null
if ($tag) { $tag = $tag.Trim() }
if (-not $tag -or $tag -notmatch '^v?\d+(\.\d+){1,3}$') { $tag = "1.0.0" }

$revision = git describe --always --tags 2>$null
if (-not $revision) { $revision = "$tag-0-g$(git rev-parse --short HEAD)" }

$version = $tag.TrimStart('v')
$project = Join-Path $PSScriptRoot '..\QuickLook.Plugin.MotionViewer.csproj'
$content = Get-Content -LiteralPath $project -Raw
if ($content -notmatch '<Version>') {
    $content = $content.Replace('<AssemblyName>QuickLook.Plugin.MotionViewer</AssemblyName>', "<AssemblyName>QuickLook.Plugin.MotionViewer</AssemblyName>`r`n    <Version>$version</Version>")
} else {
    $content = $content -replace '<Version>.*?</Version>', "<Version>$version</Version>"
}
Set-Content -LiteralPath $project -Value $content -Encoding utf8

Write-Host "Version updated to: $version ($revision)" -ForegroundColor Green