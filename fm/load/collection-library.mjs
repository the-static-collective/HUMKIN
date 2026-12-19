import {planDeskWindow} from "./collection-window.mjs";
// HUMKIN reusable collection library. Local draft only; existing owner export owns publication.
export function blankLibrary(){return {version:1,collections:[],stations:{"station-one":[],"lo-fi":[],"mutant":[]}}}

export function validateLibrary(x){
 const id=v=>typeof v==="string"&&/^[a-zA-Z0-9_-]{1,128}$/.test(v);
 const name=v=>typeof v==="string"&&v.trim()&&v.length<=160;
 if(!x||x.version!==1||!Array.isArray(x.collections)||x.collections.length>10000||!x.stations)throw Error("Invalid library backup.");
 const cids=new Set();
 for(const c of x.collections){
  if(!id(c.id)||cids.has(c.id)||!name(c.name)||!["album","playlist"].includes(c.type)||!Array.isArray(c.tracks)||c.tracks.length>50000||!c.tracks.every(id))throw Error("Invalid collection.");
  cids.add(c.id);
 }
 for(const s of ["station-one","lo-fi","mutant"]){
  const es=x.stations[s],seen=new Set();
  if(!Array.isArray(es)||es.length>10000)throw Error("Invalid station.");
  for(const e of es){
   if(!id(e.id)||seen.has(e.id)||!id(e.ref)||!["track","collection"].includes(e.kind)||!["ordered","shuffle"].includes(e.mode)||![0,1,2,3].includes(e.weight)||(e.kind==="collection"&&!cids.has(e.ref)))throw Error("Invalid station entry.");
   seen.add(e.id);
  }
 }
 return x;
}

export function shift(items,i,d){const n=i+d;if(i<0||n<0||i>=items.length||n>=items.length)return items;const a=items.slice();[a[i],a[n]]=[a[n],a[i]];return a}

export function moveEntry(items,id,before){const source=items.find(x=>x.id===id);if(!source||id===before)return items;const rest=items.filter(x=>x.id!==id);const at=before===null?rest.length:rest.findIndex(x=>x.id===before);if(at<0)return items;rest.splice(at,0,source);return rest}

export function compileStation(library,station,eligible,{limit=200,seed=1}={}){
 validateLibrary(library);if(!Object.hasOwn(library.stations,station)||!["station-one","lo-fi","mutant"].includes(station))throw Error("Unknown station.");
 const result=[],collections=new Map(library.collections.map(c=>[c.id,c]));let random=seed>>>0;
 const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){random=(Math.imul(random,1664525)+1013904223)>>>0;const j=random%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
 for(const e of library.stations[station]){
  if(!e.weight)continue;
  const ids=e.kind==="track"?[e.ref]:collections.get(e.ref).tracks;
  if(!ids.length)throw Error("An enabled collection is empty.");
  if(ids.some(id=>!eligible.has(id)))throw Error("An enabled recording is missing or no longer approved. Review the collection.");
  if(result.length+ids.length*e.weight>limit)throw Error("This draft exceeds "+limit+" positions. Keep the collection intact; select a smaller station program for this export.");
  for(let k=0;k<e.weight;k++)result.push(...(e.mode==="shuffle"?shuffle(ids):ids));
 }
 if(!result.length)throw Error("Add an enabled recording or collection first.");
 return result;
}

export function groupAlbums(rows){
 const groups=new Map();
 for(const r of rows){const album=String(r.album||"").trim(),artist=String(r.artist||"").trim();if(!album)continue;const key=JSON.stringify([artist,album]);if(!groups.has(key))groups.set(key,{name:album,artist,rows:[]});groups.get(key).rows.push(r)}
 return [...groups.values()].map(g=>({...g,tracks:g.rows.slice().sort((a,b)=>{const na=Number(a.track_number),nb=Number(b.track_number);return (na>0?na:Infinity)-(nb>0?nb:Infinity)||String(a.title||"").localeCompare(String(b.title||""))||String(a.id).localeCompare(String(b.id))}).map(r=>r.id)})).sort((a,b)=>a.name.localeCompare(b.name));
}

