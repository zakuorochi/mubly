import {positivo} from './matriz-interior.js';
const overlap=(a,b)=>a.x<b.x+b.ancho&&a.x+a.ancho>b.x&&a.y<b.y+b.fondo&&a.y+a.fondo>b.y;
const inside=(a,w,h)=>a.x>=0&&a.y>=0&&a.x+a.ancho<=w&&a.y+a.fondo<=h;
const rect=r=>r&&Number.isFinite(r.x)&&Number.isFinite(r.y)&&positivo(r.ancho)&&positivo(r.fondo);
const dims=p=>(p.matrizInterior??p).tecnica?.dimensiones;
const gap=(a,b,g)=>!overlap({x:a.x-g,y:a.y-g,ancho:a.ancho+2*g,fondo:a.fondo+2*g},b);
/**
 * Conservative rectangular-room layout (centimeters). No inferred dimensions.
 * Perimeter corridors and explicit obstacle/door swing rectangles remain clear.
 * Result is a conceptual arrangement, not an architectural or accessibility certification.
 */
export function distribuirInterior(espacio,items,{pasoCm=60,maxNodos=25000}={}){
 const w=positivo(espacio?.anchoCm),h=positivo(espacio?.fondoCm);
 if(!w||!h||w>2000||h>2000||!positivo(pasoCm)||pasoCm<40||pasoCm>150)return {estado:'faltan_medidas',motivos:['ancho y fondo del ambiente en cm; paso válido']};
 if(!Array.isArray(espacio.obstaculos)||!Array.isArray(espacio.aperturas)||espacio.aperturasConfirmadas!==true)return {estado:'faltan_medidas',motivos:['ubica puertas, ventanas bajas, aperturas y muebles que se conservan; confirma si no existen']};
 const blocked=[...espacio.obstaculos,...espacio.aperturas];
 if(blocked.length>30||blocked.some(r=>!rect(r)||!inside(r,w,h)))return {estado:'faltan_medidas',motivos:['obstáculos y aperturas deben tener x, y, ancho y fondo válidos']};
 const pieces=[];
 if(!Array.isArray(items)||!items.length)return {estado:'sin_muebles',motivos:['falta mobiliario seleccionado']};
 for(const {producto,cantidad=1} of items){const d=dims(producto),a=positivo(d?.ancho)??positivo(d?.diametro),b=positivo(d?.profundidad)??positivo(d?.diametro);
  if(!a||!b||!Number.isInteger(cantidad)||cantidad<1||cantidad>12||!producto.sku)return {estado:'faltan_medidas',motivos:['huella comercial verificada y cantidad de cada mueble']};
  for(let i=0;i<cantidad;i++)pieces.push({sku:producto.sku,nombre:producto.titulo??producto.nombre??producto.sku,ancho:a,fondo:b,unidad:i+1,giroPermitido:!['seccional'].includes((producto.matrizInterior??producto).tecnica?.categoria)});
 }
 if(pieces.length>15)return {estado:'limite_piloto',motivos:['máximo 15 piezas por distribución']};
 pieces.sort((a,b)=>b.ancho*b.fondo-a.ancho*a.fondo);
 let nodes=0;const placed=[];
 function walk(i){
  if(i===pieces.length)return true;if(nodes>=maxNodos)return false;
  const p=pieces[i],orientaciones=[[p.ancho,p.fondo,0]];if(p.giroPermitido&&p.ancho!==p.fondo)orientaciones.push([p.fondo,p.ancho,90]);
  // Candidate corners on 10 cm grid plus edges of placed rectangles and room.
  for(const [ancho,fondo,rotacion] of orientaciones){
   // Interior perimeter reserves a continuous circulation ring.
   for(let y=pasoCm;y+fondo<=h-pasoCm;y+=10)for(let x=pasoCm;x+ancho<=w-pasoCm;x+=10){
    if(++nodes>maxNodos)return false;
    const r={sku:p.sku,nombre:p.nombre,unidad:p.unidad,x,y,ancho,fondo,rotacion};
    if(blocked.some(o=>overlap(r,o))||placed.some(o=>!gap(r,o,pasoCm)))continue;
    placed.push(r);if(walk(i+1))return true;placed.pop();
   }
  }return false;
 }
 const ok=walk(0);
 return {estado:ok?'propuesta':nodes>=maxNodos?'busqueda_limitada':'sin_distribucion_en_piloto',ambiente:{anchoCm:w,fondoCm:h},pasoCm,ubicaciones:ok?placed:[],obstaculos:blocked,advertencia:'Propuesta de huellas rectangulares, no certificación. Verifica paso real, accesos, apertura de cajones, alturas y holguras. Puede excluir distribuciones más eficientes.'};
}
export function validarMesaSillas(mesa,silla,cantidad){
 const t=dims(mesa),s=dims(silla),a=positivo(t?.ancho),b=positivo(t?.profundidad),as=positivo(s?.ancho),seat=positivo(s?.alturaAsiento),top=positivo(t?.alturaSuperficie);
 if(!a||!b||!as||!seat||!top||!Number.isInteger(cantidad)||cantidad<1)return {estado:'faltan_medidas',motivos:['superficie de mesa, ancho y altura de asiento, altura de superficie']};
 const diferencia=top-seat,capacidad=2*Math.floor(a/(as+10))+2*Math.floor(b/(as+10));
 return {estado:diferencia>=25&&diferencia<=35&&capacidad>=cantidad?'aproximada':'incompatible',diferenciaCm:diferencia,capacidadEstimada:capacidad,advertencia:'Comprueba espacio libre entre patas y faldón, rodillas, extracción de sillas y circulación. La estimación no garantiza capacidad real.'};
}
