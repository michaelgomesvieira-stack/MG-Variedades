const SHOPS=[
 {id:'ml',name:'Mercado Livre',color:'#F6CF32',ink:'#302B18',initial:'ML',host:['mercadolivre.com.br','mercadolivre.com'],aliases:['mercado livre','mercadolivre'],url:q=>'https://lista.mercadolivre.com.br/'+encodeURIComponent(q)+'_OrderId_PRICE'},
 {id:'amazon',name:'Amazon',color:'#253448',ink:'#FCB648',initial:'a',host:['amazon.com.br'],aliases:['amazon'],url:q=>'https://www.amazon.com.br/s?k='+encodeURIComponent(q)+'&s=price-asc-rank'},
 {id:'magalu',name:'Magalu',color:'#1685EE',ink:'#FFF',initial:'m',host:['magazineluiza.com.br','magalu.com'],aliases:['magalu','magazine luiza'],url:q=>'https://www.magazineluiza.com.br/busca/'+encodeURIComponent(q)+'/'},
 {id:'shopee',name:'Shopee',color:'#E94D32',ink:'#FFF',initial:'S',host:['shopee.com.br'],aliases:['shopee'],url:q=>'https://shopee.com.br/search?keyword='+encodeURIComponent(q)+'&sortBy=price&order=asc'},
 {id:'casas',name:'Casas Bahia',color:'#1A53A9',ink:'#FFF',initial:'CB',host:['casasbahia.com.br'],aliases:['casas bahia','casasbahia'],url:q=>'https://www.casasbahia.com.br/'+encodeURIComponent(q)+'/b'},
 {id:'kabum',name:'KaBuM!',color:'#F47A20',ink:'#FFF',initial:'K!',host:['kabum.com.br'],aliases:['kabum'],url:q=>'https://www.kabum.com.br/busca/'+encodeURIComponent(q)},
 {id:'leroy',name:'Leroy Merlin',color:'#6AAB35',ink:'#FFF',initial:'LM',host:['leroymerlin.com.br'],aliases:['leroy merlin'],url:q=>'https://www.leroymerlin.com.br/busca?q='+encodeURIComponent(q)}
];
const safeUrl=(u)=>{try{const x=new URL(u);return x.protocol==='https:'?x:null}catch{return null}};
const shopFor=(name)=>SHOPS.find(s=>s.aliases.some(a=>String(name||'').toLowerCase().includes(a)));
const domainMatches=(u,s)=>s.host.some(h=>u.hostname===h||u.hostname.endsWith('.'+h));
const json=(obj,code=200)=>new Response(JSON.stringify(obj),{status:code,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
const providerStatus=env=>Boolean(env.SERPAPI_API_KEY);
async function search(request,env){
 const u=new URL(request.url),q=(u.searchParams.get('q')||'').trim();
 if(q.length<2||q.length>150)return json({error:'Digite entre 2 e 150 caracteres.'},400);
 if(!providerStatus(env))return json({status:'unconfigured',offers:[],message:'A integração de preços ainda não está configurada. Pesquise nas lojas ou adicione preços conferidos por você.'});
 try{
  const endpoint=new URL('https://serpapi.com/search.json');
  for(const [k,v] of Object.entries({engine:'google_shopping',q,gl:'br',hl:'pt',api_key:env.SERPAPI_API_KEY}))endpoint.searchParams.set(k,v);
  const response=await fetch(endpoint,{headers:{accept:'application/json'},signal:AbortSignal.timeout(18000)});
  if(!response.ok)return json({status:'unavailable',offers:[],message:'A consulta de preços está temporariamente indisponível. Tente novamente ou consulte as lojas.'},502);
  const data=await response.json();if(data.error)return json({status:'unavailable',offers:[],message:'Não foi possível consultar as ofertas no momento.'},502);
  const seen=new Set(),offers=[];
  for(const row of (Array.isArray(data.shopping_results)?data.shopping_results:[])){
   const shop=shopFor(row.source),price=Number(row.extracted_price),title=String(row.title||'').trim().slice(0,200);if(!shop||!title||!Number.isFinite(price)||price<=0)continue;
   const key=shop.id+'|'+title.toLowerCase()+'|'+price;if(seen.has(key))continue;seen.add(key);
   const direct=[row.link,row.product_link].map(safeUrl).find(x=>x&&domainMatches(x,shop));
   const google=[row.product_link,row.link].map(safeUrl).find(x=>x&&['www.google.com','google.com','www.google.com.br','google.com.br'].includes(x.hostname));
   const image=safeUrl(row.thumbnail||row.serpapi_thumbnail);
   offers.push({id:key,title,shop:shop.id,price,originalPrice:Number(row.extracted_old_price)>price?Number(row.extracted_old_price):null,delivery:String(row.delivery||'').slice(0,150),condition:String(row.second_hand_condition||'').slice(0,80),rating:typeof row.rating==='number'?row.rating:null,image:image?.href||null,url:direct?.href||google?.href||shop.url(title),linkType:direct?'direct':google?'google':'search',source:'api'});
  }
  return json({status:'ok',offers:offers.sort((a,b)=>a.price-b.price).slice(0,60),checkedAt:new Date().toISOString()});
 }catch{return json({status:'unavailable',offers:[],message:'A consulta de preços não respondeu. Tente novamente.'},502)}
}

export { search, providerStatus, json };
