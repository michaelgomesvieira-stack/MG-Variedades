import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname} from 'node:path';
import search from '../api/search.js';
import status from '../api/status.js';
import event from '../api/event.js';
import admin from '../api/admin.js';
import alerts from '../api/alerts.js';
import history from '../api/history.js';
import cep from '../api/cep.js';
import cron from '../api/cron.js';
const files=new Set(['index.html','admin.html','app.js','search-assist.js','admin.js','sw.js','styles.css','manifest.webmanifest','mg-favicon.png','favicon.ico','mg-apple-touch-icon.png','mg-icon-192.png','mg-icon-512.png','mg-icon-maskable-512.png']);
const api={search,status,event,admin,alerts,history,cep,cron};
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.ico':'image/x-icon','.webmanifest':'application/manifest+json'};
const port=Number(process.env.PORT)||3000;
createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost:'+port),key=url.pathname.replace(/^\/api\//,'');
  let response;
  if(url.pathname.startsWith('/api/')&&api[key]){
   const chunks=[];let total=0;for await(const chunk of req){total+=chunk.length;if(total>16384){res.writeHead(413);res.end('Payload grande');return}chunks.push(chunk)}
   const request=new Request(url,{method:req.method,headers:req.headers,body:['GET','HEAD'].includes(req.method)?undefined:Buffer.concat(chunks)});
   response=await api[key].fetch(request);
  }else{
   const file=url.pathname==='/'?'index.html':url.pathname.slice(1);
   if(files.has(file))response=new Response(await readFile(new URL('../public/'+file,import.meta.url)),{headers:{'content-type':types[extname(file)]}});
   else response=new Response('Não encontrado',{status:404});
  }
  res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));
 }catch{res.writeHead(500,{'content-type':'text/plain; charset=utf-8'});res.end('Erro ao processar a solicitação.')}
}).listen(port,'127.0.0.1',()=>console.log('MG VARIEDADES: http://localhost:'+port));
