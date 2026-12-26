(() => {
 const bar=document.querySelector('main .switch');
 if(bar){
   const tabs=[...bar.querySelectorAll('button')];
   function show(id){
     if(!tabs.some(t=>t.getAttribute('aria-controls')===id))id='about';
     for(const tab of tabs){
       const panel=document.getElementById(tab.getAttribute('aria-controls'));
       panel.hidden=panel.id!==id;
       tab.setAttribute('aria-pressed',String(!panel.hidden));
     }
   }
   for(const tab of tabs)tab.onclick=()=>{
     const id=tab.getAttribute('aria-controls');
     show(id);history.replaceState(null,'','#'+id);
   };
   const update=()=>show(location.hash.slice(1));
   update();bar.hidden=false;
   window.addEventListener('hashchange',update);
   return;
 }
 const filters=document.getElementById('find86');
 const query=filters.querySelector('input'),topic=filters.querySelector('select');
 const results=document.querySelector('.results86'),clear=results.querySelector('button');
 const groups=[...document.querySelectorAll('[data-group]')];
 const normalize=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 function run(){
   const words=normalize(query.value).split(' ');
   let n=0;
   for(const group of groups){
     let shown=0;
     for(const question of group.querySelectorAll('details')){
       const content=normalize(question.querySelector('summary').textContent+' '+question.querySelector('.answer86').textContent);
       question.hidden=(topic.value!=='' && group.dataset.group!==topic.value)||!words.every(w=>content.includes(w));
       if(!question.hidden)shown++;
     }
     group.hidden=shown===0;
     n+=shown;
   }
   results.querySelector('span').textContent=n?n+(n===1?' question':' questions'):'No matching questions';
   clear.hidden=!query.value&&!topic.value;
 }
 query.oninput=topic.onchange=run;
 clear.onclick=()=>{query.value=topic.value='';run();query.focus()};
 filters.hidden=results.hidden=false;
 run();window.addEventListener('pageshow',run);
})();
