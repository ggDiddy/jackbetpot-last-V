(() => {
  const box=document.getElementById('jackpot-builder');
  if(!box)return;
  const ui=k=>document.getElementById('jb4-'+k), make=(tag,text='',cls='')=>{
    const n=document.createElement(tag);n.textContent=text;n.className=cls;return n;
  };
  const KEY='jackbetpot.card.v1', blank=()=>({label:'',pick:''});
  const filled=r=>r.label||r.pick||r.id;
  const name=m=>m.teams.join(' v ');
  const validTeams=a=>Array.isArray(a)&&a.length===2&&a.every(s=>typeof s==='string'&&s.trim());
  const validScore=a=>Array.isArray(a)&&a.length===2&&a.every(x=>Number.isSafeInteger(x)&&x>=0);
  const sizes=[13,15,17], picks=['1','X','2'];
  let rows=Array.from({length:13},blank), feed=new Map(), stamp=0, busy=false;
  const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\b(a?fc|cf|sc)\b/g,' ').replace(/&/g,' and ').replace(/[^a-z0-9]/g,'');
  const aliases={manutd:'manchesterunited',manunited:'manchesterunited',mancity:'manchestercity',spurs:'tottenhamhotspur',wolves:'wolverhamptonwanderers',psg:'parissaintgermain',newcastle:'newcastleunited',ipswich:'ipswichtown',coventry:'coventrycity',nottingham:'nottinghamforest'};
  const team=s=>{const t=norm(s);return Object.hasOwn(aliases,t)?aliases[t]:t;};
  function pair(s){
    const a=s.split(/\s+(?:v(?:s)?\.?|[-–—])\s+|\t+/i);
    return a.length===2?a.map(team):[];
  }
  function bind(m,label=''){
    return {id:m.id,teams:m.teams,start:m.start,league:m.league,label:label||name(m),pick:''};
  }
  const lookup=r=>{
    const m=feed.get(r.id);
    return m&&m.start===r.start&&m.league===r.league&&m.teams.every((s,i)=>s===r.teams[i])?m:null;
  };
  function time(dt){
    const z=ui('zone').value;
    return new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(Date.parse(dt)+Number(z)*3600000)+' '+({3:'EAT',1:'WAT',0:'UTC'})[z];
  }
  function restore(){
    try{
      const data=JSON.parse(localStorage.getItem(KEY));
      if(!data)return;
      if(!Array.isArray(data.rows)||!sizes.includes(data.rows.length)||!data.rows.every(r=>typeof r?.label==='string'&&['',...picks].includes(r.pick)&&(!r.id||(Number.isSafeInteger(r.id)&&validTeams(r.teams)&&Number.isFinite(Date.parse(r.start))))))throw Error();
      rows=data.rows;
      if(['0','1','3'].includes(data.zone))ui('zone').value=data.zone;
      ui('size').value=rows.length;
      ui('entry').open=!rows.some(filled);
    }catch{ui('store').textContent='Saved card unavailable. Your browser may block storage.';}
  }
  function save(){
    try{localStorage.setItem(KEY,JSON.stringify({rows,zone:ui('zone').value}));}
    catch{ui('store').textContent='Storage blocked. Changes will be lost on reload.';}
  }
  function reconcile(){
    const used=new Set(rows.map(r=>r.id).filter(Boolean));
    for(const [i,r] of rows.entries()){
      if(!r.id&&r.label&&!r.manual){
        const [a,b]=pair(r.label);
        const matches=[...feed.values()].filter(m=>a&&b&&team(m.teams[0])===a&&team(m.teams[1])===b);
        if(matches.length===1&&!used.has(matches[0].id)){
          rows[i]=bind(matches[0],r.label);rows[i].pick=r.pick;used.add(rows[i].id);
        }
      }
      const current=rows[i],m=lookup(current);
      if(!m&&feed.has(current.id))delete current.score;
      if(m){
        if(m.status==='FINISHED'&&validScore(m.score)&&Date.parse(m.start)<stamp)current.score=m.score;
        else delete current.score;
      }
    }
  }
  const scoreOf=r=>validScore(r.score)&&(!feed.has(r.id)||lookup(r))?r.score:null;
  const outcome=s=>s[0]===s[1]?'X':s[0]>s[1]?'1':'2';
  function summary(){
    const checked=rows.filter(r=>r.pick&&scoreOf(r));
    const hits=checked.filter(r=>outcome(r.score)===r.pick).length;
    ui('count').textContent=rows.filter(r=>lookup(r)).length+'/'+rows.length+' linked · '+rows.filter(r=>r.pick).length+(rows.filter(r=>r.pick).length===1?' pick · ':' picks · ')+hits+' correct · '+(checked.length-hits)+' missed · '+rows.filter(r=>r.pick&&!scoreOf(r)).length+' unresolved';
  }
  function render(){
    summary();
    const area=ui('rows');area.replaceChildren();
    rows.forEach((r,i)=>{
      const m=lookup(r),n=i+1,row=make('div','','jb4-row'),s=scoreOf(r);
      const title=make('strong',n+'. '+(r.id?name(r):r.label||'Choose a fixture'));
      if(m&&window.jp6Pair)window.jp6Pair(title,m.teams,m.crests,n+'. ');
      row.append(title);
      if(r.id)row.append(make('p',r.league+' · '+time(r.start)));
      if(!m&&r.id)row.append(make('p',feed.has(r.id)?'Fixture changed. Check the date and teams before linking again.':'Outside available data. Check manually.'));
      if(!m&&!r.id&&r.label)row.append(make('p','No unique match. Check team order, duplicate rows and data coverage.'));
      if(m){
        const a=document.querySelector('.pf-match[data-match="'+m.id+'"]');
        const fresh=Date.now()-Date.parse(document.getElementById('pf').dataset.updated)<=28800000;
        const values=a&&a.dataset.start&&Date.parse(a.dataset.start)===Date.parse(m.start)&&fresh&&m.status==='TIMED'&&Date.now()<Date.parse(m.start)?[...a.querySelectorAll('.pf-cell b')].map(e=>e.textContent):[];
        if(values?.length===3)row.append(make('p','P1 · '+values.map((v,j)=>picks[j]+'  '+v).join('   /   '),'jb4-model'));
        else if(!s)row.append(make('p','No current P1 forecast · '+m.status.replaceAll('_',' ')));
        if(m.stats?.length===2&&m.stats.every(x=>x?.form&&/^[WDL]+$/.test(x.form)))row.append(make('p','Recent form · Home '+m.stats[0].form+' / Away '+m.stats[1].form));
      }
      const choose=make('details'),sel=make('select');
      choose.append(make('summary',r.id?'Change fixture':'Select from fixture list'));
      sel.setAttribute('aria-label','Fixture '+n);
      sel.add(new Option('Unlinked',''));
      for(const game of feed.values()){
        const opt=new Option(time(game.start)+' · '+name(game),game.id);
        opt.disabled=rows.some((o,j)=>j!==i&&o.id===game.id);
        sel.add(opt);
      }
      if(m)sel.value=m.id;
      sel.onchange=()=>{
        const next=feed.get(Number(sel.value));
        if(next&&rows.some((o,j)=>j!==i&&o.id===next.id)){sel.value=m?.id||'';return;}
        if(r.pick&&!confirm('Changing the fixture clears the pick on row '+n+'. Continue?')){sel.value=m?.id||'';return;}
        rows[i]=next?bind(next):{...blank(),label:r.label,manual:true};reconcile();save();render();
      };
      choose.append(sel);
      if(r.id&&!m){
        const unlink=make('button','Unlink this fixture');
        unlink.onclick=()=>{if(confirm('Clear row '+n+'?')){rows[i]=blank();save();render();}};
        choose.append(unlink);
      }
      row.append(choose);
      const group=make('div','','jb4-picks'),status=make('p');
      function update(){
        [...group.children].forEach(b=>b.setAttribute('aria-pressed',String(r.pick===b.textContent)));
        status.className='';
        if(!s){status.textContent=r.pick?'Your pick: '+r.pick+' · Result unresolved':'';return;}
        const correct=r.pick===outcome(s);
        if(r.pick)status.className=correct?'jb4-hit':'jb4-miss';
        status.textContent=(m?'FT ':'Saved FT ')+s.join('–')+' · '+outcome(s)+(r.pick?(correct?' · Correct':' · Missed'):'');
      }
      if(filled(r)){
        for(const p of picks){
          const b=make('button',p);b.setAttribute('aria-label','Row '+n+' pick '+p);
          b.onclick=()=>{r.pick=r.pick===p?'':p;update();summary();save();};
          group.append(b);
        }
        row.append(group,status);update();
      }
      area.append(row);
    });
  }
  function importText(){
    const lines=ui('input').value.replace(/\r/g,'').split('\n');
    const next=Array.from({length:rows.length},blank),used=new Set();
    let pos=0;
    for(const raw of lines){
      if(!raw.trim())continue;
      const line=raw.trim(),num=line.match(/^(\d{1,3})[.)\-:]\s*(.*)$/);
      const i=num?Number(num[1])-1:pos;
      if(i<0||i>=next.length||used.has(i))throw Error('Check card size and repeated or out-of-range numbers. Your card has not changed.');
      used.add(i);pos=i+1;
      const label=(num?num[2]:line).trim();
      if(label.length>150)throw Error('Use one short fixture per line.');
      if(label&&label!=='-')next[i].label=label;
    }
    if(!next.some(filled))throw Error('Paste at least one match first.');
    if(rows.some(filled)&&!confirm('Replace the saved card and its picks with this list?'))return;
    rows=next;reconcile();save();render();ui('entry').open=false;ui('count').scrollIntoView({block:'center'});
  }
  ui('import').onclick=()=>{ui('error').textContent='';try{importText();}catch(e){ui('error').textContent=e.message;}};
  ui('example').onclick=()=>{
    if(ui('input').value&&!confirm('Replace the text in the paste box? Your saved card stays unchanged until you match it.'))return;
    const available=[...feed.values()].filter(m=>m.status==='TIMED'&&Date.parse(m.start)>Date.now());
    ui('input').value=available.slice(0,rows.length).map((m,i)=>(i+1)+'. '+name(m)).join('\n')||'1. Fulham vs Arsenal\n2. Ipswich Town vs Chelsea';
  };
  ui('size').onchange=()=>{
    const size=Number(ui('size').value);
    if(rows.slice(size).some(filled)&&!confirm('Discard all entries after row '+size+'?')){ui('size').value=rows.length;return;}
    rows=Array.from({length:size},(_,i)=>rows[i]||blank());save();render();
  };
  ui('zone').onchange=()=>{save();render();};
  ui('clear').onclick=()=>{
    if(!confirm('Clear the saved card, picks and pasted text?'))return;
    rows=rows.map(blank);ui('input').value='';ui('entry').open=true;ui('error').textContent='';
    try{localStorage.removeItem(KEY);}catch{}
    render();
  };
  async function load(){
    if(busy)return;
    busy=true;ui('refresh').disabled=true;
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
    try{
      const res=await fetch('/football/feed.json',{cache:'no-store',signal:controller.signal});
      if(!res.ok)throw Error();
      const f=await res.json(),t=Date.parse(f.updated);
      if(!Number.isFinite(t)||t<stamp||!Array.isArray(f.matches))throw Error();
      const map=new Map();
      for(const m of [...(f.history||[]),...f.matches]){
        if(Number.isSafeInteger(m?.id)&&validTeams(m.teams)&&typeof m.status==='string'&&typeof m.league==='string'&&Number.isFinite(Date.parse(m.start)))map.set(m.id,m);
      }
      if(!map.size)throw Error();
      feed=new Map([...map].sort((a,b)=>Date.parse(a[1].start)-Date.parse(b[1].start)));stamp=t;
      ui('feed').textContent='Feed: '+new Date(stamp).toISOString().slice(0,16).replace('T',' ')+' UTC'+(Date.now()-stamp>28800000?' · Older data, check dates.':'');
      reconcile();if(rows.some(filled))save();render();
    }catch{ui('feed').textContent='Refresh unavailable. Only previously loaded data may be shown.';}
    finally{clearTimeout(timer);busy=false;ui('refresh').disabled=false;}
  }
  ui('refresh').onclick=load;
  restore();ui('ui').hidden=false;
  let started=false;
  box.ontoggle=()=>{if(box.open&&!started){started=true;render();load();}};
  if(location.hash==='#jackpot-builder')box.open=true;
  window.addEventListener('hashchange',()=>{if(location.hash==='#jackpot-builder')box.open=true;});
  setInterval(()=>{if(box.open&&!document.hidden)load();},300000);
})();
