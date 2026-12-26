(() => {
  const ui = name => document.getElementById('tf'+name);
  const select = ui('match'), filter = ui('filter'), refresh = ui('refresh');
  const buttons = [...ui('buttons').children];
  const format = new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Nairobi',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
  const date = value => format.format(new Date(value));
  const key = 'jbp.kenya.picks.1';
  const valid = m => Number.isSafeInteger(m?.id) && Array.isArray(m.teams) && m.teams.length===2 &&
    m.teams.every(t=>typeof t==='string' && t.trim()) && typeof m.league==='string' &&
    typeof m.start==='string' && Number.isFinite(Date.parse(m.start));
  let picks = [], matches = new Map(), updated = 0;
  try {
    const saved = JSON.parse(sessionStorage.getItem(key));
    if (Array.isArray(saved)) picks = saved.filter(m=>valid(m) && ['1','X','2'].includes(m.pick)).slice(0,17);
  } catch {}
  const name = m => m.teams.join(' v ');
  function preview(){
    const m = matches.get(Number(select.value));
    ui('teams').textContent = picks.length>=17 ? 'Remove a pick to add another.' : m ? name(m)+' · '+m.league : '';
    buttons.forEach(b=>b.disabled=!m || picks.length>=17);
  }
  function options(){
    const old = select.value, q = filter.value.trim().toLowerCase();
    select.replaceChildren();
    for (const m of matches.values()) {
      if (picks.some(p=>p.id===m.id) || !(name(m)+' '+m.league).toLowerCase().includes(q)) continue;
      select.add(new Option(date(m.start)+' · '+name(m)+(m.status==='FINISHED'?' · FT':''),m.id));
    }
    const empty = select.length===0;
    select.add(new Option(empty?'No fixtures available':'Choose a fixture',''),0);
    select.disabled=empty;
    select.value = [...select.options].some(o=>o.value===old)?old:'';
    preview();
  }
  function render(){
    let hit=0,miss=0;
    ui('list').replaceChildren();
    for(const p of picks){
      const m=matches.get(p.id);
      const same=m && m.teams.every((t,i)=>t===p.teams[i]) && m.league===p.league;
      const li=document.createElement('li'), info=document.createElement('div'), detail=document.createElement('small');
      const status=document.createElement('strong'), remove=document.createElement('button');
      detail.textContent=date(same?m.start:p.start)+' EAT · Pick '+p.pick;
      status.textContent=!updated?'Waiting for data':!same?'Unavailable · check manually':'Pending';
      if(same && m.status==='FINISHED' && Array.isArray(m.score) && m.score.length===2 &&
          m.score.every(x=>Number.isSafeInteger(x) && x>=0)){
        const [h,a]=m.score, result=h===a?'X':h>a?'1':'2', correct=p.pick===result;
        if(correct) hit++; else miss++;
        status.className=correct?'yes':'no';
        status.textContent=(correct?'✓ Matched':'× Missed')+' · '+h+'–'+a+' ('+result+')';
      }
      info.append(name(p),document.createElement('br'),detail,status);
      remove.textContent='Remove';
      remove.setAttribute('aria-label','Remove '+name(p));
      remove.onclick=()=>{picks=picks.filter(x=>x.id!==p.id);save();};
      li.append(info,remove);
      ui('list').append(li);
    }
    ui('count').textContent=picks.length?hit+' matched · '+miss+' missed · '+(picks.length-hit-miss)+' unresolved':'';
    options();
  }
  function save(){
    try {sessionStorage.setItem(key,JSON.stringify(picks));} catch {ui('note').textContent='Storage unavailable. Picks will clear on reload. Scores may be delayed.';}
    render();
  }
  for(const b of buttons) b.onclick=()=>{
    const m=matches.get(Number(select.value));
    if(!m || picks.length>=17 || picks.some(p=>p.id===m.id))return;
    const {id,teams,league,start}=m;
    picks.push({id,teams,league,start,pick:b.dataset.pick});
    save();
  };
  async function load(){
    if(refresh.disabled)return;
    refresh.disabled=true;
    const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),12000);
    try {
      const r=await fetch('/football/feed.json',{cache:'no-store',signal:controller.signal});
      if(!r.ok)throw Error();
      const data=await r.json(), stamp=Date.parse(data.updated);
      if(!Number.isFinite(stamp)||stamp<updated)throw Error();
      const rows=data.matches.filter(valid).sort((a,b)=>Date.parse(a.start)-Date.parse(b.start));
      const next=new Map(rows.map(m=>[m.id,m]));
      if(!rows.length || next.size!==rows.length)throw Error();
      matches=next;updated=stamp;
      ui('stamp').textContent=(Date.now()-stamp>86400000?'Older data · ':'Updated ')+date(stamp)+' EAT';
      render();
    }catch{
      ui('stamp').textContent=updated?'Refresh failed · showing '+date(updated)+' EAT':'Data unavailable. Retry or use the manual checker.';
    }finally{clearTimeout(timer);refresh.disabled=false;}
  }
  filter.oninput=options;
  select.onchange=preview;
  refresh.onclick=load;
  document.getElementById('tracker').hidden=false;
  render();load();
  setInterval(()=>{if(!document.hidden)load();},300000);
})();