export function mountCollectionLibrary({root,rows,owner,getStation,onLoad,db}){
 const el=(tag,t)=>{const n=document.createElement(tag);if(t!==undefined)n.textContent=t;return n};
 const button=(t,fn)=>{const b=el("button",t);b.type="button";b.addEventListener("click",()=>{try{fn()}catch(e){message(e.message)}});return b};
 const select=(values,current,change)=>{const n=el("select");for(const [v,t] of values){const o=el("option",t);o.value=v;n.append(o)}n.value=String(current);n.addEventListener("change",()=>{try{change(n.value)}catch(e){message(e.message);render()}});return n};
 const input=(placeholder)=>{const n=el("input");n.placeholder=placeholder;n.setAttribute("aria-label",placeholder);return n};
 const line=(...nodes)=>{const n=el("div");n.className="row";n.append(...nodes);return n};
 let lib=blankLibrary(),key=null,chosen=null,blocked=false,query="",drag=null;
 const rehearsals=new Map();
 const feedback=el("p");feedback.setAttribute("role","status");
 function message(t){feedback.textContent=t}
 function identity(){return owner()? "humkin.collection-library.v1."+owner():null}
 function load(){
  const next=identity();if(next===key)return;
  key=next;chosen=null;blocked=false;lib=blankLibrary();rehearsals.clear();
  if(key)try{const raw=localStorage.getItem(key);if(raw)lib=validateLibrary(JSON.parse(raw))}catch(e){blocked=true;message("Local library cannot be read. Existing data was not overwritten. Restore from a backup.")}
 }
 function save(next){
  if(!key||key!==identity()||blocked)throw Error("Unlock the owner library or restore a valid backup.");
  validateLibrary(next);localStorage.setItem(key,JSON.stringify(next));lib=next;render();
 }
 const change=fn=>{const n=JSON.parse(JSON.stringify(lib));fn(n);save(n)};
 const uuid=()=>crypto.randomUUID();
 const addEntry=(kind,ref)=>change(n=>n.stations[getStation()].push({id:uuid(),kind,ref,weight:1,mode:"ordered"}));
 const current=()=>lib.collections.find(c=>c.id===chosen);
 const label=(id,map)=>map.get(id)?.title||"Unavailable recording · "+id;
 function download(){const a=el("a");const url=URL.createObjectURL(new Blob([JSON.stringify(lib,null,2)],{type:"application/json"}));a.href=url;a.download="humkin-library-v1.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 const restore=el("input");restore.type="file";restore.accept=".json,application/json";restore.setAttribute("aria-label","Restore library backup");restore.addEventListener("change",async()=>{const k=key;try{if(!k||!restore.files[0])return;const next=validateLibrary(JSON.parse(await restore.files[0].text()));if(k!==identity()||k!==key)throw Error("Owner session changed.");if(!confirm("Replace the local collection library and station drafts with this backup?"))return;localStorage.setItem(k,JSON.stringify(next));lib=next;blocked=false;chosen=null;rehearsals.clear();render();message("Backup restored.")}catch(e){message(e.message)}finally{restore.value=""}});
 function dragSource(b,kind,ref){b.draggable=true;b.addEventListener("dragstart",e=>{drag={kind,ref,station:getStation(),key};e.dataTransfer.setData("text/plain","HUMKIN collection");e.dataTransfer.effectAllowed=kind==="entry"?"move":"copy"});b.addEventListener("dragend",()=>{drag=null})}
 function render(){
  load();root.replaceChildren(el("h3","Library · albums, playlists & stations"),feedback);
  if(!key){root.append(el("p","Unlock the owner session to edit your library."));return}
  root.append(line(button("Back up library",download),restore),el("small","Drafts autosave in this browser under your owner session; no audio uploads or on-air changes. Back up before switching computers."));
  if(blocked)return;
  const available=rows(),map=new Map(available.map(r=>[r.id,r]));
  const title=input("New album or playlist name"),type=select([["album","Album"],["playlist","Playlist"]],"playlist",()=>{});
  root.append(line(title,type,button("Create",()=>{const name=title.value.trim();if(!name)throw Error("Give the collection a name.");const id=uuid();chosen=id;change(n=>n.collections.push({id,name,type:type.value,tracks:[]}));})));
  const groups=groupAlbums(available);
  const group=select([["","Select catalog album…"],...groups.map((g,i)=>[String(i),g.name+" · "+g.artist+" ("+g.tracks.length+")"])],"",()=>{});
  root.append(line(group,button("Create from album tags",()=>{if(group.value==="")throw Error("Choose a tagged album.");const g=groups[Number(group.value)];const id=uuid();chosen=id;change(n=>n.collections.push({id,name:g.name,type:"album",tracks:g.tracks}));message("Imported catalog tags. Review order: track numbers where available, otherwise title order.")})));
  const cols=el("div");cols.className="feature-board";
  const left=el("section"),right=el("section");left.append(el("h4","Collections"));
  const collectionList=el("ul");
  for(const c of lib.collections){const li=el("li"),open=button(c.name+" · "+c.type+" · "+c.tracks.length,()=>{chosen=c.id;render()});if(c.id===chosen)open.setAttribute("aria-current","true");const add=button("+ Station",()=>addEntry("collection",c.id));dragSource(add,"collection",c.id);li.append(line(open,add));collectionList.append(li)}
  left.append(collectionList);
  const c=current();
  if(c){
   const rename=input("Collection name");rename.value=c.name;
   left.append(line(rename,button("Rename",()=>change(n=>{n.collections.find(x=>x.id===c.id).name=rename.value.trim()}))));
   left.append(line(button("Duplicate",()=>{const id=uuid();chosen=id;change(n=>n.collections.push({...c,id,name:(c.name+" copy").slice(0,160),tracks:c.tracks.slice()}))}),button("Delete collection",()=>{if(Object.values(lib.stations).some(es=>es.some(e=>e.kind==="collection"&&e.ref===c.id)))throw Error("Remove this collection from stations before deleting.");if(confirm("Delete this collection? Recordings are not deleted.")){chosen=null;change(n=>n.collections=n.collections.filter(x=>x.id!==c.id))}})));
   if(c.type==="album")left.append(button("Publish to music library",async()=>{try{if(!db||!c.tracks.length||c.tracks.length>200)throw Error("Choose an album of 1–200 approved songs.");if(!confirm("Publish "+c.name+" with "+c.tracks.length+" tracks in this exact order? This creates a new public release."))return;const {data,error}=await db.from("humkin_public_releases").insert({title:c.name,track_ids:c.tracks}).select("id").single();if(error)throw error;const a=el("a","Open published album");a.href=new URL("/fm/iphone/?release="+data.id,location.origin).href;feedback.replaceChildren("Published. ",a);}catch(e){message(e.message)}}));
   const order=el("ol");c.tracks.forEach((id,i)=>{const li=el("li",label(id,map));li.append(line(button("↑",()=>change(n=>{const x=n.collections.find(x=>x.id===c.id);x.tracks=shift(x.tracks,i,-1)})),button("↓",()=>change(n=>{const x=n.collections.find(x=>x.id===c.id);x.tracks=shift(x.tracks,i,1)})),button("Remove",()=>change(n=>n.collections.find(x=>x.id===c.id).tracks.splice(i,1)))));order.append(li)});left.append(order);
  }
  left.append(el("h4","Find recordings"));const search=input("Title, artist or album");search.value=query;const hits=el("div");function searchRows(){hits.replaceChildren();const q=query.toLowerCase().trim();const found=available.filter(r=>!q||[r.title,r.artist,r.album].some(v=>String(v||"").toLowerCase().includes(q)));hits.append(el("small",found.length+" matches; showing up to 100"));for(const r of found.slice(0,100)){const add=button("+ Station",()=>addEntry("track",r.id));dragSource(add,"track",r.id);hits.append(line(el("span",String(r.title||r.id)+" — "+String(r.artist||"")), ...(c?[button("+ Collection",()=>change(n=>n.collections.find(x=>x.id===c.id).tracks.push(r.id)))]:[]),add))}}
  search.addEventListener("input",()=>{query=search.value;searchRows()});left.append(search,hits);searchRows();
  const station=getStation();right.append(el("h4","Station · "+station),el("p","Drag + Station handles here or click them. Edit the order, weight and playback mode of each object."));
  const board=el("ol");board.addEventListener("dragover",e=>{if(drag&&drag.station===station&&drag.key===key)e.preventDefault()});board.addEventListener("drop",e=>{e.preventDefault();if(drag&&drag.station===getStation()&&drag.key===key){try{if(drag.kind==="entry"){const id=drag.ref;change(n=>n.stations[station]=moveEntry(n.stations[station],id,null))}else addEntry(drag.kind,drag.ref)}catch(err){message(err.message)}}drag=null});
  board.style.minHeight="3em";board.style.border="1px dashed currentColor";board.style.padding="1em 1em 1em 2em";
  for(const [i,e] of lib.stations[station].entries()){const col=lib.collections.find(x=>x.id===e.ref);const li=el("li",e.kind==="collection"?(col.name+" · "+col.tracks.length+" songs"):label(e.ref,map));const handle=el("button","Drag");handle.type="button";dragSource(handle,"entry",e.id);li.addEventListener("dragover",ev=>{if(drag?.kind==="entry"&&drag.station===station&&drag.key===key){ev.preventDefault();ev.stopPropagation()}});li.addEventListener("drop",ev=>{if(drag?.kind!=="entry"||drag.station!==station||drag.key!==key)return;ev.preventDefault();ev.stopPropagation();const id=drag.ref;drag=null;try{change(n=>n.stations[station]=moveEntry(n.stations[station],id,e.id))}catch(err){message(err.message)}});li.append(line(handle,select([["ordered","Whole set / ordered"],["shuffle","Shuffle set"]],e.mode,v=>change(n=>{n.stations[station][i].mode=v})),select([["0","Off"],["1","1×"],["2","2×"],["3","3×"]],e.weight,v=>change(n=>{n.stations[station][i].weight=Number(v)})),button("↑",()=>change(n=>n.stations[station]=shift(n.stations[station],i,-1))),button("↓",()=>change(n=>n.stations[station]=shift(n.stations[station],i,1))),button("Remove",()=>change(n=>n.stations[station].splice(i,1)))));board.append(li)}
  if(!lib.stations[station].length)board.append(el("li","Drop collections here."));
  right.append(board);
  const linked=new Set(lib.stations[station].filter(e=>e.kind==="collection").map(e=>e.ref));
  const signature=JSON.stringify([lib.stations[station],lib.collections.filter(c=>linked.has(c.id)).map(c=>[c.id,c.tracks])]);
  let rehearsal=rehearsals.get(station);
  if(!rehearsal||rehearsal.signature!==signature){rehearsal={signature,offset:0,seed:rehearsal?.seed??crypto.getRandomValues(new Uint32Array(1))[0],popIn:rehearsal?.popIn??[],limit:rehearsal?.limit??5,protectedIds:rehearsal?.protectedIds??null,edits:(rehearsal?.edits??0)+1};rehearsals.set(station,rehearsal)}
  const panel=el("section");panel.append(el("h4","Rolling rehearsal · draft only"),el("p","Two simulated protected cues stay fixed while you edit the upcoming window. Changes are local until you stage the entire editable sequence together. A composition edit resets the future rehearsal cursor, not the protected prefix. Nothing here changes live audio."));
  const protectedList=el("ol"),output=el("ol"),summary=el("p"),loadWindow=button("Stage upcoming edits together",()=>{if(!preview)throw Error("No valid preview.");onLoad(preview.items.map(x=>x.id));rehearsal.edits=0;message("One editable batch staged in review draft. Protected cues excluded; nothing published.");showWindow()});
  const nextWindow=button("Rehearse following window",()=>{if(!preview||!preview.cycleSize)throw Error("No ongoing rotation.");rehearsal.offset=preview.nextOffset;rehearsal.protectedIds=null;rehearsal.popIn=[];showWindow()});
  let preview=null;
  function showWindow(){protectedList.replaceChildren();output.replaceChildren();preview=null;try{preview=planDeskWindow(lib,station,new Set(map.keys()),{editable:rehearsal.limit,seed:rehearsal.seed,offset:rehearsal.offset,protectedIds:rehearsal.protectedIds,popIn:rehearsal.popIn});rehearsal.protectedIds=preview.protectedIds;rehearsal.offset=preview.editableStart;summary.textContent=preview.cycleSize+" rotation slots · "+preview.items.length+" editable positions · "+rehearsal.edits+" local composition revisions since staging";for(const x of preview.items)output.append(el("li",(x.kind==="pop-in"?"POP-IN · ":"")+label(x.id,map)));}catch(e){summary.textContent=e.message;}for(const id of rehearsal.protectedIds??[])protectedList.append(el("li",label(id,map)));if(!rehearsal.protectedIds)protectedList.append(el("li","No simulated cues selected."));loadWindow.disabled=!preview;nextWindow.disabled=!preview?.cycleSize;}
  const popChoices=[["","Choose a collection to pop in…"],...lib.collections.map(c=>[c.id,c.name+" ("+c.tracks.length+")"])];
  const popSelect=select(popChoices,"",()=>{});
  const popTrack=select([["","Or choose a recording…"],...available.map(r=>[r.id,String(r.title||r.id)])],"",()=>{});
  panel.append(line(select([["3","3 tracks"],["5","5 tracks"],["10","10 tracks"],["30","30 tracks"],["60","60 tracks"],["120","120 tracks"],["200","200 tracks"]],rehearsal.limit,v=>{rehearsal.limit=Number(v);showWindow()}),button("Reset rehearsal",()=>{rehearsal.offset=0;rehearsal.protectedIds=null;rehearsal.popIn=[];showWindow()})),line(popSelect,button("Pop in collection",()=>{const c=lib.collections.find(x=>x.id===popSelect.value);if(!c?.tracks.length)throw Error("Choose a nonempty collection.");rehearsal.popIn=c.tracks.slice();showWindow()})),line(popTrack,button("Pop in recording",()=>{if(!map.has(popTrack.value))throw Error("Choose a recording.");rehearsal.popIn=[popTrack.value];showWindow()})),button("Cancel pop-in",()=>{rehearsal.popIn=[];showWindow()}),summary,el("h5","Protected · rehearsal only"),protectedList,el("h5","Upcoming editable tracks"),output,line(loadWindow,nextWindow));showWindow();right.append(panel);
  right.append(button("Load station into running order",()=>{const ids=compileStation(lib,station,new Set(map.keys()),{limit:200,seed:crypto.getRandomValues(new Uint32Array(1))[0]});onLoad(ids);message("Loaded "+ids.length+" positions into the existing review draft. Nothing published.")}));cols.append(left,right);root.append(cols);
 }
 render();return {refresh:render};
}
