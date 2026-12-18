import test from 'node:test';
import assert from 'node:assert/strict';
import { providerQuery, search } from '../lib/price-search.js';
const env={SERPAPI_API_KEY:'test-key',MG_DAILY_API_LIMIT:'1000'};
const payload=()=>new Response(JSON.stringify({shopping_results:[
 {title:'iPhone 15 Apple 128 GB',source:'Amazon.com.br',extracted_price:3000,link:'https://www.amazon.com.br/dp/example'}
]}));
const fail=(code,error)=>new Response(JSON.stringify({error}),{status:code});
const req=(q,location)=>new Request('https://mg.example/api/search?'+new URLSearchParams({q,location}));

test('fallback respeita o limite diário antes de chamar de novo',async t=>{
 let calls=0;
 t.mock.method(globalThis,'fetch',async()=>{calls++;return fail(400,'Unsupported location')});
 const result=await providerQuery('iphone limite teste','Município A, Brazil',{...env,MG_DAILY_API_LIMIT:'1'});
 assert.equal(calls,1);
 assert.equal(result.status,'limited');
 assert.equal(result.locationFallback,true);
});
test('cidade não suportada volta à pesquisa nacional e informa a região real',async t=>{
 const calls=[];
 t.mock.method(globalThis,'fetch',async url=>{
   const location=url.searchParams.get('location');calls.push(location);
   return location?fail(400,'Unsupported location'):payload();
 });
 const location='Município B, Brazil';
 const response=await search(req('iphone local teste',location),env),data=await response.json();
 assert.equal(response.status,200);
 assert.equal(data.status,'ok');
 assert.equal(data.location,null);
 assert.equal(data.locationFallback,true);
 assert.equal(data.offers.length,1);
 assert.equal(data.offers[0].shop,'amazon');
 assert.deepEqual(calls,[location,null]);
 const cached=await providerQuery('iphone local teste',location,env);
 assert.equal(cached.locationFallback,true);
 assert.equal(cached.cached,true);
 assert.equal(cached.checkedAt,data.checkedAt);
 await providerQuery('iphone 15 outra pesquisa',location,env);
 assert.deepEqual(calls,[location,null,null],'não repetir o erro regional enquanto a localidade estiver rejeitada');
});
test('localidade válida permanece ativa sem fallback',async t=>{
 const location='São Paulo, State of São Paulo, Brazil';
 let calls=0;
 t.mock.method(globalThis,'fetch',async url=>{calls++;assert.equal(url.searchParams.get('location'),location);return payload()});
 const result=await providerQuery('iphone regional valido teste',location,env);
 assert.equal(result.location,location);
 assert.equal(result.locationFallback,undefined);
 assert.equal(calls,1);
});
test('erros de autenticação, cota e servidor não disparam novas consultas',async t=>{
 for(const [code,reason,status] of [[401,'provider_auth',502],[403,'provider_auth',502],[429,'provider_quota',429],[503,'provider_unavailable',502]]){
   let calls=0;
   const mock=t.mock.method(globalThis,'fetch',async()=>{calls++;return fail(code,'private test-key details')});
   const response=await search(req('iphone status '+code,'Município C, Brazil'),env),data=await response.json();
   assert.equal(response.status,status);
   assert.equal(data.reason,reason);
   assert.equal(data.offers.length,0);
   assert.equal(data.locationFallback,undefined);
   assert.ok(!JSON.stringify(data).includes('test-key'));
   assert.equal(calls,1);
   mock.mock.restore();
 }
});
test('erro 400 em pesquisa nacional não repete a chamada',async t=>{
 let calls=0;
 t.mock.method(globalThis,'fetch',async()=>{calls++;return fail(400,'invalid query')});
 const response=await search(req('iphone erro nacional teste',''),env),data=await response.json();
 assert.equal(response.status,502);
 assert.equal(data.reason,'provider_request');
 assert.equal(calls,1);
});
test('erro de localização em resposta JSON com HTTP 200 também usa consulta nacional',async t=>{
 let calls=0;
 t.mock.method(globalThis,'fetch',async url=>{calls++;return url.searchParams.has('location')?fail(200,'Unsupported location'):payload()});
 const result=await providerQuery('iphone erro JSON teste','Município D, Brazil',env);
 assert.equal(result.status,'ok');
 assert.equal(result.locationFallback,true);
 assert.equal(result.location,null);
 assert.equal(calls,2);
});
