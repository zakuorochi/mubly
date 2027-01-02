import {catalog} from '../lib/catalog.js';
import {construirMatriz} from '../lib/matriz-interior.js';
import {distribuirInterior} from '../lib/distribucion-interior.js';
export default function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='POST')return res.status(405).json({error:'Método no permitido'});
 try{
  const body=typeof req.body==='string'?JSON.parse(req.body):req.body;
  if(!body||!Array.isArray(body.items)||body.items.length>15)return res.status(400).json({error:'Selecciona muebles y medidas válidas'});
  const items=body.items.map(x=>{const p=catalog.items.find(p=>p.sku===x.sku);return p?{producto:{...p,matrizInterior:construirMatriz(p)},cantidad:x.cantidad}:null;});
  if(items.some(x=>!x))return res.status(400).json({error:'SKU no pertenece al piloto'});
  return res.status(200).json({...distribuirInterior(body.espacio,items),soloPiloto:true});
 }catch{return res.status(400).json({error:'Datos de distribución inválidos'});}
}
