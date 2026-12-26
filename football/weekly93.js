(()=>{
 const root=document.getElementById('week93');
 const controls=document.getElementById('controls93');
 const dates=root.querySelectorAll('.day93');
 const buttons=controls.querySelectorAll('button');
 const note=document.getElementById('count93');
 const then=Date.parse(root.dataset.updated);
 const eat=t=>Math.floor((t+10800000)/86400000);
 function age(){
   const now=Date.now(),warning=document.getElementById('age92');
   const old=eat(now)!==eat(then);
   warning.hidden=!old&&now-then<=28800000;
   warning.textContent=old?'Showing the previous calendar. Check the dates above.':'This schedule is over eight hours old. Kick-off times and scores may have changed.';
 }
 age();setInterval(age,60000);
 function display(key){
   if(!Array.from(buttons).some(b=>b.dataset.key===key))key='all';
   let count=0;
   for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.key===key));
   for(const section of dates){
     let shown=0;
     for(const card of section.querySelectorAll('.week-card')){
       card.hidden=key==='picks'&&card.dataset.pick!=='1';
       if(!card.hidden)shown++;
     }
     section.hidden=!(key==='all'||key===section.dataset.day||(key==='weekend'&&section.dataset.weekend==='1')||(key==='picks'&&shown));
     if(!section.hidden)count+=shown;
     section.querySelector('h2 small').textContent=shown+(shown===1?' match':' matches');
   }
   note.textContent=key==='picks'&&!count?'No saved picks in this update. Check the 36-hour window below.':
     count+(count===1?' match':' matches')+' shown · Numbers below the dates are match counts.';
 }
 for(const b of buttons)b.onclick=()=>{
    display(b.dataset.key);
    history.replaceState(null,'',location.pathname+location.search+(b.dataset.key==='all'?'':'#'+b.dataset.key));
 };
 const restore=()=>display(location.hash.slice(1));
 restore();controls.hidden=false;
 window.addEventListener('hashchange',restore);
})();
