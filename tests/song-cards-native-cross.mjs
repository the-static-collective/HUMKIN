import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
if(!process.env.SIA_PRINTBANK_SOURCE)throw Error('Set SIA_PRINTBANK_SOURCE to an exact SIA printbank checkout');
const {Vault,publicRegistry}=await import(pathToFileURL(resolve(process.env.SIA_PRINTBANK_SOURCE,'src/printbank.mjs')).href);
import * as S from '../fm/iphone/song-cards.mjs';
import C from '../fm/iphone/week-core.js';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const dir=await mkdtemp(join(tmpdir(),'itwon-native-')),base='https://humkin.abundent.org/p/';
try{
 const v=new Vault(join(dir,'vault'));await v.init(base);
 // 1 second silent wave, not a copyrighted work or musical composition.
 const pcm=Buffer.alloc(44+16000);pcm.write('RIFF');pcm.writeUInt32LE(pcm.length-8,4);pcm.write('WAVEfmt ',8);pcm.writeUInt32LE(16,16);pcm.writeUInt16LE(1,20);pcm.writeUInt16LE(1,22);pcm.writeUInt32LE(8000,24);pcm.writeUInt32LE(16000,28);pcm.writeUInt16LE(2,32);pcm.writeUInt16LE(16,34);pcm.write('data',36);pcm.writeUInt32LE(16000,40);
 const f=join(dir,'silence.wav');await writeFile(f,pcm);const a=await v.register(f,{kind:'music',title:'Silent fixture',filename:'silence.wav'});
 const p=await v.reserve(a.id,'copy 1'),q=await v.reserve(a.id,'copy 2');let reg=publicRegistry(await v.events());assert.throws(()=>S.redeem(S.blank(),reg,p.id,base));
 await v.place(a.id,f);await v.issue(p.id,true);await v.issue(q.id,true);reg=publicRegistry(await v.events());
 let shelf=S.redeem(S.redeem(S.blank(),reg,p.id,base),reg,q.id,base);assert.equal(S.group(shelf).length,1);assert.equal(shelf.cards.length,2);
 let card=S.inspect(shelf.cards[0],reg,base),old=card.url;
 await new Promise(r=>setTimeout(r,10));await v.place(a.id,f,'moved','Exact relocation');reg=publicRegistry(await v.events());const t=S.inspect(shelf.cards[0],reg,base);assert.notEqual(t.url,old);assert.equal(t.sha256,card.sha256);
 const rows=[{id:'native-fixture',title:'Silent fixture',duration:1,sha256:t.sha256}],map=C.catalog(rows);const matched=S.matchCatalog(t,rows);let score=C.validate({...C.blank(),items:[C.ref(map.get(matched.id))]});assert.equal(C.inspect(score,map).ms,1000);
 await v.hold(a.id,'Test hold');reg=publicRegistry(await v.events());assert.equal(S.inspect(shelf.cards[0],reg,base).status,'HELD');assert.equal(S.validate(JSON.parse(JSON.stringify(shelf))).cards.length,2);
 console.log('PASS native SIA vault → reserve refusal → issue two print cards → native iTwonCarp score → same hash location migration → hold and cold shelf');
}finally{await rm(dir,{recursive:true,force:true})}
