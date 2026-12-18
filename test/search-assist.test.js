import test from 'node:test';
import assert from 'node:assert/strict';
import '../public/search-assist.js';
const {clean,suggestions}=globalThis.MGSearchAssist;
test('a consulta original é preservada e os refinamentos de pneu não inventam medidas',()=>{
 const found=suggestions('  PNEU   PARA MT03 ',[]);
 assert.equal(found[0].query,'PNEU PARA MT03');
 assert.equal(found[0].kind,'exact');
 assert.ok(found.some(o=>/dianteiro.*MT-03/i.test(o.query)));
 assert.ok(found.some(o=>/traseiro.*MT-03/i.test(o.query)));
 assert.ok(!found.some(o=>/\d+\/\d+/.test(o.query)));
});
test('sugestões filtram histórico e termos populares sem rede, com limites e deduplicação',()=>{
 const found=suggestions('fone',['Fone Bluetooth','Notebook Dell','Fone Bluetooth']);
 assert.equal(found[0].query,'fone');
 assert.equal(found.filter(o=>o.query==='Fone Bluetooth').length,1);
 assert.ok(!found.some(o=>o.query==='Notebook Dell'));
 assert.ok(found.length<=6);
 assert.equal(suggestions('',['Fone Bluetooth'])[0].kind,'recent');
 assert.equal(clean('x'.repeat(500)).length,150);
});
