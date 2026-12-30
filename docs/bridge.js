// Browser transport for the unmodified QuickLook player scripts.
(() => {
  const query = new URLSearchParams(location.search);
  const kind = query.get('kind');
  window.__lang = query.get('lang') === 'en' ? 'en' : 'zh';
  const zh = window.__lang === 'zh';
  const events = new EventTarget();
  const emit = (action, value) => parent.postMessage({demo:true,action,value},location.origin);
  const deliver = data => events.dispatchEvent(new MessageEvent('message',{data}));
  const absolute = path => new URL(path,location.href).href;
  const read = async path => {
    const response = await fetch(path);
    if (!response.ok) throw Error(path);
    return response;
  };
  async function open() {
    const msg = {type:'loadFile'};
    window.__translations=await (await read(kind+'.json')).json();
    window.applyI18n?.();
    if (kind === 'ge') {
      window.applyHost({lang:window.__lang,translations:window.__translations});
      msg.sceneUrl = absolute('../samples/flower/flower.json');
    } else if (kind === 'alpha') {
      const v = await (await read('../samples/video.json')).json();
      const rect = values => values.map((x,i)=>x/(i%2?v.videoH:v.videoW));
      const video = await (await read('../samples/vap_demo.mp4')).blob();
      Object.assign(msg,{rawWidth:v.videoW,rawHeight:v.videoH,fileSize:video.size,
        videoUrl:URL.createObjectURL(video),vapc:{rgb:rect(v.rgbFrame),alpha:rect(v.aFrame),outW:v.w,outH:v.h}});
    } else {
      const blob = await (await read('../samples/'+(kind==='pag'?'PAG_LOGO.pag':'rose.svga'))).blob();
      const url = await new Promise((resolve,reject)=>{
        const reader = new FileReader();
        reader.onload=()=>resolve(reader.result);
        reader.onerror=reject;
        reader.readAsDataURL(blob);
      });
      Object.assign(msg,{fileSize:blob.size,base64:url.split(',')[1],
        libpagSrc:absolute('libpag.min.js'),wasmSrc:absolute('libpag.wasm')});
    }
    window.postMessage(msg,location.origin);
  }
  window.addEventListener('message',e=>{
    if(e.origin!==location.origin || e.source!==window) {
      e.stopImmediatePropagation();
      if(e.origin===location.origin && e.source===parent && e.data?.demoFormats)
        deliver({formats:e.data.demoFormats,zh});
    }
  },true);
  window.chrome ||= {};
  window.chrome.webview = {
    addEventListener:events.addEventListener.bind(events),
    postMessage(msg) {
      if(typeof msg==='string' && msg.startsWith('motion:')) return emit('menu',msg.slice(7));
      if(msg.type==='loaded' || msg.type==='error') emit(msg.type,msg.message);
      if(msg.type==='saveImage' || msg.type==='copyImage') {
        const data = msg.dataUrl || (msg.data?.startsWith('data:')?msg.data:'data:image/png;base64,'+msg.data);
        if(!data.startsWith('data:image/png')) return;
        if(msg.type==='saveImage'){
          const a=document.createElement('a');
          a.href=data; a.download='MotionViewer-'+kind+'.png'; a.click();
          emit('export',data);
        } else {
          fetch(data).then(r=>r.blob()).then(blob=>navigator.clipboard.write([new ClipboardItem({'image/png':blob})]))
            .catch(()=>MotionUI.toast(zh?'请使用保存按钮':'Use the save button'));
        }
      }
    }
  };
  addEventListener('DOMContentLoaded',()=>{
    const style=document.createElement('style');
    style.textContent='html,body{overscroll-behavior-y:contain}#structPanel,#perfOverlay,#optsMenu,#formatMenu{overscroll-behavior:contain}#controls,#topBar{opacity:1!important;visibility:visible!important;pointer-events:auto!important}body{background-color:#202124;color:white}#progressWrap{touch-action:none} @media(max-width:530px){#time{display:none!important}#controls{gap:1px!important;padding:0 4px!important}#controls .btn{min-width:24px!important;width:24px!important;padding:0!important}#structPanel{max-width:94vw}}';
    document.head.append(style);
    open().catch(e=>emit('error',String(e)));
  });
  document.addEventListener('click',e=>{
    const step={btnBg:'bg',btnStruct:'tree',btnMeta:'perf',btnMode:'tree',btnNextFrame:'seek',btnPrevFrame:'seek'}[e.target.closest('button')?.id];
    if(step && e.isTrusted) emit('step',step);
  },true);
  document.addEventListener('pointerdown',e=>{
    if(e.isTrusted && e.target.closest('#progressWrap')) emit('step','seek');
  },true);
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && document.getElementById('formatMenu')?.hidden) emit('close');
  });
})();
