(()=>{
  function ready(img){
    if(img.naturalWidth)img.classList.add('ready');
  }
  document.addEventListener('load',e=>{
    if(e.target.matches?.('.jp6 img'))ready(e.target);
  },true);
  document.querySelectorAll('.jp6 img').forEach(ready);
  window.jp6Pair=(node,teams,urls,prefix='')=>{
    if(!Array.isArray(teams)||teams.length!==2)return node;
    node.replaceChildren(prefix);
    teams.forEach((name,i)=>{
      if(i)node.append(' v ');
      const badge=document.createElement('span'),initial=document.createElement('i');
      badge.className='jp6';badge.setAttribute('aria-hidden','true');
      const words=name.split(/\s+/).filter(w=>w&&!/^(fc|afc|cf|sc)$/i.test(w));
      initial.textContent=(words.length>1?words[0][0]+words[1][0]:(words[0]||name).slice(0,2)).toUpperCase();
      badge.append(initial);
      const src=urls?.[i];
      if(typeof src==='string'&&/^https:\/\/crests\.football-data\.org\/[\w.-]+\.(png|svg|webp|jpg)$/.test(src)){
        const img=new Image(32,32);
        img.alt='';img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';
        img.onload=()=>ready(img);img.src=src;badge.append(img);
      }
      node.append(badge,name);
    });
    return node;
  };
})();
