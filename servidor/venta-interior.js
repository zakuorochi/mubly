import {oferta,centimos} from '../lib/motor-interior.js';
// Commercial checkout requires a fresh seller/offer verification, not just catalog memory.
export async function verificarCarrito(items,productos,{revalidar,ahora=Date.now()}={}){
 if(!Array.isArray(items)||items.length>30||typeof revalidar!=='function')return {estado:'no_configurado',totalCentimos:null,items:[]};
 const seen=new Set(),actuales=[],problemas=[];
 for(const item of items){
  if(!item||seen.has(item.sku)||!Number.isInteger(item.cantidad)||item.cantidad<1||item.cantidad>100){problemas.push('item_invalido');continue;}seen.add(item.sku);
  const p=productos.find(p=>p.sku===item.sku),v=p&&oferta(p,{cantidad:item.cantidad,ahora});
  if(!v){problemas.push(item.sku+': no disponible');continue;}
  let nuevo;try{nuevo=await revalidar(p,v,item.cantidad);}catch{problemas.push(item.sku+': revalidación fallida');continue;}
  if(nuevo?.sku!==item.sku||nuevo.ofertaId!==v.ofertaId||nuevo.vendedor!=='FALABELLA_PERU'||nuevo.disponibilidad!==true||nuevo.precioVerificado!==true||nuevo.moneda!=='PEN'||(Number.isInteger(nuevo.stockCantidad)?nuevo.stockCantidad<item.cantidad:item.cantidad>1)){problemas.push(item.sku+': variante, vendedor o stock no confirmados');continue;}
  const precio=centimos(nuevo.precio);if(precio===null){problemas.push(item.sku+': precio sin confirmar');continue;}
  actuales.push({sku:item.sku,ofertaId:v.ofertaId,cantidad:item.cantidad,precioCentimos:precio,subtotalCentimos:precio*item.cantidad,cambioPrecio:precio!==item.precioCentimos});
 }
 return {estado:problemas.length?'bloqueado':actuales.some(x=>x.cambioPrecio)?'aceptar_nuevo_precio':'verificado',items:actuales,totalCentimos:actuales.reduce((s,x)=>s+x.subtotalCentimos,0),problemas};
}
