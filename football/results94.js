(()=>{
 const by=id=>document.getElementById(id);
 const root=by('report94'),end=Date.parse(root.dataset.updated),day=86400000;
 const select=root.querySelector('select');
 const matches=[...root.querySelectorAll('.match94')].map(el=>({el,league:el.dataset.league,state:el.dataset.state,time:Date.parse(el.querySelector('time').dateTime)}));
 const settled=matches.filter(m=>m.state!=='pending');
 const pending=matches.filter(m=>m.state==='pending');
 const hit=a=>a.filter(m=>m.state==='hit').length;
 const pct=a=>a.length?(Math.round(1000*hit(a)/a.length)/10).toFixed(1)+'%':'—';
 const fmt=new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Nairobi',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 const put=(el,text)=>el.textContent=text;
 let days=90,result='all';
 function age(){
   by('age94').hidden=Date.now()-end<8*3600000;
   put(by('age94'),'The feed is over eight hours old. These figures reflect the update above.');
 }
 age();setInterval(age,60000);
 function add(parent,tag,text){
   const el=document.createElement(tag);parent.append(el);put(el,text);return el;
 }
 function graph(rows,all){
   const leagues=by('leagues94'),trend=by('trend94');
   leagues.replaceChildren();trend.replaceChildren();
   by('charts94').hidden=!all.length;
   if(!all.length)return;
   for(const name of [...new Set(all.map(m=>m.league))].sort()){
     const group=all.filter(m=>m.league===name);
     const b=add(leagues,'button','');
     b.setAttribute('aria-pressed',String(select.value===name));
     add(b,'span',name);add(b,'b',hit(group)+' / '+group.length+' · '+pct(group));
     add(b,'i','').style.width=pct(group);
     b.onclick=()=>{select.value=select.value===name?'':name;draw();[...leagues.children].find(el=>el.firstChild.textContent===name)?.focus({preventScroll:true})};
   }
   const step=days===90?10:days===30?5:1;
   let last=null;
   for(let i=days;i>0;i-=step){
     const a=end-i*day,z=a+step*day;
     const group=rows.filter(m=>m.time>=a&&m.time<z);
     const label=fmt.format(a)+' – '+fmt.format(z)+' EAT · '+(group.length?hit(group)+' of '+group.length+' correct ('+pct(group)+')':'No settled picks');
     const button=add(trend,'button','');
     button.setAttribute('aria-label',label);
     const track=add(button,'i','');
     if(group.length)add(track,'span','').style.height=pct(group);
     add(button,'small',group.length?Math.round(100*hit(group)/group.length)+'%':'—');
     button.onclick=()=>{
       for(const el of trend.children)el.setAttribute('aria-pressed',String(el===button));
       put(by('bucket94'),label);
     };
     if(group.length)last=button;
   }
   (last||trend.lastChild).click();
 }
 function draw(){
   const within=(m,d)=>m.time>=end-d*day;
   const league=m=>!select.value||select.value===m.league;
   const all=settled.filter(m=>within(m,days)),rows=all.filter(league);
   const h=hit(rows),n=rows.length;
   put(by('period94'),'Last '+days+' days · '+(select.value||'All competitions'));
   put(by('rate94'),pct(rows));put(by('total94'),n);put(by('hit94'),h);put(by('miss94'),n-h);
   root.querySelector('.meter94').style.setProperty('--share',n?pct(rows):'0%');
   root.querySelector('.meter94').classList.toggle('filled',n>0);
   put(by('note94'),!n?'No settled picks in this selection. Accuracy needs at least one final score.':n<10?'Small sample. A single result can change this percentage substantially.':'Accuracy describes the settled matches in this selection only.');
   root.querySelectorAll('tbody tr').forEach((tr,i)=>{
     const g=settled.filter(m=>within(m,[7,30,90][i])&&league(m));
     [hit(g),g.length-hit(g),pct(g)].forEach((v,j)=>put(tr.cells[j+1],v));
     tr.classList.toggle('current94',days===[7,30,90][i]);
   });
   for(const m of pending)m.el.hidden=!league(m);
   for(const m of settled)m.el.hidden=!league(m)||!within(m,days)||(result!=='all'&&result!==m.state);
   for(const id of ['waiting94','settled94']){
     const section=by(id),visible=section.querySelectorAll('article:not([hidden])').length;
     put(section.querySelector('h2 span'),visible);
     section.querySelector('.empty94').hidden=visible>0;
   }
   by('settled94').querySelector('.switch').hidden=!n;
   root.querySelectorAll('[data-window]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.window===days)));
   root.querySelectorAll('[data-result]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.result===result)));
   graph(rows,all);
 }
 by('filter94').hidden=false;
 select.onchange=()=>{result='all';draw()};
 root.querySelectorAll('[data-window]').forEach(b=>b.onclick=()=>{days=+b.dataset.window;result='all';draw()});
 root.querySelectorAll('[data-result]').forEach(b=>b.onclick=()=>{result=b.dataset.result;draw()});
 draw();
})();
