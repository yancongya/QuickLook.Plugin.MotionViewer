param([Parameter(Mandatory=$true)][string]$ScreenshotDir)
$root=(Resolve-Path "$PSScriptRoot\..\..").Path
$positive=@('pagviewer\Samples\PAG_LOGO.pag','SvgaViewer\Samples\rose.svga',
    'alphavideoviewer\Samples\vap_demo.mp4','galaceaneffectsviewer\Samples\find-flower\flower.json',
    'galaceaneffectsviewer\Samples\find-flower.zip') | ForEach-Object { Join-Path $root $_ }
& "$root\galaceaneffectsviewer\Scripts\test-host.ps1" -ExpectedTitle ' · MotionViewer' -PositivePaths $positive -ScreenshotDir $ScreenshotDir -RenderWaitMs 10000
exit $LASTEXITCODE

