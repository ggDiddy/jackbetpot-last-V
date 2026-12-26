(()=>{
 const report=document.getElementById('day92');
 const updated=Date.parse(report.dataset.updated);
 const warning=document.getElementById('age92');
 const localDay=t=>Math.floor((t+10800000)/86400000);
 function age(){
   const now=Date.now();
   const old=localDay(now)!==localDay(updated);
   warning.hidden=!old && now-updated<=8*3600000;
   warning.textContent=old?'Showing an earlier Nairobi date. The new match list is awaiting an update.':'This update is over eight hours old. Check the latest fixture status before using it.';
 }
 age();setInterval(age,60000);
 const cards=[...report.querySelectorAll('.card92')];
 if(!cards.length)return;
 const controls=report.querySelector('.switch');
 const buttons=controls.querySelectorAll('button');
 const empty=document.getElementById('none92');
 controls.hidden=false;
 for(const b of buttons)b.onclick=()=>{
   for(const other of buttons)other.setAttribute('aria-pressed',String(other===b));
   const key=b.dataset.filter;
   for(const c of cards)c.hidden=key!=='all' && c.dataset.pick!==key;
   empty.hidden=cards.some(c=>!c.hidden);
   empty.textContent=key==='1'?'No picks were saved for this date at the last update.':'All listed matches have a saved pick.';
 };
})();
