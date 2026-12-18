import {providerStatus,json} from '../lib/price-search.js';
import {DB} from '../lib/infrastructure.js';
import {pushReady} from '../lib/alerts.js';
export default {fetch(request){
  if(request.method!=='GET')return json({error:'Método não permitido.'},405);
  const env=process.env;
  const push=pushReady(env);
  return json({configured:providerStatus(env),history:Boolean(DB(env)),push,pushPublicKey:push?env.MG_VAPID_PUBLIC:null});
}};
