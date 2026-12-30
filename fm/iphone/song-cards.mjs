// iTwonCarp's personal song shelf. SIA remains the authority for editions.
import {resolvePrint,SERIAL,HASH,baseUrl} from '../../p/print-resolver.mjs';
export const SCHEMA='humkin/song-cards/v1', LIMIT=10000;
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const is=(o,k)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join('|')===k.slice().sort().join('|');
export const blank=()=>({schema:SCHEMA,cards:[]});
export function validate(s){
 check(is(s,['schema','cards'])&&s.schema===SCHEMA&&Array.isArray(s.cards)&&s.cards.length<=LIMIT,'Invalid song shelf');
 const ids=new Set();
 for(const c of s.cards){
  check(is(c,['id','sha256','title','edition','favorite'])&&typeof c.id==='string'&&SERIAL.test(c.id)&&typeof c.sha256==='string'&&HASH.test(c.sha256)&&typeof c.title==='string'&&!!c.title&&c.title.length<=160&&typeof c.edition==='string'&&c.edition.length<=80&&typeof c.favorite==='boolean'&&!ids.has(c.id),'Invalid or duplicate saved card');
  ids.add(c.id);
 }return s;
}
export function parseCard(value,base){
 const v=String(value||'').trim(); if(SERIAL.test(v))return v;
 let u;try{u=new URL(v)}catch{throw Error('Paste a song-card address or serial.')}
 const b=baseUrl(base);
 check(u.origin===b.origin&&u.pathname===b.pathname&&!u.username&&!u.password&&!u.hash&&u.searchParams.getAll('id').length===1&&[...u.searchParams.keys()].length===1,'Not a HUMKIN print address');
 const id=u.searchParams.get('id');check(SERIAL.test(id),'Invalid card serial');return id;
}
export function current(reg,id,base){
 check(baseUrl(reg.base).href===baseUrl(base).href,'Wrong print registry');
 return resolvePrint(reg,id);
}
export function redeem(s,reg,id,base){
 validate(s);const r=current(reg,id,base);
 check(r.status==='READY','This card is not available for redemption.');
 check(r.kind==='music'&&(r.mime==='audio/mpeg'||r.mime==='audio/wav'),'This is not a song card. Open it in the general SIA library.');
 const old=s.cards.find(c=>c.id===id);
 if(old){check(old.sha256===r.sha256,'Card identity changed; original kept.');return s;}
 check(s.cards.length<LIMIT,'Shelf full; export and remove cards.');
 return {schema:SCHEMA,cards:[...s.cards,{id,sha256:r.sha256,title:r.title,edition:r.edition,favorite:false}]};
}
export function inspect(c,reg,base){
 try{const r=current(reg,c.id,base);
  if(r.status==='HELD'){
   // resolvePrint already validated the held artifact; compare its immutable digest.
   const print=reg.prints.find(x=>x.id===c.id),a=reg.artifacts.find(x=>x.id===print.assetId);
   return a.kind==='music'&&a.sha256===c.sha256?{status:'HELD',title:r.title,edition:r.edition}:{status:'CHANGED'};
  }
  if(r.status!=='READY')return {status:r.status};
  if(r.kind!=='music'||r.sha256!==c.sha256||!['audio/mpeg','audio/wav'].includes(r.mime))return {status:'CHANGED'};
  return r;
 }catch{return {status:'UNVERIFIED'}}
}
export function group(s){
 validate(s);const m=new Map();for(const c of s.cards){if(!m.has(c.sha256))m.set(c.sha256,[]);m.get(c.sha256).push(c)}return [...m.values()];
}
export function favorite(s,id){validate(s);return {schema:SCHEMA,cards:s.cards.map(c=>c.id===id?{...c,favorite:!c.favorite}:c)}}
export function remove(s,id){validate(s);return {schema:SCHEMA,cards:s.cards.filter(c=>c.id!==id)}}
export function matchCatalog(r,rows){
 if(r.status!=='READY')return null;
 const found=(rows||[]).filter(x=>x.sha256===r.sha256&&typeof x.id==='string'&&Number(x.duration)>0);
 // Multiple public rows are not guessed: explicit catalog mapping is needed.
 return found.length===1?found[0]:null;
}
export function merge(s,incoming,reg,base){
 validate(s);validate(incoming);let next=s;
 for(const c of incoming.cards){
  const r=inspect(c,reg,base);check(r.status==='READY'||r.status==='HELD','Imported card could not be reverified: '+c.id);
  if(r.status==='READY')next=redeem(next,reg,c.id,base);
  else {
   const old=next.cards.find(x=>x.id===c.id);
   check(!old||old.sha256===c.sha256,'Card identity changed; original kept.');
   if(!old){check(next.cards.length<LIMIT,'Shelf full; export and remove cards.');next={schema:SCHEMA,cards:[...next.cards,{id:c.id,sha256:c.sha256,title:r.title,edition:r.edition,favorite:false}]};}
  }
  const saved=next.cards.find(x=>x.id===c.id);
  if(c.favorite&&!saved.favorite)next=favorite(next,c.id);
 }return next;
}
