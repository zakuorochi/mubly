import {createSign} from 'node:crypto';
import {construirMatriz} from '../lib/matriz-interior.js';
// Only explicit, confirmed Mubly project credentials are permitted; no implicit ADC/project fallback.
export function configuracionFirebase(env=process.env){
 const id=env.AISHA_MUBLY_PROJECT_ID;
 if(id&&id!=='mubly-56009')throw Error('solo_se_permite_firebase_mubly_56009');
 if(!id||!env.AISHA_FIREBASE_SERVICE_ACCOUNT)throw Error('firebase_mubly_admin_no_configurado');
 const account=JSON.parse(env.AISHA_FIREBASE_SERVICE_ACCOUNT);
 if(!account.project_id||account.project_id!==id||env.FIREBASE_PROJECT_ID!==id||!account.client_email||!account.private_key)throw Error('proyecto_firebase_no_coincide');
 return {id,account};
}
const b64=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
export async function crearAccesoFirestore({env=process.env,fetchImpl=fetch}={}){
 const {id,account}=configuracionFirebase(env),now=Math.floor(Date.now()/1000),head=b64({alg:'RS256',typ:'JWT'}),claims=b64({iss:account.client_email,scope:'https://www.googleapis.com/auth/datastore',aud:'https://oauth2.googleapis.com/token',iat:now,exp:now+3600});
 const unsigned=head+'.'+claims,signature=createSign('RSA-SHA256').update(unsigned).sign(account.private_key,'base64url');
 const tokenResp=await fetchImpl('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion:unsigned+'.'+signature}),signal:AbortSignal.timeout(15000)});
 if(!tokenResp.ok)throw Error('firebase_auth_'+tokenResp.status);
 const {access_token}=await tokenResp.json();if(!access_token)throw Error('firebase_auth_sin_token');const root='projects/'+id+'/databases/(default)/documents',base='https://firestore.googleapis.com/v1/'+root;
 const request=async(path,init={})=>{const r=await fetchImpl(base+path,{...init,headers:{Authorization:'Bearer '+access_token,'Content-Type':'application/json'},signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('firestore_http_'+r.status);return r.json();};
 return {id,root,request};
}
export function firestoreValue(x){
 if(x===null||x===undefined)return {nullValue:null};if(typeof x==='boolean')return {booleanValue:x};if(typeof x==='string')return {stringValue:x};
 if(typeof x==='number'&&Number.isFinite(x))return Number.isInteger(x)?{integerValue:String(x)}:{doubleValue:x};
 if(Array.isArray(x))return {arrayValue:{values:x.map(firestoreValue)}};
 if(typeof x==='object')return {mapValue:{fields:fields(x)}};throw Error('valor_firestore_invalido');
}
const fields=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,firestoreValue(v)]));
export function fromFirestore(x){if('nullValue'in x)return null;if('stringValue'in x)return x.stringValue;if('booleanValue'in x)return x.booleanValue;if('integerValue'in x)return Number(x.integerValue);if('doubleValue'in x)return x.doubleValue;if('arrayValue'in x)return (x.arrayValue.values||[]).map(fromFirestore);if('mapValue'in x)return Object.fromEntries(Object.entries(x.mapValue.fields||{}).map(([k,v])=>[k,fromFirestore(v)]));return null;}
export function documentoPiloto(p,m=construirMatriz(p)){
 return {id:p.sku,sku:p.sku,productoId:p.productoId,titulo:p.nombre,tienda:'falabella_pe',categoria:p.categoria,subcategoria:p.subcategoria??null,imagenUrl:p.imagen,urlProducto:p.url,activo:false,estadoStock:'pendiente_revalidacion',variantes:[{sku:p.sku,color:p.matriz?.color??null,vendedor:p.vendedor,ofertaId:p.oferta??null,precio:p.precio,moneda:p.moneda,fuentePrecio:'captura_piloto',fechaVerificacion:p.fechaVerificacion,estadoStock:'pendiente_revalidacion',disponibilidad:false,precioVerificado:false}],revisionCatalogo:'piloto-1',actualizadoEn:p.fechaVerificacion,controlMatriz:{estado:m.estado},matrizInterior:m,visual:{clasificada:m.calidad.variablesValidas>0},publicable:false,alertas:[...m.calidad.alertas,'oferta_pendiente_revalidacion']};
}
export async function leerCatalogoPublicado(db,revision){
 if(typeof revision!=='string'||!/^[-a-zA-Z0-9_]{1,70}$/.test(revision))throw Error('revision_invalida');
 let items=[],pageToken;do{const q=new URLSearchParams({pageSize:'300',...(pageToken?{pageToken}:{})}),r=await db.request('/aisha_control/'+revision+'/items?'+q);items.push(...(r.documents??[]).map(d=>fromFirestore({mapValue:{fields:d.fields}})));pageToken=r.nextPageToken;if(items.length>3500)throw Error('catalogo_limite');}while(pageToken);
 return items;
}
// Pilot writes are opt-in, create-only, bounded and never publish offers or overwrite existing data.
export async function almacenarPiloto(db,items,env=process.env){
 if(env.AISHA_CONFIRMAR_ESCRITURA!=='si'||db.id!==env.AISHA_MUBLY_PROJECT_ID||!Array.isArray(items)||!items.length||items.length>20)throw Error('escritura_piloto_no_autorizada');
 if(items.some(x=>!/^\d+$/.test(x.sku)||x.activo!==false||x.publicable!==false))throw Error('documento_piloto_invalido');
 return db.request(':commit',{method:'POST',body:JSON.stringify({writes:items.map(x=>({update:{name:db.root+'/aisha_catalogo/'+x.sku,fields:fields(x)},currentDocument:{exists:false}}))})});
}
