(() => {
 const by=id=>document.getElementById(id);
 const bar=document.querySelector('main .switch');
 const tabs=[...bar.querySelectorAll('button')];
 const list=by('operators');
 const input=list.querySelector('input');
 const cards=[...list.querySelectorAll('.op:not(.bcgame-frozen)')];
 const normal=s=>s.toLowerCase().replace(/\s/g,'');
 function filter(){
   const term=normal(input.value);
   let count=0;
   for(const card of cards){
     card.hidden=!normal(card.querySelector('.name').firstChild.textContent).includes(term);
     if(!card.hidden)count++;
   }
   list.querySelector('.tally').textContent=term?count+' / '+cards.length:String(count);
   by('no-match').hidden=count!==0;
 }
 list.querySelector('.lookup').hidden=false;
 input.addEventListener('input',filter);
 list.querySelector('#no-match button').onclick=()=>{input.value='';filter();input.focus()};
 filter();
 function show(panel){
   for(const tab of tabs){
     const el=by(tab.getAttribute('aria-controls'));
     el.hidden=el!==panel;
     tab.setAttribute('aria-pressed',String(!el.hidden));
   }
 }
 function navigate(id,scroll){
   const target=by(id);
   const panel=target?.closest('[data-view]')||list;
   show(panel);
   if(target?.matches('details')){
     if(target.hidden){input.value='';filter()}
     target.open=true;
   }
   if(scroll && target) (panel===target?bar:target).scrollIntoView({block:'start',behavior:'instant'});
 }
 function route(){navigate(location.hash.slice(1)||'operators',!!location.hash)}
 bar.hidden=false;
 tabs.forEach(tab=>tab.onclick=()=>{
   const id=tab.getAttribute('aria-controls');
   history.replaceState(null,'','#'+id);
   navigate(id,false);
 });
 document.querySelector('main').addEventListener('click',e=>{
   const a=e.target.closest('a[href]');
   if(!a||!a.hash||a.origin!==location.origin||a.pathname.replace(/\.html$/,'')!==location.pathname.replace(/\.html$/,'')||e.ctrlKey||e.shiftKey||e.altKey||e.metaKey||e.button)return;
   const dest=by(a.hash.slice(1));
   if(!dest?.closest('[data-view]'))return;
   e.preventDefault();e.stopPropagation();
   if(location.hash!==a.hash)history.pushState(null,'',a.hash);
   navigate(dest.id,true);
   const focus=dest.matches('[data-view]')?bar.querySelector('[aria-pressed=true]'):dest.querySelector('summary')||dest;
   if(focus===dest)focus.tabIndex=-1;
   focus.focus({preventScroll:true});
 },true);
 window.addEventListener('hashchange',route);
 window.addEventListener('pageshow',filter);
 route();
})();
