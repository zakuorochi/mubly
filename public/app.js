const $=id=>document.getElementById(id);
const state={catalog:[],history:[],turns:[],requirements:{},photo:null,token:'',busy:false};
let statusInfo={};
const formatMoney=n=>typeof n==='number'?'S/ '+n.toLocaleString('es-PE',{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2}):'Sin precio';
const safeURL=(str,host)=>{try{const u=new URL(str);return u.protocol==='https:'&&host.includes(u.hostname)?u.href:null}catch{return null}};
const el=(tag,cls,text)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node};
function error(s){$('chat-error').textContent=s||'';$('chat-error').hidden=!s}
function showTab(catalog){document.querySelector('.workspace').classList.toggle('show-catalog',catalog);$('tab-chat').setAttribute('aria-selected',String(!catalog));$('tab-catalog').setAttribute('aria-selected',String(catalog))}
$('tab-chat').addEventListener('click',()=>showTab(false));$('tab-catalog').addEventListener('click',()=>showTab(true));
function focusPrompt(text){showTab(false);$('message').value=text;$('message').focus()}
document.querySelectorAll('.suggestion').forEach(b=>b.addEventListener('click',()=>focusPrompt(b.textContent)));
function makeCard(p,rec=null){
 const card=el('article','product-card');card.dataset.sku=p.sku;
 const media=el('div','product-image');const imageURL=safeURL(p.imagen,['media.falabella.com','media.falabella.com.pe']);
 if(imageURL){const im=el('img');im.alt=p.nombre;im.loading='lazy';im.referrerPolicy='no-referrer';im.src=imageURL;im.addEventListener('error',()=>{media.replaceChildren(el('span','placeholder','Imagen no disponible'))},{once:true});media.append(im)}
 else media.append(el('span','placeholder','Imagen no disponible'));
 const data=el('div','product-data');data.append(el('div','product-brand',p.marca||'Falabella'),el('h3','product-name',p.nombre),el('div','product-price',formatMoney(p.precio)));
 const m=p.matriz||{},d=m.dimensionesCm||{};
 data.append(el('div','product-dims', [d.ancho,d.alto,d.profundidad].map(x=>x??'—').join(' × ')+' cm (ancho × alto × fondo)'));
 const meta=[m.color||'Color sin confirmar',m.material||m.tapiz].filter(Boolean);
 data.append(el('div','product-meta',meta.join(' · ')));
 if(rec&&rec.cantidad>1)data.append(el('div','product-total',rec.cantidad+' unidades: '+formatMoney(rec.total)+' (stock por confirmar)'));
 if(rec?.motivo)data.append(el('p','product-reason',rec.motivo));
 const actions=el('div','product-actions');const u=safeURL(p.url,['www.falabella.com.pe','falabella.com.pe']);
 if(u){const link=el('a','','Ver ficha');link.href=u;link.target='_blank';link.rel='noopener noreferrer';actions.append(link)}
 const ask=el('button','','Preguntar');ask.type='button';ask.addEventListener('click',()=>focusPrompt('Cuéntame más sobre '+p.nombre+' (SKU '+p.sku+').'));actions.append(ask);data.append(actions);
 card.append(media,data);return card;
}
const normalized=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function renderCatalog(){
 const t=normalized($('search').value).trim();
 let list=state.catalog.filter(p=>!t||normalized([p.nombre,p.marca,p.sku,p.matriz?.color,p.matriz?.material,p.matriz?.tapiz].filter(Boolean).join(' ')).includes(t));
 const sort=$('sort').value;if(sort==='low')list.sort((a,b)=>a.precio-b.precio);if(sort==='high')list.sort((a,b)=>b.precio-a.precio);if(sort==='width')list.sort((a,b)=>a.matriz.dimensionesCm.ancho-b.matriz.dimensionesCm.ancho);
 $('count').textContent=list.length;$('mobile-count').textContent=state.catalog.length;
 $('catalog-grid').replaceChildren(...(list.length?list.map(p=>makeCard(p)):[el('p','empty','No encontré sillas con esa búsqueda.')]));
}
$('search').addEventListener('input',renderCatalog);$('sort').addEventListener('change',renderCatalog);
async function load(){
 try{
  const r=await fetch('/api/catalog');if(!r.ok)throw Error('catalog');const data=await r.json();state.catalog=data.items||[];renderCatalog();
  $('catalog-note').textContent='Consulta '+data.fechaCatalogo+'. Precios por silla. Confirma stock y precio en Falabella.';
 }catch{$('catalog-grid').replaceChildren(el('p','empty','No se pudo cargar el catálogo. Recarga la página.'))}
 try{const r=await fetch('/api/status');statusInfo=await r.json();updateStatus()}catch{statusInfo={};updateStatus()}
}
function updateStatus(live=false){
 const b=$('model-status');const ready=statusInfo.configured===true;b.classList.toggle('ready',ready);
 b.replaceChildren(el('i'),document.createTextNode(live?'DeepSeek activo':ready?'DeepSeek configurado':statusInfo.requiresToken?'Falta clave del piloto':'DeepSeek sin configurar'));
}
function scroll(){const c=$('messages');c.scrollTop=c.scrollHeight}
const welcome=$('welcome');
function message(role,text,photo=null,recs=[]){
 welcome.hidden=true;
 const wrap=el('div','message-wrap '+role);wrap.append(el('div','sender',role==='user'?'Tú':'AISHA'));
 if(photo){const img=el('img','attached');img.alt='Foto enviada';img.src=photo;wrap.append(img)}
 if(text)wrap.append(el('div','bubble',text));
 if(recs.length){const grid=el('div','rec-grid');for(const rec of recs){grid.append(makeCard(rec.producto,rec))}wrap.append(grid)}
 $('messages').append(wrap);scroll();return wrap;
}
function gatherManual(){
 const out={};for(const [id,k] of [['budget','presupuestoTotal'],['qty','cantidad'],['width','anchoMaxCm'],['depth','profundidadMaxCm']]){const val=$(id).valueAsNumber;if(Number.isFinite(val)&&val>0)out[k]=val;}return out;
}
function constraintLabel(){
 const r={...state.requirements,...gatherManual()};let t=[];
 if(r.cantidad)t.push(r.cantidad+' sillas');
 if(r.presupuestoTotal)t.push(formatMoney(r.presupuestoTotal));
 if(r.presupuestoUnitario)t.push(formatMoney(r.presupuestoUnitario)+'/silla');
 if(r.anchoMaxCm)t.push('≤ '+r.anchoMaxCm+' cm ancho');
 if(r.profundidadMaxCm)t.push('≤ '+r.profundidadMaxCm+' cm fondo');
 $('constraints-status').textContent=t.length?t.join(' · '):'Opcional';
 $('constraints-status').title=t.length?'Requisitos aplicados; los campos manuales tienen prioridad.':'';
}
for(const id of ['budget','qty','width','depth'])$(id).addEventListener('input',constraintLabel);
function clearPhoto(){state.photo=null;$('photo-consent').checked=false;$('photo-input').value='';$('photo-preview').hidden=true;$('photo-img').removeAttribute('src')}
$('remove-photo').addEventListener('click',clearPhoto);
$('photo-input').addEventListener('change',async e=>{
 const file=e.target.files[0];if(!file)return;$('photo-consent').checked=false;
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>15*1024*1024){error('Selecciona una imagen JPG, PNG o WEBP de menos de 15 MB.');clearPhoto();return;}
 try{
  const bmp=await createImageBitmap(file);const ratio=Math.min(1,1024/Math.max(bmp.width,bmp.height));
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bmp.width*ratio));canvas.height=Math.max(1,Math.round(bmp.height*ratio));
  const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bmp,0,0,canvas.width,canvas.height);bmp.close();
  const photo=canvas.toDataURL('image/jpeg',.8);if(photo.length>1850000)throw Error('size');
  state.photo=photo;$('photo-img').src=photo;$('photo-preview').hidden=false;error('');
 }catch{error('No pude preparar la foto. Intenta con otra imagen.');clearPhoto()}
});
$('access-btn').addEventListener('click',()=>{$('pilot-token').value=state.token;$('access-dialog').showModal()});
$('access-dialog').addEventListener('close',()=>{if($('access-dialog').returnValue==='ok'){state.token=$('pilot-token').value;$('pilot-token').value='';error('')}else $('pilot-token').value=''});
$('reset-btn').addEventListener('click',()=>{
 if(state.busy)return;state.history=[];state.turns=[];state.requirements={};$('messages').replaceChildren(welcome);welcome.hidden=false;
 $('message').value='';for(const id of ['budget','qty','width','depth'])$(id).value='';clearPhoto();constraintLabel();error('');$('telemetry').textContent='Modelo: DeepSeek V4.1 Flash · Runware';showTab(false);
});
$('export-btn').addEventListener('click',()=>{
 const doc={modelo:statusInfo.model||'deepseek:v4.1@flash-1214',proveedor:'runware',exportado:new Date().toISOString(),notas:'Sin fotos ni credenciales. Los resultados de una evaluación son observaciones del piloto.',turnos:state.turns};
 const u=URL.createObjectURL(new Blob([JSON.stringify(doc,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='AISHA_prueba_'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),2000);
});
$('chat-form').addEventListener('submit',async e=>{
 e.preventDefault();if(state.busy)return;const text=$('message').value.trim();const photo=state.photo;if(photo&&!$('photo-consent').checked){error('Autoriza el análisis de esta foto antes de enviarla.');return}if(!text&&!photo){error('Escribe un mensaje o adjunta una foto.');return}
 if(statusInfo.requiresToken){error('Falta configurar AISHA_PILOT_TOKEN en el servidor.');return}
 if(statusInfo.configured===false){error('Configura RUNWARE_API_KEY en el servidor para probar el agente. El catálogo sigue disponible.');return}
 if(statusInfo.protected&&!state.token){$('access-btn').click();return}
 state.busy=true;$('send').disabled=true;$('reset-btn').disabled=true;error('');
 const pending=message('user',text||'Foto del ambiente',photo);
 const wait=el('div','thinking','AISHA está analizando tu solicitud…');$('messages').append(wait);scroll();
 try{
  const res=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json','X-Aisha-Pilot-Token':state.token},body:JSON.stringify({message:text,photo,consentimientoFoto:!!photo&&$('photo-consent').checked,history:state.history,previous:state.requirements,manual:gatherManual()})});
  let data;try{data=await res.json()}catch{throw Error('El servidor no devolvió una respuesta válida.')}
  if(!res.ok)throw Error(data.error||'No se pudo completar la consulta.');
  wait.remove();
  const full=data.reply+(data.note?'\n\n'+data.note:'');
  let recs=Array.isArray(data.recommendations)?data.recommendations:[];
  message('assistant',full,null,recs);
  state.requirements=data.requirements||{};constraintLabel();
  state.history.push({role:'user',content:(text||'Analiza la foto del ambiente.')+(photo?' [Foto adjunta analizada]':'')},{role:'assistant',content:data.reply+'\n'+recs.map(x=>x.producto?.nombre+' (SKU '+x.sku+')').join('; ')});
  state.turns.push({pregunta:text||'Foto del ambiente',fotoAdjunta:!!photo,respuesta:data.reply,restricciones:data.requirements,sku:recs.map(x=>x.sku),motivos:recs.map(x=>x.motivo),compatibles:data.eligibleCount,descartados:data.rejected,uso:data.usage,latenciaMs:data.latencyMs,fecha:new Date().toISOString()});
  $('message').value='';clearPhoto();updateStatus(true);
  $('telemetry').textContent='DeepSeek V4.1 Flash · Runware · '+(data.latencyMs/1000).toFixed(1)+' s · '+(data.usage?.total||0)+' tokens · '+data.eligibleCount+' compatibles'+(typeof data.usage?.costUsd==='number'?' · US$ '+data.usage.costUsd.toFixed(6):'');
 }catch(err){
  wait.remove();pending.remove();if(state.history.length===0)welcome.hidden=false;error(err.message||'Error al consultar DeepSeek.');
 }finally{state.busy=false;$('send').disabled=false;$('reset-btn').disabled=false;scroll()}
});
$('message').addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){$('chat-form').requestSubmit()}});
load();

