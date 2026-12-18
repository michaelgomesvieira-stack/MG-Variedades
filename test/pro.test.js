import test from 'node:test';
import assert from 'node:assert/strict';
import {shipping,toOffers,affiliateUrl,modelKey,providerQuery} from '../lib/price-search.js';
import {limit,tokenOK,smallJSON} from '../lib/infrastructure.js';
import {validSubscription,matchedOffer,alertInput} from '../lib/alerts.js';
import admin from '../api/admin.js';
test('frete informado sem fabricar estimativa',()=>{
 assert.equal(shipping('Frete grátis'),0);assert.equal(shipping('Entrega: R$ 23,40'),23.4);assert.equal(shipping('Entrega amanhã'),null);
});
test('preço, desconto, avaliação, comparação e domínio de origem',()=>{
 const rows=toOffers({shopping_results:[{title:'Galaxy A55 128 GB',source:'Amazon.com.br',extracted_price:1000,extracted_old_price:1250,rating:4.7,reviews:32,delivery:'Entrega gratuita',link:'https://www.amazon.com.br/dp/abc'},{title:'Galaxy A55 256 GB',source:'Amazon.com.br',extracted_price:1200,link:'https://www.amazon.com.br/dp/xyz'},{title:'Fraude',source:'Amazon falsa',extracted_price:1,link:'https://bad.example'},{title:'Produto externo',source:'Shopee',extracted_price:50,link:'https://shopee.com.br.bad.example/abc'}]});
 assert.equal(rows.length,3);assert.equal(rows[0].linkType,'search');assert.equal(rows[1].total,1000);assert.equal(rows[1].rating,4.7);assert.equal(rows[1].reviews,32);assert.notEqual(rows[1].model,rows[2].model);
});
test('afiliados opcionais usam apenas configuração explícita e host aprovado',()=>{
 const original='https://www.amazon.com.br/dp/abc';
 assert.equal(affiliateUrl({},'amazon',original),null);
 const env={MG_AFFILIATES_JSON:JSON.stringify({amazon:{hosts:['parceiro.example'],template:'https://parceiro.example/track?dest={url}'}})};
 assert.equal(affiliateUrl(env,'amazon',original),'https://parceiro.example/track?dest='+encodeURIComponent(original));
 assert.equal(affiliateUrl(env,'amazon','https://evil.example/'),null);
 assert.equal(affiliateUrl({MG_AFFILIATES_JSON:'not json'},'amazon',original),null);
});
test('cache evita duplicar a consulta e preserva horário real',async t=>{
 let n=0;t.mock.method(globalThis,'fetch',async()=>{n++;return new Response(JSON.stringify({shopping_results:[{title:'Produto Cache',source:'Amazon.com.br',extracted_price:123,link:'https://www.amazon.com.br/dp/cache'}]}))});
 const env={SERPAPI_API_KEY:'test'};
 const a=await providerQuery('cache único 987','',env),b=await providerQuery('cache único 987','',env);
 assert.equal(n,1);assert.equal(b.cached,true);assert.equal(a.checkedAt,b.checkedAt);assert.equal(b.offers.length,1);
});
test('limite, token administrativo e tamanho de payload',async()=>{
 assert.equal(await limit({},'unit-limit',2,60),true);assert.equal(await limit({},'unit-limit',2,60),true);assert.equal(await limit({},'unit-limit',2,60),false);
 const secret='0123456789abcdef0123456789';assert.equal(tokenOK(new Request('https://example.com',{headers:{authorization:'Bearer '+secret}}),secret),true);assert.equal(tokenOK(new Request('https://example.com'),secret),false);
 await assert.rejects(()=>smallJSON(new Request('https://example.com',{method:'POST',body:JSON.stringify({a:'x'.repeat(1000)})}),20));
 const previous=process.env.MG_ADMIN_TOKEN; delete process.env.MG_ADMIN_TOKEN; try{assert.equal((await admin.fetch(new Request('https://example.com'))).status,503)}finally{if(previous!==undefined)process.env.MG_ADMIN_TOKEN=previous}
});
test('validação de assinatura push evita destinos arbitrários e alerta compara a mesma loja e descrição',()=>{
 const sub={endpoint:'https://fcm.googleapis.com/fcm/send/abc',keys:{p256dh:'x'.repeat(87),auth:'y'.repeat(22)}};
 assert.equal(validSubscription(sub),true);assert.equal(validSubscription({...sub,endpoint:'https://fcm.googleapis.com.evil.example/abc'}),false);
 const a=alertInput({action:'save',deviceToken:'a'.repeat(72),id:'b'.repeat(36),offerKey:'c'.repeat(32),title:'Galaxy A55 128 GB',query:'galaxy a55',shop:'amazon',target:1000,subscription:sub});
 assert.equal(a.model,modelKey(a.title));
 assert.equal(matchedOffer(a,[{shop:'amazon',id:'d',model:modelKey('Galaxy A55 256 GB'),price:1},{shop:'ml',model:a.model,price:500}]),null);
 assert.equal(matchedOffer(a,[{shop:'amazon',model:a.model,price:990}]).price,990);
});
