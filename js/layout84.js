(() => {
  const box=document.querySelector('.jb84-head');
  const menu=box.querySelector('#jb84-menu');
  const button=box.querySelector('button');
  function close(){button.setAttribute('aria-expanded','false')}
  button.addEventListener('click',()=>button.setAttribute('aria-expanded',String(button.getAttribute('aria-expanded')!=='true')));
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && button.getAttribute('aria-expanded')==='true'){close();button.focus()}
  });
  document.addEventListener('click',e=>{if(!button.contains(e.target))close()});
  box.addEventListener('focusout',e=>{if(!box.contains(e.relatedTarget))close()});
  matchMedia('(max-width: 930px)').addEventListener('change',close);
  const path=location.pathname.replace(/(index)?\.html$/,'');
  const section=path.startsWith('/learn/')?'/betting-school':path.startsWith('/football/')?'/football/':path.startsWith('/reviews/')?'/casinos':path==='/galozzo'?'/sportsbooks':/^\/(kenya|sportpesa|betika)/.test(path)?'/predictions':path;
  box.querySelectorAll('nav a:not(#jb-return)').forEach(a=>{
    if(a.pathname===section)a.setAttribute('aria-current',path===section?'page':'location');
  });
  const back=box.querySelector('#jb-return');
  if(!back)return;
  const prev=document.referrer && new URL(document.referrer);
  if(!prev || prev.origin!==location.origin || prev.pathname===location.pathname)return;
  back.href=prev.href;
  back.addEventListener('click',e=>{
    if(e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)return;
    const api=window.navigation;
    const prior=api?.entries()[api.currentEntry.index-1]?.url;
    if(prior && new URL(prior).pathname===prev.pathname){
      e.preventDefault();history.back();
    }
  });
})();

// Reserve the exact space used by a visible fixed partner banner.
(() => {
  const ad=document.getElementById('bottomBanner');
  if(!ad || getComputedStyle(ad).position!=='fixed')return;
  const sync=()=>document.documentElement.style.setProperty('--jb84-ad',ad.classList.contains('hidden')?'0px':ad.offsetHeight+'px');
  sync();
  if(window.ResizeObserver)new ResizeObserver(sync).observe(ad);
  new MutationObserver(sync).observe(ad,{attributes:true,attributeFilter:['class','style']});
})();
