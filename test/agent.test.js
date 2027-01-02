import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog,products} from '../lib/catalog.js';
import {explicitConstraints,checkProduct,eligible,parseRequest,validateOutput,askDeepSeek,tokenStatus,MODEL} from '../lib/agent.js';

test('20 sillas individuales, vendedor directo, precio y tres dimensiones',()=>{
 assert.equal(catalog.items.length,20);assert.equal(products.size,20);
 for(const p of catalog.items){assert.equal(p.vendedor,'FALABELLA_PERU');assert.equal(p.unidadVenta,'silla individual');assert.ok(p.precio>0);assert.ok(p.imagen.startsWith('https://'));assert.ok(Object.values(p.matriz.dimensionesCm).every(v=>Number.isFinite(v)&&v>0));}
});
test('presupuesto total con miles y cantidad',()=>{
 assert.deepEqual(explicitConstraints('Busco 4 sillas, hasta S/ 2.000 en total.'),{presupuestoTotal:2000,cantidad:4});
 assert.equal(explicitConstraints('Tengo S/ 2,500.50 de presupuesto').presupuestoTotal,2500.5);
 assert.equal(explicitConstraints('Máximo S/ 499,90 por silla').presupuestoUnitario,499.9);
});
test('ancho no se confunde con precio ni medida de mesa',()=>{
 assert.deepEqual(explicitConstraints('Necesito una silla de máximo 50 cm de ancho.'),{anchoMaxCm:50});
 assert.deepEqual(explicitConstraints('Mi mesa mide 150 cm de ancho'),{});
});
test('presupuesto multiplicado por cantidad, ancho máximo y precio por silla',()=>{
 const req={presupuestoTotal:2000,cantidad:4,anchoMaxCm:50};
 assert.deepEqual(eligible(req).map(p=>p.sku),['17763982','883481521']);
 assert.equal(checkProduct(products.get('883481521'),req).total,1599.6);
 assert.equal(checkProduct(products.get('882728026'),req).ok,false);
 assert.equal(checkProduct(products.get('883481521'),{presupuestoUnitario:300}).ok,false);
});
test('dimensión ausente no se declara compatible',()=>{
 const p=structuredClone(products.get('17763982'));p.matriz.dimensionesCm.ancho=null;
 assert.equal(checkProduct(p,{anchoMaxCm:50}).ok,false);
});
test('rechaza SKU inventados, duplicados y fuera de presupuesto',()=>{
 const req=parseRequest({message:'Busco 4 sillas hasta S/ 2000 en total de máximo 50 cm de ancho'});
 const ans=validateOutput({reply:'Dos opciones concretas.',recommendations:[{sku:'17763982',motivo:'Metal negro'},{sku:'883481521',motivo:'Ratán'},{sku:'883481521'},{sku:'falso'},{sku:'770494671'},{sku:'882728026'}]},req);
 assert.deepEqual(ans.recommendations.map(x=>x.sku),['17763982','883481521']);
 assert.equal(ans.rejected,4);assert.equal(ans.eligibleCount,2);
});
test('sin alternativas no inventa productos',()=>{
 const req=parseRequest({message:'Quiero 4 sillas',manual:{presupuestoTotal:500,cantidad:4}});
 const ans=validateOutput({reply:'Encontré una silla.',recommendations:[{sku:'17763982'}]},req);
 assert.equal(ans.eligibleCount,0);assert.equal(ans.recommendations.length,0);assert.match(ans.reply,/No encontré/);
});
test('conserva contexto y campos manuales prevalecen',()=>{
 const req=parseRequest({message:'¿En madera?',previous:{cantidad:4,presupuestoTotal:2500,anchoMaxCm:50},manual:{presupuestoTotal:1800}});
 const ans=validateOutput({reply:'Busquemos madera.',requirements:{material:'madera',presupuestoTotal:3000},recommendations:[{sku:'883481521'}]},req);
 assert.equal(ans.requirements.cantidad,4);assert.equal(ans.requirements.presupuestoTotal,1800);assert.equal(ans.requirements.anchoMaxCm,50);assert.equal(ans.requirements.material,'madera');
});
test('imagen inline validada, solo texto o formatos admitidos',()=>{
 const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X8V4AAAAASUVORK5CYII=';
 assert.equal(parseRequest({photo:png,consentimientoFoto:true}).photo,png);assert.throws(()=>parseRequest({photo:png}),{status:400});
 assert.throws(()=>parseRequest({photo:'https://host/a.png'}),{status:400});
 assert.throws(()=>parseRequest({photo:'data:image/png;base64,AAAA'}),{status:400});
 assert.throws(()=>parseRequest({message:''}),{status:400});
});
test('API key y acceso protegidos; no hay respuesta IA simulada en modo real',async()=>{
 assert.equal(tokenStatus({}).configured,false);
 assert.equal(tokenStatus({VERCEL:'1',RUNWARE_API_KEY:'x'}).configured,false);
 assert.equal(tokenStatus({VERCEL:'1',RUNWARE_API_KEY:'x',AISHA_PILOT_TOKEN:'test'}).configured,true);
 assert.equal(tokenStatus({VERCEL:'1',DEEPSEEK_API_KEY:'old',AISHA_PILOT_TOKEN:'test'}).configured,false);
 await assert.rejects(askDeepSeek({message:'hola'},{env:{VERCEL:'1',RUNWARE_API_KEY:'x'},fetchImpl:()=>{throw Error('No debe llamar al proveedor')}}),{status:503});
 await assert.rejects(askDeepSeek({message:'hola'},{env:{}}),{status:503});
 await assert.rejects(askDeepSeek({message:'hola'},{env:{RUNWARE_API_KEY:'x',AISHA_PILOT_TOKEN:'test'},token:'bad'}),{status:401});
});
test('integración DeepSeek vía Runware: request simulado, foto, JSON y uso',async()=>{
 let request;
 const fake=async(url,opts)=>{request={url,body:JSON.parse(opts.body),auth:opts.headers.Authorization};return new Response(JSON.stringify({choices:[{finish_reason:'stop',message:{content:JSON.stringify({reply:'La silla Vintage es una alternativa.',requirements:{cantidad:1},recommendations:[{sku:'17763982',motivo:'Metal negro'}]})}}],usage:{prompt_tokens:1350,completion_tokens:80,total_tokens:1430,cost:0.0002505}}),{status:200})};
 const photo='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X8V4AAAAASUVORK5CYII=';
 const out=await askDeepSeek({message:'¿Qué combina?',photo,consentimientoFoto:true},{env:{RUNWARE_API_KEY:'fake-test-key'},fetchImpl:fake});
 assert.equal(request.url,'https://api.runware.ai/v1/chat/completions');assert.equal(request.body.model,MODEL);assert.equal(request.body.thinking,undefined);assert.equal(request.auth,'Bearer fake-test-key');assert.equal(request.body.max_tokens,1100);assert.equal(out.provider,'runware');assert.equal(out.model,'deepseek:v4.1@flash-1214');assert.equal(request.body.response_format.type,'json_object');assert.equal(request.body.messages.at(-1).content[1].image_url.url,photo);assert.equal(out.recommendations[0].sku,'17763982');assert.equal(out.usage.total,1430);assert.equal(out.usage.costUsd,0.0002505);
});
test('maneja respuesta vacía y error del proveedor',async()=>{
 const env={RUNWARE_API_KEY:'fake'};
 await assert.rejects(askDeepSeek({message:'hola'},{env,fetchImpl:async()=>new Response(JSON.stringify({choices:[{message:{content:'   '}}]}),{status:200})}),{status:502});
 await assert.rejects(askDeepSeek({message:'hola'},{env,fetchImpl:async()=>new Response('',{status:429})}),{status:429});
});
test('no elimina contexto por null accidental del modelo',()=>{
 const req=parseRequest({message:'¿Y cuál combina con madera?',previous:{cantidad:4,presupuestoTotal:2000}});
 const a=validateOutput({reply:'Considera ratán.',requirements:{cantidad:null,presupuestoTotal:null,material:'madera'},recommendations:[]},req);
 assert.equal(a.requirements.cantidad,4);assert.equal(a.requirements.presupuestoTotal,2000);
});
