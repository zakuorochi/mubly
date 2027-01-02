import {createHmac,timingSafeEqual} from 'node:crypto';
export function firmaMetaValida(raw,signature,secret){
 if(!Buffer.isBuffer(raw)||typeof signature!=='string'||!/^sha256=[0-9a-f]{64}$/i.test(signature)||typeof secret!=='string'||!secret)return false;
 return timingSafeEqual(Buffer.from(signature.slice(7),'hex'),createHmac('sha256',secret).update(raw).digest());
}
export function verificarDesafio(query,token){
 if(!token||query['hub.mode']!=='subscribe'||query['hub.verify_token']!==token||typeof query['hub.challenge']!=='string')return null;
 return query['hub.challenge'];
}
export function eventosInstagram(payload,cuenta){
 if(!cuenta||payload?.object!=='instagram'||!Array.isArray(payload.entry))return [];
 return payload.entry.filter(e=>String(e.id)===String(cuenta)).flatMap(e=>(e.messaging??[]).filter(x=>x.message?.mid&&!x.message.is_echo&&x.sender?.id&&String(x.recipient?.id)===String(cuenta)).map(x=>({id:String(x.message.mid),sesion:'instagram:'+String(cuenta)+':'+String(x.sender.id),usuario:String(x.sender.id),texto:typeof x.message.text==='string'?x.message.text.slice(0,1800):'',tieneFoto:Array.isArray(x.message.attachments)&&x.message.attachments.some(a=>a.type==='image')})));
}
// Transport is intentionally not registered publicly until account credentials, durable
// idempotency, consent, session isolation, reply window and messaging permissions are verified.
