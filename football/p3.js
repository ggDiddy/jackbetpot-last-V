(() => {
  const box=document.getElementById('pf-method');
  if(!box)return;
  function show(hash){
    if(hash==='#pf-test'||hash==='#pf-method')box.open=true;
  }
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href^="#"]');
    if(a)show(a.hash);
  },true);
  window.addEventListener('hashchange',()=>show(location.hash));
  show(location.hash);
})();
