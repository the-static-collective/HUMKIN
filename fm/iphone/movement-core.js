/* Recursive reference-only movements. */
(function(root){'use strict';const C=typeof module==='object'&&module.exports?require('./week-core.js'):root.HUMKIN_WEEK;const api=(function factory(C){
 const SCHEMA="humkin.movement/v1", EVIDENCE="humkin.composition-evidence/v1";
 const exact=(o,ks)=>o&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).sort().join("|")===ks.slice().sort().join("|");
 const str=(s,n)=>typeof s==="string"&&s.length<=n;
 const group=(title="New movement",children=[])=>({kind:"group",title,children});
 const leaf=ref=>({kind:"recording",ref:{...ref}});
 const blank=()=>({schema:SCHEMA,root:group("A week of sound")});
 function inspect(d){
  if(!exact(d,["schema","root"])||d.schema!==SCHEMA||d.root?.kind!=="group")throw Error("Invalid movement");
  let nodes=0,ms=0;const refs=[],active=new Set();
  function visit(n,depth){
   if(++nodes>24000||depth>8||active.has(n))throw Error("Movement too large, deep or cyclic");
   active.add(n);
   if(n?.kind==="group"){
    if(!exact(n,["kind","title","children"])||!str(n.title,160)||!n.title.trim()||!Array.isArray(n.children))throw Error("Invalid group");
    for(const c of n.children)visit(c,depth+1)
   }else if(n?.kind==="recording"){
    if(!exact(n,["kind","ref"]))throw Error("Invalid recording");
    C.validate({...C.blank(),items:[n.ref]});refs.push({...n.ref});ms+=n.ref.ms;
    if(refs.length>C.MAX||ms>C.WEEK+14400000)throw Error("Movement exceeds week workspace bounds")
   }else throw Error("Unknown node");
   active.delete(n)
  }
  visit(d.root,0);return {nodes,ms,refs}
 }
 function fromScore(s){C.validate(s);const d={schema:SCHEMA,root:group(s.title,s.items.map(leaf))};inspect(d);return d}
 function flatten(d){const {refs,ms}=inspect(d);return C.validate({...C.blank(),title:d.root.title,targetMs:Math.max(1000,Math.min(C.WEEK,ms)),items:refs})}
 function at(d,path){let n=d.root;for(const i of path){if(n.kind!=="group"||!Number.isInteger(i)||i<0||i>=n.children.length)throw Error("Invalid selection");n=n.children[i]}return n}
 function edit(d,path,fn){inspect(d);const next=JSON.parse(JSON.stringify(d));fn(at(next,path));inspect(next);return next}
 function append(d,path,child){return edit(d,path,n=>{if(n.kind!=="group")throw Error("Choose group");n.children.push(JSON.parse(JSON.stringify(child)))})}
 function change(d,path,i,delta){return edit(d,path,n=>{if(n.kind!=="group"||!Number.isInteger(i)||i<0||i>=n.children.length)throw Error("Invalid child");if(delta===0)n.children.splice(i,1);else{const j=i+delta;if(j>=0&&j<n.children.length)[n.children[i],n.children[j]]=[n.children[j],n.children[i]]}})}
 function evidence(d){
  if(!exact(d,["schema","records"])||d.schema!==EVIDENCE||!Array.isArray(d.records)||d.records.length>C.MAX)throw Error("Invalid evidence file");
  const map=new Map();
  for(const r of d.records){
   if(!exact(r,["ref","source","bpm","key","created","motifs","parents"])||!str(r.source,160)||!r.source.trim()||!(r.bpm===null||typeof r.bpm==="number"&&Number.isFinite(r.bpm)&&r.bpm>0&&r.bpm<=400)||!(r.key===null||str(r.key,40))||!(r.created===null||typeof r.created==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(r.created)&&!isNaN(Date.parse(r.created))&&new Date(r.created).toISOString().slice(0,10)===r.created)||!Array.isArray(r.motifs)||r.motifs.length>64||!r.motifs.every(x=>str(x,80))||!Array.isArray(r.parents)||r.parents.length>32||!r.parents.every(x=>str(x,160)))throw Error("Invalid evidence row");
   C.validate({...C.blank(),items:[r.ref]});if(map.has(r.ref.id))throw Error("Duplicate evidence identity");map.set(r.ref.id,r)
  }return map
 }
 function bound(t,ev){const r=ev.get(t.id);return r&&r.ref.ms===t.ms&&r.ref.sha256===t.sha256?r:null}
 function select(cat,ev,c){
  const term=String(c.term||"").trim().toLowerCase(),key=String(c.key||"").trim().toLowerCase(),lo=c.min===""?null:Number(c.min),hi=c.max===""?null:Number(c.max);
  if((lo!==null&&(!Number.isFinite(lo)||lo<0||lo>400))||(hi!==null&&(!Number.isFinite(hi)||hi<0||hi>400))||(lo!==null&&hi!==null&&lo>hi))throw Error("Invalid BPM range");
  return new Map([...cat].filter(([id,t])=>{const r=bound(t,ev);return r&&(!term||[...r.motifs,...r.parents,r.created||""].some(x=>x.toLowerCase().includes(term)))&&(!key||String(r.key||"").toLowerCase()===key)&&((lo===null&&hi===null)||r.bpm!==null&&(lo===null||r.bpm>=lo)&&(hi===null||r.bpm<=hi))}))
 }
 return {SCHEMA,EVIDENCE,group,leaf,blank,inspect,fromScore,flatten,at,edit,append,change,evidence,bound,select}
})(C);if(typeof module==='object'&&module.exports)module.exports=api;else root.HUMKIN_MOVEMENT=api;})(typeof globalThis==='undefined'?this:globalThis);
