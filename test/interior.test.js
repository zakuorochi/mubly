import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {EJES,vacia,normalizarEstetica,convertirColor,deltaE76,construirMatriz} from '../lib/matriz-interior.js';
import {armonia,evaluarCompatibilidad,resumirCompatibilidad} from '../lib/compatibilidad-interior.js';
import {buscarInterior,similitud,restricciones} from '../lib/motor-interior.js';
import {generarConjuntos} from '../lib/conjuntos-interior.js';
import {distribuirInterior,validarMesaSillas} from '../lib/distribucion-interior.js';
import {clasificarProducto,analizarFoto} from '../servidor/visual-interior.js';
import {configuracionFirebase,almacenarPiloto,documentoPiloto} from '../servidor/catalogo.js';
import {catalog} from '../lib/catalog.js';
import {firmaMetaValida,eventosInstagram} from '../servidor/instagram-interior.js';
import {verificarCarrito} from '../servidor/venta-interior.js';
import {PROMPT_CLASIFICADOR,promptInterior} from '../servidor/prompt-interior.js';
const ahora=Date.parse('2027-01-01T18:00Z'),visual=()=>({...Object.fromEntries(Object.entries(EJES).map(([g,ks])=>[g,Object.fromEntries(ks.map(k=>[k,70]))])),paletaVisual:['#888888']});
function product(sku='1',categoria='silla_comedor',price=100,overrides={}){
 const p={sku,productoId:sku,nombre:'Fixture '+sku,categoria,marca:'TEST',imagen:'https://example.invalid/x',url:'https://example.invalid',identidadVerificada:true,varianteVerificada:true,imagenVerificada:true,tecnica:{categoria,dimensiones:{ancho:50,alto:80,profundidad:50,alturaAsiento:45,alturaSuperficie:75}},activo:true,publicable:true,variantes:[{sku,ofertaId:sku,vendedor:'FALABELLA_PERU',precio:price,moneda:'PEN',estadoStock:'disponible',disponibilidad:true,precioVerificado:true,fechaVerificacion:new Date(ahora).toISOString(),stockCantidad:10}],...overrides};
 p.matrizInterior=construirMatriz(p,visual());return p;
}
test('contrato exacto 34 ejes; cero y null no son equivalentes',()=>{
 assert.equal(Object.values(EJES).flat().length,34);const e=vacia();e.estilo.moderno=0;assert.equal(normalizarEstetica(e).estilo.moderno,0);e.estilo.moderno='50';assert.throws(()=>normalizarEstetica(e));delete e.estilo.moderno;assert.throws(()=>normalizarEstetica(e));
});
test('CIELAB D65, blanco negro, neutralidad y Delta E',()=>{
 const white=convertirColor('#ffffff'),black=convertirColor('#000000'),red=convertirColor('#ff0000');assert.deepEqual(red.rgb,[255,0,0]);assert.equal(black.hsl[0],null);assert.ok(Math.abs(deltaE76(white,black)-100)<.01);assert.equal(armonia(black,red).puntuacion,94);assert.equal(armonia(red,convertirColor('#00ffff')).relacion,'complementaria');assert.equal(convertirColor('#fff'),null);
});
test('ejemplo del maestro y cobertura mínima',()=>{
 const e=resumirCompatibilidad({color:94,estilo:80,morfologia:85,ambiente:90,funcionalidad:null});assert.equal(e.cobertura,.9);assert.equal(e.puntuacionBase,87.44);assert.equal(e.puntuacion,83.07);assert.equal(resumirCompatibilidad({color:94,estilo:80}).puntuacion,null);
});
test('matriz incompleta no se publica; el hash no cambia con precio/stock',()=>{
 const p=catalog.items[0],m=construirMatriz(p),b=construirMatriz({...p,precio:300,estadoStock:'agotado',fechaVerificacion:'2027-01-01'});assert.equal(m.huella,b.huella);assert.equal(m.calidad.variablesValidas,0);assert.equal(m.calidad.aptaRecomendaciones,false);
});
test('20 fichas piloto reales se migran sin inventar información',()=>{
 const docs=catalog.items.map(p=>documentoPiloto(p));assert.equal(docs.length,20);assert.equal(new Set(docs.map(x=>x.sku)).size,20);assert.ok(docs.every(x=>!x.activo&&!x.publicable&&x.matrizInterior.calidad.variablesValidas===0));assert.equal(docs[0].matrizInterior.tecnica.dimensiones.alturaAsiento,null);
});
test('discrepancia cromática desactiva solo evidencia color',()=>{
 const p=product('1','sofa',100,{colorComercialHex:'#FF0000'});assert.equal(p.matrizInterior.calidad.colorConfiable,false);assert.equal(p.matrizInterior.calidad.aptaRecomendaciones,true);
});
test('restricciones antes del ranking: precio, tamaño, stock, fecha, vendedor',()=>{
 const p=product();assert.equal(restricciones(p,{cantidad:4,presupuestoTotal:399},{ahora}).ok,false);assert.equal(restricciones(p,{anchoMaxCm:49},{ahora}).ok,false);assert.equal(restricciones(p,{cantidad:11},{ahora}).ok,false);assert.equal(restricciones(p,{},{ahora:ahora+8*864e5}).ok,false);assert.equal(restricciones(p,{exterior:true},{ahora}).ok,false);assert.equal(restricciones(p,{cantidad:4,presupuestoTotal:400},{ahora}).ok,true);
 const tercero=product('2');tercero.variantes[0].vendedor='marketplace';assert.equal(buscarInterior([p,tercero],{},{ahora}).length,1);
});
test('similares misma categoría y complementos permitidos',()=>{
 const ref=product('1','sofa'),same=product('2','sofa'),table=product('3','mesa_centro'),bed=product('4','cama');
 assert.equal(similitud(ref,same).puntuacion,100);assert.equal(buscarInterior([same,table,bed],{operacion:'similares',referencia:ref},{ahora})[0].sku,'2');
 assert.equal(buscarInterior([same,table,bed],{operacion:'complementar',referencia:ref},{ahora})[0].sku,'3');assert.ok(evaluarCompatibilidad(ref,table).puntuacion>=60);
});
test('deduplicación por padre y presupuesto de conjunto en céntimos',()=>{
 const a=product('1','mesa_comedor',150,{tecnica:{categoria:'mesa_comedor',dimensiones:{ancho:140,alto:75,profundidad:90,alturaSuperficie:75}}}),b=product('2','silla_comedor',100);
 assert.equal(generarConjuntos([a,b],{grupos:[['mesa_comedor',1],['silla_comedor',4]],presupuestoTotal:549},{ahora}).length,0);
 const sets=generarConjuntos([a,b],{grupos:[['mesa_comedor',1],['silla_comedor',4]],presupuestoTotal:550},{ahora});assert.equal(sets[0].totalCentimos,55000);assert.equal(sets[0].items[1].cantidad,4);
 assert.equal(buscarInterior([b,product('3','silla_comedor',101,{productoId:'2'})],{},{ahora}).length,1);
});
test('distribución: medidas, puertas, muebles, no superposición',()=>{
 const p=product(),room={anchoCm:400,fondoCm:350,obstaculos:[{x:100,y:100,ancho:70,fondo:50}],aperturas:[{x:0,y:0,ancho:100,fondo:100}],aperturasConfirmadas:true};
 assert.equal(distribuirInterior({...room,aperturasConfirmadas:false},[{producto:p}]).estado,'faltan_medidas');
 const result=distribuirInterior(room,[{producto:p,cantidad:4}]);assert.equal(result.estado,'propuesta');assert.equal(result.ubicaciones.length,4);
 const over=(a,b)=>a.x<b.x+b.ancho&&b.x<a.x+a.ancho&&a.y<b.y+b.fondo&&b.y<a.y+a.fondo;
 for(const [i,a] of result.ubicaciones.entries()){assert.ok(a.x>=60&&a.y>=60);for(const b of [...result.ubicaciones.slice(i+1),...result.obstaculos])assert.ok(!over(a,b));}
 assert.notEqual(distribuirInterior({...room,anchoCm:150,fondoCm:150,obstaculos:[]},[{producto:p,cantidad:4}]).estado,'propuesta');
 assert.equal(validarMesaSillas(product('3','mesa_comedor'),{matrizInterior:{tecnica:{dimensiones:{ancho:50}}}},4).estado,'faltan_medidas');
});
test('clasificador literal, sin color comercial, identidad y cache con hash',async()=>{
 assert.ok(PROMPT_CLASIFICADOR.includes('VECTOR 4'));assert.ok(!promptInterior({sku:'1',colorComercial:'SECRETO_COLOR'}).includes('SECRETO_COLOR'));
 const p=product(),env={RUNWARE_API_KEY:'fixture',AISHA_PERMISO_IMAGENES:'si'},bytes=Buffer.from([255,216,1,2,3,4,5,6,7,8,9,10]),map=new Map();let calls=0;
 const fake=async()=>{calls++;return {ok:true,json:async()=>({choices:[{message:{content:JSON.stringify(visual())}}],usage:{cost:.001}})}};
 const a=await clasificarProducto(p,{bytes,mime:'image/jpeg',cache:map,env,fetchImpl:fake}),b=await clasificarProducto({...p,precio:99},{bytes,mime:'image/jpeg',cache:map,env,fetchImpl:fake});assert.equal(calls,1);assert.equal(a.calidad.variablesValidas,34);assert.equal(b.clasificacion.reutilizada,true);assert.equal(b.clasificacion.costoUsd,0);
 await assert.rejects(()=>clasificarProducto({...p,imagenVerificada:false},{bytes,mime:'image/jpeg',env,fetchImpl:fake}));
});
test('consentimiento y máximo de dos fotos por sesión',async()=>{
 const bytes=Buffer.from([255,216,1,2,3,4,5,6,7,8,9,10]),env={RUNWARE_API_KEY:'fixture'},session={};let calls=0;
 const fake=async()=>{calls++;return {ok:true,json:async()=>({choices:[{message:{content:JSON.stringify({apta:true,categoria:'silla_comedor',estetica:visual()})}}]})}};
 const params={modo:'similares',bytes,mime:'image/jpeg',env,session,fetchImpl:fake};
 await assert.rejects(()=>analizarFoto({...params,consentimiento:false}));
 await analizarFoto({...params,consentimiento:true});await analizarFoto({...params,consentimiento:true});await analizarFoto({...params,consentimiento:true,modo:'combinar'});
 await assert.rejects(()=>analizarFoto({...params,consentimiento:true,modo:'ambiente'}));assert.equal(calls,2);
});
test('Firestore fail-closed y no escribe sin confirmación',async()=>{
 assert.throws(()=>configuracionFirebase({AISHA_MUBLY_PROJECT_ID:'mubly',FIREBASE_PROJECT_ID:'auram',AISHA_FIREBASE_SERVICE_ACCOUNT:JSON.stringify({project_id:'auram',client_email:'x',private_key:'x'})}));
 await assert.rejects(()=>almacenarPiloto({id:'mubly'},[],{}));
});
test('Meta verifica HMAC y aísla cuenta; checkout bloquea cambios de vendedor',async()=>{
 const raw=Buffer.from('{}'),sig='sha256='+createHmac('sha256','test').update(raw).digest('hex');assert.equal(firmaMetaValida(raw,sig,'test'),true);assert.equal(firmaMetaValida(raw,sig,'otro'),false);
 assert.equal(eventosInstagram({object:'instagram',entry:[{id:'otra',messaging:[{message:{mid:'1'},sender:{id:'1'}}]}]},'aisha').length,0);
 const p=product(),items=[{sku:'1',cantidad:1,precioCentimos:10000}];const result=await verificarCarrito(items,[p],{ahora,revalidar:async()=>({...p.variantes[0],vendedor:'tercero'})});assert.equal(result.estado,'bloqueado');
 const change=await verificarCarrito(items,[p],{ahora,revalidar:async()=>({...p.variantes[0],precio:110})});assert.equal(change.estado,'aceptar_nuevo_precio');
});
