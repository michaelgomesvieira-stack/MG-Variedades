import webpush from 'web-push';
import {json,providerQuery} from '../lib/price-search.js';
import {DB,db,tokenOK,int,limit,count} from '../lib/infrastructure.js';
import {pushReady,matchedOffer,validSubscription} from '../lib/alerts.js';
export default {async fetch(request){
 if(!['GET','POST'].includes(request.method))return json({error:'Método não permitido.'},405);
 const env=process.env;
 if(!tokenOK(request,env.CRON_SECRET))return json({error:'Não autorizado.'},401);
 if(!pushReady(env))return json({error:'Agendamento não configurado.'},503);
 if(!await limit(env,'scheduler',1,300))return json({error:'Job já executado recentemente.'},429);
 try{
  webpush.setVapidDetails(env.MG_VAPID_SUBJECT,env.MG_VAPID_PUBLIC,env.MG_VAPID_PRIVATE);
  const hours=int(env.MG_ALERT_INTERVAL_HOURS,24,1,168),cutoff=new Date(Date.now()-hours*3600000).toISOString();
  const rows=await db(env,'mg_alerts?or=(last_checked.is.null,last_checked.lt.'+encodeURIComponent(cutoff)+')&select=*&order=last_checked.asc.nullsfirst&limit=40');
  const now=new Date().toISOString(),queries=new Map();let checked=0,sent=0;
  const max=int(env.MG_ALERT_QUERY_LIMIT,3,1,10), deadline=Date.now()+42000;
  for(const a of rows||[]){
    if(Date.now()>deadline)break;
    if(!validSubscription(a.subscription))continue;
    const key=a.query.trim().toLowerCase();
    if(!queries.has(key)){
      if(queries.size>=max)continue;
      queries.set(key,await providerQuery(a.query,'',env,{track:true}));
    }
    const result=queries.get(key);
    if(result.status!=='ok')continue;
    const offer=matchedOffer(a,result.offers);const patch={last_checked:now};
    if(offer&&offer.price<=Number(a.target)&&!a.notified){
      try{
        await webpush.sendNotification(a.subscription,JSON.stringify({title:'Preço atingiu sua meta!',body:offer.title.slice(0,100)+' por R$ '+offer.price.toFixed(2).replace('.',','),url:'/?q='+encodeURIComponent(a.query),tag:'mg-'+a.id}),{TTL:86400,timeout:8000});
        patch.notified=true;sent++;await count(env,'notification',a.shop);
      }catch(e){
        if([404,410].includes(e.statusCode)){await db(env,'mg_alerts?device=eq.'+a.device+'&id=eq.'+a.id,{method:'DELETE',prefer:'return=minimal'});continue}
      }
    }else if(offer&&offer.price>Number(a.target))patch.notified=false;
    await db(env,'mg_alerts?device=eq.'+a.device+'&id=eq.'+a.id,{method:'PATCH',body:patch,prefer:'return=minimal'});checked++;
  }
  // Data retention: only recent histories, metrics and temporary counters.
  try{await db(env,'mg_cache?expires_at=lt.'+encodeURIComponent(now),{method:'DELETE',prefer:'return=minimal'});await db(env,'mg_history?checked_at=lt.'+encodeURIComponent(new Date(Date.now()-180*86400000).toISOString()),{method:'DELETE',prefer:'return=minimal'});await db(env,'mg_limits?expires_at=lt.'+encodeURIComponent(now),{method:'DELETE',prefer:'return=minimal'});await db(env,'mg_stats?day=lt.'+new Date(Date.now()-90*86400000).toISOString().slice(0,10),{method:'DELETE',prefer:'return=minimal'})}catch{}
  return json({checked,sent,queries:queries.size});
 }catch{return json({error:'Falha na verificação programada.'},503)}
}};
