(() => {
 const root=document.querySelector('.parcel');
 if(!root)return;
 const formats=[
  ['PAG','pag-official','.pag'],
  ['SVGA','svga','.svga'],
  ['Alpha Video','alpha','.mp4 · .mov · .m4v'],
  ['Galacean Effects','galacean','.json · .zip']
 ];
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const wording=(zh,en)=>document.documentElement.lang==='en'?en:zh;
 root.innerHTML=`
 <div class="parcel-stage">
 <div class="parcel-art">
 <svg viewBox="0 0 500 480" class="parcel-ground" aria-hidden="true">
  <defs>
   <linearGradient id="inner" x2=".35" y2="1"><stop stop-color="#05288c"/><stop offset="1" stop-color="#519fff"/></linearGradient>
   <linearGradient id="paperLid" x2=".7" y2=".6"><stop stop-color="white"/><stop offset="1" stop-color="#98c6ff"/></linearGradient>
   <filter id="softShadow" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="13"/></filter>
  </defs>
  <ellipse cx="250" cy="427" rx="150" ry="18" fill="#0362ea" opacity=".22" filter="url(#softShadow)"/>
  <g stroke="#97c6ff" stroke-width="1" opacity=".63"><ellipse cx="250" cy="389" rx="225" ry="62" fill="none"/><ellipse class="dashes" cx="250" cy="389" rx="190" ry="46" fill="none" stroke-dasharray="4 8"/></g>
  <g fill="#1684ff"><circle class="runner" r="6"/><circle class="runner second" r="4" fill="#6bd8ff"/><circle class="runner inner" r="5" fill="#4877ff"/></g>
  <ellipse class="wave" cx="250" cy="389" rx="225" ry="62" stroke="#358fff" stroke-width="2" fill="none" opacity="0"/>
  <g fill="#5da1ff">
   <circle class="pearl" cx="61" cy="302" r="8"/>
   <circle class="pearl" cx="443" cy="342" r="12"/>
   <circle class="pearl" cx="382" cy="115" r="5"/>
   <circle class="pearl" cx="121" cy="105" r="5"/>
   <g class="glint"><path d="M455 150q1 19 17 20q-16 1-17 20q-2-19-18-20q16-1 18-20"/></g>
   <g class="glint"><path d="M70 178q1 15 15 16q-14 1-15 16q-1-15-15-16q14-1 15-16"/></g>
   <g class="glint"><path d="M410 268q1 13 13 14q-12 1-13 14q-1-13-13-14q12-1 13-14"/></g>
  </g>
 </svg>
 <div class="parcel-hover">
 <svg viewBox="0 0 500 480" class="parcel-back" aria-hidden="true">
  <path fill="url(#inner)" d="M100 208 202 151 407 205 305 262Z"/>
  <path fill="#123b91" opacity=".56" d="M202 151 407 205 305 262 202 232Z"/>
  <path class="rear-lid" fill="url(#paperLid)"/>
  <path class="rear-edge" stroke="#80b6ff" stroke-width="2"/>
 </svg>
 <div class="contents"></div>
 <svg viewBox="0 0 500 480" class="parcel-front" aria-hidden="true">
  <defs>
   <linearGradient id="frontBlue" x2=".6" y2="1"><stop stop-color="#62baff"/><stop offset="1" stop-color="#0052e0"/></linearGradient>
   <linearGradient id="sideBlue" x2=".2" y2="1"><stop stop-color="#145ee8"/><stop offset="1" stop-color="#0133a8"/></linearGradient>
  </defs>
  <path fill="url(#sideBlue)" d="M305 262 407 205V369L305 426Z"/>
  <path fill="url(#frontBlue)" d="M100 208 305 262V426L100 372Z"/>
  <path d="M323 282 380 245M323 295 365 267" stroke="#79baff" stroke-width="4"/>
  <g transform="translate(100 208) skewY(16)">
   <path d="M45 87 66 42 89 87 111 42 132 87" fill="none" stroke="white" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
   <path fill="#99f0ff" d="M145 43v35l26-17z"/>
   <text x="103" y="124" text-anchor="middle" fill="white" font-family="Arial" font-size="20" font-weight="bold">MotionViewer</text>
  </g>
  <path class="front-lid" fill="url(#paperLid)"/>
  <path class="front-edge" stroke="#d4eaff" stroke-width="2"/>
 </svg>
 <button type="button" class="parcel-toggle"></button>
 </div></div></div>`;
 const art=root.querySelector('.parcel-art'), contents=root.querySelector('.contents');
 const toggle=root.querySelector('.parcel-toggle');
 let opened=false,chosen=-1,manual=false,visible=false,timer;
 const cards=formats.map(([name,logo],i)=>{
  const card=document.createElement('button');
  card.className='parcel-file';
  card.type='button';
  card.title=name+' · '+formats[i][2];
  card.setAttribute('aria-label',card.title);
  card.style.setProperty('--n',i);
  card.innerHTML='<img alt="" src="assets/'+logo+'.png">';
  card.onclick=()=>{
   hold();chosen=chosen===i?-1:i;render();
  };
  contents.append(card);
  return card;
 });
 // Project two hinged leaves into the same oblique view as the carton.
 // Both free edges meet on the center seam at zero rotation.
 const leaves=['rear','front'].map(side=>({
   face:root.querySelector('.'+side+'-lid'),edge:root.querySelector('.'+side+'-edge')
 }));
 const clamp=x=>Math.min(1,Math.max(0,x));
 const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
 const fan=[[63,92,-9],[187,70,-4],[313,70,4],[437,92,9]];
 let progress=0,animation=0,lastTime=0;
 function draw(p){
  const angle=ease(p/.39)*3.46;
  const c=Math.cos(angle), lift=64*Math.sin(angle);
  const ax=202-51*c, ay=151+28.5*c-lift;
  const bx=ax+205, by=ay+54;
  // Limit the front fold so it clears the printed logo.
  const frontAngle=ease(p/.39)*2.91;
  const dx=100+51*Math.cos(frontAngle), dy=208-28.5*Math.cos(frontAngle)-64*Math.sin(frontAngle);
  const ex=dx+205, ey=dy+54;
  const edgeOn=Math.atan((28.5+51*54/205)/64);
  const rear='M'+ax+' '+ay+'L'+bx+' '+by;
  const front='M'+dx+' '+dy+'L'+ex+' '+ey;
  leaves[0].face.setAttribute('d',rear+'L407 205 202 151Z');
  leaves[1].face.setAttribute('d',front+'L305 262 100 208Z');
  leaves[0].edge.setAttribute('d',rear);
  leaves[1].edge.setAttribute('d',front);
  leaves[0].face.setAttribute('fill',angle>edgeOn?'#90bffc':'url(#paperLid)');
  leaves[1].face.setAttribute('fill',frontAngle>Math.PI-edgeOn?'#c7e1ff':'url(#paperLid)');
  // Stagger vertical motion, but keep sideways travel closer in sync for clearance.
  cards.forEach((card,i)=>{
    const [targetX,targetY,turn]=fan[i];
    const lane=163+i*58;
    const local=p-i*.09;
    const rise=ease((local-.19)/.46);
    const spread=ease((p-.51-i*.025)/.415);
    const arc=ease((local-.39)/.34);
    const x=lane+(targetX-lane)*spread;
    const y=300+(targetY-300)*rise-14*Math.sin(Math.PI*arc);
    card.style.opacity=String(ease((local-.2)/.14));
    // 100 x 122.5 in the 500 x 480 illustration. Hover scales around each file.
    card.style.left=(x-50)/5+'%';
    card.style.top=(y-61.25)/4.8+'%';
    card.style.transform='rotate('+turn*spread+'deg) scale('+(.52+.49*spread)+')';
  });
 }
 function tick(now){
  const goal=opened?1:0;
  const step=(now-lastTime)/950;
  lastTime=now;
  progress=reduce.matches?goal:clamp(progress+(opened?step:-step));
  draw(progress);
  animation=progress===goal?0:requestAnimationFrame(tick);
  contents.inert=!opened||progress<1;
 }
 function animateBox(){
  if(animation)return;
  if(reduce.matches||progress===Number(opened)){
    progress=Number(opened);draw(progress);contents.inert=!opened;return;
  }
  lastTime=performance.now();
  animation=requestAnimationFrame(tick);
 }
 function render(){
  root.classList.toggle('unpacked',opened);
  const label=opened?wording('点击收起安装包','Close package'):wording('点击打开安装包','Open package');
  toggle.setAttribute('aria-label',label);
  toggle.setAttribute('aria-expanded',opened);
  contents.inert=!opened||progress<1;
  animateBox();
  cards.forEach((el,i)=>el.setAttribute('aria-pressed',i===chosen));
 }
 function hold(){manual=true;clearTimeout(timer)}
 function change(){hold();opened=!opened;chosen=-1;render()}
 toggle.onclick=change;
 root.onkeydown=e=>{if(e.key==='Escape'&&opened){change();toggle.focus({preventScroll:true})}};
 function cycle(){
  clearTimeout(timer);
  if(!visible||document.hidden||manual||reduce.matches||root.contains(document.activeElement))return;
  timer=setTimeout(()=>{
   if(!root.matches(':hover')||!opened){opened=!opened;render()}
   cycle();
  },opened?6800:3700);
 }
 root.addEventListener('focusin',()=>clearTimeout(timer));
 root.addEventListener('focusout',()=>queueMicrotask(cycle));
 root.addEventListener('pointermove',e=>{
  if(reduce.matches||e.pointerType!=='mouse')return;
  const rect=root.getBoundingClientRect();
  art.style.transform='perspective(850px) rotateY('+((e.clientX-rect.left)/rect.width-.5)*14+'deg) rotateX('+(0.5-(e.clientY-rect.top)/rect.height)*9+'deg)';
 });
 root.onpointerleave=()=>art.style.transform='';
 new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting;
  root.classList.toggle('in-view',visible);
  cycle();
 },{threshold:.2}).observe(root);
 new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 document.addEventListener('visibilitychange',cycle);
 reduce.addEventListener('change',cycle);
 render();
})();
