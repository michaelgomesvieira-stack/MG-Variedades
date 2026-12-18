import {json} from '../lib/price-search.js';
import {limit,clientKey,smallJSON,sameOrigin,db} from '../lib/infrastructure.js';
import {pushReady,alertInput,saveAlert} from '../lib/alerts.js';
export default {async fetch(request){
 if(request.method!=='POST')return json({error:'Método não permitido.'},405);
 const env=process.env;
 if(!sameOrigin(request))return json({error:'Origem inválida.'},403);
 if(!pushReady(env))return json({error:'Alertas em segundo plano ainda não foram ativados.'},503);
 if(!await limit(env,'alerts:'+clientKey(request,env),25,300))return json({error:'Aguarde alguns minutos.'},429);
 try{
  const data=await smallJSON(request,8192),record=alertInput(data);
  if(data.action==='remove'){await db(env,'mg_alerts?device=eq.'+record.device+'&id=eq.'+record.id,{method:'DELETE',prefer:'return=minimal'});}
  else if(data.action==='save')await saveAlert(env,record);
  else return json({error:'Ação inválida.'},400);
  return json({ok:true});
 }catch(e){return json({error:e.message==='Limite de dez alertas por dispositivo.'?e.message:'Não foi possível atualizar o alerta.'},400)}
}};
