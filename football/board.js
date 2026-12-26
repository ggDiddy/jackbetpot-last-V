(() => {
  const script = document.currentScript;
  const root = document.createElement('section');
  root.id = 'football-board';
  const snapshot=document.getElementById('snapshot91');
  let firstLoad=true;
  if(snapshot){
    root.hidden=true;
    snapshot.before(root);
  }else script.before(root);
  function add(parent,tag,text='',cls=''){
    const node=document.createElement(tag);
    node.className=cls;
    node.textContent=text;
    parent.append(node);
    return node;
  }
  const css=add(document.head,'link');
  css.rel='stylesheet';
  css.href=new URL('board.css?v=6',script.src);
  const repo=script.dataset.repo;
  const url=repo ? 'https://raw.githubusercontent.com/'+repo+'/'+(script.dataset.branch||'main')+'/football/feed.json' : new URL('feed.json',script.src);
  const fmt=new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Nairobi',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const date=t=>fmt.format(new Date(t));
  const day=86400000;
  const localDay=t=>Math.floor((t+10800000)/day);
  const outcome=m=>m.score[0]===m.score[1]?'X':m.score[0]>m.score[1]?'1':'2';
  const hit=m=>m.tip.pick===outcome(m);
  let tab=0, period=0, league='', data, limit=6;
  add(root,'small','MATCH CENTRE   /   EAT','fb-tag');
  add(root,'h2','Fixtures & results');
  const status=add(root,'p','Loading fixtures…');
  const controls=add(root,'div','','fb-controls');
  const tabs=add(controls,'div','','fb-tabs');
  const filters=add(controls,'div','','fb-dates');
  const select=add(controls,'select');
  select.setAttribute('aria-label','Competition');
  select.onchange=()=>{league=select.value;reset()};
  function buttons(parent,labels,choose){
    labels.forEach((text,i)=>{
      const b=add(parent,'button',text);
      b.type='button';
      b.onclick=()=>{choose(i);reset()};
    });
  }
  buttons(tabs,['Fixtures','Picks','Results','History'],i=>{tab=i;period=0});
  buttons(filters,['All','Today','Tomorrow','Weekend'],i=>period=i);
  const note=add(root,'p','','fb-note');
  note.setAttribute('aria-live','polite');
  const list=add(root,'div');
  const more=add(root,'button','','fb-more');
  more.type='button';
  more.onclick=()=>{
    if(more.dataset.end==='yes'){reset();root.scrollIntoView()}
    else {limit+=6;show()}
  };
  const details=add(root,'details');
  add(details,'summary','Form, picks & accuracy');
  add(details,'p','W = win, D = draw, L = loss. Read from oldest to newest. GF and GA are goals scored and conceded in up to five prior games in this competition and season.');
  add(details,'p','A win earns 3 points and a draw earns 1. Both teams need five games. A lead of at least five points gives a home (1) or away (2) pick. The first qualifying pick is saved between 36 hours and 30 minutes before kick-off. A rescheduled match resets the pick.');
  add(details,'p','History counts settled picks from the past 90 days. A draw counts as a miss. Extra time and penalties are excluded. Results without a confirmed regulation score are excluded. Accuracy is not profitability. This simple rule ignores injuries, venue and odds. No win is guaranteed. Adults only.');
  add(root,'a','Data provided by football-data.org').href='https://www.football-data.org/';
  function reset(){limit=6;show()}
  function team(parent,m,i){
    const row=add(parent,'div','','fb-team');
    const crest=add(row,'span',m.teams[i].slice(0,2).toUpperCase(),'fb-crest');
    crest.setAttribute('aria-hidden','true');
    const src=m.crests?.[i];
    if(/^https:\/\/crests\.football-data\.org\/[\w./-]+$/i.test(src||'')){
      const img=new Image();
      img.alt=''; img.loading='lazy'; img.referrerPolicy='no-referrer';
      img.onerror=()=>img.remove();
      img.src=src;crest.append(img);
    }
    const group=add(row,'div');
    add(group,'strong',m.teams[i]);
    const s=m.stats?.[i];
    if(s?.form){
      const form=add(group,'div','','fb-form');
      for(const ch of s.form)add(form,'span',ch,'fb-'+ch);
      add(form,'small',s.points+' pts · GF '+s.gf+' · GA '+s.ga);
    }
    if(m.score)add(row,'b',String(m.score[i]));
  }
  function card(m,stale){
    const box=add(list,'article');box.dataset.matchId=String(m.id);
    const meta=add(box,'div','','fb-meta');
    add(meta,'strong',m.league);
    add(meta,'span',m.status==='SCHEDULED'?date(m.start).split(',')[0]+' · Time TBC':date(m.start)+' EAT');
    team(box,m,0);team(box,m,1);
    if(m.stats?.length===2 && m.stats.every(s=>Number.isInteger(s.n))){
      const panel=add(box,'details','','fb-extra');
      add(panel,'summary','Goals, BTTS & head-to-head');
      const table=add(panel,'table');
      const head=add(add(table,'thead'),'tr');
      for(const name of ['Last games','Over 2.5','Under 2.5','BTTS'])add(head,'th',name).scope='col';
      const body=add(table,'tbody');
      m.stats.forEach((s,i)=>{
        const tr=add(body,'tr');
        add(tr,'th',m.teams[i]).scope='row';
        for(const v of [s.over,s.n-s.over,s.btts])add(tr,'td',s.n?v+'/'+s.n:'—');
      });
      add(panel,'p','Up to five earlier games in this competition this season. Over 2.5 means at least three goals in total. BTTS means both teams scored.');
      add(panel,'strong','Earlier meetings this season');
      if(!m.h2h?.length)add(panel,'p','No earlier meeting recorded in this competition.');
      for(const game of m.h2h||[])add(panel,'p',date(game.start).split(',')[0]+' · '+game.teams[0]+' '+game.score.join('–')+' '+game.teams[1]);
    }
    if(m.tip && (m.score||!stale)){
      const result=m.score?(hit(m)?'Correct':'Missed'):'Form pick';
      add(box,'p',result+' · '+m.tip.pick+' · '+m.teams[Number(m.tip.pick)-1],'fb-pick '+(m.score?(hit(m)?'ok':'miss'):''));
      add(box,'small','Saved '+date(m.tip.at)+' EAT · '+m.tip.points.join(' vs ')+' pts');
    }
  }
  function show(){
    controls.hidden=more.hidden=!data;
    if(!data)return;
    const now=Date.now(),today=localDay(now),weekday=(today+4)%7;
    const sat=today+(weekday===0?-1:6-weekday);
    const stale=now-Date.parse(data.updated)>8*3600000;
    status.textContent='Updated '+date(data.updated)+' EAT · Scores delayed'+(stale?' · Feed overdue, upcoming picks hidden.':'');
    [tabs,filters].forEach((group,n)=>Array.from(group.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===(n?period:tab)))));
    filters.hidden=tab>=2;
    const source=tab===3?(data.history||data.matches):data.matches;
    const rows=source.filter(m=>{
      if(league&&league!==m.league)return false;
      const t=Date.parse(m.start),d=localDay(t);
      if(tab===3)return m.tip&&m.score&&Date.parse(m.tip.at)<t&&t>=now-90*day&&t<now;
      if(tab===2)return !!m.score;
      if(t<=now||!['TIMED','SCHEDULED'].includes(m.status))return false;
      if(tab===1&&(!m.tip||stale))return false;
      return [true,d===today,d===today+1,d===sat||d===sat+1][period];
    });
    if(tab>=2)rows.sort((a,b)=>Date.parse(b.start)-Date.parse(a.start));
    if(tab===3){
      const n=rows.filter(hit).length;
      note.textContent=rows.length?'Last 90 days · '+n+' correct / '+rows.length+' settled · '+(100*n/rows.length).toFixed(1)+'% accuracy':'No settled picks yet for this selection. Only picks saved before kick-off count.';
    }else{
      note.textContent=rows.length?rows.length+(rows.length===1?' match':' matches')+(tab===2?' · Last 7 days':' · Nairobi time'):
        ['No upcoming matches for this selection. Try All or another competition.',stale?'Waiting for fresh data.':'No qualifying picks here. Picks can appear from 36 hours before kick-off.','No final scores for this selection.'][tab];
    }
    const opened=new Set(Array.from(list.querySelectorAll('details[open]'),node=>node.parentElement.dataset.matchId));
    list.replaceChildren();
    rows.slice(0,limit).forEach(m=>card(m,stale));
    for(const node of list.querySelectorAll('details'))node.open=opened.has(node.parentElement.dataset.matchId);
    more.hidden=rows.length<=6;
    more.dataset.end=limit>=rows.length?'yes':'no';
    more.textContent=limit>=rows.length?'Show fewer matches':'Show more matches ('+limit+' of '+rows.length+')';
  }
  async function load(){
    try{
      const res=await fetch(url,{cache:'no-store',credentials:'omit'});
      if(!res.ok)throw Error();
      const f=await res.json();
      if(!Array.isArray(f.matches)||!Number.isFinite(Date.parse(f.updated)))throw Error();
      data=f;
      const names=new Set([...f.matches,...(f.history||[])].map(m=>m.league));
      select.replaceChildren(new Option('All competitions',''));
      for(const name of Array.from(names).sort())select.add(new Option(name,name));
      if(!names.has(league))league='';
      select.value=league;
      show();
      if(snapshot){
        if(firstLoad && !location.hash.includes('snapshot91'))snapshot.open=false;
        root.hidden=false;
        firstLoad=false;
      }
    }catch{
      if(snapshot){root.hidden=true;snapshot.open=true;firstLoad=true}
      data=null;list.replaceChildren();note.textContent='';show();
      status.textContent='Fixtures temporarily unavailable. Please check back later.';
    }
  }
  show();load();
  setInterval(load,900000);
  setInterval(()=>{if(data)show()},60000);
})();
