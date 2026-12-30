(function(root){"use strict";
const M=root.HUMKIN_MOVEMENT,C=root.HUMKIN_WEEK;
root.mountHumkinMovements=function(bridge){
const $=id=>document.getElementById("movement-"+id),KEY="humkin.movements.v1",PAGE=30;
let doc=M.blank(),path=[],shelf=[],ev=new Map(),page=0;
const fmt=ms=>{const s=Math.round(ms/1000);return Math.floor(s/3600)+"h "+Math.floor(s%3600/60)+"m "+s%60+"s"};
const el=(tag,t)=>{const n=document.createElement(tag);if(t!==undefined)n.textContent=t;return n};
function msg(t){$("status").textContent=t}
function guard(fn){try{fn()}catch(e){msg(e.message)}}
function btn(t,f,disabled=false){const b=el("button",t);b.type="button";b.disabled=disabled;b.onclick=()=>guard(f);return b}
function download(data){const u=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"})),a=el("a");a.href=u;a.download="humkin-movement.json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000)}
const selected=()=>({schema:M.SCHEMA,root:M.at(doc,path)});
function draw(){
 const n=M.at(doc,path),stats=M.inspect(doc),report=C.inspect(M.flatten(doc),bridge.catalog());
 $("summary").textContent=stats.refs.length+" positions · "+fmt(stats.ms)+" · "+report.unique+" distinct · "+report.missing.length+" missing/changed";
 $("path").textContent=[doc.root.title,...path.map((_,i)=>M.at(doc,path.slice(0,i+1)).title)].join(" / ");$("name").value=n.title;
 page=Math.min(page,Math.max(0,Math.ceil(n.children.length/PAGE)-1));$("page").textContent=(page+1)+" / "+Math.max(1,Math.ceil(n.children.length/PAGE));
 const list=$("children");list.replaceChildren();
 n.children.slice(page*PAGE,(page+1)*PAGE).forEach((child,k)=>{const i=page*PAGE+k,t=child.kind==="recording"?bridge.catalog().get(child.ref.id):null;
  const li=el("li",child.kind==="group"?child.title+" · "+child.children.length+" children":(t?t.title:child.ref.id)+" · "+fmt(child.ref.ms));
  if(child.kind==="group")li.append(btn("Open",()=>{path.push(i);page=0;draw()}));
  li.append(btn("↑",()=>{doc=M.change(doc,path,i,-1);draw()},i===0),btn("↓",()=>{doc=M.change(doc,path,i,1);draw()},i===n.children.length-1),btn("Remove",()=>{doc=M.change(doc,path,i,0);draw()}));list.append(li)
 });
 $("up").disabled=!path.length;
 const saved=$("shelf");saved.replaceChildren();shelf.forEach((d,i)=>{const li=el("li",d.root.title+" · "+fmt(M.inspect(d).ms));li.append(btn("Insert copy",()=>{doc=M.append(doc,path,d.root);draw()}),btn("Export",()=>download(d)),btn("Remove",()=>{shelf=shelf.filter((_,j)=>i!==j);draw()}));saved.append(li)});
 $("evidence-count").textContent=[...bridge.catalog().values()].filter(t=>M.bound(t,ev)).length+" matched local evidence rows; "+ev.size+" imported.";
}
$("up").onclick=()=>{path.pop();page=0;draw()};$("prev").onclick=()=>{page=Math.max(0,page-1);draw()};$("next").onclick=()=>{page++;draw()};
$("rename").onclick=()=>guard(()=>{doc=M.edit(doc,path,n=>{n.title=$("name").value.trim()});draw()});
$("new").onclick=()=>guard(()=>{doc=M.append(doc,path,M.group());draw()});
$("capture").onclick=()=>guard(()=>{const s=bridge.read();if(!s.items.length)throw Error("Build a flat score above first");doc=M.append(doc,path,M.fromScore(s).root);draw()});
$("keep").onclick=()=>guard(()=>{if(shelf.length>=32)throw Error("Shelf full; export and remove an item");shelf.push(JSON.parse(JSON.stringify(selected())));draw();msg("Copied selected group. Save workspace to persist.")});
$("flatten").onclick=()=>guard(()=>{const s=M.flatten(selected());if(!s.items.length)throw Error("Selected movement is empty");if(!window.confirm("Replace the flat score above? The nested workspace stays intact."))return;bridge.write(s);msg("Exact sequence opened. Press Play score above when ready.")});
$("export").onclick=()=>guard(()=>download(selected()));
async function readFile(input){const f=input.files[0];if(!f)return null;if(f.size>4000000)throw Error("File too large");return JSON.parse(await f.text())}
$("import").onchange=async()=>{try{const d=await readFile($("import"));if(!d)return;M.inspect(d);doc=M.append(doc,path,d.root);draw()}catch(e){msg(e.message)}finally{$("import").value=""}};
$("save").onclick=()=>guard(()=>{M.inspect(doc);shelf.forEach(M.inspect);const data=JSON.stringify({doc,shelf});if(data.length>3500000)throw Error("Too large for local save; export groups instead");localStorage.setItem(KEY,data);msg("Workspace and shelf saved locally.")});
$("reset").onclick=()=>guard(()=>{if(!window.confirm("Clear nested workspace? Shelf remains."))return;doc=M.blank();path=[];page=0;draw()});
$("evidence").onchange=async()=>{try{const d=await readFile($("evidence"));if(!d)return;ev=M.evidence(d);draw();msg("Evidence loaded for this session only; not embedded in exports.")}catch(e){msg(e.message)}finally{$("evidence").value=""}};
$("evidence-generate").onclick=()=>guard(()=>{const pool=M.select(bridge.catalog(),ev,{term:$("term").value,key:$("key").value,min:$("min").value,max:$("max").value});if(!pool.size)throw Error("No matching identity-bound evidence");const s=C.compile(bridge.read(),pool);if(!s.items.length)throw Error("No recordings match the flat score filter");doc=M.append(doc,path,M.fromScore(s).root);draw();msg("Inserted "+s.items.length+" positions; "+fmt(C.inspect(s,pool).shortfall)+" short of target.")});
try{const raw=localStorage.getItem(KEY);if(raw){const data=JSON.parse(raw);M.inspect(data.doc);if(!Array.isArray(data.shelf)||data.shelf.length>32)throw Error("Invalid shelf");data.shelf.forEach(M.inspect);doc=data.doc;shelf=data.shelf}}catch(e){msg("Saved workspace unreadable; starting clean.")}
draw();$("desk").addEventListener("toggle",()=>{if($("desk").open)guard(draw)});return ()=>{if($("desk").open)guard(draw)};
};})(window);
