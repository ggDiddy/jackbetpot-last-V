// Only enable for verified markets. Blank endpoint disables all offers.
// Supply an approved HTTPS JSON endpoint returning {"country":"KE"}.
// Do not use the visitor's language, time zone or URL as a country signal.
export const config={
  enabled:false,
  countryEndpoint:'',
  partners:[
    {active:false,countries:['KE'],name:'',logo:'',url:'',label:'View offer',terms:'18+ · T&Cs apply'}
  ]
};

function secure(value){
  try{
    const url=new URL(value);
    return url.protocol==='https:'&&!url.username&&!url.password;
  }catch{return false;}
}
function strip(partner){
  const el=(tag,text='')=>{
    const item=document.createElement(tag);
    item.textContent=text;
    return item;
  };
  const bar=el('div'),icon=el('span',partner.name.trim().slice(0,2).toUpperCase());
  bar.className='jp7';
  icon.setAttribute('aria-hidden','true');
  if(/^\/images\/[a-zA-Z0-9_./-]+$/.test(partner.logo)&&!partner.logo.includes('..')){
    const image=new Image(36,36);
    image.alt='';
    image.onload=()=>icon.replaceChildren(image);
    image.src=partner.logo;
  }
  const info=el('div'),title=el('strong',partner.name),link=el('a',partner.label||'View offer');
  title.title=partner.name;
  info.append(title,el('small','Ad · '+partner.terms));
  link.href=partner.url;
  link.target='_blank';
  link.rel='sponsored nofollow noopener noreferrer';
  link.setAttribute('aria-label',link.textContent+' — '+partner.name+' (affiliate link)');
  bar.append(icon,info,link);
  return bar;
}
export async function start(){
  const list=document.getElementById('pf-cards');
  if(!list||config.enabled!==true||!secure(config.countryEndpoint))return;
  const pool=config.partners.filter(p=>p.active===true&&p.name?.trim()&&p.terms?.trim()&&secure(p.url)&&Array.isArray(p.countries));
  if(!pool.length)return;
  const res=await fetch(config.countryEndpoint,{credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(4500)});
  if(!res.ok)return;
  const {country}=await res.json();
  if(typeof country!=='string'||!['KE','NG','TZ','UG','GH'].includes(country))return;
  const chosen=pool.filter(p=>p.countries.includes(country)).slice(0,2);
  if(!chosen.length)return;
  const bars=chosen.map(strip);
  function draw(){
    const visible=[...list.querySelectorAll('.pf-match:not([hidden])')];
    bars.forEach((bar,i)=>{
      const n=i?5:2;
      if(visible.length<=n)bar.remove();
      else if(visible[n-1].nextElementSibling!==bar)visible[n-1].after(bar);
    });
  }
  new MutationObserver(draw).observe(list,{subtree:true,attributes:true,attributeFilter:['hidden']});
  draw();
}
