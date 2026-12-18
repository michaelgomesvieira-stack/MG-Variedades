import {json} from '../lib/price-search.js';
import {DB,db,hash,limit,clientKey} from '../lib/infrastructure.js';
export default {async fetch(request){
 if(request.method!=='GET')return json({error:'Método não permitido.'},405);
 const env=process.env,offer=new URL(request.url).searchParams.get('offer')||'';
 if(!/^[a-f0-9]{32}$/.test(offer))return json({points:[]},400);
 if(!DB(env))return json({points:[],scope:'local'});
 if(!await limit(env,'history:'+clientKey(request,env),60,300))return json({points:[],error:'Limite atingido.'},429);
 try{
 const rows=await db(env,'mg_history?offer_key=eq.'+offer+'&select=checked_at,price&order=checked_at.desc&limit=90');
 return json({scope:'global',points:(rows||[]).reverse().map(x=>({at:x.checked_at,price:Number(x.price)}))});
 }catch{return json({points:[],error:'Histórico indisponível.'},503)}
}};
