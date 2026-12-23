(()=>{
 const key='jbp.school.v8';
 const get=id=>document.getElementById(id);
 function read(){
   try{
     const ids=JSON.parse(localStorage.getItem(key)||'[]');
     return new Set(Array.isArray(ids)?ids:[]);
   }catch{return null}
 }
 const tracker=get('tracker');
 if(tracker){
   const units=[...document.querySelectorAll('[data-lesson]')];
   function refresh(){
     const ids=read();
     let count=0;
     for(const [i,a] of units.entries()){
       const done=!!ids?.has(a.dataset.lesson);
       a.classList.toggle('done',done);
       a.querySelector('.num').textContent=done?'✓':String(i+1).padStart(2,'0');
       if(done)count++;
     }
     const next=units.find(a=>!a.classList.contains('done'));
     get('count').textContent=count+' / '+units.length+' completed';
     tracker.querySelector('progress').value=count;
     get('clear').hidden=!count;
     get('resume').href=(next||units[0]).href;
     get('resume').textContent=next?(count?'Continue':'Start')+' lesson '+(units.indexOf(next)+1)+' →':'Review from lesson 1 →';
     if(!ids)get('storage').textContent='Browser storage unavailable. You can still practise.';
     tracker.hidden=false;
   }
   get('clear').onclick=()=>{
     if(!confirm('Clear all lesson progress in this browser?'))return;
     try{localStorage.removeItem(key);refresh()}catch{get('storage').textContent='Could not clear progress.'}
   };
   refresh();window.addEventListener('pageshow',refresh);window.addEventListener('storage',refresh);
 }
 const form=document.querySelector('[data-test]');
 if(!form)return;
 const status=form.querySelector('[role=status]');
 const button=form.querySelector('button');
 button.hidden=false;
 form.onchange=()=>{
   status.textContent='';
   form.querySelectorAll('.feedback').forEach(el=>el.hidden=true);
 };
 form.onsubmit=event=>{
   event.preventDefault();
   const groups=[...form.querySelectorAll('fieldset')];
   let score=0;
   for(const f of groups){
     const right=f.querySelector(':checked')?.value===f.dataset.key;
     if(right)score++;
     const p=f.querySelector('.feedback');
     p.hidden=false;p.classList.toggle('right',right);
     p.firstElementChild.textContent=right?'Correct.':'Try again.';
   }
   let msg='Review the explanations above and try again.';
   if(score===groups.length){
     try{
       const ids=read();ids.add(form.dataset.test);
       localStorage.setItem(key,JSON.stringify([...ids]));
       msg='Lesson completed. Saved in this browser.';
     }catch{msg='Lesson completed. Browser storage unavailable, progress could not be saved.'}
   }
   status.textContent=score+' / '+groups.length+' · '+msg;
   status.focus();
 };
})();
