(() => {
  const by=id=>document.getElementById(id);
  document.querySelectorAll('[data-switch]').forEach(group=>{
    const tabs=[...group.querySelectorAll('button')];
    const panels=tabs.map(b=>by(b.getAttribute('aria-controls')));
    function show(i){
      tabs.forEach((b,j)=>{b.setAttribute('aria-pressed',String(i===j));panels[j].hidden=i!==j});
    }
    tabs.forEach((b,i)=>b.onclick=()=>show(i));
    show(Math.max(0,panels.findIndex(p=>p.id===location.hash.slice(1))));
    group.hidden=false;
  });
  document.querySelectorAll('[data-list]').forEach(section=>{
    const cards=[...section.querySelectorAll('details')];
    const button=section.querySelector('button');
    function expand(open){
      cards.slice(3).forEach(c=>c.hidden=!open);
      button.textContent=open?'Show fewer':'Show all '+cards.length+' '+section.dataset.list;
      button.setAttribute('aria-expanded',String(open));
    }
    button.hidden=false;
    expand(false);
    button.onclick=()=>{
      const open=button.getAttribute('aria-expanded')==='true';
      expand(!open);
      if(open)section.scrollIntoView({block:'start'});
      else cards[3]?.querySelector('summary').focus();
    };
  });
  const fixtures=by('fixtures8');
  if(fixtures){
    const status=by('match-note');
    const fmt=new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Nairobi',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
    async function refresh(){
      try{
        const res=await fetch('https://raw.githubusercontent.com/ggDiddy/jackbetpot-last-V/main/football/feed.json',{cache:'no-store',credentials:'omit'});
        if(!res.ok)throw Error();
        const data=await res.json(),now=Date.now();
        if(!Number.isFinite(Date.parse(data.updated))||now-Date.parse(data.updated)>8*3600000)throw Error();
        const games=data.matches.filter(m=>m.status==='TIMED'&&Date.parse(m.start)>now).sort((a,b)=>Date.parse(a.start)-Date.parse(b.start)).slice(0,3);
        fixtures.replaceChildren();
        for(const m of games){
          const box=document.createElement('div'), t=document.createElement('time'),teams=document.createElement('strong');
          box.className='match';t.dateTime=m.start;t.textContent=fmt.format(new Date(m.start))+' EAT · '+m.league;
          teams.textContent=m.teams.join(' v ');box.append(t,teams);fixtures.append(box);
        }
        status.textContent=games.length?'Nairobi time · Updated '+fmt.format(new Date(data.updated))+' EAT · Data provided by football-data.org':'No confirmed kick-offs in the next seven days.';
      }catch{fixtures.replaceChildren();status.textContent='The schedule is awaiting an update. Check the match centre for results.'}
    }
    refresh();setInterval(refresh,300000);
  }
  const format=n=>n.toLocaleString('en-GB',{maximumFractionDigits:2});
  for(const form of document.querySelectorAll('form[data-math]')){
    const field=k=>form.elements.namedItem(k);
    const out=form.querySelector('output');
    const val=k=>field(k).value.trim();
    const num=k=>val(k)===''?NaN:Number(val(k));
    function calculate(){
      if(form.dataset.math==='wager'){
        const base=num('base'),mult=num('mult'),rate=num('rate');
        if(![base,mult,rate].every(Number.isFinite)||base<0||base>1e8||mult<0||mult>1e4||rate<=0||rate>100)return 'Enter a non-negative base and multiplier, and a contribution above 0% up to 100%.';
        const total=base*mult;
        return 'Required credit: '+format(total)+' units. At '+format(rate)+'% contribution, the turnover would be '+format(total*100/rate)+' units. This is not a deposit or a payout.';
      }
      const raw=val('odds'),type=val('kind');
      let d=NaN;
      if(type==='decimal'&&/^\d+(?:[.,]\d+)?$/.test(raw))d=Number(raw.replace(',','.'));
      if(type==='fractional'&&/^\d+\s*\/\s*\d+$/.test(raw)){const [a,b]=raw.split('/').map(Number);d=1+a/b}
      if(type==='american'&&/^[+-]?\d+$/.test(raw)&&Math.abs(Number(raw))>=100)d=raw[0]==='-'?1+100/Math.abs(Number(raw)):1+Number(raw)/100;
      if(!Number.isFinite(d)||d<1.000001-1e-12||d>1e6)return 'Check the format. Examples: decimal 2.50, fractional 3/2, American +150 or -150.';
      const r=d-1;
      let a=1,b=1,error=Infinity;
      for(let j=1;j<=1000;j++){const i=Math.round(r*j);if(i>0&&Math.abs(i/j-r)<error){a=i;b=j;error=Math.abs(i/j-r)}}
      if(error===Infinity){a=1;b=Math.round(1/r);error=Math.abs(a/b-r)}
      return 'Decimal '+Number(d.toFixed(6))+' · Fractional '+(error>1e-9?'≈ ':'')+a+'/'+b+' · American '+(r>=1?'+'+Math.round(r*100):Math.round(-100/r))+' · Implied probability '+Number((100/d).toFixed(4))+'%.';
    }
    form.onsubmit=e=>{e.preventDefault();out.textContent=calculate()};
    form.addEventListener('input',()=>out.textContent=calculate());
    if(form.dataset.math==='odds')field('kind').onchange=()=>{
      field('odds').value={decimal:'2.50',fractional:'3/2',american:'+150'}[val('kind')];out.textContent=calculate()
    };
    out.textContent=calculate();
  }
})();
