import { createHash, timingSafeEqual } from 'node:crypto';

const buckets = new Map(), cache = new Map(), inflight = new Map(), metrics = new Map();
const hash = value => createHash('sha256').update(String(value)).digest('hex');
const int = (value, fallback, min, max) => {
  const n = Number(value);
  return Number.isInteger(n) && n >= min && n <= max ? n : fallback;
};
const normalized = text => String(text || '').normalize('NFKD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
const DB = env => {
  const url = String(env.MG_SUPABASE_URL || '').replace(/\/$/, '');
  const key = env.MG_SUPABASE_SECRET;
  return /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) && key ? { url, key } : null;
};
async function db(env, path, { method='GET', body, prefer } = {}) {
  const config = DB(env);
  if (!config) throw new Error('Banco não configurado');
  const headers = { apikey:config.key, 'content-type':'application/json' };
  if (config.key.startsWith('eyJ')) headers.Authorization = 'Bearer ' + config.key;
  if (prefer) headers.Prefer = prefer;
  const response = await fetch(config.url + '/rest/v1/' + path, {method, headers, body:body===undefined?undefined:JSON.stringify(body), signal:AbortSignal.timeout(3500)});
  if (!response.ok) throw new Error('Banco indisponível');
  return response.status === 204 ? null : response.json().catch(()=>null);
}
const rpc = (env, name, body) => db(env, 'rpc/' + name, {method:'POST',body});
function boundedPut(map, key, value, max=2000) {
  if (map.size >= max && !map.has(key)) map.delete(map.keys().next().value);
  map.set(key,value);
}
function localLimit(key, max, seconds) {
  const now=Date.now(), start=Math.floor(now/(seconds*1000))*seconds*1000, id=key+':'+start;
  const n=(buckets.get(id)||0)+1;
  boundedPut(buckets,id,n,5000);
  return n<=max;
}
async function limit(env,key,max,seconds) {
  if(DB(env)) {
    try { return await rpc(env,'mg_take_limit',{p_key:key,p_max:max,p_seconds:seconds})===true; }
    catch { return false; } // fail closed if a configured global quota is unavailable
  }
  return localLimit(key,max,seconds);
}
function clientKey(request,env) {
  // Vercel sets this header; untrusted arbitrary forwarded-for headers are not used.
  const addr=String((env.VERCEL==='1'?request.headers.get('x-forwarded-for'):request.headers.get('x-vercel-forwarded-for'))||'unknown').split(',')[0].trim().slice(0,128);
  return hash((env.MG_RATE_SALT||'mg-variedades-rate-v1')+'|'+addr).slice(0,32);
}
async function cached(env,key) {
  const hit=cache.get(key);
  if(hit&&hit.exp> Date.now()) return hit.value;
  if(DB(env)) try {
    const rows=await db(env,'mg_cache?key=eq.'+key+'&expires_at=gt.'+encodeURIComponent(new Date().toISOString())+'&select=payload&limit=1');
    if(rows?.[0]?.payload) { boundedPut(cache,key,{exp:Date.now()+30000,value:rows[0].payload},300); return rows[0].payload; }
  } catch {}
  return null;
}
async function putCache(env,key,value) {
  const seconds=int(env.MG_CACHE_SECONDS,600,60,3600);
  boundedPut(cache,key,{exp:Date.now()+seconds*1000,value},300);
  if(DB(env)) try {
    await db(env,'mg_cache?on_conflict=key',{method:'POST',body:{key,payload:value,expires_at:new Date(Date.now()+seconds*1000).toISOString()},prefer:'resolution=merge-duplicates,return=minimal'});
  } catch {}
}
async function count(env,event,shop='all') {
  const date=new Date().toISOString().slice(0,10), key=date+'|'+event+'|'+shop;
  boundedPut(metrics,key,(metrics.get(key)||0)+1,3000);
  if(DB(env)) try { await rpc(env,'mg_count_event',{p_event:event,p_shop:shop}); } catch {}
}
async function stats(env) {
  if(DB(env)) {
    const since=new Date(Date.now()-29*86400000).toISOString().slice(0,10);
    const rows=await db(env,'mg_stats?day=gte.'+since+'&select=day,event,shop,total&order=day.desc&limit=1500');
    return {scope:'global',rows:Array.isArray(rows)?rows:[]};
  }
  return {scope:'instance',rows:[...metrics].map(([key,total])=>{const [day,event,shop]=key.split('|');return {day,event,shop,total};})};
}
function tokenOK(request,secret) {
  if(typeof secret!=='string'||secret.length<24) return false;
  const value=request.headers.get('authorization')||'';
  if(!value.startsWith('Bearer ')) return false;
  const a=Buffer.from(value.slice(7)),b=Buffer.from(secret);
  return a.length===b.length&&timingSafeEqual(a,b);
}
function sameOrigin(request) {
  const origin=request.headers.get('origin');
  return !origin||origin===new URL(request.url).origin;
}
async function smallJSON(request,max=8192) {
  if(Number(request.headers.get('content-length'))>max) throw new Error('Payload grande');
  const reader=request.body?.getReader();if(!reader)throw new Error('Sem dados');
  let total=0;const chunks=[];
  while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>max){await reader.cancel();throw new Error('Payload grande')}chunks.push(value)}
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
export { hash,int,normalized,DB,db,rpc,limit,clientKey,cached,putCache,inflight,count,stats,tokenOK,sameOrigin,smallJSON };
