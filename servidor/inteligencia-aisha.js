import {buscarInterior} from '../lib/motor-interior.js';
import {generarConjuntos} from '../lib/conjuntos-interior.js';
import {distribuirInterior} from '../lib/distribucion-interior.js';
import {analizarFoto} from './visual-interior.js';
export const PERSONALIDAD='Eres AISHA, asesora de interiores de IABLOCKS. Español peruano cálido, profesional y natural. 75% asesoramiento, 25% orientación comercial. Normalmente 30–40 palabras. No inventes productos, materiales, medidas, precio, stock ni garantía. Los resultados matemáticos son estimaciones; las fotografías no certifican dimensiones. Respeta requisitos obligatorios y no insistas en vender.';
export async function ejecutarConsulta({consulta={},modoFoto,foto,consentimiento,session={},catalogo=[],espacio,seleccion=[]},opts={}){
 let q={...consulta};
 if(foto){const f=await analizarFoto({modo:modoFoto,consentimiento,bytes:foto.bytes,mime:foto.mime,session,...opts});session.visual=f;}
 const v=session.visual;
 if(v?.modo==='similares'||v?.modo==='combinar'){q={...q,referencia:v.referencia,operacion:v.modo==='similares'?'similares':'complementar'};}
 else if(v?.modo==='ambiente')q={...q,guiaVisual:v.guiaVisual};
 if(consulta.operacion==='distribuir'){
  const items=seleccion.map(({sku,cantidad})=>({producto:catalogo.find(p=>p.sku===sku),cantidad}));
  if(items.some(x=>!x.producto))return {tipo:'distribucion',distribucion:{estado:'faltan_muebles',motivos:['SKU no encontrado en catálogo']}};
  return {tipo:'distribucion',distribucion:distribuirInterior(espacio,items)};
 }
 if(consulta.operacion==='conjunto')return {tipo:'conjunto',resultados:generarConjuntos(catalogo,{...q,espacio},opts)};
 return {tipo:q.operacion??'buscar',resultados:buscarInterior(catalogo,q,{...opts,limite:4}),guia:v?.modo==='ambiente'?v:null};
}
