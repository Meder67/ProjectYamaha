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

// ---------- Валидация формы ----------
// Для каждого поля: элемент, место для текста ошибки и функция check,
// которая возвращает текст ошибки или пустую строку, если всё верно.
const F={
  name:{el:$('#rname'),err:$('#ename'),check(v){
    if(!v)return'Введите имя.';
    if(v.length<2)return'Имя слишком короткое (минимум 2 символа).';
    if(v.length>40)return'Имя слишком длинное (максимум 40 символов).';
    if(!/^\p{L}+(?:[ '\-]\p{L}+)*$/u.test(v))return'Имя может содержать только буквы, пробел и дефис.';
    return'';
  }},
  phone:{el:$('#rphone'),err:$('#ephone'),check(v){
    if(!v)return'Введите номер телефона.';
    if(!/^\+?[\d\s()\-]+$/.test(v))return'Допустимы цифры, пробелы, скобки, дефис и «+» в начале.';
    const n=v.replace(/\D/g,'').length;
    if(n<9||n>15)return'Номер должен содержать от 9 до 15 цифр.';
    return'';
  }},
  comment:{el:$('#rcomment'),err:$('#ecomment'),check(v){
    return v.length>500?'Комментарий не длиннее 500 символов.':'';
  }},
  agree:{el:$('#ragree'),err:$('#eagree'),check(){
    return $('#ragree').checked?'':'Нужно согласие на обработку данных.';
  }}
};

function showErr(k,text){
  const f=F[k];
  f.err.textContent=text;
  f.el.classList.toggle('invalid',!!text);
  f.el.setAttribute('aria-invalid',text?'true':'false');
}
function validate(k){
  const f=F[k],e=f.check(k==='agree'?'':f.el.value.trim());
  showErr(k,e);return!e;
}
function validateAll(){
  let first=null;
  for(const k in F){if(!validate(k)&&!first)first=F[k].el}
  if(first)first.focus();
  return!first;
}
function clearErrors(){for(const k in F)showErr(k,'')}
const updCount=()=>{$('#ccount').textContent=$('#rcomment').value.length+' / 500'};

for(const k in F){
  const el=F[k].el;
  el.addEventListener('blur',()=>validate(k));                       // проверка при уходе из поля
  el.addEventListener(k==='agree'?'change':'input',()=>{             // пока пользователь исправляет
    if(el.classList.contains('invalid'))validate(k);
  });
}
$('#rcomment').addEventListener('input',updCount);

function render(){
  $('#cnt').textContent=items.length;
  $('#rlist').innerHTML=items.length?items.map(x=>`<article class="req" data-id="${esc(x.id)}"><div><h3>${esc(x.name)}<small>${esc(x.topic)}</small></h3><p>${esc(x.phone)} · ${esc(x.model)}</p>${x.comment?`<p>${esc(x.comment)}</p>`:''}<time>${new Date(x.created).toLocaleString('ru-RU')}</time></div><div class="ract"><button data-a="edit">Изменить</button><button data-a="del" class="danger">Удалить</button></div></article>`).join(''):'<p class="empty">Заявок пока нет. Оставьте первую во вкладке «Новая заявка».</p>';
  $('#mode').textContent=useServer?'Заявки хранятся на сервере (requests.json).':'Сервер не запущен: заявки хранятся только в этом браузере.';
}
async function load(){try{items=await call('GET');render()}catch(e){msg(e.message,false)}}

function resetForm(){
  $('#req').reset();$('#rid').value='';clearErrors();updCount();
  $('#rsubmit').textContent='Отправить заявку';$('#rcancel').hidden=true;
  const m=new URLSearchParams(location.search).get('model');
  if(m&&[...$('#rmodel').options].some(o=>o.text===m))$('#rmodel').value=m;
}

$('#req').addEventListener('submit',async e=>{
  e.preventDefault();
  const data={name:$('#rname').value.trim(),phone:$('#rphone').value.trim(),model:$('#rmodel').value,topic:$('#rtopic').value,comment:$('#rcomment').value.trim()};
  if(!validateAll())return msg('Исправьте ошибки в форме.',false);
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
    $('#rmodel').value=x.model;$('#rtopic').value=x.topic;$('#rcomment').value=x.comment||'';$('#ragree').checked=true;clearErrors();updCount();
    $('#rsubmit').textContent='Сохранить изменения';$('#rcancel').hidden=false;
    msg('Редактирование заявки.',true);slideTab('new');
  }
});

resetForm();load();
})();
