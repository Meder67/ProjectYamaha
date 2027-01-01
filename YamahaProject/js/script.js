const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const root=document.documentElement;

try{const t=localStorage.getItem('theme');if(t)root.dataset.theme=t}catch(e){}
$('#theme')?.addEventListener('click',()=>{
  const dark=root.dataset.theme?root.dataset.theme==='dark':matchMedia('(prefers-color-scheme:dark)').matches;
  const n=dark?'light':'dark';root.dataset.theme=n;
  try{localStorage.setItem('theme',n)}catch(e){}
});

$('#burger')?.addEventListener('click',()=>$('#menu').classList.toggle('open'));
$$('#menu a').forEach(a=>a.addEventListener('click',()=>$('#menu').classList.remove('open')));

const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.15});
$$('.card,.tile,.tech,.tl div,details,h2').forEach(el=>{el.classList.add('reveal');io.observe(el)});

$$('.filters button').forEach(b=>b.addEventListener('click',()=>{
  $$('.filters button').forEach(x=>x.classList.toggle('on',x===b));
  $$('.card').forEach(c=>c.classList.toggle('hide',b.dataset.f!=='all'&&c.dataset.cat!==b.dataset.f));
}));
const modal=$('#modal');
if(modal){
  const open=c=>{$('#mt').textContent=c.dataset.name;$('#mi').textContent=c.dataset.info;$('#mreq').href='requests.html?model='+encodeURIComponent(c.dataset.name);modal.hidden=false};
  $$('.card').forEach(c=>{c.addEventListener('click',()=>open(c));c.addEventListener('keydown',e=>{if(e.key==='Enter')open(c)})});
  modal.addEventListener('click',e=>{if(e.target===modal)modal.hidden=true});
  $('#close').addEventListener('click',()=>modal.hidden=true);
  addEventListener('keydown',e=>{if(e.key==='Escape')modal.hidden=true});
}

addEventListener('scroll',()=>{
  const h=root.scrollHeight-innerHeight;
  $('#progress').style.width=(h>0?scrollY/h*100:0)+'%';
  $('#top-btn').classList.toggle('show',scrollY>500);
},{passive:true});
$('#top-btn')?.addEventListener('click',()=>scrollTo({top:0,behavior:'smooth'}));

$('#sub')?.addEventListener('submit',async e=>{
  e.preventDefault();
  const m=$('#msg'),email=$('#email').value.trim();
  const show=(t,ok)=>{m.className=ok?'ok':'err';m.textContent=t};
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return show('Введите корректный e-mail.',false);
  try{
    const r=await fetch('/api/subscribe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email})});
    const d=await r.json();
    show(d.message||d.error,d.ok);
    if(d.ok)e.target.reset();
  }catch(err){show('Сервер недоступен. Запустите server.py и откройте http://localhost:8000',false)}
});

const tabs=$('.tabs');
if(tabs){
  const btns=$$('.tab',tabs),ind=$('.tab-ind',tabs);
  const place=()=>{const b=$('.tab.on',tabs);ind.style.width=b.offsetWidth+'px';ind.style.transform=`translateX(${b.offsetLeft}px)`};
  window.slideTab=name=>{
    const cur=btns.findIndex(b=>b.classList.contains('on')),nx=btns.findIndex(b=>b.dataset.tab===name);
    if(cur===nx)return;
    $('.panes').style.setProperty('--dir',nx>cur?1:-1);
    btns.forEach(b=>b.classList.toggle('on',b.dataset.tab===name));
    $$('.pane').forEach(p=>p.classList.toggle('on',p.id==='pane-'+name));
    place();
  };
  btns.forEach(b=>b.addEventListener('click',()=>slideTab(b.dataset.tab)));
  addEventListener('resize',place);addEventListener('load',place);place();
}
