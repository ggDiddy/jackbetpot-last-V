(() => {
  const panel=document.getElementById('pf');
  if(!panel)return;
  const get=k=>document.getElementById('pf-'+k);
  const cards=[...panel.querySelectorAll('.pf-match')], tabs=[...panel.querySelectorAll('[data-day]')];
  const updated=Date.parse(panel.dataset.updated),hour=3600000;
  let day='all',expanded=false;
  for(const name of [...new Set(cards.map(c=>c.dataset.league))].sort())get('league').add(new Option(name,name));
  function display(){
    const zone=Number(get('zone').value),now=Date.now();
    const local=t=>Math.floor((t+zone*hour)/(24*hour));
    const stale=!Number.isFinite(updated)||now-updated>8*hour;
    const fmt=new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
    for(const node of panel.querySelectorAll('time')){
      node.textContent=fmt.format(Date.parse(node.dateTime)+zone*hour)+' '+({0:'UTC',1:'WAT',3:'EAT'})[zone];
    }
    let count=0;
    for(const card of cards){
      const t=Date.parse(card.dataset.start);
      const ok=!stale && t>now && (day==='all'||local(t)-local(now)===Number(day)) &&
        (!get('league').value||card.dataset.league===get('league').value);
      if(ok)count++;
      card.hidden=!ok||(!expanded&&count>3);
    }
    get('more').hidden=count<=3;
    get('more').textContent=expanded?'Show fewer':'Show all '+count+' forecasts';
    get('note').textContent=stale?'Forecast update overdue. Check the weekly schedule below.':
      count?(expanded?count:Math.min(count,3))+' of '+count+' upcoming forecasts · 1 home, X draw, 2 away':
      'No upcoming P1 forecasts for this selection. Check the weekly fixtures below.';
  }
  for(const tab of tabs)tab.onclick=()=>{
    day=tab.dataset.day;expanded=false;
    tabs.forEach(b=>b.setAttribute('aria-pressed',String(b===tab)));display();
  };
  get('zone').onchange=get('league').onchange=()=>{expanded=false;display();};
  get('more').onclick=()=>{expanded=!expanded;display();if(!expanded)panel.scrollIntoView({block:'start'});};
  display();panel.querySelector('.pf-controls').hidden=false;
  setInterval(display,30000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)display();});
})();

// P7 is optional. No offer code runs on pages without the forecast list.
if(document.getElementById('pf-cards')){
  import('./p7.js').then(m=>m.start()).catch(()=>{});
}
