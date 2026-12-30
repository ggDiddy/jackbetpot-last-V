(() => {
  const get = name => document.getElementById(name+'97');
  const controls=get('controls'), info=get('info'), anchor=get('anchor'), rest=get('rest'), retry=get('retry');
  const tabs=[...controls.querySelectorAll('button[data-window]')];
  const format=opts=>new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Lagos',...opts});
  const day=format({weekday:'short',day:'numeric',month:'short'}), clock=format({hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const minute=60000, hour=60*minute, dateKey=t=>Math.floor((t+hour)/(24*hour));
  const when=t=>day.format(t)+' · '+clock.format(t);
  const el=(tag,label)=>{const e=document.createElement(tag);e.textContent=label;return e;};
  let games=[],mode='all',updated=0;
  function show(){
    const now=Date.now(), first=dateKey(now);
    const list=games.filter(g=>g.t>now && dateKey(g.t)<first+7 &&
      (mode==='all'||(mode==='mid'?[2,3,4]:[0,6]).includes(g.weekday)));
    const previous=anchor.value;
    anchor.replaceChildren(new Option('Automatic · earliest start',''));
    list.forEach(g=>anchor.add(new Option(when(g.t)+' · '+g.name,g.key)));
    const pin=list.find(g=>g.key===previous);
    anchor.value=pin?.key||'';
    anchor.disabled=!list.length;
    const duration=Number(get('length').value)*minute;
    const chosen=pin?[pin]:[], skipped=[];
    for(const g of list){
      if(g===pin)continue;
      const conflict=chosen.find(c=>Math.abs(g.t-c.t)<duration);
      if(conflict) skipped.push([g,conflict]);
      else chosen.push(g);
    }
    chosen.sort((a,b)=>a.t-b.t);
    const starts=new Set(list.map(g=>g.t)).size;
    const minutes=chosen.length*duration/minute;
    info.textContent='Updated '+when(updated)+' WAT · '+day.format(now)+' – '+day.format((first+6)*24*hour)+
      (now-updated>8*hour?' · Data over 8 hours old. Confirm kick-offs.':' · Scheduled games only. Coverage may be partial.');
    get('count').textContent=list.length?
      list.length+' fixtures · '+starts+' distinct starts · '+chosen.length+' in plan · '+Math.floor(minutes/60)+'h '+minutes%60+'m viewing':
      'No upcoming fixtures in this window. Try another filter or check the weekly list.';
    function row(g,conflict){
      const item=el('div',''),time=el('time',clock.format(g.t)+'–'+clock.format(g.t+duration)+(dateKey(g.t+duration)>dateKey(g.t)?' +1d':''));
      time.dateTime=new Date(g.t).toISOString();
      time.append(el('small',day.format(g.t)));
      const title=el('div',g.name);
      title.append(el('small',g.league+(pin===g?' · Your choice':'')));
      if(conflict)title.append(el('small','Overlaps '+conflict.name+' at '+clock.format(conflict.t)+' WAT'));
      item.className='game97'+(pin===g?' chosen97':'');
      item.append(time,title);return item;
    }
    get('games').replaceChildren(...chosen.map(g=>row(g)));
    rest.hidden=!skipped.length;
    rest.querySelector('summary').textContent='Overlapping fixtures ('+skipped.length+')';
    rest.querySelector('div').replaceChildren(...skipped.map(pair=>row(...pair)));
  }
  for(const tab of tabs)tab.onclick=()=>{
    if(tab.dataset.window===mode)return;
    mode=tab.dataset.window;anchor.value='';rest.open=false;
    tabs.forEach(b=>b.setAttribute('aria-pressed',String(b===tab)));show();
  };
  get('length').onchange=anchor.onchange=show;
  async function load(){
    retry.hidden=true;
    const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),12000);
    try{
      const response=await fetch('/football/feed.json',{cache:'no-store',signal:abort.signal});
      if(!response.ok)throw Error();
      const data=await response.json(), stamp=Date.parse(data.updated);
      if(!Number.isFinite(stamp)||stamp<updated||!Array.isArray(data.matches))throw Error();
      const map=new Map();
      for(const m of data.matches){
        const t=Date.parse(m?.start);
        if(!Number.isFinite(t)||m.status!=='TIMED'||!Number.isSafeInteger(m.id)||!Array.isArray(m.teams)||m.teams.length!==2||
          !m.teams.every(s=>typeof s==='string'&&s.trim())||typeof m.league!=='string')continue;
        map.set(m.id,{key:String(m.id),t,name:m.teams.join(' v '),league:m.league,weekday:new Date(t+hour).getUTCDay()});
      }
      games=[...map.values()].sort((a,b)=>a.t-b.t);
      updated=stamp;controls.hidden=false;show();
    }catch{
      info.textContent='Could not refresh the schedule. '+(updated?'Last update: '+when(updated)+' WAT.':'Use the weekly list above.');
      retry.hidden=false;
    }finally{clearTimeout(timer);}
  }
  retry.onclick=load;load();
  setInterval(()=>{if(!document.hidden)load();},300000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&updated)show();});
})();
