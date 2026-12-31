param([string]$Bin="$PSScriptRoot\..\bin\Release",[switch]$Standalone,[string]$ModuleRoot="$PSScriptRoot\..")
$ErrorActionPreference='Stop'
$root=(Resolve-Path -LiteralPath $ModuleRoot).Path
$env:MOTIONVIEWER_SETTINGS_ROOT=Join-Path $env:TEMP ([guid]::NewGuid().ToString('N'))
Add-Type -AssemblyName PresentationFramework,PresentationCore,WindowsBase,System.Windows.Forms
# A standalone checkout keeps short module names inside the bundle.
$modules = @{
    pagviewer='QuickLook.Plugin.PagViewer'
    SvgaViewer='QuickLook.Plugin.SvgaViewer'
    alphavideoviewer='QuickLook.Plugin.AlphaVideoViewer'
    galaceaneffectsviewer='QuickLook.Plugin.GalaceanEffectsViewer'
}
if(!(Test-Path "$root\QuickLook.Plugin.PagViewer")) {
    foreach($key in @($modules.Keys)){ $modules[$key]=$key }
}
if($Standalone){ $Bin="$root\$($modules.pagviewer)\bin\Release" }
foreach($dll in 'QuickLook.Common','Microsoft.Web.WebView2.Core','Microsoft.Web.WebView2.Wpf'){
    $asm=[Reflection.Assembly]::LoadFrom("$Bin\$dll.dll")
}
function Import-Viewer([string]$Directory) {
    $file=Get-ChildItem $Directory -Filter 'QuickLook.Plugin.*.dll'
    if(@($file).Count -ne 1){ throw "Expected one plugin in $Directory" }
    $asm=[Reflection.Assembly]::LoadFrom($file.FullName)
    if(@($asm.GetExportedTypes() | Where-Object { !$_.IsAbstract -and $_.GetInterface('IViewer') }).Count -ne 1){throw 'Expected one IViewer'}
    $asm.GetName().Name
}
if(!$Standalone){$plugin=Import-Viewer $Bin}
New-Item -ItemType Directory -Force $env:MOTIONVIEWER_SETTINGS_ROOT | Out-Null
function Wait-Motion([scriptblock]$Condition){
    $timer=[Diagnostics.Stopwatch]::StartNew()
    while(!(& $Condition)){
        if($timer.Elapsed.TotalSeconds -gt 15){throw "Timeout $Condition"}
        [Windows.Forms.Application]::DoEvents()
        Start-Sleep -Milliseconds 25
    }
}
function Invoke-PlayerJs([string]$Js){
    $pending=$wv.CoreWebView2.ExecuteScriptAsync($Js)
    Wait-Motion { $pending.IsCompleted }
    $pending.Result
}
$cases=[ordered]@{
    'PAG'='pagviewer\Samples\PAG_LOGO.pag'
    'SVGA'='SvgaViewer\Samples\rose.svga'
    'Alpha Video'='alphavideoviewer\Samples\vap_demo.mp4'
    'Galacean Effects'='galaceaneffectsviewer\Samples\find-flower\flower.json'
}
foreach($key in $cases.Keys){
    $short,$relative=$cases[$key].Split('\',2)
    $repo=$modules[$short]
    $path=Join-Path "$root\$repo" $relative
    if($Standalone){
        $plugin=Import-Viewer "$root\$repo\bin\Release"
    }
    $v=New-Object "$plugin.Plugin"
    $ctx=New-Object QuickLook.Common.Plugin.ContextObject
    $win=New-Object Windows.Window
    try {
        if(!$v.CanHandle($path)){throw "Not recognized $path"}
        $v.Prepare($path,$ctx)
        $v.View($path,$ctx)
        $wv=$ctx.ViewerContent.FindName('WebView')
        $win.Content=$ctx.ViewerContent
        $win.Width=800
        $win.Height=600
        $win.ShowInTaskbar=$false
        $win.Left=-3000
        $win.Show()
        if($Standalone){
            Wait-Motion { $wv.CoreWebView2 -and (Invoke-PlayerJs "!!window.MotionUI?.bindTimeline") -eq 'true' }
            if((Invoke-PlayerJs "!!document.querySelector('#btnFormats')") -ne 'false'){throw 'Unexpected takeover menu'}
        } else {
            Wait-Motion { $wv.CoreWebView2 -and (Invoke-PlayerJs "document.querySelectorAll('#formatMenu input').length === 4 && !!window.MotionUI") -eq 'true' }
            if((Invoke-PlayerJs "document.querySelector('#btnFormats').click(); !document.querySelector('#formatMenu').hidden") -ne 'true'){throw 'Menu did not open'}
            $click="document.querySelector('#formatMenu input[value=""$key""]').click()"
            Invoke-PlayerJs $click | Out-Null
            Wait-Motion { !(New-Object QuickLook.Plugin.MotionViewer.Plugin).CanHandle($path) }
            Invoke-PlayerJs $click | Out-Null
            Wait-Motion { (New-Object QuickLook.Plugin.MotionViewer.Plugin).CanHandle($path) }
        }
        if($key -eq 'Galacean Effects'){
            Wait-Motion { (Invoke-PlayerJs "window.__galacean?.getState().loaded && window.__galacean.getState().duration > 0") -eq 'true' }
        }
        Wait-Motion { $ctx.ViewerContent.FindName('LoadingPanel').Visibility -eq 'Collapsed' }
        Invoke-PlayerJs "document.querySelector('#btnFormats')?.click(); document.querySelector('#btnBg').dispatchEvent(new PointerEvent('pointerdown',{button:0,bubbles:true}))" | Out-Null
        $open="document.querySelector('#colorPicker').classList.contains('show')"
        Wait-Motion { (Invoke-PlayerJs $open) -eq 'true' }
        Invoke-PlayerJs "document.querySelector('#btnBg').dispatchEvent(new PointerEvent('pointerup',{bubbles:true})); document.querySelector('#btnBg').click()" | Out-Null
        if((Invoke-PlayerJs $open) -ne 'true'){throw 'Long press release closed palette'}
        Invoke-PlayerJs "document.querySelector('#btnBg').click()" | Out-Null
        if((Invoke-PlayerJs $open) -ne 'false'){throw 'Palette did not close'}
        Invoke-PlayerJs "document.querySelector('#btnBg').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,button:2}))" | Out-Null
        if((Invoke-PlayerJs $open) -ne 'true'){throw 'Right click did not open palette'}
        $interaction = @'
(() => {
  const id = name => document.getElementById(name);
  const mouse = (target, type, x, y) => target.dispatchEvent(new MouseEvent(type, {
    bubbles:true, cancelable:true, button:0, clientX:x, clientY:y
  }));
  if (document.querySelectorAll('#colorPicker .colorSwatches .swatch').length !== 4) return 'palette layout';
  const white = document.querySelector('.swatch[data-bg="white"]');
  if (!white.offsetWidth) return 'invisible swatch';
  white.click();
  if (id('colorPicker').classList.contains('show')) return 'palette close';
  const active = () => window.__galacean ? window.__galacean.getState().background : id('bgLayer').className;
  if (active() !== 'white') return 'white';
  id('btnBg').click();
  if (active() !== 'black') return 'short click';
  id('customColor').value = '#3366ff';
  id('customColor').dispatchEvent(new Event('input',{bubbles:true}));
  if (window.__galacean ? active() !== '#3366ff' : !id('bgLayer').style.background) return 'custom color';
  id('btnBg').click();
  if (active() !== 'default') return 'reset';
  MotionUI.toast('Test');
  if (id('toast').textContent !== 'Test' || MotionUI.formatTime(65.8) !== '01:05') return 'toast/time';
  const video = id('srcVideo');
  if (video) video.pause();
  id('btnMeta').click();
  if (video && (!video.duration || !id('perfFrameLabel').textContent.endsWith('/ ' + video.duration.toFixed(2) + 's')))
    return 'paused video duration';
  const panel = id('perfOverlay');
  const head = id('perfHeader') || id('perfHead');
  if (panel.offsetWidth < 100 || !head) return 'metadata';
  const initial = panel.getBoundingClientRect();
  mouse(head,'mousedown',initial.left + 8,initial.top + 6);
  mouse(document,'mousemove',400,140);
  mouse(document,'mouseup',400,140);
  const moved = panel.getBoundingClientRect();
  if (initial.left === moved.left && initial.top === moved.top) return 'drag';
  if (id('perfResizeHandle')) {
    mouse(id('perfResizeHandle'),'mousedown',moved.left,moved.top);
    mouse(document,'mousemove',moved.left-22,moved.top-15);
    mouse(document,'mouseup',moved.left-22,moved.top-15);
    if (panel.getBoundingClientRect().width === moved.width) return 'resize';
  }
  id('btnMeta').click();
  if (['pag','svga'].includes(document.documentElement.dataset.player)) {
    const shortcut = () => document.dispatchEvent(new KeyboardEvent('keydown',{key:'f',bubbles:true}));
    shortcut();
    if (!id('structPanel').classList.contains('show')) return 'structure shortcut';
    shortcut();
  }
  mouse(head,'dblclick',0,0);
  const slider = id('volumeSlider');
  slider.value = '56';
  slider.dispatchEvent(new Event('input',{bubbles:true}));
  id('btnMute').click();
  id('btnMute').click();
  if (slider.value !== '56') return 'mute restore';
  document.body.dispatchEvent(new WheelEvent('wheel',{deltaY:120,bubbles:true,cancelable:true}));
  if (slider.value !== '52') return 'volume wheel';
  panel.dispatchEvent(new WheelEvent('wheel',{deltaY:120,bubbles:true,cancelable:true}));
  if (slider.value !== '52') return 'panel wheel leak';
  const track = id('progressWrap'), rect = track.getBoundingClientRect();
  const seek = id('seek');
  if (seek) {
    seek.value = '350';
    seek.dispatchEvent(new Event('input',{bubbles:true}));
  } else mouse(track,'mousedown',rect.left + rect.width * .35,rect.top);
  if (!track.classList.contains('dragging')) return 'seek start';
  if (seek) seek.dispatchEvent(new Event('change',{bubbles:true}));
  else mouse(document,'mouseup',0,0);
  if (track.classList.contains('dragging')) return 'seek end';
  if (!seek) {
    document.body.dispatchEvent(new WheelEvent('wheel',{deltaY:-120,ctrlKey:true,bubbles:true,cancelable:true}));
    if (id('zoomInfo').textContent !== '110%') return 'zoom';
  }
  if (id('btnStruct')) {
    id('btnStruct').click();
    const tree = id('structPanel');
    if (!tree.classList.contains('show')) return 'structure';
    const width = tree.getBoundingClientRect().width;
    mouse(id('structResizeL'),'mousedown',400,100);
    mouse(document,'mousemove',350,100);
    mouse(document,'mouseup',350,100);
    if (tree.getBoundingClientRect().width === width) return 'structure resize';
    id('structSearch').dispatchEvent(new KeyboardEvent('keydown',{key:'f',bubbles:true}));
    if (!tree.classList.contains('show')) return 'shortcut leaked from input';
    id('btnStructClose').click();
    if (tree.classList.contains('show')) return 'structure close';
  }
  return 'ok';
})()
'@
        $outcome=Invoke-PlayerJs $interaction
        if($outcome -ne '"ok"'){throw "$key interaction failed at $outcome"}
        Write-Host "PASS $key $plugin / palette / metadata / drag / timeline / audio / applicable zoom, resize and shortcuts"
    } finally { $win.Close(); $v.Cleanup() }
}
if(!$v.CanHandle("$root\$($modules.galaceaneffectsviewer)\Samples\find-flower.zip")){throw 'ZIP scene missed'}
foreach($ext in 'pag','svga','json','zip','mp4','txt'){
    $file="$env:MOTIONVIEWER_SETTINGS_ROOT\ordinary.$ext"
    [IO.File]::WriteAllText($file,'{"ordinary":true}')
    if($v.CanHandle($file)){throw "False positive $ext"}
}
Write-Host 'PASS ZIP and malformed/ordinary files'



