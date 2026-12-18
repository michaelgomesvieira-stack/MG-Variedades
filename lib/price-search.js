import {hash,int,normalized,limit,clientKey,cached,putCache,inflight,count,DB,db} from './infrastructure.js';
const SHOPS=[
 {id:'ml',name:'Mercado Livre',host:['mercadolivre.com.br','mercadolivre.com'],aliases:['mercado livre','mercadolivre'],url:q=>'https://lista.mercadolivre.com.br/'+encodeURIComponent(q)+'_OrderId_PRICE'},
 {id:'amazon',name:'Amazon',host:['amazon.com.br'],aliases:['amazon'],url:q=>'https://www.amazon.com.br/s?k='+encodeURIComponent(q)+'&s=price-asc-rank'},
 {id:'magalu',name:'Magalu',host:['magazineluiza.com.br','magalu.com'],aliases:['magalu','magazine luiza'],url:q=>'https://www.magazineluiza.com.br/busca/'+encodeURIComponent(q)+'/'},
 {id:'casas',name:'Casas Bahia',host:['casasbahia.com.br'],aliases:['casas bahia','casasbahia'],url:q=>'https://www.casasbahia.com.br/'+encodeURIComponent(q)+'/b'},
 {id:'shopee',name:'Shopee',host:['shopee.com.br'],aliases:['shopee'],url:q=>'https://shopee.com.br/search?keyword='+encodeURIComponent(q)+'&sortBy=price&order=asc'},
 {id:'kabum',name:'KaBuM!',host:['kabum.com.br'],aliases:['kabum'],url:q=>'https://www.kabum.com.br/busca/'+encodeURIComponent(q)}
];
const safeUrl=u=>{try{const x=new URL(u);return x.protocol==='https:'&&!x.username&&!x.password&&!x.port?x:null}catch{return null}};
const shopFor=name=>SHOPS.find(s=>s.aliases.some(a=>{const n=normalized(name);return n===a||n.startsWith(a+'.')||n.startsWith(a+' - ')||n===a+'!'}));
const domainMatches=(u,s)=>s.host.some(h=>u.hostname===h||u.hostname.endsWith('.'+h));
const json=(obj,code=200,extra={})=>new Response(JSON.stringify(obj),{status:code,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff',...extra}});
const providerStatus=env=>Boolean(env.SERPAPI_API_KEY);
const unavailable=(message,reason='provider_unavailable')=>({status:'unavailable',reason,offers:[],message});
const rejectedLocations=new Map();
function markRejectedLocation(key){
  if(rejectedLocations.size>=250&&!rejectedLocations.has(key))rejectedLocations.delete(rejectedLocations.keys().next().value);
  rejectedLocations.set(key,Date.now()+15*60*1000);
}
function providerFailure(status){
  if(status===429)return {status:'limited',reason:'provider_quota',offers:[],message:'O serviço de preços atingiu um limite de consultas. Tente novamente mais tarde ou pesquise diretamente nas lojas.'};
  if(status===401||status===403)return unavailable('A integração de preços precisa de revisão pelo administrador. Pesquise diretamente nas lojas.','provider_auth');
  if(status===400)return unavailable('O serviço de preços não aceitou os parâmetros da pesquisa. Tente outro nome de produto ou pesquise nas lojas.','provider_request');
  return unavailable('O serviço de preços está temporariamente indisponível. Tente novamente ou pesquise diretamente nas lojas.');
}
const BRANDS=['Samsung','Apple','Motorola','Xiaomi','LG','Philips','Sony','JBL','Lenovo','Dell','Acer','Asus','HP','Bosch','Makita','DeWalt','Black+Decker','Mondial','Philco','Electrolux','Brastemp','Consul','Tramontina','Intel','AMD','Kingston','Logitech','Redragon','Multilaser','Positivo','Midea','Arno','Fischer','Britânia','Oster','Nike','Adidas'];
const brandFor=(row,title)=>String(row.brand||BRANDS.find(b=>normalized(title).split(/[^a-z0-9+]+/).includes(normalized(b)))||'').trim().slice(0,60);
// Only group identical normalized descriptions; do not presume two similar titles have identical specifications.
const modelKey=title=>normalized(title).replace(/[^a-z0-9]+/g,' ').trim();
function shipping(delivery) {
  const n=normalized(delivery);
  if(/(?:frete|entrega)\s+(?:gratis|gratuita|gratuito)|(?:gratis|gratuita|gratuito)\s+(?:frete|entrega)/.test(n))return 0;
  const match=n.match(/(?:frete|entrega)\s*(?:de|:)?\s*r\$\s*([\d.]+,\d{2})|r\$\s*([\d.]+,\d{2})\s*(?:de\s+)?(?:frete|entrega)/);
  if(!match)return null;
  const v=Number((match[1]||match[2]).replace(/\./g,'').replace(',','.'));
  return Number.isFinite(v)&&v>=0?v:null;
}
function affiliateUrl(env,shopId,original,title){
  let config;
  try{config=JSON.parse(env.MG_AFFILIATES_JSON||'{}')[shopId]}catch{return null}
  if(!config||typeof config!=='object')return null;
  // Exact links created in the merchant program. Optional network-approved deep-link template.
  const exact=config.links?.[original];
  const direct=SHOPS.find(s=>s.id===shopId), source=safeUrl(original);
  let target=typeof exact==='string'?exact:null;
  if(!target&&source&&direct&&domainMatches(source,direct)&&typeof config.template==='string'&&config.template.includes('{url}')){
    target=config.template.replaceAll('{url}',encodeURIComponent(source.href));
  }
  const url=safeUrl(target);
  const domains=Array.isArray(config.hosts)?config.hosts:[];
  return url&&domains.some(h=>typeof h==='string'&&h===url.hostname)?url.href:null;
}
const toOffers=data=>{
  const seen=new Set(),offers=[];
  for(const row of (Array.isArray(data.shopping_results)?data.shopping_results:[])){
    const shop=shopFor(row.source),price=Number(row.extracted_price),title=String(row.title||'').trim().slice(0,200);
    if(!shop||!title||!Number.isFinite(price)||price<=0)continue;
    const direct=[row.link,row.product_link].map(safeUrl).find(x=>x&&domainMatches(x,shop));
    const google=[row.product_link,row.link].map(safeUrl).find(x=>x&&['www.google.com','google.com','www.google.com.br','google.com.br'].includes(x.hostname)&&(/^\/shopping(?:\/|$)|^\/search$/.test(x.pathname)));
    const image=safeUrl(row.thumbnail||row.serpapi_thumbnail);
    const key=hash(shop.id+'|'+(direct?.href||row.product_id||row.product_link||modelKey(title))+'|'+modelKey(title)).slice(0,32);
    if(seen.has(key))continue;seen.add(key);
    const delivery=String(row.delivery||'').slice(0,150), freight=shipping(delivery);
    const old=Number(row.extracted_old_price),rating=Number(row.rating),reviews=Number(row.reviews);
    offers.push({id:key,title,model:modelKey(title),brand:brandFor(row,title),shop:shop.id,price,originalPrice:Number.isFinite(old)&&old>price?old:null,delivery,freight,total:freight===null?null:Math.round((price+freight)*100)/100,condition:String(row.second_hand_condition||'').slice(0,80),rating:Number.isFinite(rating)&&rating>0&&rating<=5?rating:null,reviews:Number.isInteger(reviews)&&reviews>0?reviews:null,image:image?.href||null,url:direct?.href||google?.href||shop.url(title),linkType:direct?'direct':google?'google':'search',source:'api'});
  }
  return offers.sort((a,b)=>a.price-b.price).slice(0,60);
};
async function providerQuery(q,location,env,{track=true}={}){
  if(!providerStatus(env))return {status:'unconfigured',offers:[],message:'A integração de preços ainda não está configurada. Pesquise diretamente nas lojas.'};
  const key=hash('mg-v3|'+normalized(q)+'|'+normalized(location));
  const hit=await cached(env,key);if(hit){if(track)await count(env,'cache');return {...hit,cached:true}};
  if(inflight.has(key))return {...await inflight.get(key),cached:true};
  const locationKey=normalized(location);
  // Reuse the regular nationwide query and its cache. Never label national results as regional.
  // Both external calls must pass the existing daily quota; auth/quota/server failures are not retried.
  const nationalFallback=async(rememberLocation=true)=>{
    const national=await providerQuery(q,'',env,{track});
    if(national.status==='ok'){
      if(rememberLocation)markRejectedLocation(locationKey);
      return {...national,location:null,locationFallback:true};
    }
    return {...national,locationFallback:true};
  };
  const job=(async()=>{
    if(location&&rejectedLocations.get(locationKey)>Date.now())return nationalFallback(false);
    if(!await limit(env,'api-daily',int(env.MG_DAILY_API_LIMIT,30,1,100000),86400))return {status:'limited',offers:[],message:'Limite temporário de consultas atingido. Use os links das lojas e tente novamente mais tarde.'};
    try {
      const endpoint=new URL('https://serpapi.com/search.json');
      for(const [k,v] of Object.entries({engine:'google_shopping',q,gl:'br',hl:'pt',api_key:env.SERPAPI_API_KEY}))endpoint.searchParams.set(k,v);
      if(location)endpoint.searchParams.set('location',location);
      if(track)await count(env,'provider');
      const response=await fetch(endpoint,{headers:{accept:'application/json'},signal:AbortSignal.timeout(18000)});
      if(!response.ok){
        console.warn('[MG] SerpApi HTTP status',response.status,location?'regional':'national');
        if(track)await count(env,'error');
        if(response.status===400&&location){
          await response.body?.cancel().catch(()=>{});
          return nationalFallback();
        }
        return providerFailure(response.status);
      }
      const data=await response.json();
      if(data.error){
        const locationError=location&&typeof data.error==='string'&&/\b(?:location|locality|uule)\b/i.test(data.error);
        console.warn('[MG] SerpApi returned an error',locationError?'location':'search');
        if(track)await count(env,'error');
        if(locationError)return nationalFallback();
        return unavailable('Não foi possível consultar as ofertas para esta pesquisa. Tente uma descrição mais específica.','provider_request');
      }
      const offers=toOffers(data), checkedAt=new Date().toISOString(),result={status:'ok',offers,checkedAt,location:location||null};
      await putCache(env,key,result);
      // Persist only observed offers, keyed by exact normalized description and store, never infer price changes.
      if(DB(env)&&offers.length)try{
        const snapshots=offers.map(o=>({product_key:hash(o.model),offer_key:o.id,shop:o.shop,price:o.price,checked_at:checkedAt}));
        await db(env,'mg_history?on_conflict=offer_key,checked_at',{method:'POST',body:snapshots,prefer:'resolution=ignore-duplicates,return=minimal'});
      }catch{}
      return result;
    }catch{console.warn('[MG] provider query failed or timed out');if(track)await count(env,'error');return unavailable('O serviço de preços não respondeu. Tente novamente ou pesquise nas lojas.','provider_timeout')}
  })();
  inflight.set(key,job);try{return await job}finally{inflight.delete(key)}
}
async function search(request,env){
 const u=new URL(request.url),q=(u.searchParams.get('q')||'').trim(),location=(u.searchParams.get('location')||'').trim();
 if(q.length<2||q.length>150||location.length>100||location&&!/^[\p{L}\p{M} .,'-]+$/u.test(location))return json({error:'Digite entre 2 e 150 caracteres e informe a localidade válida.'},400);
 if(!await limit(env,'search:'+clientKey(request,env),int(env.MG_SEARCH_PER_5_MIN,20,1,1000),300))return json({status:'limited',offers:[],message:'Você realizou muitas consultas. Aguarde alguns minutos.'},429,{'retry-after':'60'});
 await count(env,'search');
 const data=await providerQuery(q,location,env);
 const offers=data.offers.map(o=>{const affiliate=affiliateUrl(env,o.shop,o.url,o.title);return {...o,affiliateUrl:affiliate,affiliate:Boolean(affiliate)}});
 return json({...data,offers},data.status==='unavailable'?502:data.status==='limited'?429:200);
}
export { search,providerStatus,json,providerQuery,toOffers,shipping,modelKey,affiliateUrl,SHOPS,safeUrl };
