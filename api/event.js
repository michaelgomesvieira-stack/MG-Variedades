import {json,SHOPS} from '../lib/price-search.js';
import {limit,clientKey,count,sameOrigin,smallJSON} from '../lib/infrastructure.js';
export default {async fetch(request){
 if(request.method!=='POST')return json({error:'Método não permitido.'},405);
 if(!sameOrigin(request))return json({error:'Origem inválida.'},403);
 const env=process.env;
 if(!await limit(env,'event:'+clientKey(request,env),60,60))return json({error:'Limite atingido.'},429);
 try{
   const data=await smallJSON(request,2048);
   if(!['visit','click','affiliate_click','favorite'].includes(data.event))return json({error:'Evento inválido.'},400);
   const shop=SHOPS.some(s=>s.id===data.shop)?data.shop:'all';
   await count(env,data.event,shop);return json({ok:true});
 }catch{return json({error:'Dados inválidos.'},400)}
}};
