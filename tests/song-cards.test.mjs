import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as S from '../fm/iphone/song-cards.mjs';
import {artifactId,locationUrl} from '../p/print-resolver.mjs';
import C from '../fm/iphone/week-core.js';
import M from '../fm/iphone/movement-core.js';
const base='https://humkin.abundent.org/p/', h='a'.repeat(64),a='print-'+'1'.repeat(24),b='print-'+'2'.repeat(24),c='print-'+'3'.repeat(24);
function fixture(hash=h,partition='main',kind='music',status='active'){
 const id=artifactId(hash),filename=kind==='music'?'song.mp3':'book.pdf',loc='printstore/'+partition+'/'+hash+'/'+filename;
 const print=id=>({id,assetId:artifactId(hash),edition:'Field guide '+id.slice(-1)});
 const asset={id,kind,title:'Fictional fixture',filename,mime:kind==='music'?'audio/mpeg':'application/pdf',sha256:hash,bytes:123,status,location:status==='held'?null:loc};
 return {schema:'sia/print-public/v1',base,artifacts:[asset],prints:[print(a),print(b)],links:{schema:'sia/linkbank/v0',assets:[{id,title:asset.title,type:kind==='music'?'music':'other',status,locations:[{url:locationUrl(base,loc,hash),since:'2026-12-30T00:00:00.000Z',reason:'Fixture'}]}],packets:[a,b].map(id=>({id,title:'Fixture',items:[{asset_id:asset.id}]}))}};
}
test('collect two individual cards, one recording, repeat idempotent and cold restart',()=>{
 const r=fixture(),s=S.redeem(S.blank(),r,a,base);assert.deepEqual(S.redeem(s,r,a,base),s);
 const pair=S.redeem(s,r,b,base);assert.equal(pair.cards.length,2);assert.equal(S.group(pair).length,1);
 assert.deepEqual(S.validate(JSON.parse(JSON.stringify(pair))),pair);
 assert.equal(S.group(S.remove(pair,a))[0].length,1);
});
test('exact bytes identity stays pinned across location moves; hold and mutation never substitute',()=>{
 const s=S.redeem(S.blank(),fixture(),a,base),card=s.cards[0];
 const first=S.inspect(card,fixture(),base),second=S.inspect(card,fixture(h,'moved'),base);
 assert.equal(first.sha256,second.sha256);assert.notEqual(first.url,second.url);
 assert.equal(S.inspect(card,fixture(h,'main','music','held'),base).status,'HELD');
 assert.equal(S.inspect(card,fixture('b'.repeat(64)),base).status,'CHANGED');
 assert.throws(()=>S.redeem(s,fixture('b'.repeat(64)),a,base),/identity changed/);
});
test('wrong origin, blank registry, non-music, unseen, malformed registry refuse',()=>{
 assert.equal(S.parseCard(base+'?id='+a,base),a);assert.equal(S.parseCard(a,base),a);
 for(const v of ['https://evil.example/p/?id='+a,base+'?id='+a+'&token=secret',base+'?id='+a+'&id='+b,'javascript:alert(1)'])assert.throws(()=>S.parseCard(v,base));
 assert.throws(()=>S.redeem(S.blank(),fixture(),c,base));assert.throws(()=>S.redeem(S.blank(),fixture(h,'main','book'),a,base));
 let wrong=fixture();wrong.base='https://evil.example/p/';assert.throws(()=>S.redeem(S.blank(),wrong,a,base));
 let corrupt=fixture();corrupt.artifacts[0].location='../../../escape';assert.throws(()=>S.redeem(S.blank(),corrupt,a,base));
});
test('portable reference-only shelf merge validates current identity and preserves favorites',()=>{
 const r=fixture(),one=S.favorite(S.redeem(S.blank(),r,a,base),a),two=S.redeem(S.blank(),r,b,base);
 const out=S.merge(two,JSON.parse(JSON.stringify(one)),r,base);assert.equal(out.cards.length,2);assert.equal(out.cards.find(x=>x.id===a).favorite,true);
 assert.throws(()=>S.merge(two,one,fixture('b'.repeat(64)),base));
 const restored=S.merge(S.blank(),one,fixture(h,'main','music','held'),base);assert.equal(restored.cards.length,1);assert.equal(S.inspect(restored.cards[0],fixture(h,'main','music','held'),base).status,'HELD');
 assert.throws(()=>S.validate({...one,cards:[{...one.cards[0],url:'https://evil.example'}]}));
});
test('native composer and movement accept exact catalog match; never title-only, ambiguous or missing',()=>{
 const r=S.inspect(S.redeem(S.blank(),fixture(),a,base).cards[0],fixture(),base);
 const rows=[{id:'crate-one',sha256:h,duration:123,title:'Fixture'},{id:'crate-two',sha256:'b'.repeat(64),duration:123,title:'Fictional fixture'}];
 const t=S.matchCatalog(r,rows);assert.equal(t.id,'crate-one');
 const map=C.catalog(rows);const score=C.validate({...C.blank(),items:[C.ref(map.get(t.id))]});
 assert.equal(C.inspect(score,map).missing.length,0);assert.deepEqual(M.flatten(M.fromScore(score)).items,score.items);
 assert.equal(S.matchCatalog(r,rows.slice(1)),null);assert.equal(S.matchCatalog(r,[...rows,{...rows[0],id:'copy'}]),null);
 assert.equal(S.matchCatalog({status:'HELD'},rows),null);
});
test('native doorway, same player, shell never caches registry or audio',async()=>{
 const f=p=>readFile(new URL('../'+p,import.meta.url),'utf8');
 const p=await f('p/index.html'),html=await f('fm/iphone/index.html'),sw=await f('fm/iphone/sw.js'),app=await f('fm/iphone/week-app.js');
 assert.match(p,/COLLECT IN iTwonCarp/);assert.match(p,/row.kind==='music'/);
 assert.match(html,/My songs · iTwonCarp/);assert.equal((html.match(/<audio\b/g)||[]).length,1);
 assert.match(app,/HUMKIN_WEEK_ADD_PRINT/);assert.match(sw,/print-registry\.json.*return/);assert.match(sw,/printstore/);
});
