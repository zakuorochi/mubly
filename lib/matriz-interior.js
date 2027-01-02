import {createHash} from 'node:crypto';
export const VERSION_MATRIZ=1;
export const EJES=Object.freeze({
 estilo:['moderno','contemporaneo','nordico','minimalista','industrial','clasico','rustico','japandi','vintage','bohemio'],
 morfologia:['volumen','ligerezaVisual','geometriaAngular','curvatura','horizontalidad','ornamentacion','complejidad','estampado','brillo','textura'],
 ambientes:['sala','comedor','dormitorio','recibidor','terraza','espacioPequeno','usoFamiliar','usoFormal'],
 funcionalidad:['versatilidad','comodidadAparente','facilidadLimpieza','almacenamiento','modularidad','combinabilidad']
});
export const valido=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=100;
export const texto=x=>typeof x==='string'&&x.trim()?x.trim():null;
export const positivo=x=>typeof x==='number'&&Number.isFinite(x)&&x>0?x:null;
const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().filter(k=>x[k]!==undefined).map(k=>[k,canonical(x[k])])):x;
export const hash=x=>createHash('sha256').update(Buffer.isBuffer(x)?x:JSON.stringify(canonical(x))).digest('hex');
const round=x=>Math.round(x*10000)/10000;
export function convertirColor(hex){
 if(typeof hex!=='string'||!/^#[0-9a-f]{6}$/i.test(hex))return null;
 hex=hex.toUpperCase();const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
 const [r,g,b]=rgb.map(x=>x/255),max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min,l=(max+min)/2;
 const hue=d?(60*(max===r?(g-b)/d:max===g?(b-r)/d+2:(r-g)/d+4)+360)%360:null;
 const sat=d?d/(1-Math.abs(2*l-1)):0;
 const [R,G,B]=[r,g,b].map(x=>x<=0.04045?x/12.92:((x+0.055)/1.055)**2.4);
 const f=x=>x>216/24389?Math.cbrt(x):((24389/27)*x+16)/116;
 const X=f((.4124564*R+.3575761*G+.1804375*B)/.95047),Y=f(.2126729*R+.7151522*G+.072175*B),Z=f((.0193339*R+.119192*G+.9503041*B)/1.08883);
 return {hex,rgb,hsl:[hue===null?null:round(hue),round(sat*100),round(l*100)],lab:[round(116*Y-16),round(500*(X-Y)),round(200*(Y-Z))],referencia:'sRGB/D65'};
}
export const deltaE76=(a,b)=>a?.lab?.length===3&&b?.lab?.length===3?Math.hypot(...a.lab.map((x,i)=>x-b.lab[i])):null;
export function vacia(){return {...Object.fromEntries(Object.entries(EJES).map(([g,keys])=>[g,Object.fromEntries(keys.map(k=>[k,null]))])),paletaVisual:[]};}
export function normalizarEstetica(input,{strict=true}={}){
 const e=vacia();
 if(!input||typeof input!=='object'||Array.isArray(input))throw Error('respuesta_visual_invalida');
 if(strict&&Object.keys(input).some(k=>!Object.hasOwn(e,k)))throw Error('eje_adicional');
 for(const [g,keys] of Object.entries(EJES)){
  const v=input[g];
  if(strict&&(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).some(k=>!keys.includes(k))))throw Error('vector_invalido:'+g);
  for(const k of keys){const x=v?.[k];if(strict&&x!==null&&!valido(x))throw Error('variable_invalida:'+g+'.'+k);e[g][k]=valido(x)?x:null;}
 }
 if(strict&&(!Array.isArray(input.paletaVisual)||input.paletaVisual.length>5||input.paletaVisual.some(x=>typeof x!=='string'||!convertirColor(x))))throw Error('paleta_invalida');
 e.paletaVisual=[...new Set((Array.isArray(input.paletaVisual)?input.paletaVisual:[]).map(x=>typeof x==='string'?x.toUpperCase():x?.hex).filter(x=>convertirColor(x)))].slice(0,5).map(convertirColor);
 return e;
}
const campos=['marca','modelo','nombre','descripcion','categoria','subcategoria','grupo','materialPrincipal','materialEstructura','materialTapizado','materialPatas','acabado','colorComercial','montaje','orientacion','mantenimiento','paisFabricacion'];
const medidas=['ancho','alto','profundidad','diametro','alturaAsiento','alturaSuperficie','anchoInterno','altoInterno','profundidadInterna'];
export function matrizTecnica(p){
 const a=p.matriz||{},t=p.tecnica||{},esp=p.especificacionesOriginales||[];
 const spec=n=>texto(esp.find(x=>x.nombre===n)?.valor);
 const datos={...t,marca:t.marca??p.marca,modelo:t.modelo??a.modelo,nombre:t.nombre??p.nombre??p.titulo,descripcion:t.descripcion??a.descripcion,categoria:t.categoria??p.categoria,subcategoria:t.subcategoria??p.subcategoria,grupo:t.grupo??p.categoria,materialPrincipal:t.materialPrincipal??a.material,materialTapizado:t.materialTapizado??a.tapiz,materialPatas:t.materialPatas??a.patas,colorComercial:t.colorComercial??(a.colorConflicto?null:a.color),montaje:t.montaje??a.ensamblado,paisFabricacion:t.paisFabricacion??spec('Hecho en')};
 return {sku:texto(p.sku??t.sku),productoId:texto(p.productoId??t.productoId),...Object.fromEntries(campos.map(k=>[k,texto(datos[k])])),ambientes:Array.isArray(t.ambientes)?t.ambientes.filter(x=>EJES.ambientes.includes(x)):[],
 dimensiones:Object.fromEntries(medidas.map(k=>[k,positivo((t.dimensiones??a.dimensionesCm)?.[k])])),
 pesoKg:positivo(t.pesoKg),capacidadCargaKg:positivo(t.capacidadCargaKg),numeroPlazas:positivo(t.numeroPlazas),almacenamiento:typeof t.almacenamiento==='boolean'?t.almacenamiento:null,
 fuente:{url:texto(p.url??p.urlProducto??t.fuente?.url),fechaVerificacion:texto(p.fechaVerificacion??t.fuente?.fechaVerificacion),especificaciones:esp},exteriorVerificado:t.exteriorVerificado===true};
}
export function evaluarCalidad(tecnica,estetica,p={}){
 const counts=Object.fromEntries(Object.entries(EJES).map(([g,keys])=>[g,keys.filter(k=>valido(estetica[g]?.[k])).length]));
 const n=Object.values(counts).reduce((a,b)=>a+b,0),alerts=[];
 const identidad=!!(tecnica.sku&&tecnica.productoId&&tecnica.categoria)&&!(p.sku&&p.sku!==tecnica.sku)&&!(p.productoId&&p.productoId!==tecnica.productoId)&&p.identidadVerificada===true;
 if(!identidad)alerts.push('identidad_no_verificada');
 if(p.varianteVerificada!==true)alerts.push('variante_no_verificada');
 if(p.imagenVerificada!==true)alerts.push('imagen_no_verificada');
 if(n<24)alerts.push('cobertura_estetica_baja');
 if(counts.estilo<6||counts.ambientes<4)alerts.push('ejes_insuficientes_busqueda');
 const comercial=convertirColor(p.colorComercialHex),visual=estetica.paletaVisual[0],delta=deltaE76(comercial,visual);
 if(delta!==null&&delta>30)alerts.push('discrepancia_cromatica');
 if(p.matriz?.colorConflicto)alerts.push('color_variante_en_conflicto');
 return {version:1,deltaE76:delta,umbralDeltaE:30,referenciaComercialValida:!!comercial,alertas:alerts,variablesValidas:n,variablesTotales:34,coloresDetectados:estetica.paletaVisual.length,conteos:counts,colorConfiable:!!visual&&!alerts.includes('discrepancia_cromatica')&&!alerts.includes('color_variante_en_conflicto'),aptaRecomendaciones:identidad&&p.varianteVerificada===true&&p.imagenVerificada===true&&n>=24&&counts.estilo>=6&&counts.ambientes>=4};
}
export function construirMatriz(p,visual=null,meta={}){
 const tecnica=matrizTecnica(p),estetica=visual?normalizarEstetica(visual):vacia(),calidad=evaluarCalidad(tecnica,estetica,p);
 // Commercial timestamps, price and stock must not invalidate visual reuse.
 const {fuente,...estatica}=tecnica;
 const huella=hash({version:VERSION_MATRIZ,tecnica:estatica,imagen:p.imagen??p.imagenUrl??null});
 return {version:VERSION_MATRIZ,huella,tecnica,estetica,estado:calidad.aptaRecomendaciones?'apta':'por_revisar',calidad,clasificacion:meta};
}
