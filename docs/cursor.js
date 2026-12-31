(() => {
 const root=document.documentElement;
 if(window.mvCursor || !matchMedia('(pointer:fine)').matches || matchMedia('(forced-colors:active)').matches)return;
 const pointer=document.createElement('div');
 pointer.className='mv-pointer';
 pointer.setAttribute('aria-hidden','true');
 pointer.innerHTML=`<span class="mv-halo"></span><svg viewBox="0 0 36 40" width="36" height="40">
  <defs><linearGradient id="mvTip" x1="0" x2=".72" y2="1"><stop stop-color="#54beff"/><stop offset=".57" stop-color="#086bf5"/><stop offset="1" stop-color="#003cc4"/></linearGradient></defs>
  <path d="M3 3 Q3 1 5 2 L31 20 Q33 22 30 23 L18 24 L11 35 Q9 37 8 34Z" fill="url(#mvTip)" stroke="white" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M6 6 18 23 10 32Z" fill="#003cbc" opacity=".32"/>
  <path d="M7 7 25 20 17 20Z" fill="#b3eaff" opacity=".78"/>
 </svg><span class="mv-cross"></span>`;
 document.body.append(pointer);
 let precise=false,off=false,active=false,state='default',x=0,y=0;
 const links='a[href],button,summary,label,[role="button"],[onclick],input[type=checkbox],input[type=range]';
 function refresh(el){
   if(!active||off){root.classList.remove('mv-cursor');return}
   state=precise?'cross':el?.closest(links)?'link':el?.closest('input,textarea,[contenteditable=true]')?'text':'default';
   pointer.dataset.state=state;
   root.classList.toggle('mv-cursor',state!=='text');
 }
 function move(e){
   if(e.pointerType==='touch')return;
   active=true;x=e.clientX;y=e.clientY;
   pointer.style.transform='translate3d('+x+'px,'+y+'px,0)';
   refresh(e.target);
 }
 function hide(){active=false;delete pointer.dataset.press;refresh()}
 document.addEventListener('pointermove',move,true);
 document.addEventListener('pointerdown',e=>{move(e);pointer.dataset.press='1'},true);
 window.addEventListener('pointerup',()=>delete pointer.dataset.press,true);
 document.documentElement.addEventListener('pointerleave',hide);
 window.addEventListener('blur',hide);
 document.addEventListener('dragstart',hide,true);
 document.addEventListener('scroll',()=>{if(active)refresh(document.elementFromPoint(x,y))},{passive:true,capture:true});
 window.mvCursor={
   suspend(){off=true;refresh()},
   resume(){off=false;refresh(document.elementFromPoint(x,y))},
   precise(on){precise=on;refresh(document.elementFromPoint(x,y))},
   state(){return state}
 };
})();
