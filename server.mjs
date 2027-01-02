import http from 'node:http';
import fs from 'node:fs/promises';
import chat from './api/chat.js';
import catalog from './api/catalog.js';
import status from './api/status.js';
import distribucion from './api/distribucion.js';
const routes={'/api/chat':chat,'/api/catalog':catalog,'/api/status':status,'/api/distribucion':distribucion};
const files={'/':'index.html','/index.html':'index.html','/app.js':'app.js','/styles.css':'styles.css'};
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'};
const server=http.createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('Referrer-Policy','no-referrer');
 res.status=function(code){res.statusCode=code;return res};
 res.json=function(v){res.setHeader('Content-Type','application/json; charset=utf-8');res.end(JSON.stringify(v))};
 try{
  if(routes[path]){
   if(req.method==='POST'){
    let chunks=[],n=0;
    for await(const b of req){n+=b.length;if(n>2_000_000){res.status(413).json({error:'Solicitud demasiado grande'});return;}chunks.push(b);}
    try{req.body=JSON.parse(Buffer.concat(chunks).toString())}catch{res.status(400).json({error:'JSON inválido'});return;}
   }
   await routes[path](req,res);return;
  }
  if(req.method==='GET'&&files[path]){
   let f=files[path];res.setHeader('Content-Type',types[f.slice(f.lastIndexOf('.'))]);res.end(await fs.readFile(new URL('public/'+f,import.meta.url)));return;
  }
  res.status(404).json({error:'No encontrado'});
 }catch{if(!res.writableEnded)res.status(500).json({error:'Error de servidor'});}
});
server.listen(Number(process.env.PORT)||3000,'127.0.0.1',()=>console.log('AISHA local: http://127.0.0.1:'+server.address().port));
