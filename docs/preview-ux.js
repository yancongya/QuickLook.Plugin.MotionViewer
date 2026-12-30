(() => {
  function paint(input) {
    const min=Number(input.min||0),max=Number(input.max||100);
    input.style.setProperty('--played',100*(input.valueAsNumber-min)/(max-min||1)+'%');
  }
  function update(){document.querySelectorAll('input[type=range]').forEach(paint)}
  document.addEventListener('input',e=>{if(e.target.matches('input[type=range]'))paint(e.target)},true);
  document.addEventListener('timeupdate',()=>queueMicrotask(update),true);
  window.addEventListener('load',update);
  update();
})();

