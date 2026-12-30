import * as S from './song-cards.mjs';
const $=id=>document.getElementById('cards-'+id), key='humkin.song-cards.v1';
const base='https://humkin.abundent.org/p/';
const standalone=Boolean(document.getElementById('standalone-song-cards'));
const incoming=new URLSearchParams(location.search).get('redeem');
let shelf=S.blank(),registry=null,busy=false,page=0;
const say=text=>{$('status').textContent=text};
const el=(tag,t)=>{const n=document.createElement(tag);if(t!==undefined)n.textContent=t;return n};
const button=(title,fn,disabled=false)=>{const b=el('button',title);b.type='button';b.disabled=disabled;b.onclick=()=>run(fn);return b};
function persist(next){S.validate(next);localStorage.setItem(key,JSON.stringify(next));shelf=next;draw()}
async function run(fn){if(busy)return;busy=true;$('redeem').disabled=true;try{await fn()}catch(e){say(e.message||'Unable to complete this action.')}finally{busy=false;$('redeem').disabled=false}}
async function refresh(){
 registry=null;draw();
 const r=await fetch('../../print-registry.json',{cache:'no-store',credentials:'omit'});
 if(!r.ok)throw Error('Song-card registry unavailable. Saved collection remains.');
 const raw=await r.text();if(raw.length>12000000)throw Error('Registry too large.');
 const next=JSON.parse(raw);if(next.base!==base)throw Error('Wrong print registry.');
 registry=next;draw();
 if(incoming&&$('preview')){
  try{const r=S.current(registry,S.parseCard(incoming,base),base);$('preview').textContent=r.status==='READY' && r.kind==='music' ? r.title+' · '+r.edition : 'This card is not currently available.'}
  catch{$('preview').textContent='This card could not be verified.'}
 }
}
function result(c){return registry?S.inspect(c,registry,base):{status:'UNVERIFIED'}}
function catalog(r){return S.matchCatalog(r,window.HUMKIN_RADIO?.compositionCatalog()||[])}
function route(id){const u=new URL('../../p/',location.href);u.searchParams.set('id',id);return u.href}
async function redeem(){
 const id=S.parseCard($('input').value,base);await refresh();
 const next=S.redeem(shelf,registry,id,base);const already=next===shelf;persist(next);$('input').value='';say(already?'Already in your collection.':'Song card collected. Revisit it or add it to a composition.');
}
async function use(c,action){
 await refresh();const r=result(c);if(r.status!=='READY')throw Error('The exact edition is not available right now.');
 const t=catalog(r);if(!t)throw Error('No unique exact-hash match in the receiver catalog yet. Use the edition page to download.');
 if(action==='play'){if(!window.HUMKIN_RADIO.playComposition(c.title,[t.id]))throw Error('Receiver could not play the song.');document.getElementById('close-albums').click()}
 else {if(!window.HUMKIN_WEEK_ADD_PRINT?.(t.id,c.sha256))throw Error('Composer is not ready.');say('Added the exact recording to your current score. Save the score when ready.');}
}
function draw(){
 const q=$('search').value.trim().toLowerCase(),only=$('favorites').checked;const list=$('list');list.replaceChildren();
 const groups=S.group(shelf);$('count').textContent=groups.length+' distinct recordings · '+shelf.cards.length+' collected cards · saved on this device';
 const filtered=groups.flatMap(cards=>cards.filter(c=>(!only||c.favorite)&&(!q||[c.title,c.edition,c.id].join(' ').toLowerCase().includes(q))));
 const pages=Math.max(1,Math.ceil(filtered.length/30));page=Math.min(page,pages-1);
 $('page').textContent=(page+1)+' / '+pages;$('prev').disabled=page===0;$('next').disabled=page===pages-1;
 const visible=S.group({schema:S.SCHEMA,cards:filtered.slice(page*30,(page+1)*30)});
 for(const cards of visible){
  const row=el('article');row.className='share-album';row.append(el('h3',cards[0].title));
  for(const c of cards){
   const r=result(c),state=el('p',c.edition+' · '+(r.status==='READY'?'Available':r.status==='UNVERIFIED'?'Not checked / offline':r.status.toLowerCase()));
   row.append(state,button(c.favorite?'★ Favorited':'☆ Favorite',()=>persist(S.favorite(shelf,c.id))),button('Remove card',()=>persist(S.remove(shelf,c.id))));
   if(r.status==='READY'){const a=el('a','Open edition / download');a.href=route(c.id);a.rel='noopener noreferrer';a.target='_blank';row.append(a);}
   if(r.status==='READY'){
    if(standalone){const a=el('a','Open in iTwonCarp composer');const u=new URL('./',location.href);u.searchParams.set('library','1');u.hash='cards-desk';a.href=u.href;row.append(a)}
    else row.append(button('Play',()=>use(c,'play')),button('Add to score',()=>use(c,'score')));
   }
  }list.append(row);
 }
}
try{const old=localStorage.getItem(key);if(old)shelf=S.validate(JSON.parse(old))}catch(e){say('Saved collection could not be read. Export or restore it before adding new cards.');$('redeem').disabled=true;throw e}
$('redeem').onclick=()=>run(redeem);
$('refresh').onclick=()=>run(async()=>{await refresh();say('Checked current editions.')});
$('search').oninput=$('favorites').onchange=()=>{page=0;draw()};
$('prev').onclick=()=>{page=Math.max(0,page-1);draw()};$('next').onclick=()=>{page++;draw()};
$('export').onclick=()=>run(()=>{const u=URL.createObjectURL(new Blob([JSON.stringify(shelf,null,2)],{type:'application/json'}));const a=el('a');a.href=u;a.download='itwoncarp-song-cards.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000)});
$('import').onchange=()=>run(async()=>{try{const f=$('import').files[0];if(!f)return;if(f.size>4000000)throw Error('Collection file too large');const other=JSON.parse(await f.text());await refresh();persist(S.merge(shelf,other,registry,base));say('Collection merged against current public editions.')}finally{$('import').value=''}});
draw();
if(incoming){
 if(!standalone&&document.getElementById('album-screen')?.hidden)document.getElementById('tab-albums').click();
 $('desk').open=true;$('input').value=incoming;
 // The incoming card is previewed but not saved until Collect is pressed.
 say('Collect this song card, or just listen.');
}
if(shelf.cards.length||incoming)run(refresh);
