(() => {
  const byId=id=>document.getElementById(id);
  const input=byId('scores'), result=byId('summary'), error=byId('error');
  function clear(){
    error.textContent='';
    result.hidden=true;
    byId('print').hidden=true;
  }
  input.addEventListener('input',clear);
  function analyse(){
    clear();
    const tokens=input.value.trim().replace(/\s*([-–:])\s*/g,'$1').split(/[\s,;]+/).filter(Boolean);
    if(!tokens.length||tokens.length>20){
      error.textContent='Enter between 1 and 20 scores.';return;
    }
    const form=[],scores=[];
    let gf=0,ga=0,over=0,btts=0,cs=0;
    for(const [i,t] of tokens.entries()){
      const match=t.match(/^(\d{1,2})[-–:](\d{1,2})$/);
      if(!match){error.textContent='Check score '+(i+1)+'. Use two whole numbers, for example 2-1.';return}
      const a=Number(match[1]),b=Number(match[2]);
      gf+=a;ga+=b;
      over+=Number(a+b>=3);btts+=Number(a>0&&b>0);cs+=Number(b===0);
      form.push(a===b?'D':a>b?'W':'L');scores.push(a+'–'+b);
    }
    const n=form.length,w=form.filter(x=>x==='W').length,d=form.filter(x=>x==='D').length;
    byId('caption').textContent=n+' '+(n===1?'match':'matches')+' · '+w+' won, '+d+' drawn, '+(n-w-d)+' lost';
    byId('sequence').textContent=scores.join('  /  ');
    const strip=byId('strip');strip.replaceChildren();
    for(const x of form){const item=document.createElement('b');item.textContent=item.className=x;strip.append(item)}
    const grid=byId('metrics');grid.replaceChildren();
    const rate=v=>v+'/'+n+' · '+Math.round(100*v/n)+'%';
    for(const [label,value] of [['Points per game',((3*w+d)/n).toFixed(2)],['Goals for / against',gf+' / '+ga],['Clean sheets',rate(cs)],['Over 2.5',rate(over)],['Under 2.5',rate(n-over)],['Both scored',rate(btts)]]){
      const tile=document.createElement('div'),num=document.createElement('strong');
      num.textContent=value;tile.append(label,num);grid.append(tile);
    }
    result.hidden=false;byId('print').hidden=false;
  }
  byId('calc').onsubmit=e=>{e.preventDefault();analyse()};
  byId('example').onclick=()=>{input.value='2-0, 1-1, 0-2, 3-1, 2-1';analyse()};
  byId('reset').onclick=()=>{input.value='';clear();input.focus()};
  byId('print').onclick=()=>window.print();
})();
