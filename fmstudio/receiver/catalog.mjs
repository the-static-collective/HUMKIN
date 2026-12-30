// The same published music sources and rotation policies as Classic FM.
// A local fallback is a personal rotation, never the transmitter schedule.
import "../../fm/r2-catalog.js";
import "../../fm/art-library.js";
import "../../fm/fair-rotation.js";
import "../../fm/rotation-memory.js";
import "../../fm/chart-rotation.js";
const API="https://kbhqacsdvjsstzyplqij.supabase.co";
const KEY="sb_publishable_Bv9JuOctSQTmnE3O1dP8RA_MKRNSD-o"; // Same anonymous RLS key as Classic FM.
const base=new URL("../../fm/",import.meta.url);
const root=new URL("../",base);
const lib=()=>globalThis.window||globalThis;
async function json(url,fetcher,headers,ms=7000){
  const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),ms);
  try {
    const r=await fetcher(url,{headers,cache:"no-cache",signal:controller.signal});
    return r.ok ? await r.json() : null;
  } catch { return null; } finally {clearTimeout(timer);}
}
function audioUrl(value,origin) {
  if(typeof value!=="string"||!value.trim())return null;
  try {
    const u=new URL(value,origin);
    return (u.protocol==="https:" || (u.protocol==="http:"&&origin.protocol==="http:")) &&
      !u.username&&!u.password&&/\.(mp3|m4a|aac|ogg|opus)$/i.test(u.pathname) ? u.href : null;
  } catch{return null;}
}
export async function loadCatalog(fetcher=fetch, origin=base) {
  const rest=(table,query)=>json(API+"/rest/v1/"+table+"?"+query,fetcher,{apikey:KEY});
  const cfg=await json(new URL("rotation.json",origin),fetcher);
  const [crate,r2,overrides,art,chart]=await Promise.all([
    rest("humkin_radio_tracks","select=id,title,artist,album,kind,is_single,enabled,art_asset_id,duration_seconds,storage_path,storage_provider,r2_object_key,sha256&published_at=not.is.null&enabled=eq.true&order=published_at.asc&limit=1000"),
    json(new URL(cfg?.r2_catalog||"r2-tracks.json",origin),fetcher),
    rest("humkin_radio_static_overrides","select=track_id,title,artist,album,enabled,kind,art_asset_id&limit=1000"),
    rest("humkin_radio_art_assets","select=id,storage_path&limit=1000"),
    json(API+"/functions/v1/humkin-league",fetcher,undefined,4800)
  ]);
  const api=lib(), cover=new URL("../cover.jpg",origin).href;
  const assets=api.HUMKIN_ART.libraryMap(art);
  const mapped=new Map((Array.isArray(overrides)?overrides:[]).map(o=>[o.track_id,o]));
  const local=(Array.isArray(cfg?.tracks)?cfg.tracks:[]).map(t=>{
    const o=mapped.get(t.id);
    return {...t,src:audioUrl(t.src,origin),artwork:t.artwork?new URL(t.artwork,origin).href:cover,
      kind:o?.kind||t.kind||"song",title:o?.title||t.title,artist:o?.artist||t.artist,
      album:o?.album||t.album,enabled:o?.enabled!==false,art_asset_id:o?.art_asset_id,source:"static"};
  });
  const cloud=(Array.isArray(crate)?crate:[]).flatMap(t=>{
    if(t.enabled!==true||!t.id||!t.title||!/^([0-9a-f-]{36})\/[0-9a-f]{64}\.mp3$/.test(t.storage_path||""))return [];
    const src=t.storage_provider==="r2"?api.HUMKIN_R2_CATALOG.objectUrl(t.r2_object_key):
      API+"/storage/v1/object/public/humkin-radio-live/"+t.storage_path;
    return [{...t,id:"crate-"+t.id,src,duration:Number(t.duration_seconds),artwork:cover,source:"cloud"}];
  });
  const approved=api.HUMKIN_R2_CATALOG.parse(r2,cover);
  const seen=new Set(),hashes=new Set();
  const tracks=[...local,...cloud,...approved].filter(t=>{
    if(!t.id||!t.title||!t.src||t.enabled===false||t.kind==="bumper"||
      !(t.duration>0&&t.duration<14400)||seen.has(t.id)||t.sha256&&hashes.has(t.sha256))return false;
    seen.add(t.id);if(t.sha256)hashes.add(t.sha256);return true;
  }).map(t=>({...t,artwork:api.HUMKIN_ART.effective(t,null,assets)}));
  return {tracks,config:cfg||{},chart:chart?.schema==="humkin.top42/v1"?chart:null};
}
function shuffle(n,seed){
  const a=Array.from({length:n},(_,i)=>i);
  let s=(seed^0x9e3779b9)>>>0;
  for(let i=n-1;i>0;i--){
    s=(s+0x6d2b79f5)>>>0;let x=s;
    x=Math.imul(x^(x>>>15),x|1);x^=x+Math.imul(x^(x>>>7),x|61);
    const j=Math.floor(((x^(x>>>14))>>>0)/4294967296*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}
export function rotationFor({tracks,config,chart},cycle) {
  const api=lib(), eligible=tracks.map((_,i)=>i), policy=config.featured_rotation;
  const featured=policy?.multiplier===2?eligible.filter(i=>
    policy.albums?.includes(tracks[i].album)||policy.singles?.includes(tracks[i].id)||
    tracks[i].source==="cloud"&&tracks[i].is_single===true):[];
  const extra=api.HUMKIN_R2_CATALOG.additionalPositions(eligible,tracks,featured,config.seasonal_rotation);
  const order=api.HUMKIN_FAIR_ROTATION.weightedCycle(tracks.length,cycle,shuffle,featured,extra);
  const ids=Array.isArray(chart?.airchart)?chart.airchart.filter(t=>t.plays>0).map(t=>t.id):[];
  return api.HUMKIN_TOP42_ROTATION.weave(order,api.HUMKIN_TOP42_ROTATION.bonusIds(order,tracks,ids,chart?.station_day));
}
export function personalRotation(data,{storage,clock=Date.now,seed=Math.floor(Math.random()*2**32)}={}) {
  const policy=lib().HUMKIN_ROTATION_MEMORY, history=policy.load(storage,clock());
  let order=[],cycle=seed,previous=null;
  return {next(excluded=new Set()){
    // Refill if this session exhausted all remaining playable tracks. This
    // avoids getting stuck on a dead tail; never retry a known bad track.
    order=order.filter(i=>!excluded.has(data.tracks[i].id));
    if(!order.length)order=rotationFor(data,cycle++).filter(i=>!excluded.has(data.tracks[i].id));
    if(!order.length)return null;
    const fresh=order.findIndex(i=>data.tracks[i].id!==previous&&policy.fresh(history,data.tracks[i].id,clock()));
    let pick=fresh>=0?fresh:policy.chooseSlot(order,0,data.tracks,history,clock());
    if(data.tracks[order[pick]]?.id===previous){
      const alternate=order.findIndex(i=>data.tracks[i].id!==previous);
      if(alternate>=0)pick=alternate;
    }
    return data.tracks[order.splice(pick,1)[0]];
  },heard(track){
    previous=track.id;history.set(track.id,clock());policy.save(storage,history,clock());
  }};
}
