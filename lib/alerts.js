import {DB,hash,db} from './infrastructure.js';
import {SHOPS,modelKey} from './price-search.js';
const pushReady=env=>Boolean(DB(env)&&env.MG_VAPID_PUBLIC&&env.MG_VAPID_PRIVATE&&env.MG_VAPID_SUBJECT&&typeof env.CRON_SECRET==='string'&&env.CRON_SECRET.length>=24);
function validSubscription(sub) {
  try{
    const u=new URL(sub.endpoint);
    const hosts=['fcm.googleapis.com','updates.push.services.mozilla.com','web.push.apple.com','notify.windows.com','wns.windows.com'];
    if(u.protocol!=='https:'||u.port||u.username||u.password||u.hash||!hosts.some(h=>u.hostname===h||u.hostname.endsWith('.'+h)))return false;
    return sub.endpoint.length<1800&&/^[a-zA-Z0-9_-]{80,100}$/.test(sub.keys?.p256dh||'')&&/^[a-zA-Z0-9_-]{20,32}$/.test(sub.keys?.auth||'');
  }catch{return false}
}
function alertInput(data){
 const token=String(data.deviceToken||''),id=String(data.id||''),offerKey=String(data.offerKey||''),q=String(data.query||'').trim(),title=String(data.title||'').trim(),target=Number(data.target),shop=String(data.shop||'');
 if(!/^[a-f0-9-]{64,80}$/i.test(token)||!/^[a-f0-9-]{32,40}$/i.test(id))throw Error('Identificação inválida.');
 const device=hash(token);
 if(data.action==='remove')return {device,id};
 if(!/^[a-f0-9]{32}$/.test(offerKey)||q.length<2||q.length>150||title.length<2||title.length>200||!SHOPS.some(x=>x.id===shop)||!Number.isFinite(target)||target<=0||target>1000000||!validSubscription(data.subscription))throw Error('Alerta inválido.');
 return {device,id,offer_key:offerKey,query:q,title,model:modelKey(title),shop,target,subscription:data.subscription,notified:false,last_checked:null};
}
function matchedOffer(alert,offers){
  return offers.filter(o=>o.shop===alert.shop&&!o.condition&&(o.id===alert.offer_key||o.model===alert.model)).sort((a,b)=>a.price-b.price)[0]||null;
}
async function saveAlert(env,record){
 const rows=await db(env,'mg_alerts?device=eq.'+record.device+'&select=id&limit=12');
 if(rows?.length>=10&&!rows.some(r=>r.id===record.id))throw Error('Limite de dez alertas por dispositivo.');
 await db(env,'mg_alerts?on_conflict=device,id',{method:'POST',body:record,prefer:'resolution=merge-duplicates,return=minimal'});
}
export {pushReady,validSubscription,alertInput,matchedOffer,saveAlert};
