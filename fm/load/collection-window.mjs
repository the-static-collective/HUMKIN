// Bounded rolling preview. No network, audio, or publication authority.
// Offset refers to the exact station composition; caller resets or reconciles on edits.
export function planWindow(library,station,eligible,{limit=30,offset=0,seed=1,locked=[],popIn=[]}={}){
 if(!["station-one","lo-fi","mutant"].includes(station)||!Array.isArray(library?.stations?.[station]))throw Error("Unknown station.");
 if(!Number.isSafeInteger(limit)||limit<1||limit>200||!Number.isSafeInteger(offset)||offset<0||!Number.isSafeInteger(seed))throw Error("Invalid rolling window.");
 if(!Array.isArray(locked)||!Array.isArray(popIn)||locked.length>limit)throw Error("Invalid protected or inserted queue.");
 const collections=new Map(library.collections.map(c=>[c.id,c]));
 const segments=[];let total=0;
 for(const e of library.stations[station]){
  if(e.weight===0)continue;
  if(![1,2,3].includes(e.weight)||!["ordered","shuffle"].includes(e.mode)||!["track","collection"].includes(e.kind))throw Error("Invalid station object.");
  const ids=e.kind==="track"?[e.ref]:collections.get(e.ref)?.tracks;
  if(!ids?.length||ids.some(id=>!eligible.has(id)))throw Error("Enabled collection is empty or has an unavailable recording.");
  segments.push({ids,weight:e.weight,mode:e.mode,start:total});total+=ids.length*e.weight;
 }
 if(popIn.some(id=>!eligible.has(id)))throw Error("Pop-in contains an unavailable recording.");
 if(!total&&!popIn.length)throw Error("No eligible program.");
 if(locked.length+popIn.length>limit)throw Error("Pop-in does not fit the selected window; expand the window or select a smaller set.");
 const items=[...locked.map(id=>({id,kind:"locked"})),...popIn.map(id=>({id,kind:"pop-in"}))];
 let consumed=0;
 if(total){
  const cache=new Map();
  function order(seg,repeat,cycle){
   if(seg.mode==="ordered")return seg.ids;
   const key=seg.start+":"+repeat+":"+cycle;
   if(cache.has(key))return cache.get(key);
   const a=seg.ids.slice();let n=(seed^Math.imul(seg.start+1,2654435761)^Math.imul(repeat+1,2246822519)^Math.imul(cycle+1,3266489917))>>>0;
   for(let i=a.length-1;i>0;i--){n=(Math.imul(n,1664525)+1013904223)>>>0;const j=n%(i+1);[a[i],a[j]]=[a[j],a[i]]}
   cache.set(key,a);return a;
  }
  while(items.length<limit){
   const pos=offset+consumed;if(!Number.isSafeInteger(pos+1))throw Error("Rolling cursor overflow.");
   const at=pos%total,cycle=Math.floor(pos/total);
   let lo=0,hi=segments.length-1;
   while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(segments[mid].start<=at)lo=mid;else hi=mid-1}
   const s=segments[lo],local=at-s.start,repeat=Math.floor(local/s.ids.length);
   items.push({id:order(s,repeat,cycle)[local%s.ids.length],kind:"rotation"});consumed++;
  }
 }
 return {station,items,nextOffset:offset+consumed,cycleSize:total,consumed};
}

// The two rehearsal cues are separate from the editable horizon.
// They are not broadcaster receipts and must not enter the editable export.
export function planDeskWindow(library,station,eligible,{editable=5,offset=0,seed=1,protectedIds=null,popIn=[]}={}){
 if(![3,5,10,30,60,120,200].includes(editable))throw Error("Invalid editable horizon.");
 if(protectedIds!==null&&(!Array.isArray(protectedIds)||protectedIds.length!==2||protectedIds.some(id=>typeof id!=="string")))throw Error("Expected exactly two protected rehearsal cues.");
 const initial=protectedIds===null?planWindow(library,station,eligible,{limit:2,offset,seed}):null;
 const locked=protectedIds??initial.items.map(x=>x.id);
 const start=initial?.nextOffset??offset;
 const draft=planWindow(library,station,eligible,{limit:editable,offset:start,seed,popIn});
 return {...draft,protectedIds:locked,editableStart:start};
}
