import {readFile,writeFile} from 'node:fs/promises';
import {documentoPiloto,crearAccesoFirestore,almacenarPiloto} from '../servidor/catalogo.js';
import {clasificarProducto} from '../servidor/visual-interior.js';
const catalog=JSON.parse(await readFile(new URL('../data/catalog.json',import.meta.url),'utf8'));
const env=process.env,args=new Set(process.argv.slice(2)),clasificar=args.has('--clasificar'),escribir=args.has('--escribir');
if(escribir&&env.AISHA_CONFIRMAR_ESCRITURA!=='si')throw Error('Escritura no autorizada');
if(clasificar&&env.AISHA_PERMISO_IMAGENES!=='si')throw Error('Confirma permiso para analizar fotografías comerciales');
let evidencia={};
if(clasificar){
 // Each record must have fresh, independently verified seller, SKU, variant, image and source.
 if(!env.AISHA_EVIDENCIA_PILOTO)throw Error('Falta archivo local de evidencia comercial y fotos verificadas');
 evidencia=JSON.parse(await readFile(env.AISHA_EVIDENCIA_PILOTO,'utf8'));
}
const db=escribir?await crearAccesoFirestore({env}):null;
const docs=[],report=[];let stop=false;
for(const original of catalog.items.slice(0,20)){
 const p={...original};let matriz=null,err=null;
 const proof=evidencia[p.sku];
 if(clasificar&&!stop){
  try{
   const ts=Date.parse(proof?.fechaVerificacion);
   if(!proof||proof.sku!==p.sku||proof.productoId!==p.productoId||proof.vendedor!=='FALABELLA_PERU'||proof.imagen!==p.imagen||proof.identidadVerificada!==true||proof.varianteVerificada!==true||proof.imagenVerificada!==true||!Number.isFinite(ts)||ts>Date.now()||Date.now()-ts>86400000)throw Error('evidencia_comercial_pendiente');
   const bytes=await readFile(proof.archivoFoto);
   matriz=await clasificarProducto({...p,identidadVerificada:true,varianteVerificada:true,imagenVerificada:true,colorComercialHex:proof.colorComercialHex},{bytes,mime:proof.mime,env});
  }catch(e){err=String(e.message).slice(0,100);if(/proveedor_http_(401|402|403|429)/.test(err))stop=true;}
 }
 const doc=documentoPiloto(p,matriz??undefined);docs.push(doc);
 report.push({sku:p.sku,estado:doc.matrizInterior.estado,variables:doc.matrizInterior.calidad.variablesValidas,alertas:doc.alertas,error:err??(clasificar&&stop?'aplazado':'')});
}
const out=env.AISHA_PILOTO_SALIDA||'piloto-interior-local.json';
await writeFile(out,JSON.stringify({modo:clasificar?'clasificacion':'auditoria_sin_ia',total:docs.length,publicadas:0,report,docs},null,2));
if(db)await almacenarPiloto(db,docs,env);
console.log(JSON.stringify({total:docs.length,clasificadas:docs.filter(x=>x.visual.clasificada).length,aptas:docs.filter(x=>x.matrizInterior.calidad.aptaRecomendaciones).length,publicadas:0,escritas:db?docs.length:0,archivo:out}));
