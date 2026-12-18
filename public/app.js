
const SHOPS=[{"id":"ml","name":"Mercado Livre","color":"#F6CF32","ink":"#302B18","initial":"ML"},{"id":"amazon","name":"Amazon","color":"#253448","ink":"#FCB648","initial":"a"},{"id":"magalu","name":"Magalu","color":"#1685EE","ink":"#FFF","initial":"m"},{"id":"casas","name":"Casas Bahia","color":"#1A53A9","ink":"#FFF","initial":"CB"},{"id":"shopee","name":"Shopee","color":"#E94D32","ink":"#FFF","initial":"S"},{"id":"kabum","name":"KaBuM!","color":"#F47A20","ink":"#FFF","initial":"K!"}];const ICONS={search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',heart:'<path d="M20.8 8.5c0 4-8.8 9-8.8 9s-8.8-5-8.8-9A4.9 4.9 0 0 1 12 5.6a4.9 4.9 0 0 1 8.8 2.9Z"/>',plus:'<path d="M12 5v14M5 12h14"/>',x:'<path d="m6 6 12 12M18 6 6 18"/>',share:'<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="5" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.3 10.7 7.4-4.4M8.3 13.3l7.4 4.4"/>',phone:'<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M10 18h4"/>',laptop:'<rect x="4" y="4" width="16" height="12" rx="2"/><path d="M2 20h20"/>',tool:'<path d="M14 6a5 5 0 0 0-7 6L2 17l5 5 5-5a5 5 0 0 0 6-7l-3 3-4-4Z"/>',home:'<path d="m3 11 9-8 9 8v9H3zM9 20v-6h6v6"/>',headphones:'<path d="M3 14v-2a9 9 0 0 1 18 0v2M3 13h4v7H3zM17 13h4v7h-4z"/>',box:'<path d="m3 7 9-5 9 5v10l-9 5-9-5V7Zm0 0 9 5 9-5M12 12v10"/>',bars:'<path d="M4 20v-8M10 20V5m6 15V9m4 11V2"/>',bag:'<rect x="4" y="7" width="16" height="14" rx="2"/><path d="M8 8V6a4 4 0 0 1 8 0v2"/>'};

Object.assign(ICONS,{bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',moon:'<path d="M20 15a8 8 0 0 1-11-11 8.5 8.5 0 1 0 11 11z"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2"/>',filter:'<path d="M3 5h18l-7 8v6l-4-2v-4z"/>',sort:'<path d="M7 4v16m-4-4 4 4 4-4M17 20V4m-4 4 4-4 4 4"/>',check:'<path d="m5 12 4 4 10-10"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'});
const svg=n=>'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">'+(ICONS[n]||ICONS.bag)+'</svg>';
const $=id=>document.getElementById(id), create=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e};
const fmt=n=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(Number(n));
const dateFmt=d=>{try{return new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'short'}).format(new Date(d))}catch{return '—'}};
const norm=v=>String(v||'').normalize('NFKD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim();
const modelKey=t=>norm(t).replace(/[^a-z0-9]+/g,' ').trim();
const storage=(k,def)=>{try{let x=JSON.parse(localStorage.getItem(k));return x??def}catch{return def}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
const array=(x)=>Array.isArray(x)?x:[];
const safeLink=url=>{try{let u=new URL(url);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null}catch{return null}};
const shop=id=>SHOPS.find(s=>s.id===id),valid=o=>o&&shop(o.shop)&&Number.isFinite(Number(o.price))&&Number(o.price)>0&&safeLink(o.url);
const hosts={ml:['mercadolivre.com.br','mercadolivre.com'],amazon:['amazon.com.br'],magalu:['magazineluiza.com.br','magalu.com'],shopee:['shopee.com.br'],casas:['casasbahia.com.br'],kabum:['kabum.com.br']};
function shopURL(id,q){let x=encodeURIComponent(q);return ({ml:'https://lista.mercadolivre.com.br/'+x+'_OrderId_PRICE',amazon:'https://www.amazon.com.br/s?k='+x+'&s=price-asc-rank',magalu:'https://www.magazineluiza.com.br/busca/'+x+'/',shopee:'https://shopee.com.br/search?keyword='+x+'&sortBy=price&order=asc',casas:'https://www.casasbahia.com.br/'+x+'/b',kabum:'https://www.kabum.com.br/busca/'+x})[id]}
function logo(s){const e=create('span','shop-logo',s.initial);e.style.background=s.color;e.style.color=s.ink;return e}
function toast(t){$('toast').textContent=t;$('toast').classList.add('show');clearTimeout(window._toast);window._toast=setTimeout(()=>$('toast').classList.remove('show'),4000)}
function scrollToEl(id){$(id)?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'})}
function eventTrack(event,shop){fetch('/api/event',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({event,shop}),keepalive:true}).catch(()=>{})}
function offerUrl(o){return safeLink(o.affiliateUrl)||safeLink(o.url)}
function linkOffer(o){let label=o.affiliate?'Ir à oferta':o.linkType==='direct'?'Ir à loja':o.linkType==='search'?'Pesquisar na loja':'Ver oferta no Google';const a=create('a','',label);a.href=offerUrl(o);a.target='_blank';a.rel='noopener noreferrer'+(o.affiliate?' sponsored':'');a.addEventListener('click',()=>eventTrack(o.affiliate?'affiliate_click':'click',o.shop));return a}
function iconButton(icon,label,handler,active=false,cls='icon-btn'){
 const b=create('button',cls+(active?' active saved':''));b.type='button';b.innerHTML=svg(icon);b.setAttribute('aria-label',label);b.title=label;b.addEventListener('click',handler);return b;
}
function textButton(icon,text,handler,active=false){let b=iconButton(icon,text,handler,active,'');b.append(document.createTextNode(text));return b}
document.querySelectorAll('[data-icon]').forEach(e=>e.innerHTML=svg(e.dataset.icon));
document.querySelectorAll('[data-cat]').forEach(e=>e.insertAdjacentHTML('afterbegin',svg(e.dataset.cat)));
document.querySelectorAll('[data-close]').forEach(e=>e.addEventListener('click',()=>$(e.dataset.close).close()));
let favorites=array(storage('mg_favorites_v1',[])).filter(valid),manuals=array(storage('mg_manuals_v1',[])).filter(valid);
let recent=array(storage('mg_recent_v3',[])).filter(x=>typeof x==='string').slice(0,8), histories=storage('mg_history_v3',{});if(!histories||typeof histories!=='object'||Array.isArray(histories))histories={};
let alerts=array(storage('mg_alerts_v3',[])).filter(a=>a&&a.id&&a.offerKey&&Number(a.target)>0).slice(0,10);
let apiOffers=[],query='',mode='search',requestNo=0,activeController=null,loading=false,lastChecked=null,checkedRegion=null,locationFallback=false,selected=new Map(),targetOffer=null,installPrompt=null;
let locationInfo=storage('mg_location_v3',null);if(!locationInfo||typeof locationInfo.location!=='string')locationInfo=null;
let config={configured:false,history:false,push:false,pushPublicKey:null},swReg=null;
let deviceToken=storage('mg_device_v3','');if(!/^[a-f0-9-]{64,80}$/i.test(deviceToken)){deviceToken=crypto.randomUUID()+crypto.randomUUID();save('mg_device_v3',deviceToken)}

function badges(){ $('favCount').textContent=favorites.length;$('alertCount').textContent=alerts.length;$('compareCount').textContent=selected.size;$('compareBtn').disabled=selected.size<2}
function setTheme(theme){const val=theme==='dark'?'dark':'light';document.documentElement.dataset.theme=val;$('themeBtn').innerHTML=svg(val==='dark'?'sun':'moon');$('themeBtn').title=val==='dark'?'Usar tema claro':'Usar tema escuro';save('mg_theme_v3',val)}
setTheme(storage('mg_theme_v3','light'));$('themeBtn').addEventListener('click',()=>setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark'));
function updateRecent(){$('recent').hidden=!recent.length;$('recentList').replaceChildren();for(const q of recent){let b=create('button','',q);b.type='button';b.addEventListener('click',()=>search(q));$('recentList').append(b)}}
let suggestionItems=[],suggestionIndex=-1,submittedLocation='';
const searchInput=$('query'), searchPopup=$('searchPopup'), searchList=$('searchSuggestions');
const searchClean=v=>MGSearchAssist.clean(v);
function searchUi(){
 const current=searchClean(searchInput.value),busy=loading&&norm(current)===norm(query);
 $('searchClear').hidden=!current;
 $('searchBtn').disabled=busy;
 $('searchBtn').classList.toggle('search-busy',busy);
 $('searchBtnLabel').textContent=busy?'Pesquisando…':'Pesquisar preços';
 $('searchForm').setAttribute('aria-busy',String(busy));
}
function hideSuggestions(){
 searchPopup.hidden=true;searchInput.setAttribute('aria-expanded','false');searchInput.removeAttribute('aria-activedescendant');suggestionIndex=-1;
}
function activeSuggestion(i){
 if(!suggestionItems.length)return;
 suggestionIndex=(i+suggestionItems.length)%suggestionItems.length;
 [...searchList.children].forEach((e,k)=>e.setAttribute('aria-selected',String(k===suggestionIndex)));
 const option=searchList.children[suggestionIndex];if(option){searchInput.setAttribute('aria-activedescendant',option.id);option.scrollIntoView({block:'nearest'})}
}
function showSuggestions(){
 suggestionItems=MGSearchAssist.suggestions(searchInput.value,recent);suggestionIndex=-1;
 searchInput.removeAttribute('aria-activedescendant');
 searchList.replaceChildren();
 if(!suggestionItems.length){hideSuggestions();return}
 $('searchPopupTitle').textContent=searchClean(searchInput.value)?'Sugestões de pesquisa':recent.length?'Pesquisas recentes e sugestões':'Sugestões de pesquisa';
 for(const [index,item] of suggestionItems.entries()){
  const option=create('div','search-option');option.id='search-option-'+index;option.setAttribute('role','option');option.setAttribute('aria-selected','false');
  const symbol=create('span','suggestion-symbol');symbol.innerHTML=svg(item.kind==='recent'?'clock':'search');
  const text=create('span','suggestion-text',item.query),kind=create('span','suggestion-kind',({exact:'Pesquisar',recent:'Recente',refine:'Refinar',popular:'Sugestão'})[item.kind]);
  option.append(symbol,text,kind);
  option.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch')e.preventDefault()});
  option.addEventListener('click',()=>{searchInput.value=item.query;hideSuggestions();search(item.query)});
  searchList.append(option);
 }
 searchPopup.hidden=false;searchInput.setAttribute('aria-expanded','true');
}
searchInput.addEventListener('focus',()=>{if(!loading)showSuggestions()});
searchInput.addEventListener('input',()=>{searchUi();showSuggestions()});
searchInput.addEventListener('keydown',e=>{
 if(e.isComposing)return;
 if(e.key==='Escape'&&!searchPopup.hidden){e.preventDefault();hideSuggestions();return}
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){
  e.preventDefault();if(searchPopup.hidden)showSuggestions();
  activeSuggestion(suggestionIndex===-1?(e.key==='ArrowDown'?0:suggestionItems.length-1):suggestionIndex+(e.key==='ArrowDown'?1:-1));
 }else if(e.key==='Enter'&&!searchPopup.hidden&&suggestionIndex>=0){
  e.preventDefault();const item=suggestionItems[suggestionIndex];if(item){searchInput.value=item.query;hideSuggestions();search(item.query)}
 }else if(e.key==='Tab')hideSuggestions();
});
document.addEventListener('pointerdown',e=>{if(!$('searchAssist').contains(e.target))hideSuggestions()});
$('searchAssist').addEventListener('focusout',e=>{if(e.relatedTarget&&!$('searchAssist').contains(e.relatedTarget))hideSuggestions()});
$('searchClear').addEventListener('click',()=>{
 if(mode==='search'){
  activeController?.abort();requestNo++;loading=false;query='';apiOffers=[];lastChecked=null;checkedRegion=null;locationFallback=false;selected.clear();$('results').classList.remove('visible');setStatus('');badges();
 }
 searchInput.value='';searchUi();searchInput.focus();showSuggestions();
});
searchUi();
function remember(q){recent=[q,...recent.filter(x=>norm(x)!==norm(q))].slice(0,8);save('mg_recent_v3',recent);updateRecent()}
$('clearRecent').addEventListener('click',()=>{recent=[];save('mg_recent_v3',recent);updateRecent()});updateRecent();badges();
for(const s of SHOPS){const b=create('button','shop-card');b.append(logo(s),create('strong','',s.name));b.addEventListener('click',()=>{let q=$('query').value.trim();if(q){eventTrack('click',s.id);open(shopURL(s.id,q),'_blank','noopener,noreferrer')}else{$('query').focus();toast('Digite um produto para pesquisar em '+s.name+'.')}});$('shopGrid').append(b);let l=create('label','check'),c=create('input');c.type='checkbox';c.value=s.id;c.checked=true;c.addEventListener('change',render);l.append(c,document.createTextNode(s.name));$('shopFilters').append(l);let opt=create('option','',s.name);opt.value=s.id;$('manualShop').append(opt)}
function setStatus(t,type='info'){const el=$('status');el.textContent=t;el.className='result-msg'+(t?' show '+type:'')}
function resetFilters(){document.querySelectorAll('#shopFilters input').forEach(e=>e.checked=true);for(const id of ['min','max','brandFilter','modelFilter'])$(id).value='';$('newOnly').checked=false;$('discountOnly').checked=false;$('ratingFilter').value='0';$('sort').value='asc'}
function allOffers(){return (mode==='favorites'?favorites:[...apiOffers,...manuals.filter(o=>norm(o.query)===norm(query))]).filter(valid)}
function refreshChoices(){const all=allOffers(),brand=$('brandFilter'),model=$('modelFilter'),oldB=brand.value,oldM=model.value;brand.replaceChildren(new Option('Todas',''));model.replaceChildren(new Option('Todos',''));for(const b of [...new Set(all.map(o=>o.brand).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt-BR')))brand.append(new Option(b,b));const models=new Map();for(const o of all){const key=o.model||modelKey(o.title);if(!key)continue;const existing=models.get(key)||{title:o.title,count:0};existing.count++;models.set(key,existing)}for(const [key,m] of [...models].sort((a,b)=>b[1].count-a[1].count||a[1].title.localeCompare(b[1].title))){model.append(new Option(m.title.slice(0,84)+(m.count>1?' ('+m.count+' ofertas)':''),key))}if([...brand.options].some(o=>o.value===oldB))brand.value=oldB;if([...model.options].some(o=>o.value===oldM))model.value=oldM}
const pct=o=>o.originalPrice>o.price?Math.round((1-o.price/o.originalPrice)*100):0;
function shareOffer(o){let url=offerUrl(o);if(!url)return;const label=o.affiliate?'Link de afiliado copiado!':'Link da oferta copiado!';if(navigator.clipboard?.writeText)navigator.clipboard.writeText(url).then(()=>toast(label)).catch(()=>window.prompt('Copie o link da oferta:',url));else window.prompt('Copie o link da oferta:',url)}
function favToggle(o){let i=favorites.findIndex(x=>x.id===o.id);if(i>=0){favorites.splice(i,1);toast('Removido dos favoritos.')}else{favorites.push({...o,query:o.query||query});eventTrack('favorite',o.shop);toast('Oferta salva nos favoritos.')}save('mg_favorites_v1',favorites);badges();refreshChoices();render()}
function selectOffer(o){if(selected.has(o.id))selected.delete(o.id);else if(selected.size>=4){toast('Compare até quatro ofertas.');return}else selected.set(o.id,o);badges();render()}
function observe(offers,at){if(!at)return;for(const o of offers){if(!valid(o))continue;let points=array(histories[o.id]);if(!points.some(x=>x.at===at))points.push({at,price:Number(o.price)});histories[o.id]=points.slice(-40)}const keys=Object.keys(histories).sort((a,b)=>String(histories[b]?.at(-1)?.at).localeCompare(String(histories[a]?.at(-1)?.at)));histories=Object.fromEntries(keys.slice(0,200).map(k=>[k,histories[k]]));save('mg_history_v3',histories)}
function offerCard(o,lowest){
 const s=shop(o.shop),card=create('article','offer'+(o.price===lowest?' best':'')+(selected.has(o.id)?' selected':''));
 const main=create('div','offer-main'),meta=create('div','offer-meta'),store=create('div','offer-store');
 store.append(logo(s),create('span','',s.name));const visual=create('span','offer-img');visual.innerHTML=svg('bag');
 if(safeLink(o.image)){const img=create('img','offer-img');img.alt='';img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';img.src=o.image;img.addEventListener('error',()=>img.replaceWith(visual));main.append(img)}else main.append(visual);
 meta.append(store,create('h3','',o.title));const info=create('div','offer-badges');if(o.brand)info.append(create('span','',o.brand));if(o.rating)info.append(create('span','offer-rating','★ '+Number(o.rating).toFixed(1).replace('.',',')+(o.reviews?' ('+Number(o.reviews).toLocaleString('pt-BR')+')':'')));if(pct(o)>0)info.append(create('span','offer-badge','-'+pct(o)+'% informado'));if(info.childNodes.length)meta.append(info);main.append(meta);card.append(main);
 if(o.originalPrice>o.price)card.append(create('div','offer-old',fmt(o.originalPrice)));
 card.append(create('div','offer-price',fmt(o.price)));
 const shipping=o.source==='manual'?'Preço informado por você':o.freight===0?'Frete grátis informado':Number.isFinite(o.freight)&&o.freight>0?'Frete informado: '+fmt(o.freight):o.delivery||'Frete a confirmar na loja';
 card.append(create('div','offer-shipping',shipping+(o.condition?' · '+o.condition:'')));
 if(Number.isFinite(o.total))card.append(create('div','offer-total','Total informado: '+fmt(o.total)));
 const row=create('div','offer-bottom');row.append(linkOffer(o),iconButton('heart','Salvar ou remover favorito',()=>favToggle(o),favorites.some(x=>x.id===o.id)),iconButton('share','Copiar link da oferta',()=>shareOffer(o)));
 card.append(row);
 const actions=create('div','offer-actions');actions.append(textButton(selected.has(o.id)?'check':'bars',selected.has(o.id)?'Selecionado':'Comparar',()=>selectOffer(o),selected.has(o.id)),textButton('clock','Histórico',()=>openHistory(o)));
 if(o.source==='api')actions.append(textButton('bell','Criar alerta',()=>openTarget(o),alerts.some(a=>a.offerKey===o.id)));
 if(o.source==='manual'&&mode!=='favorites')actions.append(textButton('x','Remover',()=>{manuals=manuals.filter(x=>x.id!==o.id);favorites=favorites.filter(x=>x.id!==o.id);save('mg_manuals_v1',manuals);save('mg_favorites_v1',favorites);selected.delete(o.id);badges();refreshChoices();render()}));
 if(o.affiliate)actions.append(create('span','affiliate','Link de afiliado'));card.append(actions);return card;
}
function render(){
 const chosen=new Set([...document.querySelectorAll('#shopFilters input:checked')].map(e=>e.value)),all=allOffers();
 const min=$('min').value===''?0:Number($('min').value),max=$('max').value===''?Infinity:Number($('max').value),brand=$('brandFilter').value,model=$('modelFilter').value,rating=Number($('ratingFilter').value);
 const list=all.filter(o=>chosen.has(o.shop)&&o.price>=min&&o.price<=max&&(!$('newOnly').checked||!o.condition)&&(!brand||brand===o.brand)&&(!model||model===(o.model||modelKey(o.title)))&&(!rating||Number(o.rating)>=rating)&&(!$('discountOnly').checked||pct(o)>0));
 const sort=$('sort').value;
 list.sort((a,b)=>sort==='desc'?b.price-a.price:sort==='shop'?shop(a.shop).name.localeCompare(shop(b.shop).name):sort==='rating'?(b.rating||0)-(a.rating||0)||a.price-b.price:sort==='discount'?pct(b)-pct(a)||a.price-b.price:sort==='total'?(a.total??Infinity)-(b.total??Infinity)||a.price-b.price:a.price-b.price);
 const lowest=list.length?Math.min(...list.map(o=>Number(o.price))):null;
 $('resultsTitle').textContent=mode==='favorites'?'Meus favoritos':'Resultados para “'+query+'”';$('low').textContent=lowest===null?'—':fmt(lowest);$('total').textContent=list.length;$('countStores').textContent=new Set(list.map(o=>o.shop)).size;$('manualMenu').hidden=mode==='favorites';$('storeLinks').hidden=mode==='favorites';$('offerList').replaceChildren();
 $('searchMeta').hidden=!lastChecked||mode==='favorites';if(lastChecked&&mode!=='favorites')$('searchMeta').textContent='Consulta: '+dateFmt(lastChecked)+(checkedRegion?' · região: '+checkedRegion:locationFallback?' · Brasil (consulta nacional de contingência)':' · Brasil')+' · Frete exato não incluído no ranking por preço.';
 if(loading&&mode==='search'){
  for(let i=0;i<4;i++){const card=create('div','offer skeleton');card.setAttribute('aria-hidden','true');for(const cl of ['big','short','','price','button'])card.append(create('div','sk '+cl));$('offerList').append(card)}
 }else if(!list.length){const em=create('div','empty');em.append(create('strong','',all.length?'Nenhuma oferta corresponde aos filtros.':mode==='favorites'?'Nenhum favorito salvo.':'Nenhum preço disponível para comparar.'),create('div','',all.length?'Ajuste os filtros para ver mais resultados.':mode==='favorites'?'Salve ofertas usando o coração.':'Pesquise diretamente nas lojas abaixo ou adicione um preço conferido.'));$('offerList').append(em)}
 else for(const o of list)$('offerList').append(offerCard(o,lowest));
 $('directList').replaceChildren();if(query&&mode!=='favorites')for(const s of SHOPS.filter(s=>chosen.has(s.id))){const a=create('a','store-link');a.href=shopURL(s.id,query);a.target='_blank';a.rel='noopener noreferrer';a.addEventListener('click',()=>eventTrack('click',s.id));a.append(logo(s),create('span','',s.name),create('span','',s.id==='ml'||s.id==='amazon'||s.id==='shopee'?'Buscar por preço':'Pesquisar'));$('directList').append(a)}
 badges();
}
async function search(q){
 q=searchClean(q);if(q.length<2||q.length>150){$('query').focus();toast('Digite entre 2 e 150 caracteres.');return}
 const region=locationInfo?.location||'';if(loading&&norm(q)===norm(query)&&submittedLocation===region){hideSuggestions();return}
 activeController?.abort();const controller=new AbortController();activeController=controller;submittedLocation=region;
 query=q;mode='search';$('query').value=q;hideSuggestions();apiOffers=[];selected.clear();lastChecked=null;checkedRegion=null;locationFallback=false;loading=true;searchUi();resetFilters();refreshChoices();remember(q);$('results').classList.add('visible');setStatus('Consultando preços nas lojas…','info');render();scrollToEl('results');
 const id=++requestNo;searchUi();
 try{let url='/api/search?q='+encodeURIComponent(q)+(locationInfo?'&location='+encodeURIComponent(locationInfo.location):'');const res=await fetch(url,{signal:controller.signal});const data=await res.json();if(id!==requestNo)return;
 apiOffers=array(data.offers).filter(valid).map(o=>({...o,query:q}));lastChecked=data.checkedAt||null;locationFallback=data.locationFallback===true;checkedRegion=data.location&&locationInfo?locationInfo.city+'/'+locationInfo.state:null;
 if(data.status==='ok'){setStatus(locationFallback?(apiOffers.length?'A região informada não foi aceita pelo serviço de preços. Exibindo ofertas nacionais; confirme o frete e a disponibilidade na loja.':'A região informada não foi aceita e nenhuma oferta nacional foi encontrada. Tente outra pesquisa ou consulte as lojas.'):(apiOffers.length?'Consulta realizada. Compare descrições equivalentes e confirme o preço e frete na loja.':'Nenhuma oferta encontrada nas lojas selecionadas. Tente uma pesquisa mais específica.'),apiOffers.length&&!locationFallback?'ok':'warn');observe(apiOffers,lastChecked);checkLocalAlerts(apiOffers,q)}
 else setStatus(data.message||data.error||'Não foi possível consultar preços. Use os links das lojas.','warn');
 }catch(e){if(id!==requestNo||e.name==='AbortError')return;setStatus('Falha de conexão. Pesquise diretamente nas lojas.','error')}
 finally{if(id===requestNo){loading=false;searchUi();refreshChoices();render()}}
}
$('searchForm').addEventListener('submit',e=>{e.preventDefault();const q=searchClean(searchInput.value);if(loading&&norm(q)===norm(query))return;hideSuggestions();search(q)});
document.querySelectorAll('[data-query]').forEach(b=>b.addEventListener('click',()=>search(b.dataset.query)));
for(const id of ['min','max','sort','newOnly','brandFilter','modelFilter','ratingFilter','discountOnly'])$(id).addEventListener('input',render);
$('clearFilters').addEventListener('click',()=>{resetFilters();render()});
$('filterToggle').addEventListener('click',()=>{const open=$('filters').classList.toggle('mobile-open');$('filterToggle').setAttribute('aria-expanded',String(open))});
$('mobileSort').addEventListener('click',()=>$('sort').focus());
for(const [id,target] of [['brand','home'],['homeNav','home'],['shopsNav','stores'],['howNav','how']])$(id).addEventListener('click',()=>scrollToEl(target));
$('favNav').addEventListener('click',()=>{activeController?.abort();requestNo++;loading=false;hideSuggestions();searchUi();mode='favorites';selected.clear();resetFilters();refreshChoices();setStatus('Ofertas salvas neste dispositivo. Confira novamente os valores na loja.','info');$('results').classList.add('visible');render();scrollToEl('results')});
function locationDisplay(){$('locationLine').textContent=locationInfo?locationInfo.city+' / '+locationInfo.state:'Todas as regiões';$('clearCep').hidden=!locationInfo;if(locationInfo)$('cep').value=locationInfo.cep||''}
locationDisplay();
$('cep').addEventListener('input',e=>{let x=e.target.value.replace(/\D/g,'').slice(0,8);e.target.value=x.length>5?x.slice(0,5)+'-'+x.slice(5):x});
$('applyCep').addEventListener('click',async()=>{let cep=$('cep').value.replace(/\D/g,'');if(cep.length!==8){toast('Digite um CEP de oito números.');return}$('applyCep').disabled=true;$('locationLine').textContent='Consultando município…';try{const res=await fetch('/api/cep?cep='+cep);const data=await res.json();if(!res.ok)throw Error(data.error||'CEP não localizado');locationInfo={...data,cep:$('cep').value};save('mg_location_v3',locationInfo);locationDisplay();toast('Região definida. Confira o frete exato na loja.');if(query&&mode==='search')search(query)}catch(e){locationDisplay();toast(e.message)}finally{$('applyCep').disabled=false}});
$('clearCep').addEventListener('click',()=>{locationInfo=null;save('mg_location_v3',null);$('cep').value='';locationDisplay();if(query&&mode==='search')search(query)});
$('manualBtn').addEventListener('click',()=>{$('manualMenu').open=false;$('manualTitle').value=query;$('manualError').textContent='';$('manualPrice').value='';$('manualUrl').value='';$('manual').showModal()});
$('closeModal').addEventListener('click',()=>$('manual').close());
$('manualForm').addEventListener('submit',e=>{e.preventDefault();const id=$('manualShop').value,u=safeLink($('manualUrl').value),p=Number($('manualPrice').value),title=$('manualTitle').value.trim();if(!u||!hosts[id]?.some(h=>new URL(u).hostname===h||new URL(u).hostname.endsWith('.'+h))){$('manualError').textContent='Informe um link HTTPS do domínio oficial da loja selecionada.';return}if(!title||!Number.isFinite(p)||p<=0){$('manualError').textContent='Informe o produto e um preço válido.';return}const o={id:'manual-'+Date.now(),query,title,model:modelKey(title),shop:id,price:p,url:u,linkType:'direct',source:'manual'};manuals.push(o);save('mg_manuals_v1',manuals);observe([o],new Date().toISOString());$('manual').close();refreshChoices();render();toast('Preço adicionado à comparação.')});
function compare(){
 const offers=[...selected.values()];if(offers.length<2)return;const same=new Set(offers.map(o=>o.model||modelKey(o.title))).size===1;
 $('compareNote').textContent=same?'As descrições são iguais; confirme especificações, vendedor e disponibilidade.':'Atenção: as descrições são diferentes. Verifique modelo, capacidade, cor, voltagem ou outras características antes de decidir.';
 const table=create('table','comparison-table'),head=create('thead'),tr=create('tr');tr.append(create('th','','Oferta'));for(const o of offers)tr.append(create('th','',shop(o.shop).name+' · '+o.title));head.append(tr);table.append(head);const body=create('tbody');const least=Math.min(...offers.map(o=>o.price));
 for(const [name,formatter] of [['Preço',o=>fmt(o.price)],['Marca',o=>o.brand||'Não informada'],['Frete',o=>Number.isFinite(o.freight)?fmt(o.freight):'A confirmar'],['Total informado',o=>Number.isFinite(o.total)?fmt(o.total):'A confirmar'],['Avaliação',o=>o.rating?'★ '+o.rating+' / 5':'Não informada'],['Desconto',o=>pct(o)?pct(o)+'% informado':'—'],['Condição',o=>o.condition||'Não informada'],['Comprar',o=>linkOffer(o)]]){let row=create('tr');row.append(create('th','',name));for(const o of offers){const value=formatter(o),td=create('td',name==='Preço'&&o.price===least?'lowest':'');if(typeof value==='string')td.textContent=value;else{value.classList.add('primary');td.append(value)}row.append(td)}body.append(row)}table.append(body);$('compareTable').replaceChildren(table);$('compareDialog').showModal();
}
$('compareBtn').addEventListener('click',compare);
function drawHistory(points){
 const c=$('historyCanvas'),rect=c.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1),w=Math.max(240,rect.width),h=180;c.width=w*dpr;c.height=h*dpr;const ctx=c.getContext('2d');ctx.scale(dpr,dpr);ctx.clearRect(0,0,w,h);
 const dark=document.documentElement.dataset.theme==='dark',ink=dark?'#A8B7C9':'#617084',green=dark?'#BFEA61':'#07816A';
 if(!points.length){ctx.fillStyle=ink;ctx.font='13px system-ui';ctx.fillText('Sem observações suficientes.',12,85);return}
 const values=points.map(x=>x.price),min=Math.min(...values),max=Math.max(...values),span=Math.max(max-min,Math.max(1,max*.05)),pad=18,left=67,right=w-18,top=15,bottom=h-30;
 ctx.font='11px system-ui';ctx.fillStyle=ink;ctx.strokeStyle=dark?'#33445a':'#e5e9ef';
 for(let i=0;i<4;i++){let y=top+(bottom-top)*i/3;ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(right,y);ctx.stroke();ctx.fillText(fmt(max-span*i/3),2,y+4)}
 const x=i=>points.length===1?(left+right)/2:left+(right-left)*i/(points.length-1),y=v=>top+(max-v)/span*(bottom-top);ctx.strokeStyle=green;ctx.lineWidth=2.5;ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(x(i),y(p.price)):ctx.moveTo(x(i),y(p.price)));ctx.stroke();ctx.fillStyle=green;points.forEach((p,i)=>{ctx.beginPath();ctx.arc(x(i),y(p.price),3,0,Math.PI*2);ctx.fill()});
 ctx.fillStyle=ink;ctx.fillText(new Date(points[0].at).toLocaleDateString('pt-BR'),left,bottom+18);if(points.length>1)ctx.fillText(new Date(points.at(-1).at).toLocaleDateString('pt-BR'),Math.max(left,right-75),bottom+18)
}
async function openHistory(o){
 $('historyTitle').textContent=o.title;$('historyNote').textContent='Preços realmente observados. Não representam acompanhamento contínuo de estoque.';$('historyValues').replaceChildren();$('historyDialog').showModal();let points=array(histories[o.id]).filter(p=>p&&Number.isFinite(Number(p.price))&&p.at).map(p=>({at:p.at,price:Number(p.price)}));
 drawHistory(points);if(config.history&&o.source==='api'){try{let res=await fetch('/api/history?offer='+encodeURIComponent(o.id));let data=await res.json();if(res.ok)points=[...points,...array(data.points)]}catch{}}
 if(!$('historyDialog').open||$('historyTitle').textContent!==o.title)return;
 points=[...new Map(points.filter(p=>Number.isFinite(Number(p.price))).map(p=>[p.at,{at:p.at,price:Number(p.price)}])).values()].sort((a,b)=>new Date(a.at)-new Date(b.at)).slice(-90);
 $('historyNote').textContent=(config.history?'Observações disponíveis neste dispositivo e no histórico compartilhado, quando retornado.':'Observações salvas apenas neste dispositivo, quando você pesquisa novamente.')+' Os valores não incluem necessariamente frete.';
 drawHistory(points);for(const p of points.slice().reverse()){const row=create('div');row.append(create('span','',dateFmt(p.at)),create('strong','',fmt(p.price)));$('historyValues').append(row)}
}
function alertStatusText(){
 if(config.push)return 'Com as permissões do dispositivo e o agendamento ativo, estes alertas podem chegar com o aplicativo fechado. O acompanhamento depende da disponibilidade da consulta.';
 return 'Alertas salvos neste dispositivo. Por enquanto, a meta é verificada quando você pesquisa novamente. Alertas automáticos em segundo plano precisam de ativação do servidor.';
}
function drawAlerts(){
 $('alertStatus').textContent=alertStatusText();
 $('alertList').replaceChildren();if(!alerts.length){$('alertList').append(create('p','help','Nenhum alerta salvo. Use o sino de uma oferta para criar sua meta.'));return}
 for(const a of alerts){let row=create('div','alert-row'),text=create('div');text.append(create('strong','',a.title),create('small','',shop(a.shop)?.name+' · Meta: '+fmt(a.target)+(a.notified?' · Meta atingida':'')+(a.remote?' · Notificações vinculadas':' · Verificação local')));let searchB=create('button','secondary','Pesquisar');searchB.addEventListener('click',()=>{$('alertsDialog').close();search(a.query)});const buttons=create('div');buttons.append(searchB,iconButton('x','Excluir alerta',async()=>{if(a.remote){try{await serverAlert('remove',a)}catch{toast('Não foi possível excluir o alerta do servidor. Tente novamente.');return}}alerts=alerts.filter(x=>x.id!==a.id);save('mg_alerts_v3',alerts);badges();drawAlerts();render();toast('Alerta removido.')}));row.append(text,buttons);$('alertList').append(row)}
}
$('alertNav').addEventListener('click',()=>{drawAlerts();$('alertsDialog').showModal()});
function openTarget(o){targetOffer=o;$('targetName').textContent=o.title+' · '+shop(o.shop).name+' · '+fmt(o.price);const exist=alerts.find(a=>a.offerKey===o.id);$('targetPrice').value=exist?exist.target:Math.max(.01,Math.round(o.price*.9*100)/100).toFixed(2);$('targetDialog').showModal()}
async function getReg(){if(!('serviceWorker'in navigator))throw Error('Notificações não disponíveis neste navegador.');return swReg||(swReg=await navigator.serviceWorker.register('/sw.js'))}
function vapidBytes(s){let base64=s.replace(/-/g,'+').replace(/_/g,'/');base64+='='.repeat((4-base64.length%4)%4);return Uint8Array.from(atob(base64),c=>c.charCodeAt(0))}
async function getSubscription(createNew=false){
 if(!config.push||!config.pushPublicKey)return null;
 await getReg();const reg=await navigator.serviceWorker.ready;let sub=await reg.pushManager.getSubscription();
 if(!sub&&createNew)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:vapidBytes(config.pushPublicKey)});
 return sub;
}
async function serverAlert(action,a,sub){
 let data={action,id:a.id,deviceToken};
 if(action==='save')Object.assign(data,{offerKey:a.offerKey,title:a.title,query:a.query,shop:a.shop,target:a.target,subscription:sub?.toJSON?sub.toJSON():sub});
 const res=await fetch('/api/alerts',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)});const j=await res.json();if(!res.ok||!j.ok)throw Error(j.error||'Alerta não vinculado.');
}
$('targetForm').addEventListener('submit',async e=>{
 e.preventDefault();const o=targetOffer,target=Number($('targetPrice').value);if(!o||!Number.isFinite(target)||target<=0)return;
 let old=alerts.find(a=>a.offerKey===o.id);if(!old&&alerts.length>=10){toast('Limite de 10 alertas neste dispositivo.');return}
 const a={id:old?.id||crypto.randomUUID(),offerKey:o.id,title:o.title,query:String(o.query||query||o.title).slice(0,150),model:o.model||modelKey(o.title),shop:o.shop,target,notified:false,remote:old?.remote||false};
 if(config.push){try{const sub=await getSubscription();if(sub){await serverAlert('save',a,sub);a.remote=true}else if(old?.remote){await serverAlert('remove',a);a.remote=false}}catch{if(old?.remote){toast('Não foi possível alterar o alerta do servidor. Tente novamente.');return}a.remote=false;toast('Meta salva localmente; notificação em segundo plano não vinculada.')}}
 alerts=[...alerts.filter(x=>x.id!==a.id),a];save('mg_alerts_v3',alerts);$('targetDialog').close();badges();if($('results').classList.contains('visible'))render();toast(a.remote?'Alerta vinculado à notificação!':'Meta salva. Consulte novamente para verificar o preço.');
});
$('activateAlerts').addEventListener('click',async()=>{
 if(!('Notification'in window)){toast('Este navegador não oferece notificações. No iPhone, tente instalar o app pela tela inicial.');return}
 try{
  const permission=Notification.permission==='granted'?'granted':await Notification.requestPermission();if(permission!=='granted'){toast('Notificações não autorizadas pelo dispositivo.');return}
  await getReg();
  if(config.push){let sub=await getSubscription(true),count=0;for(const a of alerts){try{await serverAlert('save',a,sub);a.remote=true;count++}catch{}}save('mg_alerts_v3',alerts);drawAlerts();toast('Notificações autorizadas. '+count+' alerta(s) vinculado(s).')}
  else toast('Permissão concedida. Verificação local; acompanhamento em segundo plano ainda não configurado.');
 }catch{toast('Não foi possível ativar as notificações neste dispositivo.')}
});
function checkLocalAlerts(offers,q){
 let changed=false;
 for(const a of alerts){
  if(norm(a.query)!==norm(q)||a.remote)continue;
  let found=offers.filter(o=>o.shop===a.shop&&!o.condition&&(o.id===a.offerKey||o.model===a.model)).sort((a,b)=>a.price-b.price)[0];if(!found)continue;
  if(found.price<=a.target&&!a.notified){a.notified=true;changed=true;toast('Meta atingida: '+found.title.slice(0,65)+' por '+fmt(found.price));if('Notification'in window&&Notification.permission==='granted')getReg().then(reg=>reg.showNotification('Preço atingiu sua meta!',{body:found.title.slice(0,100)+' · '+fmt(found.price),icon:'/mg-icon-192.png',data:{url:'/?q='+encodeURIComponent(q)},tag:'mg-'+a.id})).catch(()=>{})}
  else if(found.price>a.target&&a.notified){a.notified=false;changed=true}
 }
 if(changed)save('mg_alerts_v3',alerts);
}
$('privacyBtn').addEventListener('click',()=>$('privacyDialog').showModal());
$('clearLocalData').addEventListener('click',()=>{recent=[];histories={};save('mg_recent_v3',recent);save('mg_history_v3',histories);updateRecent();toast('Pesquisas recentes e histórico local removidos.');$('privacyDialog').close()});
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e});
$('installBtn').addEventListener('click',async()=>{if(installPrompt){const p=installPrompt;installPrompt=null;await p.prompt()}else $('installDialog').showModal()});
if('serviceWorker'in navigator)getReg().catch(()=>{});
fetch('/api/status').then(r=>r.json()).then(c=>{config={...config,...c}}).catch(()=>{});
eventTrack('visit','all');
const initial=new URLSearchParams(location.search).get('q');if(initial)search(initial);