// Pilot layout: works exclusively with measured rectangular furniture footprints.
$('layout-btn').addEventListener('click',()=>{
 $('room-product').replaceChildren(...state.catalog.map(p=>{const o=el('option','',p.nombre+' · '+p.matriz.dimensionesCm.ancho+' × '+p.matriz.dimensionesCm.profundidad+' cm');o.value=p.sku;return o;}));
 $('layout-dialog').showModal();
});
$('room-close').addEventListener('click',()=>$('layout-dialog').close());
$('room-add').addEventListener('click',()=>{
 if($('room-blocks').children.length>=12)return;
 const row=el('div','room-block');
 for(const [key,label] of [['x','X'],['y','Y'],['ancho','Ancho'],['fondo','Fondo']]){
   const l=el('label','',label);const i=el('input');i.type='number';i.required=true;i.min=key==='x'||key==='y'?'0':'1';i.dataset.key=key;l.append(i);row.append(l);
 }
 const del=el('button','quiet','Quitar');del.type='button';del.addEventListener('click',()=>{row.remove();$('room-confirm').checked=false});row.append(del);$('room-blocks').append(row);$('room-confirm').checked=false;
});
$('room-blocks').addEventListener('input',()=>$('room-confirm').checked=false);
$('layout-form').addEventListener('submit',async e=>{
 e.preventDefault();const canvas=$('room-canvas');canvas.hidden=true;$('room-result').textContent='Comprobando medidas…';
 const rects=[...$('room-blocks').children].map(r=>Object.fromEntries([...r.querySelectorAll('input')].map(i=>[i.dataset.key,i.valueAsNumber])));
 try{
  const res=await fetch('/api/distribucion',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({espacio:{anchoCm:$('room-width').valueAsNumber,fondoCm:$('room-depth').valueAsNumber,obstaculos:rects,aperturas:[],aperturasConfirmadas:$('room-confirm').checked},items:[{sku:$('room-product').value,cantidad:$('room-qty').valueAsNumber}]})});const data=await res.json();
  if(!res.ok)throw Error(data.error);
  if(data.estado!=='propuesta'){$('room-result').textContent=(data.motivos||[]).join('. ')||'No hallé una distribución con los espacios de paso reservados. Prueba menos piezas o revisa medidas.';return;}
  $('room-result').textContent='Propuesta orientativa con '+data.pasoCm+' cm de separación. '+data.advertencia;
  canvas.hidden=false;
  const ctx=canvas.getContext('2d'),{anchoCm:w,fondoCm:h}=data.ambiente,scale=Math.min(450/w,350/h),ox=(500-w*scale)/2,oy=(400-h*scale)/2;
  ctx.clearRect(0,0,500,400);ctx.fillStyle='#f6f3ec';ctx.fillRect(ox,oy,w*scale,h*scale);ctx.strokeStyle='#36584c';ctx.lineWidth=2;ctx.strokeRect(ox,oy,w*scale,h*scale);
  const draw=(r,fill,label)=>{const x=ox+r.x*scale,y=oy+r.y*scale;ctx.fillStyle=fill;ctx.fillRect(x,y,r.ancho*scale,r.fondo*scale);ctx.strokeStyle='#36584c';ctx.strokeRect(x,y,r.ancho*scale,r.fondo*scale);ctx.fillStyle='#19352d';ctx.font='12px system-ui';ctx.textAlign='center';ctx.fillText(label,x+r.ancho*scale/2,y+r.fondo*scale/2+4,r.ancho*scale-4);};
  data.obstaculos.forEach(r=>draw(r,'#d8b9a3','Libre'));data.ubicaciones.forEach(r=>draw(r,'#a2b9a7','S'+r.unidad));
 }catch(err){$('room-result').textContent=err.message||'No se pudo calcular la distribución';}
});
