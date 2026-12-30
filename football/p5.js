(() => {
  const id=k=>document.getElementById('p5-'+k), root=document.getElementById('p1');
  if(!root)return;
  const form=document.getElementById('form'),old=document.getElementById('report94');
  const end=Date.parse(root.dataset.updated), rows=JSON.parse(id('data').textContent);
  const fmt=new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Nairobi',day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const date=t=>fmt.format(Date.parse(t))+' EAT',pct=n=>(100*n).toFixed(1)+'%';
  const el=(tag,text,cls='')=>{const node=document.createElement(tag);node.textContent=text;node.className=cls;return node;};
  let days=90,limit=12;
  const labels=[['1','X','2'],['Yes','No'],['Over 2.5','Under 2.5'],['1X','2'],['X2','1'],['12','X']];
  function evaluate(r,k){
    const probs=k?[r.extra[k-1],1-r.extra[k-1]]:r.p;
    const pick=k?Number(probs[0]<0.5):'1X2'.indexOf(r.pick);
    let status=r.v?'void':'pending',score=r.v?'Excluded':'Awaiting score';
    if(r.s&&!r.v){
      const [x,y]=r.s;
      const actual=[x===y?1:x>y?0:2,+(x*y===0),+(x+y<3),+(x<y),+(x>y),+(x===y)][k];
      status=actual===pick?'hit':'miss';
      score=x+'–'+y+' · '+labels[k][actual];
    }
    return {r,status,score,choice:labels[k][pick],prob:probs[pick],line:probs.map((p,i)=>labels[k][i]+' '+pct(p)).join(' · ')};
  }
  function card({r,status,score,choice,prob,line},k){
    const node=el('article','','match94');
    const header=el('div','','line94');
    header.append(el('span',r.l),el('b',({hit:'Correct',miss:'Missed',pending:'Pending',void:'Void'})[status],status));
    const pair=el('div','','pair94');
    for(const [label,value] of [[k?'Derived side':'P1 pick',choice+' · '+pct(prob)],['Score · outcome',score]]){
      const cell=el('div','');cell.append(el('small',label),value);pair.append(cell);
    }
    const detail=el('details','');
    detail.append(el('summary','Probabilities & time saved'),el('p',line),el('p','P1 forecast saved '+date(r.at)+(k?'. This view is derived from the saved model.':'.')));
    const heading=el('h3',r.name);
    window.jp6Pair?.(heading,r.teams,r.crests);
    node.append(header,heading,el('div','Kick-off · '+date(r.t),'when94'),pair,detail);
    return node;
  }
  const tabs=[...id('controls').querySelectorAll('button')];
  function render(){
    const k=id('market').selectedIndex,league=id('league').value;
    const group=rows.filter(r=>Date.parse(r.t)>=end-days*86400000&&(!league||r.l===league)).map(r=>evaluate(r,k));
    const count=s=>group.filter(m=>m.status===s).length;
    const h=count('hit'),miss=count('miss'),n=h+miss;
    id('label').textContent='P1 · '+id('market').selectedOptions[0].textContent+' · '+days+' days · '+(league||'All leagues');
    id('rate').textContent=n?pct(h/n):'—';
    for(const [key,value] of [['hit',h],['miss',miss],['total',n]])id(key).textContent=value;
    id('note').textContent=!n?'No confirmed final scores yet.':n<30?'Small sample. A few results can change this rate sharply.':'Read the percentage alongside the sample size.';
    id('hold').textContent=count('pending')+' pending · '+count('void')+' void · Excluded from accuracy';
    const list=group.filter(m=>id('status').value==='all'||id('status').value===m.status);
    list.sort((a,b)=>a.status==='pending'&&b.status==='pending'?Date.parse(a.r.t)-Date.parse(b.r.t):a.status==='pending'?1:b.status==='pending'?-1:Date.parse(b.r.t)-Date.parse(a.r.t));
    id('caption').textContent=list.length?'Showing '+Math.min(limit,list.length)+' of '+list.length+'. Filtering this list does not change accuracy.':'No matches for this filter.';
    id('list').replaceChildren(...list.slice(0,limit).map(m=>card(m,k)));
    id('more').hidden=list.length<=limit;
  }
  for(const tab of tabs)tab.onclick=()=>{
    days=Number(tab.dataset.days);tabs.forEach(t=>t.setAttribute('aria-pressed',String(t===tab)));limit=12;render();
  };
  for(const key of ['league','market','status'])id(key).onchange=()=>{limit=12;render();};
  id('more').onclick=()=>{limit+=12;render();};
  function show(){
    const legacy=location.hash==='#form'||location.hash.endsWith('94');
    root.hidden=legacy;form.hidden=old.hidden=!legacy;
    const description=old.nextElementSibling;
    if(description?.matches('article.paper'))description.hidden=!legacy;
    for(const a of id('nav').querySelectorAll('a'))a.setAttribute('aria-current',String(a.hash===(legacy?'#form':'#p1')));
  }
  id('controls').hidden=id('interactive').hidden=false;
  function age(){id('age').hidden=Date.now()-end<=28800000;}
  render();show();age();setInterval(age,60000);
  window.addEventListener('hashchange',show);
  id('nav').addEventListener('click',e=>{
    const a=e.target.closest('a');
    if(!a||e.ctrlKey||e.metaKey||e.shiftKey)return;
    e.preventDefault();history.pushState(null,'',a.hash);show();
    id('nav').scrollIntoView({block:'start'});
  });
})();
