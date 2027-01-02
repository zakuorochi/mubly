import {EJES,valido,convertirColor} from './matriz-interior.js';
export const PESOS=Object.freeze({color:30,estilo:25,morfologia:20,ambiente:15,funcionalidad:10});
export const COMPLEMENTOS=Object.freeze({sofa:['mesa_centro','sillon','alfombra','mesa_auxiliar','mueble_tv'],seccional:['mesa_centro','sillon','alfombra','mesa_auxiliar','mueble_tv'],mesa_comedor:['silla_comedor','banca','aparador'],silla_comedor:['mesa_comedor','aparador'],cama:['velador','comoda','cabecera'],sillon:['mesa_auxiliar','alfombra','sofa','seccional'],mueble_tv:['sofa','seccional','mesa_centro'],aparador:['mesa_comedor','decoracion','silla_comedor'],velador:['cama','comoda'],mesa_centro:['sofa','seccional','mueble_tv'],mesa_auxiliar:['sofa','seccional','sillon'],alfombra:['sofa','seccional','sillon'],comoda:['cama','velador'],cabecera:['cama'],banca:['mesa_comedor'],decoracion:['aparador']});
const media=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null,par=(a,b,k)=>valido(a?.[k])&&valido(b?.[k]),r=x=>x===null?null:Math.round(x*100)/100;
export function armonia(a,b){
 a=convertirColor(a?.hex??a);b=convertirColor(b?.hex??b);
 if(!a||!b)return {puntuacion:null,relacion:'color_no_confirmado'};
 const [h1,s1,l1]=a.hsl,[h2,s2,l2]=b.hsl,n1=Math.hypot(...a.lab.slice(1))<=12||s1<=12,n2=Math.hypot(...b.lab.slice(1))<=12||s2<=12;
 if(n1&&n2)return {puntuacion:r(Math.min(100,85+Math.abs(l1-l2)*.15)),relacion:'neutros'};
 if(n1||n2)return {puntuacion:94,relacion:'neutro_con_color'};
 const d=Math.min(Math.abs(h1-h2),360-Math.abs(h1-h2)),sat=(s1+s2)/2;
 let [puntuacion,relacion]=d<=15?[94,'monocromatica']:d<=45?[91,'analoga']:d>=165?[90,'complementaria']:d>=105&&d<=135?[85,'triadica']:d>=145?[86,'contraste_armonico']:[76,'contraste_libre'];
 if(sat>75&&d>45)puntuacion-=(sat-75)*.3;return {puntuacion:r(puntuacion),relacion};
}
export function jaccard(a,b,keys,objetivo){
 const known=keys.filter(k=>par(a,b,k));const den=known.reduce((s,k)=>s+Math.max(a[k],b[k]),0);
 if(known.length<3||!den)return null;
 const j=100*known.reduce((s,k)=>s+Math.min(a[k],b[k]),0)/den;
 return objetivo?(par(a,b,objetivo)?j*.4+Math.min(a[objetivo],b[objetivo])*.6:null):j;
}
export function resumirCompatibilidad(detalle,noAplicables=[]){
 const aplicables=Object.keys(PESOS).filter(k=>!noAplicables.includes(k)),conocidos=aplicables.filter(k=>valido(detalle[k])),pesoAplicable=aplicables.reduce((s,k)=>s+PESOS[k],0),pesoConocido=conocidos.reduce((s,k)=>s+PESOS[k],0);
 const cobertura=pesoAplicable?pesoConocido/pesoAplicable:0,base=pesoConocido?conocidos.reduce((s,k)=>s+detalle[k]*PESOS[k],0)/pesoConocido:null;
 return {version:1,puntuacion:cobertura>=.6&&base!==null?r(base*(.5+.5*cobertura)):null,puntuacionBase:r(base),cobertura,detalle,desconocidas:aplicables.filter(k=>!conocidos.includes(k)),noAplicables,motivos:cobertura<.6?['cobertura_insuficiente']:[]};
}
const mat=p=>p.matrizInterior??p;
const color=p=>p.calidad?.colorConfiable===false?null:p.estetica?.paletaVisual?.[0];
export function evaluarCompatibilidad(pa,pb,ctx={}){
 const a=mat(pa),b=mat(pb),A=a.estetica||{},B=b.estetica||{},ca=a.tecnica?.categoria,cb=b.tecnica?.categoria;
 const c=armonia(color(a),color(b)),es=jaccard(A.estilo,B.estilo,EJES.estilo,ctx.estilo);
 const ma=A.morfologia,mb=B.morfologia,same=ca===cb&&(ca==='velador'||ca==='silla_comedor');
 let morph=['brillo','ornamentacion','estampado','complejidad'].filter(k=>par(ma,mb,k)).map(k=>same?100-Math.abs(ma[k]-mb[k]):100-Math.min(ma[k],mb[k])*.65);
 if(['sofa','seccional','sillon'].includes(ca)&&['mesa_centro','mesa_auxiliar'].includes(cb)&&valido(ma?.volumen)&&valido(mb?.ligerezaVisual))morph.push(100-Math.abs(ma.volumen-mb.ligerezaVisual)*.65);
 else if(['sofa','seccional','sillon'].includes(cb)&&['mesa_centro','mesa_auxiliar'].includes(ca)&&valido(mb?.volumen)&&valido(ma?.ligerezaVisual))morph.push(100-Math.abs(mb.volumen-ma.ligerezaVisual)*.65);
 const amb=EJES.ambientes.filter(k=>par(A.ambientes,B.ambientes,k));const ambiente=ctx.ambiente?(amb.includes(ctx.ambiente)?Math.min(A.ambientes[ctx.ambiente],B.ambientes[ctx.ambiente]):null):amb.length>=3?Math.max(...amb.map(k=>Math.min(A.ambientes[k],B.ambientes[k]))):null;
 const f=EJES.funcionalidad.filter(k=>par(A.funcionalidad,B.funcionalidad,k)).map(k=>Math.min(A.funcionalidad[k],B.funcionalidad[k]));
 return {...resumirCompatibilidad({color:c.puntuacion,estilo:es,morfologia:media(morph),ambiente,funcionalidad:media(f)},ctx.funcionalidadNoAplicable===true?['funcionalidad']:[]),armoniaCromatica:c.relacion,complementoEstructural:!!(COMPLEMENTOS[ca]?.includes(cb)||COMPLEMENTOS[cb]?.includes(ca))};
}
