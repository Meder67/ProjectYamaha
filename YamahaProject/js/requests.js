// Заявки: создание, изменение, удаление.
// Если запущен server.py, данные хранятся на сервере (requests.json),
// иначе автоматически сохраняются в браузере (localStorage).
(()=>{
const $=s=>document.querySelector(s);
const KEY='yamaha_requests';
const local={read:()=>{try{return JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){return[]}},write:a=>localStorage.setItem(KEY,JSON.stringify(a))};
let useServer=null,items=[];

async function call(method,id,body){
  if(useServer!==false){
    try{
      const r=await fetch('/api/requests'+(id?'/'+id:''),{method,headers:{'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
      if(r.ok){useServer=true;return await r.json()}
      if(r.status===404||r.status===405||r.status===501)throw new Error('no-api');
      const e=await r.json().catch(()=>({}));
      throw {server:true,message:e.error||'Ошибка сервера'};
    }catch(err){
      if(err&&err.server)throw new Error(err.message);
      if(useServer===true)throw new Error('Сервер недоступен.');
      useServer=false;
    }
  }
  let a=local.read();
  if(method==='GET')return a;
  if(method==='POST'){const x={id:Date.now().toString(36),created:new Date().toISOString(),...body};a.unshift(x);local.write(a);return x}
  if(method==='PUT'){a=a.map(x=>x.id===id?{...x,...body}:x);local.write(a);return a.find(x=>x.id===id)}
  if(method==='DELETE'){local.write(a.filter(x=>x.id!==id));return{ok:true}}
}

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const msg=(t,ok)=>{const m=$('#rmsg');m.className=ok?'ok':'err';m.textContent=t};

function render(){
  $('#cnt').textContent=items.length;
  $('#rlist').innerHTML=items.length?items.map(x=>`<article class="req" data-id="${esc(x.id)}"><div><h3>${esc(x.name)}<small>${esc(x.topic)}</small></h3><p>${esc(x.phone)} · ${esc(x.model)}</p>${x.comment?`<p>${esc(x.comment)}</p>`:''}<time>${new Date(x.created).toLocaleString('ru-RU')}</time></div><div class="ract"><button data-a="edit">Изменить</button><button data-a="del" class="danger">Удалить</button></div></article>`).join(''):'<p class="empty">Заявок пока нет. Оставьте первую во вкладке «Новая заявка».</p>';
  $('#mode').textContent=useServer?'Заявки хранятся на сервере (requests.json).':'Сервер не запущен: заявки хранятся только в этом браузере.';
}
async function load(){try{items=await call('GET');render()}catch(e){msg(e.message,false)}}

function resetForm(){
  $('#req').reset();$('#rid').value='';
  $('#rsubmit').textContent='Отправить заявку';$('#rcancel').hidden=true;
  const m=new URLSearchParams(location.search).get('model');
  if(m&&[...$('#rmodel').options].some(o=>o.text===m))$('#rmodel').value=m;
}

$('#req').addEventListener('submit',async e=>{
  e.preventDefault();
  const data={name:$('#rname').value.trim(),phone:$('#rphone').value.trim(),model:$('#rmodel').value,topic:$('#rtopic').value,comment:$('#rcomment').value.trim()};
  if(data.name.length<2)return msg('Введите имя (от 2 символов).',false);
  if(data.phone.replace(/\D/g,'').length<6)return msg('Введите корректный телефон.',false);
  const id=$('#rid').value;
  try{
    id?await call('PUT',id,data):await call('POST',null,data);
    resetForm();await load();
    msg(id?'Заявка обновлена.':'Спасибо! Заявка отправлена.',true);
    slideTab('list');
  }catch(err){msg(err.message,false)}
});

$('#rcancel').addEventListener('click',()=>{resetForm();msg('',true)});

$('#rlist').addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;
  const id=b.closest('.req').dataset.id,x=items.find(i=>i.id===id);if(!x)return;
  if(b.dataset.a==='del'){
    if(!confirm('Удалить заявку от «'+x.name+'»?'))return;
    try{await call('DELETE',id);await load()}catch(err){alert(err.message)}
  }else{
    $('#rid').value=id;$('#rname').value=x.name;$('#rphone').value=x.phone;
    $('#rmodel').value=x.model;$('#rtopic').value=x.topic;$('#rcomment').value=x.comment||'';
    $('#rsubmit').textContent='Сохранить изменения';$('#rcancel').hidden=false;
    msg('Редактирование заявки.',true);slideTab('new');
  }
});

resetForm();load();
})();
