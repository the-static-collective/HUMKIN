// Execute the actual browser module against a minimal DOM adapter with the
// same live PUBLIC metadata but no radio, audio, browser network, or server.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const file=p=>readFile(new URL('../'+p,import.meta.url),'utf8');
class Element{
 constructor(tag='div'){this.tagName=tag;this.children=[];this.value='';this.checked=false;this.disabled=false;this.open=false;this.textContent='';this.href='';}
 append(...nodes){this.children.push(...nodes)}
 replaceChildren(...nodes){this.children=nodes}
 click(){return this.onclick?.()}
 remove(){}
}
function flatten(node){return [node,...node.children.flatMap(flatten)]}
test('standalone collection runs the actual module without the receiver; preview, collect, idempotence and cold return',async()=>{
 const html=await file('fm/iphone/collect.html'),reg=JSON.parse(await file('print-registry.json'));
 const id=reg.prints[0].id,expected=reg.artifacts[0].title;
 const store=new Map(),calls=[];
 function mount(){
  const elements=new Map([...html.matchAll(/id="([^"]+)"/g)].map(m=>[m[1],new Element()]));
  globalThis.document={getElementById:id=>elements.get(id),createElement:tag=>new Element(tag),body:new Element('body')};
  globalThis.location=new URL('https://humkin.abundent.org/fm/iphone/collect.html?redeem='+id);
  globalThis.window={};globalThis.localStorage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)};
  globalThis.fetch=async url=>{calls.push(url);assert.equal(url,'../../print-registry.json');return {ok:true,text:async()=>JSON.stringify(reg)}};
  return elements;
 }
 let els=mount();await import('../fm/iphone/song-card-app.mjs?doorway-test=first');await new Promise(r=>setImmediate(r));
 assert.equal(els.get('cards-input').value,id);assert.match(els.get('cards-preview').textContent,new RegExp(expected));
 assert.equal(store.size,0,'preview never redeems automatically');
 await els.get('cards-redeem').click();
 const state=JSON.parse(store.get('humkin.song-cards.v1'));assert.equal(state.cards.length,1);assert.equal(state.cards[0].sha256,reg.artifacts[0].sha256);
 assert.match(els.get('cards-count').textContent,/1 distinct recordings · 1 collected cards/);
 const links=flatten(els.get('cards-list')).filter(n=>n.tagName==='a');assert.equal(links.length,2);assert.match(links[0].href,/\/p\/\?id=/);assert.match(links[1].href,/\/fm\/iphone\/\?library=1#cards-desk/);
 els.get('cards-input').value=id;await els.get('cards-redeem').click();assert.match(els.get('cards-status').textContent,/Already in your collection/);
 els=mount();await import('../fm/iphone/song-card-app.mjs?doorway-test=restart');await new Promise(r=>setImmediate(r));
 assert.match(els.get('cards-count').textContent,/1 distinct recordings · 1 collected cards/);
 assert.equal(JSON.parse(store.get('humkin.song-cards.v1')).cards[0].id,id);
 assert.ok(calls.length>=4);assert.ok(calls.every(x=>x==='../../print-registry.json'));
});
test('direct QR link and radio library fallback, no boot dependencies or audio on collection page',async()=>{
 const p=await file('p/index.html'),door=await file('fm/iphone/collect.html'),radio=await file('fm/iphone/index.html'),sw=await file('fm/iphone/sw.js');
 assert.match(p,/\/fm\/iphone\/collect.html\?redeem=/);
 assert.match(door,/song-card-app.mjs/);assert.doesNotMatch(door,/<audio\b|src="[^"]*radio\.js|src="[^"]*iphone\.js/);
 assert.match(radio,/<a id="tab-albums"[^>]+href="\.\/collect.html"/);
 assert.match(sw,/collect.html/);assert.match(sw,/url.pathname.endsWith\("\/collect.html"\)/);
 const reg=JSON.parse(await file('print-registry.json'));assert.equal(reg.prints.length,1,'no additional release');
});
