import { askDeepSeek, RequestError } from '../lib/agent.js';
export default async function handler(req,res){
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='POST') {res.setHeader('Allow','POST');return res.status(405).json({error:'Método no permitido'});}
  try {
    let body=req.body;if(typeof body==='string'){if(body.length>2_000_000) return res.status(413).json({error:'Solicitud demasiado grande'});body=JSON.parse(body);}
    const result=await askDeepSeek(body,{token:req.headers['x-aisha-pilot-token']});
    return res.status(200).json(result);
  }catch(e){return res.status(e instanceof RequestError?e.status:500).json({error:e instanceof RequestError?e.message:'Error interno de AISHA. Intenta otra vez.'});}
}
