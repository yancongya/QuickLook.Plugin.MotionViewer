// Match the stagger and easing of the PAG landing page. Pinned scenes use
// their own state transitions so the running iframe never leaves the stage.
(() => {
 if (!('IntersectionObserver' in window)) return;
 const onVisibility = entries => {
   for (const {target, isIntersecting, boundingClientRect} of entries) {
     target.dataset.reveal = isIntersecting || target.contains(document.activeElement)
       ? 'visible' : boundingClientRect.bottom < innerHeight / 2 ? 'above' : 'below';
   }
 };
 const observer = new IntersectionObserver(onVisibility,{rootMargin:'-72px 0px -7% 0px',threshold:0.04});
 const footerObserver = new IntersectionObserver(onVisibility,{rootMargin:'-72px 0px 0px 0px',threshold:0.04});
 for(const group of [
   '#more h2,#more .wrap>p,#rail',
   '#more details','#download>div,#download>.box',
   'article>h1,article>img,article>p,article>h2,article>pre,article>.cta',
   '.bottomGrid>div,.fine'
 ]){
   document.querySelectorAll(group).forEach((element,i)=>{
     element.style.setProperty('--offset',i%2?'18px':'-18px');
     element.style.setProperty('--delay',(i%4)*85+'ms');
     element.dataset.reveal='below';
     (element.closest('footer')?footerObserver:observer).observe(element);
   });
 }
 document.addEventListener('focusin',e=>{
   const block=e.target.closest('[data-reveal]');
   if(block)block.dataset.reveal='visible';
 });
})();
