(() => {
  const script = document.currentScript;
  const root = document.createElement('section');
  root.id = 'football-board';
  script.before(root);
  const el = (parent, tag, content, cls) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    n.textContent = content;
    parent.append(n);
    return n;
  };
  const sheet = el(root,'link','');
  sheet.rel = 'stylesheet';
  sheet.href = new URL('board.css',script.src || document.baseURI);
  el(root,'small','FOOTBALL   /   1X2','fb-tag');
  el(root,'h2','Fixtures & results');
  const status = el(root,'p','Loading match data…');
  const controls = el(root,'div','','fb-controls');
  const list = el(root,'div','');
  list.setAttribute('aria-live','polite');
  const info = el(root,'details','');
  el(info,'summary','How the form pick works');
  el(info,'p','We count the last five completed games in the same league this season. A win earns 3 points, a draw 1 and a loss 0. A gap of 5 or more gives a lean towards the stronger team. 1 means home, 2 means away. This rule does not predict draws.');
  el(info,'p','We save the first qualifying pick 30 minutes to 36 hours before a confirmed kick-off. A change of kick-off resets the pick. Injuries, line-ups, home advantage and odds are not considered. This is an unvalidated form comparison, not a probability or a guarantee. Adults only. Gambling involves risk.');
  el(root,'a','Data provided by football-data.org').href='https://www.football-data.org/';
  const repo = script.dataset.repo;
  const branch = script.dataset.branch || 'main';
  const url = repo ? 'https://raw.githubusercontent.com/'+repo+'/'+branch+'/football/feed.json' : new URL('feed.json',script.src || document.baseURI);
  const fmt = new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Nairobi',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const date = t => fmt.format(new Date(t));
  let tab=0, league='', data;
  function show(){
    const now=Date.now();
    const stale=now-Date.parse(data.updated)>8*3600000;
    status.textContent='Updated '+date(data.updated)+' EAT · Nairobi time · Delayed scores.'+(stale?' Feed overdue. New picks are hidden.':'');
    const upcoming=m=>Date.parse(m.start)>now && ['TIMED','SCHEDULED'].includes(m.status);
    const match=m=>tab===0?upcoming(m):tab===1?upcoming(m)&&m.tip&&!stale:!!m.score;
    const rows=data.matches.filter(m=>match(m)&&(!league||league===m.league));
    if(tab===2) rows.reverse();
    list.replaceChildren();
    controls.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(tab===i)));
    if(!rows.length)el(list,'p',['No upcoming fixtures in this selection.','No qualifying picks right now.','No final scores in this selection.'][tab]);
    for(const m of rows){
      const card=el(list,'article','');
      el(card,'small',m.league+' · '+(m.status==='SCHEDULED'?date(m.start).split(',')[0]+' · Time TBC':date(m.start)+' EAT'));
      const line=el(card,'div','','fb-line');
      el(line,'strong',m.teams[0]);el(line,'b',m.score?m.score.join(' – '):'v');el(line,'strong',m.teams[1]);
      if(m.tip && (!stale||m.score)){
        const t=m.tip;
        const actual=m.score?(m.score[0]===m.score[1]?'X':m.score[0]>m.score[1]?'1':'2'):null;
        el(card,'p','Form pick '+t.pick+' · '+m.teams[Number(t.pick)-1]+(actual?(actual===t.pick?' · Correct':' · Missed'):'') ,'fb-tip');
        el(card,'small','Last five · '+t.points.join(' vs ')+' points out of 15 · Saved '+date(t.at)+' EAT');
      }else if(!m.score) el(card,'small','No published pick');
    }
  }
  async function load(){
    try{
      const res=await fetch(url,{cache:'no-store',credentials:'omit'});
      if(!res.ok)throw Error();
      const f=await res.json();
      if(!Array.isArray(f.matches)||!Number.isFinite(Date.parse(f.updated)))throw Error();
      data=f;
      controls.replaceChildren();
      ['Fixtures','Picks','Results'].forEach((name,i)=>{const b=el(controls,'button',name);b.type='button';b.onclick=()=>{tab=i;show()};});
      const filter=el(controls,'select','');
      filter.setAttribute('aria-label','League');
      filter.add(new Option('All leagues',''));
      for(const name of new Set(data.matches.map(m=>m.league))) filter.add(new Option(name,name));
      filter.value=league; if(filter.selectedIndex<0){league='';filter.value=''}
      filter.onchange=()=>{league=filter.value;show()};
      show();
    }catch{controls.replaceChildren();list.replaceChildren();data=null;status.textContent='Fixtures are temporarily unavailable. Please check back later.'}
  }
  load();
  setInterval(load,900000);
  setInterval(()=>{if(data)show()},60000);
})();
