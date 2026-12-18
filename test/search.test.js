import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Script } from 'node:vm';
import { search, providerStatus } from '../lib/price-search.js';
import api from '../api/search.js';
import status from '../api/status.js';
const url = 'https://mg.example/api/search?q=furadeira';

test('HTML e código JavaScript do front-end são válidos', async () => {
  const html = await readFile(new URL('../public/index.html', import.meta.url),'utf8');
  assert.ok(html.includes('MG VARIEDADES'));
  const client = await readFile(new URL('../public/app.js', import.meta.url),'utf8');
  assert.doesNotThrow(() => new Script(client));
  assert.ok(!html.includes('SERPAPI_API_KEY') && !client.includes('SERPAPI_API_KEY'), 'A chave é exclusiva do servidor');
  assert.ok(!/leroy/i.test(html), 'A loja removida não aparece no front-end');
});
test('sem chave, mantém os links de busca e não inventa preços', async () => {
  const result = await search(new Request(url), {});
  const body = await result.json();
  assert.equal(body.status, 'unconfigured');
  assert.deepEqual(body.offers, []);
  assert.equal(providerStatus({}), false);
});
test('valida consultas e métodos HTTP', async () => {
  const body = await search(new Request('https://mg.example/api/search?q=x'), {});
  assert.equal(body.status, 400);
  assert.equal((await api.fetch(new Request(url,{ method:'POST' }))).status, 405);
  assert.equal((await status.fetch(new Request(url,{ method:'POST' }))).status, 405);
});
test('transforma resultados da API, filtra lojas e ordena preços', async (t) => {
  t.mock.method(globalThis, 'fetch', async (input) => {
    assert.equal(input.hostname, 'serpapi.com');
    assert.equal(input.searchParams.get('gl'), 'br');
    assert.equal(input.searchParams.get('hl'), 'pt');
    return new Response(JSON.stringify({ shopping_results: [
      { title:'Furadeira teste', source:'Amazon.com.br', extracted_price: 199, link:'https://www.amazon.com.br/dp/exemplo' },
      { title:'Furadeira teste', source:'Mercado Livre', extracted_price: 150, product_link:'https://www.google.com/shopping/product/exemplo' },
      { title:'Oferta sem preço', source:'Magalu', extracted_price: null },
      { title:'Oferta loja não selecionada', source:'Loja desconhecida', extracted_price: 10 },
      { title:'Oferta de loja removida', source:'Leroy Merlin', extracted_price: 50 }
    ] }));
  });
  const response = await search(new Request(url), { SERPAPI_API_KEY:'mock-test-key' });
  const j = await response.json();
  assert.equal(j.status,'ok');
  assert.deepEqual(j.offers.map(x=>[x.shop,x.price,x.linkType]), [['ml',150,'google'],['amazon',199,'direct']]);
  assert.ok(!JSON.stringify(j).includes('mock-test-key'));
});

