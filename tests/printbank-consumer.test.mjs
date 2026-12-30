import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolvePrint} from '../p/print-resolver.mjs';
const file=async p=>readFile(new URL('../'+p,import.meta.url),'utf8');
test('old packet route unchanged and unknown serial fails closed',async()=>{
 let html=await file('p/index.html');assert.match(html,/fetch\('\.\/registry\.json'/);assert.match(html,/fetch\('\.\.\/print-registry\.json'/);
 let legacy=JSON.parse(await file('p/registry.json'));assert.equal(legacy.packets[0].id,'radio-surprise-001');
 let reg=JSON.parse(await file('print-registry.json'));assert.equal(resolvePrint(reg,'print-'+'0'.repeat(24)).status,'UNKNOWN');
});

test('only the single selected public song serial is issued; exact owner R2 route',async()=>{
 const reg=JSON.parse(await file('print-registry.json'));assert.equal(reg.prints.length,1);assert.equal(reg.artifacts.length,1);
 const row=resolvePrint(reg,reg.prints[0].id);assert.equal(row.status,'READY');assert.equal(row.kind,'music');assert.equal(row.provider,'humkin-r2');assert.equal(row.title,'A Little Room for Morning');assert.equal(row.bytes,3920748);assert.equal(row.sha256,'e73e4e7e9a28d9c3766298072c46c0a889a91a6e743363b88f6814dbfd9942bc');assert.equal(row.url,'https://media.abundent.org/tracks/3ee94c9f-5f66-4c7b-b068-776ec254cf28/'+row.sha256+'.mp3');
});
