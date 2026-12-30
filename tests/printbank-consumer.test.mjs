import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolvePrint} from '../p/print-resolver.mjs';
const file=async p=>readFile(new URL('../'+p,import.meta.url),'utf8');
test('old packet route unchanged and new path fails closed while registry empty',async()=>{
 let html=await file('p/index.html');assert.match(html,/fetch\('\.\/registry\.json'/);assert.match(html,/fetch\('\.\.\/print-registry\.json'/);
 let legacy=JSON.parse(await file('p/registry.json'));assert.equal(legacy.packets[0].id,'radio-surprise-001');
 let reg=JSON.parse(await file('print-registry.json'));assert.equal(resolvePrint(reg,'print-'+'0'.repeat(24)).status,'UNKNOWN');
});
