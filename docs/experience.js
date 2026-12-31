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
let en=localStorage.mvLanguage==='en',index=0,frame,ready=false,active=0,closed=false,visible=false,timeout,autopilot=true,autoAction=false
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
let unlocked=false, requested='', anchorStep=0;
const journey=$('journey');
function measureJourney(){
 const header=document.querySelector('header').offsetHeight;
 anchorStep=Math.round(Math.max(280,(innerHeight-header)*.66));
 journey.style.setProperty('--header',header+'px');
 journey.style.setProperty('--step',anchorStep+'px');
}
measureJourney();
window.addEventListener('resize',()=>{
 const pinned=unlocked && scrollY<=2*anchorStep+1;
 measureJourney();
 if(pinned)pin(mode);
});
function pin(state){
 const y=state==='pick'?0:state==='guide'?anchorStep:2*anchorStep;
 window.scrollTo({top:y,behavior:'instant'});
}
function promptPick(target){
 requested=target;
 const note=$('gateMessage');
 const labels={routing:t('格式接管','Formats'),more:t('其他插件','Plugins'),download:t('下载与安装','Download'),faq:t('常见问题','FAQ')};
 note.textContent=selected<0?t('先选择一个文件，再按空格或点击预览','Select a file, then press Space or tap Preview'):t('按空格或点击预览继续','Press Space or tap Preview to continue');
 if(labels[target])note.textContent+=' · '+labels[target];
 note.hidden=false;
 finishIntro();
 if(!reduce.matches)note.animate([{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:280});
 if(!reduce.matches) samples.forEach((el,i)=>el.animate([{scale:1},{scale:1.06},{scale:1}],{duration:540,delay:90*i}));
 if(note.getBoundingClientRect().bottom>innerHeight)note.scrollIntoView({block:'center'});
}
function unlock(){
 if(unlocked)return;
 unlocked=true;
 document.body.classList.remove('awaiting-preview');
 journey.classList.add('unlocked');
 pin(mode);
 const next=requested;
 requested='';
 if(next && next!=='preview')jump(next);
}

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
let holdTimer=0,marqueeLive=false,liveHits=new Set();
function updateDock(){
 const current=hovered<0?selected:hovered;
 if(selected>=0)$('gateMessage').hidden=true;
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
// --- Gestures on the folder --------------------------------------------------
// A press on the folder can turn into two different things. Wait for a
// moment and it becomes a marquee: a rectangle sweeps across the cards and
// picks every one it touches, the first of them plays. Move away straight
// away and it becomes a file drag: the card travels with the pointer and
// can be dropped on the space bar.
//
// The browser cannot be left to handle the second half of that. Its own
// drag and drop claims a press after four pixels of movement, which happens
// long before a hand settles on a card, and from that moment the page stops
// hearing about the pointer at all. So the folder keeps the gesture and
// hands out both behaviours by hand.
const HOLD_MS=300,DRAG_SLOP=14;
const filesBox=all('.files')[0];
const marquee=document.createElement('div');
marquee.className='marquee';
marquee.innerHTML='<span class="count"></span>';
filesBox.appendChild(marquee);
let press=null,pressConsumed=false;

function marqueeRect(p){
 const box=filesBox.getBoundingClientRect();
 const x=Math.min(p.x,p.mx),y=Math.min(p.y,p.my);
 const w=Math.abs(p.mx-p.x),h=Math.abs(p.my-p.y);
 return {x,y,w,h,box};
}
// A card counts as picked when the rectangle overlaps it by a real margin,
// so a graze along the edge does not grab it.
// A card counts as caught when its centre falls inside the rectangle, or
// when the rectangle covers a good part of it. The centre test matters on
// touch, where a sideways sweep draws a very thin band.
function pickUnder(rect){
 const picked=[];
 samples.forEach((el,i)=>{
  // The paper card is what the eye sees, and it is tilted: measure that.
  const r=(el.querySelector('.file')||el).getBoundingClientRect();
  const cx=r.left+r.width/2,cy=r.top+r.height/2;
  const inside=cx>=rect.x-4&&cx<=rect.x+rect.w+4&&cy>=rect.y-4&&cy<=rect.y+rect.h+4;
  const ox=Math.min(rect.x+rect.w,r.right)-Math.max(rect.x,r.left);
  const oy=Math.min(rect.y+rect.h,r.bottom)-Math.max(rect.y,r.top);
  const overlap=ox>0&&oy>0&&ox*oy>r.width*r.height*0.35;
  if(inside||overlap)picked.push(i);
 });
 return picked;
}
function paintMarquee(){
 const rect=marqueeRect(press);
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
 if(!press||press.mode!=='pending')return;
 press.mode='marquee';
 marqueeLive=true;
 hovered=-1;
 // Keep the rectangle tracking even when the pointer leaves the folder.
 try{filesBox.setPointerCapture(press.pointerId)}catch(_){}
 finishIntro();
 filesBox.classList.add('picking');
 marquee.classList.add('on');
 window.mvCursor?.precise(true);
 paintMarquee();
}
function endMarquee(p){
 marqueeLive=false;
 marquee.classList.remove('on');
 marquee.querySelector('.count').textContent='';
 filesBox.classList.remove('picking');
 liveHits=new Set();
 window.mvCursor?.precise(false);
 const rect=marqueeRect(p);
 if(rect.w<3&&rect.h<3&&p.index>=0){
  // Held without moving: it is a plain pick of that card.
  selection=new Set([p.index]);
  selected=p.index;
  if(index!==selected){unmount();index=selected;setup()}
  updateDock();
  return;
 }
 const hit=pickUnder(rect);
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
// The card follows the pointer while it is being carried, so the drop on
// the space bar is visible rather than a surprise.
function startGhost(){
 const card=samples[press.index];
 if(!card)return;
 const ghost=document.createElement('div');
 ghost.className='mv-ghost';
 ghost.style.width=card.getBoundingClientRect().width+'px';
 const paper=card.querySelector('.file');
 if(paper)ghost.appendChild(paper.cloneNode(true));
 // The accent colour lives on the card, the paper keeps it in its label.
 ghost.style.setProperty('--accent',card.style.getPropertyValue('--accent'));
 document.body.appendChild(ghost);
 press.ghost=ghost;
 // Keep the gesture even when the card travels over the preview frame.
 try{filesBox.setPointerCapture(press.pointerId)}catch(_){}
 moveGhost();
}
// The landing spot is whatever the pointer really hits. The preview window
// is laid out over the hero but stays invisible, so a rectangle test would
// happily read that hidden area as a target and launch the preview by
// accident.
function dropTargetAt(x,y){
 const el=document.elementFromPoint(x,y);
 if(!el)return null;
 if(el.closest('#space'))return 'space';
 if(el.closest('#screen'))return 'screen';
 return null;
}
function moveGhost(){
 if(!press||!press.ghost)return;
 const g=press.ghost;
 g.style.transform='translate('+press.mx+'px,'+press.my+'px) translate(-50%,-50%) rotate(-7deg)';
 const over=dropTargetAt(press.mx,press.my);
 if(over!==press.over){
  press.over=over;
  $('space').classList.toggle('pressed',over==='space');
 }
}
function endDrag(p){
 if(p.ghost)p.ghost.remove();
 $('space').classList.remove('pressed');
 if(p.over&&p.index>=0){
  // Dropping on the space bar opens the preview, the same as a drop on the
  // preview window itself.
  choose(p.index);
  launch();
 }
}
filesBox.addEventListener('pointerdown',e=>{
 if(e.button!==0||mode!=='pick')return;
 const card=e.target.closest?e.target.closest('.files button'):null;
 pressConsumed=false;
 press={mode:'pending',index:card?samples.indexOf(card):-1,pointerId:e.pointerId,
  x:e.clientX,y:e.clientY,mx:e.clientX,my:e.clientY,ghost:null,over:null};
 clearTimeout(holdTimer);
 holdTimer=setTimeout(armMarquee,HOLD_MS);
});
// The pointer is watched on the window, not on the folder: a press that
// ends outside the folder still has to be resolved.
window.addEventListener('pointermove',e=>{
 if(!press)return;
 press.mx=e.clientX;press.my=e.clientY;
 if(press.mode==='marquee'){paintMarquee();return;}
 if(press.mode==='drag'){moveGhost();return;}
 // A press that travels straight away is a file drag, not a marquee.
 if(Math.hypot(e.clientX-press.x,e.clientY-press.y)>DRAG_SLOP){
  clearTimeout(holdTimer);holdTimer=0;
  // On a touch screen a swipe belongs to the page, not to the file. Dragging
  // would take the pointer and stop the page from scrolling.
  if(e.pointerType==='touch'){press.mode='scroll';return;}
  press.mode='drag';
  startGhost();
 }
});
window.addEventListener('pointerup',()=>{
 if(!press)return;
 const p=press;
 press=null;
 clearTimeout(holdTimer);holdTimer=0;
 // Hand the capture back explicitly. It is released implicitly on pointerup
 // anyway, and a stale capture keeps the folder from tracking the pointer.
 try{if(filesBox.hasPointerCapture&&filesBox.hasPointerCapture(p.pointerId))filesBox.releasePointerCapture(p.pointerId);}catch(_){}
 if(p.mode==='marquee'){
  pressConsumed=true;
  endMarquee(p);
 }else if(p.mode==='drag'){
  pressConsumed=true;
  endDrag(p);
 }else if(p.index<0){
  // A tap on the empty folder lets the selection go.
  selection.clear();
  selected=-1;
  updateDock();
 }
});
function abortPress(){
 if(!press)return;
 const p=press;
 press=null;
 clearTimeout(holdTimer);holdTimer=0;
 try{if(filesBox.hasPointerCapture&&filesBox.hasPointerCapture(p.pointerId))filesBox.releasePointerCapture(p.pointerId);}catch(_){}
 if(p.ghost)p.ghost.remove();
 $('space').classList.remove('pressed');
 marqueeLive=false;
 marquee.classList.remove('on');
 filesBox.classList.remove('picking');
 liveHits=new Set();
 window.mvCursor?.precise(false);
 updateDock();
}
window.addEventListener('pointercancel',abortPress);
// A press that turned into a drag or a marquee still produces a click. The
// click belongs to the old gesture, so it is swallowed.
filesBox.addEventListener('click',e=>{
 if(pressConsumed){e.stopPropagation();e.preventDefault();pressConsumed=false;}
},true);
window.addEventListener('blur',abortPress);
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
 const currentFrame=frame;
 frame.addEventListener('load',()=>{
   if(currentFrame!==frame)return;
   installCursor(frame);
   frame.contentWindow.addEventListener('wheel',e=>{
     if(e.ctrlKey||e.shiftKey||e.metaKey||e.target.closest('#controls,#structPanel,#perfOverlay,#optsMenu,#formatMenu,#colorPicker,#volumeLayer'))return;
     e.stopPropagation();
     e.preventDefault();
     if(!tourWheel(e))window.scrollBy({top:e.deltaY*(e.deltaMode===1?16:1),behavior:'instant'});
   },{capture:true,passive:false});
 });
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
 requested='';$('gateMessage').hidden=true;
 pin('pick');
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
function launch(fromScroll=false){
 if(mode!=='pick')return;
 if(selected<0){promptPick(requested||'preview');return}
 $('gateMessage').hidden=true;
 if(index!==selected){unmount();index=selected;setup()}
 if(unlocked&&fromScroll!==true)pin('guide');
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
function route(on,align=true){
 if(mode==='pick'){jump(on?'routing':'preview');return}
 if(!unlocked){requested=on?'routing':'preview';return}
 if(align)pin(on?'manage':'guide');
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
const anchors=['top','preview','routing','more','faq','download','install-steps'];
function jump(target){
 if(!anchors.includes(target))return;
 if(target==='top'){close();scroll();return}
 if(!unlocked){
   if(mode==='pick'&&selected<0){promptPick(target);return}
   requested=target;
   if(mode==='pick')launch();
   return;
 }
 if(target==='preview'||target==='routing'){
   if(mode==='pick'){
     if(selected<0){promptPick(target);return}
     launch();
   }
   route(target==='routing');
   $('preview').scrollTop=0;
 }else{
   $(target)?.scrollIntoView({behavior:reduce.matches?'instant':'smooth'});
 }
 scroll();
}
document.addEventListener('click',e=>{
 const link=e.target.closest('a[href^="#"]');
 if(!link||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 const target=link.hash.slice(1);
 if(!anchors.includes(target))return;
 e.preventDefault();
 jump(target);
});
window.addEventListener('hashchange',()=>jump(location.hash.slice(1)||'top'));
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
 if(action==='loaded' && !ready && mode!=='pick'){
  ready=true;
  unlock();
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
  const tab=document.createElement('button');
 tab.textContent=f[0];tab.onclick=()=>{stop();choose(i,true)};
 $('tabs').append(tab);
 const row=document.createElement('label');
 row.innerHTML='<input type="checkbox">'+f[0]+'<i></i><b></b>';
 row.firstChild.onchange=()=>toggle(f[0]);$('routes').append(row);
});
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
function tourWheel(event){
 if(!unlocked||scrollY>2*anchorStep+1||mode==='pick'||event.ctrlKey||event.metaKey||event.shiftKey||
    Math.abs(event.deltaY)<=Math.abs(event.deltaX))return;
 const area=$('preview');
 const dir=Math.sign(event.deltaY);
 if(dir>0 ? area.scrollTop+area.clientHeight<area.scrollHeight-1 : area.scrollTop>1)return false;
 if(mode==='manage'&&dir>0)return false;
 event.preventDefault();
 stop();
 const now=performance.now();
 if(now-lastWheel>180||Math.sign(wheelSum)!==dir)wheelSum=0;
 lastWheel=now;
 if(now-lastStep<340)return true;
 wheelSum+=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?area.clientHeight:1);
 if(Math.abs(wheelSum)<35)return true;
 lastStep=now;wheelSum=0;
 if(mode==='manage'){route(false);return true}
 const next=active+dir;
 if(next<0){close();return true}
 if(next>=steps().length){route(true);return true}
 if(ready)demonstrate(next,true);
 else {pending=next;highlight(next)}
 return true;
}
$('preview').addEventListener('wheel',tourWheel,{passive:false});
function scroll(){
 const anchor=$('download').getBoundingClientRect().top<innerHeight*.5&&unlocked?'download':
   $('more').getBoundingClientRect().top<innerHeight*.5&&unlocked?'more':mode==='pick'?'top':mode==='manage'?'routing':'preview';
 all('nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+anchor));
 if(unlocked && location.hash!=='#'+anchor)history.replaceState(null,'','#'+anchor);
}
function followJourney(){
 if(!unlocked)return;
 const y=scrollY/anchorStep;
 if(y<.42&&mode!=='pick'){close();return}
 if(y>.58&&mode==='pick'&&selected>=0)launch(true);
 if(y>1.56&&mode==='guide')route(true,false);
 else if(y<1.44&&mode==='manage')route(false,false);
}
window.addEventListener('scroll',followJourney,{passive:true});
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
history.scrollRestoration='manual';
pin('pick');
scroll();
startIntro();
if(location.hash && location.hash!=='#top'){
 const target=location.hash.slice(1);
 history.replaceState(null,'','#top');
 jump(target);
}
})();
