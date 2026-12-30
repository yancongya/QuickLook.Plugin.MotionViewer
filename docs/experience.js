(() => {
const $=id=>document.getElementById(id);
const all=(sel,root=document)=>[...root.querySelectorAll(sel)];
const formats=[
 ['PAG','pag','PAG_LOGO.pag','pag-player','预览动画图层、时间标记与可替换内容。','Inspect animation layers, markers and editable content.','PagViewer'],
 ['SVGA','svga','rose.svga','player','按键名查找资源，试换图片或文字。','Find resources by key and try replacing images or text.','SvgaViewer'],
 ['Alpha Video','alpha','vap_demo.mp4','alpha-player','合成透明视频，检查遮罩、拼接方式和边缘。','Inspect masks, packing and transparent video edges.','AlphaVideoViewer'],
 ['Galacean Effects','ge','flower.json','galacean-player','查看场景中的合成、元素和关联资源。','Inspect compositions, elements and scene assets.','GalaceanEffectsViewer']
];
const handled=Object.fromEntries(formats.map(f=>[f[0],true]));
let en=localStorage.mvLanguage==='en',index=0,frame,ready=false,active=0,closed=false,visible=false,timeout,autopilot=true,autoAction=false,dragIndex,position=0;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const t=(cn,eng)=>en?eng:cn;
const steps=()=>[
 ['seek','播放控制','Playback','试着拖动时间轴，定位到任意一帧。','Drag the timeline to seek to a frame.'],
 ['bg','透明背景','Background','点击背景按钮切换颜色，长按打开调色板。','Click the background icon or hold it to pick a color.'],
 index===2?['tree','视频模式','Video mode','试试原视频、遮罩与合成预览。','Compare the source, mask and composite.']:['tree','文件结构','Structure','展开结构树，搜索图层与资源。','Expand the tree to explore layers and resources.'],
 ['perf','性能监控','Performance','点击信息图标，查看本次预览的实时采样。','Open the info panel to see live measurements.'],
 ['save','单帧导出','Export frame','点击播放器中的保存按钮，下载当前帧 PNG。','Use the save icon to download a PNG.']
];
const inside=id=>frame?.contentDocument?.getElementById(id);
const hero=document.querySelector('.hero');
const summaries=[
 ['PAG · 腾讯开源的跨平台动效格式，把 AE 动画带到应用里。','PAG · Tencent’s open format for bringing After Effects animations to apps.'],
 ['SVGA · YY UED 团队主导开发的动画格式，常用于直播礼物。','SVGA · An animation format created by YY UED for effects such as live gifts.'],
 ['Alpha Video · 字节、腾讯和 YY 直播等团队都有自己的透明视频方案。','Alpha Video · Packed transparent video used by ByteDance, Tencent and YY Live.'],
 ['Galacean Effects · 蚂蚁集团研发的移动端动效方案。','Galacean Effects · A mobile animation solution from Ant Group.']
];
let mode='pick', transition, pending=-1;
const stop=()=>{if(!autoAction){autopilot=false;clearTimeout(timeout)}};
const menu=()=>frame?.contentWindow.postMessage({demoFormats:handled},location.origin);
function renderRoutes(){
 const count=Object.values(handled).filter(Boolean).length;
 $('count').textContent=count+' / 4';
 all('#routes input').forEach((input,i)=>{
   input.checked=handled[formats[i][0]];
   input.disabled=input.checked&&count===1;
   input.parentNode.lastChild.textContent=input.checked?'MotionViewer':formats[i][6];
 });
 menu();
}
function toggle(name){
 if(!Object.hasOwn(handled,name))return;
 if(!handled[name]||Object.values(handled).filter(Boolean).length>1) handled[name]=!handled[name];
 renderRoutes();
}
function highlight(n){
 active=n;
 const item=steps()[n];
 $('tip').textContent=item[en?4:3];
 if(mode==='guide')enterItems('#tip');
 all('#steps button').forEach((el,i)=>el.classList.toggle('active',i===n));
 const el=$('steps').children[n];
 if(el)$('steps').scrollLeft=el.offsetLeft-$('steps').firstChild.offsetLeft;
}
function demonstrate(n,automatic=false){
 highlight(n);
 if(!ready)return;
 autoAction=true;
 try{
 const btn=inside(['progressWrap','btnBg',index===2?'btnMode':'btnStruct','btnMeta','btnSave'][n]);
 if(!btn)return;
 if(n===0){
   if(automatic&&index===1){
     const track=inside('progressWrap');
     if(!reduce.matches)track.animate([{opacity:.4},{opacity:1}],{duration:900});
     return;
   }
   const seek=inside('seek');
   if(seek){
     seek.value='380';
     for(const event of ['input','change'])seek.dispatchEvent(new Event(event,{bubbles:true}));
   } else {
     const rect=btn.getBoundingClientRect();
     for(const event of ['mousedown','mouseup'])btn.dispatchEvent(new MouseEvent(event,{bubbles:true,clientX:rect.left+rect.width*.38,clientY:rect.top+3}));
   }
 } else if(n===4){
   if(automatic){
     const image=frame.contentWindow.previewCurrentFrame?.();
     if(image)exportFeedback(image.startsWith('data:')?image:'data:image/png;base64,'+image,true);
   }else btn.click();
 }
 else if(!(n===2&&automatic&&index===2))btn.click();
 if(!reduce.matches)btn.animate([{boxShadow:'0 0 0 3px #58acff'},{boxShadow:'0 0 0 8px #58acff00'}],{duration:850,iterations:2});
 }finally{autoAction=false}
}
function schedule(){
 clearTimeout(timeout);
 if(mode!=='guide'||!autopilot||reduce.matches||!ready||!visible||document.hidden)return;
 timeout=setTimeout(()=>{
  if(!autopilot)return;
  demonstrate(position,true);
  if(position===4){
    for(const name of ['btnMeta','btnStruct'])if(inside(name)?.classList.contains('pinned'))inside(name).click();
  }
  position=(position+1)%5;
  schedule();
 },4200);
}
// A linked phrase names its actual destination. Project pages and web players
// are different resources, particularly for packed alpha video.
const official={
 pag:'https://pag.io/', pagApp:'https://pag.io/docs/zh-CN/install.html', pagWeb:'https://pag.io/player.html',
 svga:'https://svga.dev/', svgaWeb:'https://svga.dev/svga-preview',
 alpha:'https://github.com/bytedance/AlphaPlayer', vap:'https://github.com/Tencent/vap', eva:'https://github.com/yylive/YYEVA',
 ge:'https://www.galacean.com/effects/user/dgmswcgk63yfngku', geWeb:'https://www.galacean.com/effects/preview/'
};
const explain=[
 [
 ['腾讯 · PAG','[PAG](pag) 是腾讯开源的跨平台动效格式。设计师可以把 After Effects 动画导出为 .pag 文件，交给应用直接播放。','只想看一眼，也要打开另一个播放器？','官方提供 [桌面播放器](pagApp) 和 [在线预览](pagWeb)。用 MotionViewer，在文件夹里选中 .pag 按空格就能播放，还能检查图层和标记。'],
 ['Tencent · PAG','[PAG](pag) is Tencent’s open animation format for bringing After Effects animations into apps.','Just checking an export?','Tencent offers a [desktop viewer](pagApp) and a [web player](pagWeb). With MotionViewer, press Space in Explorer to play the file and inspect layers and markers.']
 ],
 [
 ['YY UED · SVGA','[SVGA](svga) 由 YY UED 团队主导开发，常用来制作直播间的礼物、座驾和进场动画。','一批礼物动效，要逐个拖进网页吗？','用 [官方在线播放器](svgaWeb) 需要先打开网页，再选择或拖入文件。用 MotionViewer，在文件夹里按空格就能看 1.x 和 2.x 动画。'],
 ['YY UED · SVGA','[SVGA](svga) was developed by the YY UED team for animations such as live gifts and entrance effects.','Reviewing a whole folder of gifts?','The [official web player](svgaWeb) asks you to select or drop a file into a page. MotionViewer plays both 1.x and 2.x files right in Explorer with Space.']
 ],
 [
 ['透明视频 · 三种常见方案','字节跳动的 [AlphaPlayer](alpha)、腾讯企鹅电竞的 [VAP](vap) 和 YY 直播的 [YYEVA](eva) 都能把彩色画面和透明度遮罩拼进同一段视频。','看透明效果，要先找对应的播放工具？','普通播放器会把灰度遮罩也放出来。MotionViewer 能识别拼接布局，按空格就能看合成画面，还能换背景检查边缘。'],
 ['Packed alpha video','ByteDance’s [AlphaPlayer](alpha), Tencent’s [VAP](vap) and YY Live’s [YYEVA](eva) can pack color and opacity into the same video.','Which player shows transparency?','A regular player shows the grayscale mask alongside the picture. MotionViewer detects the layout and composites both parts so you can check edges on different backgrounds.']
 ],
 [
 ['蚂蚁集团 · Galacean Effects','[Galacean Effects](ge) 是蚂蚁集团研发的移动端动效方案。设计师用 Studio 制作场景，再由 Player 实时渲染图层和粒子。','收到导出包，还要找预览页面？','官方 [Web 预览页](geWeb) 支持拖入导出的 ZIP。用 MotionViewer，选中 ZIP 按空格即可预览，也能直接打开保留了同级资源的场景 JSON。'],
 ['Ant Group · Galacean Effects','[Galacean Effects](ge) is Ant Group’s mobile animation solution. Designers build scenes in Studio and Player renders them in real time.','Checking a Web export?','The [official preview page](geWeb) accepts a ZIP by drag and drop. In Explorer, press Space on the ZIP or a published JSON scene with its asset folders in place.']
 ]
];
function renderNote(node,copy){
 node.replaceChildren();
 let start=0;
 for(const match of copy.matchAll(/\[([^\]]+)\]\((\w+)\)/g)){
   const link=document.createElement('a');
   link.href=official[match[2]];
   link.textContent=match[1];
   link.target='_blank';
   link.rel='noopener noreferrer';
   node.append(copy.slice(start,match.index),link);
   start=match.index+match[0].length;
 }
 node.append(copy.slice(start));
}
function enterItems(selector){
 if(reduce.matches)return;
 all(selector).forEach((node,i)=>{
   node.getAnimations().filter(a=>a.id==='scene-in').forEach(a=>a.cancel());
   node.animate([{opacity:0,translate:(i%2?'18px':'-18px')+' 14px'},{opacity:1,translate:'0 0'}],
    {id:'scene-in',duration:520,delay:i*85,fill:'backwards',easing:'cubic-bezier(.2,.75,.25,1)'});
 });
}
const samples=all('.files button');
// `selection` holds every picked file. `selected` is the one that plays,
// which is always the first entry of the selection.
let selected=-1,hovered=-1,selection=new Set();
// Marquee state. The dock reads it, so it has to exist before the dock runs.
let holdTimer=0,holdStart=null,holdCard=null,marqueeLive=false,marqueeMoved=false,marqueeJustEnded=false,liveHits=new Set();
function updateDock(){
 const current=hovered<0?selected:hovered;
 $('prevSample').setAttribute('aria-label',en?'Previous file':'上一个文件');
 $('nextSample').setAttribute('aria-label',en?'Next file':'下一个文件');
 samples.forEach((el,i)=>{
   el.setAttribute('aria-pressed',i===selected);
   el.classList.toggle('picked',marqueeLive?liveHits.has(i):selection.has(i)&&i!==selected);
   el.classList.toggle('raised',i===current);
   el.classList.toggle('near',current>=0&&Math.abs(i-current)===1);
   el.style.setProperty('--side',Math.sign(i-current));
 });
 $('summary').textContent=current<0?(en?'Pick a file and press Space · hold and drag to select several':'选择一个文件，按空格预览 · 长按拖拽可框选多个'):summaries[current][+en];
 if(marqueeLive){
  // While the rectangle is being drawn it owns the dock: the count follows
  // the sweep, and the file that will play is only decided on release.
  const n=liveHits.size;
  $('summary').textContent=n?(en?`${n} files selected`:`已选中 ${n} 个文件`):(en?'Drag across the folder to select':'在文件夹里拖动以框选');
  return;
 }
 if(selection.size>1){
  const n=selection.size;
  const label=formats[selected][0];
  $('summary').textContent=en
   ?`${n} files selected. Preview plays ${label} first.`
   :`已选中 ${n} 个文件，播放先从 ${label} 开始。`;
 }
}
// --- Marquee selection -------------------------------------------------------
// Hold the folder, then drag: a rectangle sweeps across the file cards and
// picks every one it touches. A plain click still picks a single file, and a
// quick drag still hands the file to the native drag and drop, so the hold
// has to outlast the pointer's own movement before it counts.
const HOLD_MS=300,SLOP_MOUSE=4,SLOP_TOUCH=12;
const filesBox=all('.files')[0];
const marquee=document.createElement('div');
marquee.className='marquee';
marquee.innerHTML='<span class="count"></span>';
filesBox.appendChild(marquee);

function marqueeRect(){
 const box=filesBox.getBoundingClientRect();
 const x=Math.min(holdStart.x,holdStart.mx),y=Math.min(holdStart.y,holdStart.my);
 const w=Math.abs(holdStart.mx-holdStart.x),h=Math.abs(holdStart.my-holdStart.y);
 return {x,y,w,h,box};
}
// A card counts as picked when the rectangle overlaps it by a real margin,
// so a graze along the edge does not grab it.
function pickUnder(rect){
 const picked=[];
 samples.forEach((el,i)=>{
  // The paper card is what the eye sees, and it is tilted: measure that.
  const r=(el.querySelector('.file')||el).getBoundingClientRect();
  const ox=Math.min(rect.x+rect.w,r.right)-Math.max(rect.x,r.left);
  const oy=Math.min(rect.y+rect.h,r.bottom)-Math.max(rect.y,r.top);
  if(ox>6&&oy>6)picked.push(i);
 });
 return picked;
}
function paintMarquee(){
 const rect=marqueeRect();
 marquee.style.left=(rect.x-rect.box.left)+'px';
 marquee.style.top=(rect.y-rect.box.top)+'px';
 marquee.style.width=rect.w+'px';
 marquee.style.height=rect.h+'px';
 const hit=pickUnder(rect);
 liveHits=new Set(hit);
 marquee.querySelector('.count').textContent=hit.length?String(hit.length):'';
 updateDock();
}
function armMarquee(){
 holdTimer=0;
 if(!holdStart||mode!=='pick')return;
 marqueeLive=true;
 // The card under the pointer must not start a native drag: once the browser
 // owns the gesture no further pointer move reaches the marquee.
 if(holdCard)holdCard.draggable=false;
 finishIntro();
 filesBox.classList.add('picking');
 marquee.classList.add('on');
 window.mvCursor?.precise(true);
 paintMarquee();
}
function endMarquee(commit){
 clearTimeout(holdTimer);
 holdTimer=0;
 if(marqueeLive){
  marqueeLive=false;
  marquee.classList.remove('on');
  marquee.querySelector('.count').textContent='';
  filesBox.classList.remove('picking');
  liveHits=new Set();
  samples.forEach(el=>el.classList.remove('picked'));
  window.mvCursor?.precise(false);
 }
 if(holdCard){holdCard.draggable=true;holdCard=null;}
 if(commit&&marqueeMoved){
  // The browser still fires a click for this press. Keep the flag until the
  // next press so the marquee result survives, whatever the event order is.
  marqueeJustEnded=true;
  const hit=pickUnder(marqueeRect());
  selection=new Set(hit);
  if(hit.length){
   // The first picked file is the one that plays.
   selected=hit[0];
   hovered=-1;
   // Match a plain pick: switch the active format so the preview opens on
   // the first file of the selection.
   if(index!==selected){unmount();index=selected;setup()}
  }else{
   selection.clear();
   selected=-1;
  }
  updateDock();
 }
 holdStart=null;
 marqueeMoved=false;
}
filesBox.addEventListener('pointerdown',e=>{
 if(e.button!==0||mode!=='pick')return;
 marqueeJustEnded=false;
 holdStart={x:e.clientX,y:e.clientY,mx:e.clientX,my:e.clientY,
  slop:e.pointerType==='touch'?SLOP_TOUCH:SLOP_MOUSE};
 holdCard=e.target.closest?e.target.closest('.files button'):null;
 marqueeMoved=false;
 clearTimeout(holdTimer);
 holdTimer=setTimeout(armMarquee,HOLD_MS);
});
// The pointer is watched on the window, not on the folder: a press that ends
// outside the folder still has to tell a marquee from a native drag.
window.addEventListener('pointermove',e=>{
 if(!holdStart)return;
 holdStart.mx=e.clientX;holdStart.my=e.clientY;
 if(!marqueeLive){
  // Moving before the hold completes means the user meant to scroll or to
  // drag the file somewhere. Let that gesture through untouched.
  if(Math.hypot(e.clientX-holdStart.x,e.clientY-holdStart.y)>holdStart.slop){
   clearTimeout(holdTimer);holdTimer=0;
   if(holdCard){holdCard.draggable=true;holdCard=null}
   holdStart=null;
  }
  return;
 }
 marqueeMoved=true;
 paintMarquee();
});
window.addEventListener('pointerup',()=>{if(holdStart)endMarquee(true)});
window.addEventListener('pointercancel',()=>endMarquee(false));
filesBox.addEventListener('dragstart',e=>{
 if(marqueeLive){e.preventDefault();return}
 // The browser took the gesture before the hold finished: this is a file
 // drag, so the marquee gives up and lets the drop happen.
 clearTimeout(holdTimer);holdTimer=0;holdStart=null;
});
// A press that ended as a marquee still produces a click. Swallow it so the
// pick is not replaced by the single file under the pointer.
filesBox.addEventListener('click',e=>{
 if(marqueeJustEnded){e.stopPropagation();e.preventDefault();}
},true);
window.addEventListener('blur',()=>endMarquee(false));
function setup(){
 const f=formats[index];
 $('kind').textContent=f[0];
 $('filename').textContent=f[2];
 $('description').textContent=f[en?5:4];
 updateDock();
 enterItems(mode==='pick'?'#summary':'#kind,#description,.formatNote>div');
 ['formatTitle','formatIntro','problem','answer'].forEach((key,n)=>renderNote($(key),explain[index][+en][n]));
 all('#tabs button').forEach((el,i)=>el.setAttribute('aria-pressed',i===index));
 $('steps').replaceChildren();
 steps().forEach((s,i)=>{
  const button=document.createElement('button');
  button.innerHTML='<span>0'+(i+1)+'</span>'+s[en?2:1];
  button.onclick=()=>{stop();if(!frame)mount();demonstrate(i)};
  $('steps').append(button);
 });
 highlight(0);
}
function mount(){
 if(frame)return;
 closed=false;ready=false;position=0;
 $('reopen').hidden=true;
 frame=document.createElement('iframe');
 frame.title='MotionViewer · '+formats[index][0];
 frame.allow='autoplay; clipboard-write';
 frame.src='runtime/'+formats[index][3]+'.html?kind='+formats[index][1]+'&lang='+t('zh','en');
 frame.addEventListener('load',()=>installCursor(frame));
 frame.addEventListener('mouseenter',()=>window.mvCursor?.suspend());
 frame.addEventListener('mouseleave',()=>window.mvCursor?.resume());
 $('screen').append(frame);
}
// The player runs in its own document. Give it the same pointer, otherwise
// the chip stops dead at the edge of the frame.
function installCursor(frame){
 const doc=frame.contentDocument;
 if(!doc)return;
 const link=doc.createElement('link');
 link.rel='stylesheet';link.href='../cursor.css';
 doc.head.append(link);
 const script=doc.createElement('script');
 script.src='../cursor.js';
 doc.body.append(script);
}
function unmount(){
 clearTimeout(timeout);
 $('receipt').hidden=true;frame?.remove();frame=null;ready=false;
 $('reopen').hidden=false;
 window.mvCursor?.resume();
}
// The real player changes bounds from the chosen file to its final rectangle.
// Reuse its iframe when the guide gives way to the format settings.
// Keep the file hit areas stable after the opening fan, including on touch.
const entryAnimations=new Set();
function finishIntro(){
 for(const animation of entryAnimations)animation.cancel();
 entryAnimations.clear();
}
function startIntro(returning=false){
 finishIntro();
 if(reduce.matches||mode!=='pick'||document.hidden)return;
 const play=(node,frames,duration,delay,easing='cubic-bezier(.22,.7,.24,1)')=>{
   const a=node.animate(frames,{duration,delay,fill:'backwards',easing});
   entryAnimations.add(a);
   a.onfinish=()=>entryAnimations.delete(a);
 };
 const files=all('.files button');
 if(!returning)play(document.querySelector('.sampleFolder'),[{opacity:0,transform:'translateY(32px) scale(.92)'},{opacity:1,transform:'none'}],1100,260,'cubic-bezier(.35,0,.16,1)');
 all('.intro,.heroText h1 span,.heroText h1 em,.heroText p').forEach((el,i)=>{
   play(el,[{opacity:0,transform:'translateY(25px) scale(.96)'},{opacity:1,transform:'none'}],returning?580:920,100*i);
 });
 files.forEach((node,i)=>{
   if(returning&&i===index)return;
   const tuck=(1.5-i)*21;
   play(node,[
    {opacity:0,transform:'translate('+tuck+'%,104%) scale(.62)'},
    {opacity:1,transform:'translate('+tuck+'%,87%) scale(.65)',offset:.16},
    {opacity:1,transform:'translateY(-3%) scale(1)',offset:.76},
    {opacity:1,transform:'none'}
   ],returning?800:1420,(returning?60:780)+i*(returning?115:240),'cubic-bezier(.35,0,.16,1)' );
 });
 play($('summary'),[{opacity:0,translate:'0 12px'},{opacity:1,translate:'0 0'}],680,returning?250:1550);
 play(document.querySelector('.hint'),[{opacity:0},{opacity:1}],800,returning?310:1300);
 play(document.querySelector('.sky svg'),[{opacity:0,transform:'scale(.65) rotate(-7deg)'},{opacity:1,transform:'none'}],1150,0);
}
$('picker').addEventListener('pointerdown',finishIntro);
$('picker').addEventListener('keydown',finishIntro);
reduce.addEventListener('change',()=>reduce.matches?finishIntro():startIntro());
function morph(opening){
 const player=$('window'), source=all('.file')[index];
 transition?.cancel();
 const a=source.getBoundingClientRect(), b=player.getBoundingClientRect();
 const dx=a.left-b.left,dy=a.top-b.top;
 const from='translate('+dx+'px,'+dy+'px) scale('+a.width/b.width+','+a.height/b.height+')';
 const paper=source.cloneNode(true);
 paper.classList.add('coverPaper');
 player.append(paper);
 const duration=reduce.matches?0:610;
 const options={duration,easing:'cubic-bezier(.22,.78,.18,1)',direction:opening?'normal':'reverse'};
 transition=player.animate([{transform:from},{transform:'none'}],options);
 paper.animate([{opacity:1},{opacity:1,offset:.35},{opacity:0,offset:.82},{opacity:0}],{...options,fill:'both'});
 transition.oncancel=()=>paper.remove();
 transition.onfinish=()=>{
  paper.remove();
  if(!opening){hero.classList.remove('returning');unmount()}
  transition=null;
 };
}
function close(){
 if(mode==='pick')return;

 stop();closed=true;mode='pick';pending=-1;scroll();
 hero.classList.add('returning');
 hero.classList.remove('playing');
 $('preview').inert=true;$('picker').inert=false;
 morph(false);
 startIntro(true);
 all('.files button')[index].focus({preventScroll:true});
}
function choose(i,open=false){
 // A plain pick replaces whatever the marquee had selected.
 selection=new Set(i>=0?[i]:[]);
 selected=i;hovered=-1;updateDock();
 finishIntro();
 if(index!==i){unmount();index=i;setup()}
 if(open||mode!=='pick')mount();
}
function launch(){
 if(mode!=='pick')return;
 if(selected<0&&hovered>=0)choose(hovered);
 finishIntro();
 $('space').blur();
 if(hero.classList.contains('returning'))unmount();
 hero.classList.remove('returning');
 mode='guide';autopilot=true;scroll();
 $('guide').hidden=false;$('routing').hidden=true;
 $('preview').inert=false;
 mount();
 morph(true);
 hero.classList.add('playing');
 enterItems('#tabs,#guide h3,#description,#steps,.formatNote>div');
 $('picker').inert=true;
 $('window').tabIndex=-1;
 $('window').focus({preventScroll:true});
}
function route(on){
 if(mode==='pick')launch();
 stop();
 mode=on?'manage':'guide';
 pending=-1;scroll();
 $('routing').hidden=!on;
 $('guide').hidden=on;
 enterItems(on?'#routing h2,#routing>p,#routing .map,#routes label':'#kind,#description,#steps,#tip');
 const side=on?$('routing'):$('guide');
 if(!reduce.matches)side.animate([{opacity:0,transform:'translateX(26px)'},{opacity:1,transform:'none'}],{duration:350});
 if(on)for(const name of ['btnMeta','btnStruct'])if(inside(name)?.classList.contains('pinned'))inside(name).click();
 const button=inside('btnFormats');
 if(button&&inside('formatMenu').hidden===on)button.click();
 if(on)renderRoutes();
}
function jump(target){
 if(scrollY>0)window.scrollTo({top:0,behavior:'instant'});
 if(target==='top'){close();return}
 if(target==='routing')route(true);
 else if(mode==='manage')route(false);
 else launch();
 scroll();
}
document.querySelectorAll('a[href="#routing"],a[href="#preview"],a[href="#top"]').forEach(link=>{
 link.addEventListener('click',e=>{e.preventDefault();jump(link.hash.slice(1))});
});
$('backGuide').onclick=()=>route(false);
let receiptTimer;
function exportFeedback(data,simulated=false){
 const receipt=$('receipt');
 clearTimeout(receiptTimer);
 receipt.hidden=false;
 const image=receipt.querySelector('img');
 image.src=data;
 receipt.querySelector('b').textContent='MotionViewer-'+formats[index][1]+'.png';
 receipt.querySelector('small').textContent=simulated?t('单帧导出预览','Export preview'):t('当前帧 · 已发起下载','Frame · Download started');
 if(!reduce.matches){
   const end=image.getBoundingClientRect(),screen=$('screen').getBoundingClientRect();
   const dx=screen.x+screen.width/2-end.x-end.width/2;
   const dy=screen.y+screen.height/2-end.y-end.height/2;
   image.animate([{transform:'translate('+dx+'px,'+dy+'px) scale(4) rotate(-7deg)',opacity:.5},
    {transform:'translate('+dx*.65+'px,'+(dy-16)+'px) scale(3) rotate(5deg)',opacity:1,offset:.34},
    {transform:'none'}],{duration:600,easing:'cubic-bezier(.32,.05,.2,1)'});
   receipt.animate([{backgroundColor:'transparent',boxShadow:'none',borderColor:'transparent'},{backgroundColor:'#fffffff5'}],{duration:360,delay:280,fill:'backwards'});
   for(const item of receipt.querySelectorAll('div,strong'))item.animate([{opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:250,delay:480,fill:'backwards'});
 }
 receiptTimer=setTimeout(()=>{receipt.hidden=true;image.removeAttribute('src')},2800);
}
window.addEventListener('message',e=>{
 if(e.origin!==location.origin||e.source!==frame?.contentWindow||!e.data?.demo)return;
 const {action,value}=e.data;
 if(action==='export' && typeof value==='string' && value.startsWith('data:image/png')){
   stop();exportFeedback(value);
   highlight(4);
   $('tip').textContent=t('已发起 PNG 下载。继续试试格式管理 ↓','PNG download started. Try format settings ↓');
 }
 if(action==='menu'){
  if(value==='read'){menu()}
  else {toggle(value);if(mode!=='manage')route(true)}
 }
 if(action==='loaded' && !ready){
  ready=true;
  const doc=frame.contentDocument;
  if(mode==='manage'&&inside('formatMenu')?.hidden)inside('btnFormats')?.click();
  for(const event of ['keydown','pointerdown','wheel'])doc.addEventListener(event,stop,true);
  if(pending>=0 && mode==='guide')demonstrate(pending,true);
  pending=-1;schedule();
 }
 if(action==='close')close();
 if(action==='error'){
   unmount();
   $('reopen').textContent=t('加载失败，点击重试','Could not load. Retry');
 }
 if(action==='step'&&mode==='guide'){
   stop();
   const n=steps().findIndex(s=>s[0]===value);
   if(n>=0 && n<4)highlight(n+1);
 }
});
formats.forEach((f,i)=>{
 const file=all('.files button')[i];
 file.setAttribute('aria-label',f[0]+' · '+f[2]);
 file.onpointerenter=e=>{
   if(e.pointerType==='touch'||mode!=='pick'||marqueeLive)return;
   hovered=i;updateDock();
 };
 file.onpointerleave=()=>{if(hovered===i){hovered=-1;updateDock()}};
 file.onclick=()=>choose(i);
 file.ondblclick=launch;
 file.ondragstart=e=>{dragIndex=i;e.dataTransfer.setData('text/plain',f[2])};
 file.ondragend=()=>{dragIndex=undefined;$('space').classList.remove('pressed')};
 const tab=document.createElement('button');
 tab.textContent=f[0];tab.onclick=()=>{stop();choose(i,true)};
 $('tabs').append(tab);
 const row=document.createElement('label');
 row.innerHTML='<input type="checkbox">'+f[0]+'<i></i><b></b>';
 row.firstChild.onchange=()=>toggle(f[0]);$('routes').append(row);
});
for(const id of ['space','screen']){
 $(id).ondragover=e=>{if(dragIndex!=null){e.preventDefault();$('space').classList.add('pressed')}};
 $(id).ondrop=e=>{if(dragIndex!=null){e.preventDefault();choose(dragIndex);launch()}};
}
function stepSample(next){
 const current=selected<0?hovered:selected;
 choose(current<0&&mode==='pick'?(next?0:3):((current<0?index:current)+(next?1:3))%4);
}
$('prevSample').onclick=()=>stepSample(false);
$('nextSample').onclick=()=>stepSample(true);
$('space').onclick=launch;$('reopen').onclick=mount;$('close').onclick=close;
$('expand').onclick=()=>document.fullscreenElement?document.exitFullscreen():$('window').requestFullscreen();
if(!document.fullscreenEnabled)$('expand').hidden=true;
$('menuLink').onclick=()=>{
 stop();mount();
 const target=frame;
 let tries=0;
 function open(){
   if(frame!==target)return;
   const btn=inside('btnFormats');
   if(btn){if(inside('formatMenu').hidden)btn.click()}
   else if(++tries<60)setTimeout(open,100);
 }
 open();
};
let spaceMode=null;
function releaseSpace(){
 spaceMode=null;
 $('space').classList.remove('pressed');
}
window.addEventListener('blur',releaseSpace);
document.addEventListener('visibilitychange',releaseSpace);
document.addEventListener('pointerdown',releaseSpace,true);
window.addEventListener('keydown',e=>{
 const space=e.code==='Space'||e.key===' ';
 if(space&&spaceMode!==null){e.preventDefault();return}
 if(e.key==='Escape'||e.key==='Tab')releaseSpace();
 if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing||e.target.closest('input,textarea,select,summary,[contenteditable]'))return;
 if(space){
   // Cancel native page scrolling on every repeat, including after a focus change.
   if(e.target.closest('button')&&!e.target.closest('#picker'))return;
   e.preventDefault();
   if(!visible||e.repeat||e.target.closest('a'))return;
   spaceMode=mode;
   if(mode==='pick'){
     finishIntro();
     $('space').classList.add('pressed');
   }
   return;
 }
 if(!visible||e.repeat||e.target.closest('a'))return;
 if(e.key==='Escape'){close();return}
 if(e.target.closest('button:not(.files button)')&&!e.target.closest('.sampleKey'))return;
 if(['ArrowLeft','ArrowRight'].includes(e.key)){
   e.preventDefault();stepSample(e.key==='ArrowRight');
 }
});
window.addEventListener('keyup',e=>{
 if((e.code!=='Space'&&e.key!==' ')||spaceMode===null)return;
 e.preventDefault();
 const activate=visible&&mode===spaceMode;
 releaseSpace();
 if(activate){
   if(mode==='pick')launch();
   else close();
 }
});
new IntersectionObserver(([entry])=>{
 visible=entry.isIntersecting&&entry.intersectionRatio>=.3;
 if(!visible)releaseSpace();
 schedule();
},{threshold:.3}).observe(hero);
document.addEventListener('visibilitychange',schedule);
$('hamburger').onclick=()=>$('hamburger').setAttribute('aria-expanded',document.querySelector('nav').classList.toggle('open'));
all('nav a').forEach(a=>a.onclick=()=>{document.querySelector('nav').classList.remove('open');$('hamburger').setAttribute('aria-expanded','false')});
// Only the preview consumes tour gestures. The embedded player has its
// own document, so its volume, zoom and panel scroll remain native to Core.
let wheelSum=0, lastWheel=0, lastStep=-Infinity;
$('preview').addEventListener('wheel',event=>{
 if(mode==='pick'||event.ctrlKey||event.metaKey||event.shiftKey||
    Math.abs(event.deltaY)<=Math.abs(event.deltaX))return;
 const area=$('preview');
 const dir=Math.sign(event.deltaY);
 if(dir>0 ? area.scrollTop+area.clientHeight<area.scrollHeight-1 : area.scrollTop>1)return;
 event.preventDefault();
 stop();
 const now=performance.now();
 if(now-lastWheel>180||Math.sign(wheelSum)!==dir)wheelSum=0;
 lastWheel=now;
 if(now-lastStep<340)return;
 wheelSum+=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?area.clientHeight:1);
 if(Math.abs(wheelSum)<35)return;
 lastStep=now;
 wheelSum=0;
 if(mode==='manage'){
   if(dir<0)route(false);
   return;
 }
 const next=active+dir;
 if(next<0)return;
 if(next>=steps().length){route(true);return}
 if(ready)demonstrate(next,true);
 else {pending=next;highlight(next)}
},{passive:false});
function scroll(){
 const anchor=$('more').getBoundingClientRect().top<innerHeight*.5?'more':mode==='pick'?'top':mode==='manage'?'routing':'preview';
 all('nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+anchor));
}
window.addEventListener('scroll',scroll,{passive:true});
function translate(){
 document.documentElement.lang=en?'en':'zh-CN';
 $('lang').textContent=en?'中':'EN';
 all('[data-en]').forEach(node=>{
  node.dataset.zh??=node.innerHTML;
  node.innerHTML=en?node.dataset.en:node.dataset.zh;
 });
 $('rail').replaceChildren();
 [...formats.map((f,i)=>[f[6],['pag-official.png','svga.png','alpha.png','galacean.png'][i]]),['PluginManager','manager-logo.svg']].forEach(([name,icon])=>{
  const a=document.createElement('a');
  a.href='https://yancongya.github.io/QuickLook.Plugin.'+name+'/';
  a.target='_blank';
  a.rel='noopener noreferrer';
  a.innerHTML='<img alt="" src="assets/'+icon+'">'+name+' ↗';
  $('rail').append(a);
 });
 setup();renderRoutes();
}
$('lang').onclick=()=>{en=!en;localStorage.mvLanguage=en?'en':'zh';translate();if(frame){unmount();mount()}};
translate();
if(['#preview','#routing'].includes(location.hash))jump(location.hash.slice(1));
else scroll();
if(mode==='pick')startIntro();
})();
