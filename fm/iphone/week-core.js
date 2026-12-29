/* Portable arrangement logic; no media, API, or authority. */
(function(root){'use strict';const api=(function composerCore(){
 const SCHEMA="humkin.composition/v1", MAX=20000, WEEK=604800000;
 const validId=x=>typeof x==="string"&&/^[a-zA-Z0-9_-]{1,160}$/.test(x);
 const hash=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
 const text=(x,n)=>typeof x==="string"&&x.length<=n;
 const exact=(o,keys)=>o&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).sort().join("|")===keys.slice().sort().join("|");
 function catalog(rows){
  const map=new Map();
  for(const t of rows||[]){
   const ms=Math.round(Number(t.duration)*1000);
   if(!validId(t.id)||!Number.isSafeInteger(ms)||ms<=0||ms>=14400000||!text(t.title,240)||!t.title.trim())continue;
   const row={id:t.id,title:t.title,artist:String(t.artist||""),album:String(t.album||""),ms,sha256:hash(t.sha256)?t.sha256:null};
   if(map.has(row.id)){const old=map.get(row.id);if(old.ms!==row.ms||old.sha256!==row.sha256)throw Error("Conflicting recording identity: "+row.id);continue}
   map.set(row.id,row);
  }
  return map;
 }
 function validate(s){
  if(!exact(s,["schema","title","parent","targetMs","seed","query","repeat","mode","items"])||s.schema!==SCHEMA||!text(s.title,160)||!s.title.trim()||!(s.parent===null||text(s.parent,160))||!Number.isSafeInteger(s.targetMs)||s.targetMs<1000||s.targetMs>WEEK||!Number.isInteger(s.seed)||s.seed<0||s.seed>4294967295||!text(s.query,160)||typeof s.repeat!=="boolean"||!["fixed","living"].includes(s.mode)||!Array.isArray(s.items)||s.items.length>MAX)throw Error("Invalid composition");
  for(const t of s.items)if(!exact(t,["id","ms","sha256"])||!validId(t.id)||!Number.isSafeInteger(t.ms)||t.ms<=0||t.ms>=14400000||!(t.sha256===null||hash(t.sha256)))throw Error("Invalid recording reference");
  return s;
 }
 const ref=t=>({id:t.id,ms:t.ms,sha256:t.sha256});
 const blank=()=>({schema:SCHEMA,title:"A week of sound",parent:null,targetMs:WEEK,seed:1,query:"",repeat:false,mode:"fixed",items:[]});
 function match(t,q){return [t.title,t.artist,t.album].join(" ").toLowerCase().includes(q.trim().toLowerCase())}
 function compile(s,map){
  validate(s);
  const pool=[...map.values()].filter(t=>match(t,s.query)).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
  const seen=new Set(),unique=pool.filter(t=>{const key=t.sha256||t.id;if(seen.has(key))return false;seen.add(key);return true});
  let seed=s.seed>>>0,ms=0,items=[];
  while(unique.length&&ms<s.targetMs&&items.length<MAX){
   const a=unique.slice();
   for(let i=a.length-1;i>0;i--){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const j=seed%(i+1);[a[i],a[j]]=[a[j],a[i]]}
   if(a.length>1&&items.length&&a[0].id===items[items.length-1].id)[a[0],a[1]]=[a[1],a[0]];
   for(const t of a){if(ms>=s.targetMs||items.length>=MAX)break;items.push(ref(t));ms+=t.ms}
   if(!s.repeat)break;
  }
  return {...s,items};
 }
 function inspect(s,map){
  validate(s);
  const issues=[],seen=new Set();let ms=0,uniqueMs=0;
  for(let i=0;i<s.items.length;i++){const r=s.items[i],t=map.get(r.id);ms+=r.ms;
   if(!t)issues.push({index:i,id:r.id,reason:"missing"});
   else if(t.ms!==r.ms||t.sha256!==r.sha256)issues.push({index:i,id:r.id,reason:"recording changed"});
   const key=r.sha256||r.id;if(!seen.has(key)){seen.add(key);uniqueMs+=r.ms}
  }
  return {ms,uniqueMs,unique:seen.size,missing:issues,shortfall:Math.max(0,s.targetMs-ms),overshoot:Math.max(0,ms-s.targetMs)};
 }
 function move(s,i,d){const j=i+d;if(!Number.isInteger(i)||!Number.isInteger(j)||i<0||j<0||i>=s.items.length||j>=s.items.length)return s;const items=s.items.slice();[items[i],items[j]]=[items[j],items[i]];return {...s,items,mode:"fixed"}}
 function fork(s){validate(s);return {...s,title:("Variation of "+s.title).slice(0,160),parent:s.title,items:s.items.map(t=>({...t}))}}
 return {SCHEMA,MAX,WEEK,catalog,validate,blank,ref,match,compile,inspect,move,fork};
})();if(typeof module==='object'&&module.exports)module.exports=api;else root.HUMKIN_WEEK=api;})(typeof globalThis==='undefined'?this:globalThis);
