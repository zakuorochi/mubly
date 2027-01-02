import {EJES,valido,positivo,convertirColor,deltaE76} from './matriz-interior.js';
import {evaluarCompatibilidad,COMPLEMENTOS} from './compatibilidad-interior.js';
export const VIGENCIA_MS=7*86400000;
export const centimos=x=>typeof x==='number'&&Number.isFinite(x)&&x>0&&x<=1e7?Math.round(x*100):null;
const m=p=>p.matrizInterior??p;
const norm=x=>typeof x==='string'?x.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim():'';
const domin=p=>m(p).calidad?.colorConfiable===false?null:m(p).estetica?.paletaVisual?.[0];
export function oferta(p,{ahora=Date.now(),cantidad=1}={}){
 // An exact SKU's offer, never a sibling variant. Historical snapshots do not constitute availability.
 if(!Number.isInteger(cantidad)||cantidad<1||cantidad>100||p.activo!==true||p.publicable!==true||m(p).calidad?.aptaRecomendaciones!==true)return null;
 const v=(p.variantes||[]).find(x=>x.sku===p.sku);
 if(!v||v.vendedor!=='FALABELLA_PERU'||v.estadoStock!=='disponible'||v.disponibilidad!==true||v.precioVerificado!==true||v.moneda!=='PEN'||!v.ofertaId)return null;
 const ts=Date.parse(v.fechaVerificacion);if(!Number.isFinite(ts)||ts>ahora||ahora-ts>VIGENCIA_MS)return null;
 const precio=centimos(v.precio);
 if(precio===null||cantidad>1&&(!Number.isInteger(v.stockCantidad)||v.stockCantidad<cantidad))return null;
 if(Number.isInteger(v.stockCantidad)&&v.stockCantidad<cantidad)return null;
 return {...v,precioCentimos:precio};
}
export function restricciones(p,q={},opts={}){
 const reasons=[],t=m(p).tecnica||{},d=t.dimensiones||{},cantidad=q.cantidad??1,v=oferta(p,{...opts,cantidad});
 if(!v)reasons.push('oferta_no_verificada');
 if(Array.isArray(q.categorias)&&q.categorias.length&&!q.categorias.includes(t.categoria))reasons.push('categoria');
 for(const [k,key] of [['anchoMaxCm','ancho'],['altoMaxCm','alto'],['profundidadMaxCm','profundidad']])if(q[k]!=null&&(!positivo(q[k])||!positivo(d[key])||d[key]>q[k]))reasons.push(k);
 if(q.presupuestoTotal!=null&&(!centimos(q.presupuestoTotal)||!v||v.precioCentimos*cantidad>centimos(q.presupuestoTotal)))reasons.push('presupuesto_total');
 if(q.presupuestoUnitario!=null&&(!centimos(q.presupuestoUnitario)||!v||v.precioCentimos>centimos(q.presupuestoUnitario)))reasons.push('presupuesto_unitario');
 if(q.exterior===true&&t.exteriorVerificado!==true)reasons.push('exterior_no_verificado');
 if(q.orientacion&&norm(t.orientacion)!==norm(q.orientacion))reasons.push('orientacion');
 for(const [k,value] of Object.entries(q.requisitos||{})){
  if(!['materialPrincipal','materialTapizado','materialEstructura','acabado','marca','colorComercial','montaje'].includes(k)||!norm(value)||norm(t[k])!==norm(value))reasons.push('requisito:'+k);
 }
 return {ok:!reasons.length,motivos:reasons,oferta:v,cantidad,totalCentimos:v?v.precioCentimos*cantidad:null};
}
export function similitud(a,b){
 const A=m(a),B=m(b);let suma=0,peso=0;const add=(x,w)=>{suma+=x*w;peso+=w};
 for(const [g,keys] of Object.entries(EJES))for(const k of keys){const x=A.estetica?.[g]?.[k],y=B.estetica?.[g]?.[k];if(valido(x)&&valido(y))add(Math.max(0,1-Math.abs(x-y)/65),1);}
 for(const k of ['categoria','materialPrincipal','materialTapizado','materialEstructura','materialPatas','acabado']){const x=norm(A.tecnica?.[k]),y=norm(B.tecnica?.[k]);if(x&&y)add(Number(x===y),4);}
 const delta=deltaE76(domin(a),domin(b));if(delta!==null)add(Math.max(0,1-delta/90),18);
 return {puntuacion:(suma+Math.max(0,12-peso)*.5)/Math.max(12,peso)*100,evidencia:peso};
}
export function relevancia(p,q={}){
 const M=m(p),scores=[];
 for(const [key,v] of Object.entries(q.ejes||{})){const [g,k]=key.split('.');const x=M.estetica?.[g]?.[k];if(EJES[g]?.includes(k)&&valido(v)&&valido(x))scores.push(100-Math.abs(x-v));}
 if(q.estilo&&valido(M.estetica?.estilo?.[q.estilo]))scores.push(M.estetica.estilo[q.estilo]);
 if(q.ambiente&&valido(M.estetica?.ambientes?.[q.ambiente]))scores.push(M.estetica.ambientes[q.ambiente]);
 if(q.color){const d=deltaE76(domin(p),convertirColor(q.color));if(d!==null)scores.push(Math.max(0,100-d*1.7));}
 for(const [k,v] of Object.entries(q.preferencias||{}))if(norm(v)&&norm(M.tecnica?.[k]))scores.push(norm(v)===norm(M.tecnica[k])?100:0);
 return scores.length?scores.reduce((s,x)=>s+x,0)/scores.length:null;
}
function visual(p,q){
 const g=q.guiaVisual;if(!g)return null;const ejes={...g.ejes,...g.porGrupo?.[m(p).tecnica?.categoria]},pref=q.ejes||{};
 for(const k of Object.keys(pref))delete ejes[k];if(q.estilo)delete ejes['estilo.'+q.estilo];if(q.ambiente)delete ejes['ambientes.'+q.ambiente];
 let scores=[];const er=relevancia(p,{ejes});if(er!==null)scores.push(er);
 if(!q.color&&!q.requisitos?.colorComercial){let c=(Array.isArray(g.paleta)?g.paleta:[]).slice(0,5).map(hex=>relevancia(p,{color:hex})).filter(x=>x!==null);if(c.length)scores.push(Math.max(...c));}
 return scores.length?scores.reduce((s,x)=>s+x,0)/scores.length:null;
}
export function buscarInterior(productos,q={},opts={}){
 const ref=q.referencia,cat=ref?m(ref).tecnica?.categoria:null,mode=q.operacion??'buscar',seen=new Set();
 if((mode==='similares'||mode==='complementar')&&(!ref||!cat))return [];
 const ranked=[];
 for(const p of productos){if(p.sku===ref?.sku)continue;const c=m(p).tecnica?.categoria;
  if(mode==='similares'&&c!==cat||mode==='complementar'&&!COMPLEMENTOS[cat]?.includes(c)&&!COMPLEMENTOS[c]?.includes(cat))continue;
  const check=restricciones(p,q,opts);if(!check.ok)continue;
  let score=relevancia(p,q);const vi=visual(p,q);if(vi!==null)score=score===null?vi:.8*score+.2*vi;
  let comp=null,sim=null;
  if(mode==='similares'){sim=similitud(p,ref);if(sim.evidencia<12)continue;score=score===null?sim.puntuacion:.65*sim.puntuacion+.35*score;}
  if(mode==='complementar'){comp=evaluarCompatibilidad(ref,p,q);if(comp.puntuacion===null||comp.puntuacion<60)continue;score=score===null?comp.puntuacion:.75*comp.puntuacion+.25*score;}
  ranked.push({producto:p,sku:p.sku,puntuacion:score,compatibilidad:comp,similitud:sim,totalCentimos:check.totalCentimos,cantidad:check.cantidad});
 }
 return ranked.sort((a,b)=>(b.puntuacion??-1)-(a.puntuacion??-1)||a.totalCentimos-b.totalCentimos||a.sku.localeCompare(b.sku)).filter(x=>{const id=x.producto.productoId??x.sku;if(seen.has(id))return false;seen.add(id);return true;}).slice(0,Math.min(100,Math.max(1,opts.limite??20)));
}
