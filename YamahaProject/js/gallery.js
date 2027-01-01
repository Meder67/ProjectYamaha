// Галерея: сетка фото, фильтр по моделям и просмотр на весь экран.
// Список фото берётся из js/photos.js (его создаёт make_gallery.py).
(()=>{
const $=s=>document.querySelector(s);
const grid=$('#ggrid'),bar=$('#gfilters'),empty=$('#gempty'),count=$('#gcount');
const lb=$('#lb'),lbImg=$('#lb-img'),lbModel=$('#lb-model'),lbCount=$('#lb-count');
const list=typeof PHOTOS!=='undefined'?PHOTOS:[];
let current='all',visible=[],idx=0,opener=null;

// --- сетка ---
list.forEach((p,i)=>{
  const b=document.createElement('button');
  b.type='button';b.className='ph';b.dataset.i=i;b.dataset.model=p.model;
  b.setAttribute('aria-label','Открыть фото: '+p.alt);
  const img=new Image();
  img.src=p.src;img.alt=p.alt;img.loading='lazy';img.decoding='async';
  img.addEventListener('load',()=>b.classList.add('loaded'));
  img.addEventListener('error',()=>{b.classList.add('broken');b.disabled=true;img.remove();updateCount()});
  const tag=document.createElement('span');tag.className='ph-tag';tag.textContent=p.model;
  b.append(img,tag);
  b.addEventListener('click',()=>openAt(b));
  grid.append(b);
});
empty.hidden=list.length>0;

// --- фильтры ---
const models=[...new Set(list.map(p=>p.model))];
function addFilter(value,label){
  const f=document.createElement('button');
  f.type='button';f.dataset.f=value;f.textContent=label;
  f.classList.toggle('on',value===current);
  f.addEventListener('click',()=>applyFilter(value));
  bar.append(f);
}
if(models.length>1){addFilter('all','Все ('+list.length+')');models.forEach(m=>addFilter(m,m+' ('+list.filter(p=>p.model===m).length+')'))}
function applyFilter(m){
  current=m;
  [...grid.children].forEach(b=>{b.hidden=!(m==='all'||b.dataset.model===m)});
  [...bar.children].forEach(f=>f.classList.toggle('on',f.dataset.f===m));
  updateCount();
}
function shown(){return[...grid.children].filter(b=>!b.hidden&&!b.classList.contains('broken'))}
function updateCount(){
  if(!list.length){count.textContent='';return}
  const n=shown().length;
  count.textContent=n?'Показано фото: '+n:'Нет доступных фото для этой модели.';
}
updateCount();

// --- просмотр на весь экран ---
function render(){
  const p=list[visible[idx].dataset.i];
  lbImg.classList.remove('ready');
  lbImg.src=p.src;lbImg.alt=p.alt;
  lbModel.textContent=p.model;
  lbCount.textContent=(idx+1)+' / '+visible.length;
  [1,-1].forEach(d=>{const n=visible[(idx+d+visible.length)%visible.length];new Image().src=list[n.dataset.i].src}); // подгружаем соседние
}
lbImg.addEventListener('load',()=>lbImg.classList.add('ready'));
function openAt(btn){
  visible=shown();idx=visible.indexOf(btn);opener=btn;
  const one=visible.length<2;$('#lb-prev').hidden=one;$('#lb-next').hidden=one;
  render();lb.hidden=false;document.body.style.overflow='hidden';$('#lb-close').focus();
}
function close(){
  lb.hidden=true;document.body.style.overflow='';lbImg.removeAttribute('src');
  opener&&opener.focus();
}
function step(d){if(visible.length<2)return;idx=(idx+d+visible.length)%visible.length;render()}
$('#lb-close').addEventListener('click',close);
$('#lb-prev').addEventListener('click',()=>step(-1));
$('#lb-next').addEventListener('click',()=>step(1));
lb.addEventListener('click',e=>{if(e.target===lb||e.target.tagName==='FIGURE')close()});
addEventListener('keydown',e=>{
  if(lb.hidden)return;
  if(e.key==='Escape')close();
  else if(e.key==='ArrowLeft')step(-1);
  else if(e.key==='ArrowRight')step(1);
  else if(e.key==='Tab'){ // фокус не уходит за пределы окна
    const f=[...lb.querySelectorAll('button')].filter(b=>!b.hidden);
    const first=f[0],last=f[f.length-1];
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
  }
});
let x0=null; // свайп на телефоне
lb.addEventListener('touchstart',e=>{x0=e.touches[0].clientX},{passive:true});
lb.addEventListener('touchend',e=>{
  if(x0===null)return;const dx=e.changedTouches[0].clientX-x0;x0=null;
  if(Math.abs(dx)>50)step(dx<0?1:-1);
});
})();
