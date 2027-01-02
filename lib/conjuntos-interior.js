import {buscarInterior,centimos} from './motor-interior.js';
import {evaluarCompatibilidad} from './compatibilidad-interior.js';
import {distribuirInterior,validarMesaSillas} from './distribucion-interior.js';
export const PLANTILLAS={sala:[['sofa',1],['sillon',1],['mesa_centro',1],['mesa_auxiliar',1],['alfombra',1]],comedor:[['mesa_comedor',1],['silla_comedor',4],['aparador',1]],dormitorio:[['cama',1],['velador',2],['comoda',1]]};
export function generarConjuntos(productos,{grupos,ambiente,presupuestoTotal,referencias=[],espacio,...q}={},opts={}){
 grupos=grupos??PLANTILLAS[ambiente];if(!Array.isArray(grupos)||!grupos.length||grupos.length>8||grupos.some(g=>!Array.isArray(g)||typeof g[0]!=='string'||!Number.isInteger(g[1])||g[1]<1||g[1]>12))return [];
 const budget=presupuestoTotal==null?Infinity:centimos(presupuestoTotal);if(budget===null)return [];
 const memo=new Map(),comp=(a,b)=>{const key=[a.sku??'ref',b.sku??'ref'].sort().join('|');if(!memo.has(key))memo.set(key,evaluarCompatibilidad(a,b,{...q,ambiente}));return memo.get(key)};
 let beam=[{items:[],totalCentimos:0,pares:[],relevancias:[],puntuacion:null}];
 for(const [categoria,cantidad] of grupos){const candidates=buscarInterior(productos,{...q,ambiente,categorias:[categoria],cantidad,presupuestoTotal},{...opts,limite:20}),next=[];
  for(const state of beam)for(const c of candidates){
   if(state.items.some(i=>i.producto.productoId===c.producto.productoId)||state.totalCentimos+c.totalCentimos>budget)continue;
   const prs=[...referencias,...state.items.map(x=>x.producto)].map(p=>comp(p,c.producto).puntuacion);
   if(prs.some(x=>x===null||x<45))continue;
   const pares=[...state.pares,...prs],relevancias=[...state.relevancias,...(c.puntuacion!=null?[c.puntuacion]:[])];
   const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null,p=avg(pares),r=avg(relevancias),score=p===null?r:r===null?p:.75*p+.25*r;
   next.push({items:[...state.items,{producto:c.producto,cantidad,subtotalCentimos:c.totalCentimos}],totalCentimos:state.totalCentimos+c.totalCentimos,pares,relevancias,puntuacion:score,compatibilidad:p});
  }beam=next.sort((a,b)=>(b.puntuacion??-1)-(a.puntuacion??-1)||a.totalCentimos-b.totalCentimos).slice(0,40);if(!beam.length)return [];
 }
 return beam.filter(s=>s.compatibilidad!=null&&s.compatibilidad>=60).map(s=>{
  const mesa=s.items.find(i=>i.producto.matrizInterior.tecnica.categoria==='mesa_comedor'),silla=s.items.find(i=>i.producto.matrizInterior.tecnica.categoria==='silla_comedor');
  const comedor=mesa&&silla?validarMesaSillas(mesa.producto,silla.producto,silla.cantidad):null;
  return {...s,validacionComedor:comedor,distribucion:espacio?distribuirInterior(espacio,s.items):null};
 }).filter(s=>s.validacionComedor?.estado!=='incompatible'&&(!espacio||s.distribucion?.estado==='propuesta')).slice(0,10);
}
