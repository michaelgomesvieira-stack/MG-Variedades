import {json,SHOPS} from '../lib/price-search.js';
import {tokenOK,stats,limit,clientKey,DB} from '../lib/infrastructure.js';
export default {async fetch(request){
 if(request.method!=='GET')return json({error:'Método não permitido.'},405);
 const env=process.env;
 if(!env.MG_ADMIN_TOKEN||env.MG_ADMIN_TOKEN.length<24)return json({error:'Painel ainda não ativado. Configure MG_ADMIN_TOKEN no servidor.'},503);
 if(!await limit(env,'admin:'+clientKey(request,env),10,60))return json({error:'Aguarde antes de tentar novamente.'},429);
 if(!tokenOK(request,env.MG_ADMIN_TOKEN))return json({error:'Credencial inválida.'},401);
 try{let config={};try{config=JSON.parse(env.MG_AFFILIATES_JSON||'{}')}catch{}
 return json({...await stats(env),database:Boolean(DB(env)),affiliateShops:SHOPS.filter(s=>config[s.id]&&(config[s.id].template||Object.keys(config[s.id].links||{}).length)).map(s=>s.name)});
 }catch{return json({error:'Estatísticas temporariamente indisponíveis.'},503)}
}};
