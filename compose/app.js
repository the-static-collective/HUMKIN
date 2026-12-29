(function(){
"use strict";const C=HumkinComposer,$=id=>document.getElementById(id),pins=JSON.parse($("source-pins").textContent),KEY="humkin.face-workshop/v1";
const W=C.Wardrobe;let copied=null,dreams=[],candidate=null;
let data=C.newProject(),pageId=data.pages[0].id,selected=0,pending=null,timer=null;
try{const saved=localStorage.getItem(KEY);if(saved){data=C.validate(JSON.parse(saved));pageId=data.pages[0].id}}catch(e){$("status").textContent="Saved project not readable. A clean workspace is open."}
const page=()=>data.pages.find(p=>p.id===pageId)||data.pages[0],item=()=>page().blocks[selected];
const el=(tag,text,attrs={})=>{const n=document.createElement(tag);if(text!==null&&text!==undefined)n.textContent=text;for(const[k,v]of Object.entries(attrs))n.setAttribute(k,v);return n};
function msg(s,error=false){$("status").textContent=s;$("status").classList.toggle("error",error)}
function button(label,action,disabled=false){const b=el("button",label,{type:"button"});b.disabled=disabled;b.onclick=action;return b}
function options(node,rows,value){node.replaceChildren();for(const [k,t]of rows){const o=el("option",t,{value:k});node.append(o)}node.value=value}
function nextId(raw){let stem=String(raw).toLowerCase().replace(/[^a-z0-9-]+/g,"-").replace(/^-+|-+$/g,"").slice(0,29);if(!/^[a-z]/.test(stem)||["index","assets"].includes(stem))stem="page";let id=stem,n=2;while(data.pages.some(p=>p.id===id))id=stem+"-"+n++;return id}
function refreshPreview(){clearTimeout(timer);timer=setTimeout(()=>{try{$("preview").srcdoc=C.render(data,pageId,{preview:true})}catch(e){msg(e.message,true)}},80)}
function change(){refreshPreview();msg("Editing locally. Save here or export when ready.")}
function draw(){
 if(!data.pages.some(p=>p.id===pageId)){pageId=data.pages[0].id;selected=0}const p=page();
 $("project").value=data.name;options($("page"),data.pages.map(x=>[x.id,x.name+" · "+x.audience]),pageId);
 $("page-name").value=p.name;options($("theme"),Object.entries(C.THEMES).map(([id,x])=>[id,x.name]),p.theme);$("audience").value=p.audience;
 $("filename").textContent=p.id+".html · "+p.audience;$("remove-page").disabled=data.pages.length===1;
 options($("starter"),Object.entries(C.STARS).map(([id,x])=>[id,x.name]),"radio");
 $("palette").replaceChildren();
 for(const type of Object.keys(C.TYPES)){
   let title=C.TYPES[type].name; $("palette").append(button("+ "+title,()=>{if(p.blocks.length>=30)return msg("Page is full.",true);let b=type==="door"?C.door(p.audience==="owner"?"upload":"radio"):C.block(type);p.blocks.push(b);selected=p.blocks.length-1;draw();change()}))
 }
 $("blocks").replaceChildren();
 p.blocks.forEach((b,i)=>{
   const box=el("div",null,{class:"item"+(i===selected?" active":"")});box.append(button((i+1)+". "+(b.heading||C.TYPES[b.type].name),()=>{selected=i;draw()}));
   const row=el("div",null,{class:"band"});row.append(button("↑",()=>move(i,-1),i===0),button("↓",()=>move(i,1),i===p.blocks.length-1),button("Copy",()=>{if(p.blocks.length>=30)return msg("Page is full.",true);p.blocks.splice(i+1,0,C.clone(b));selected=i+1;draw();change()}),button("Remove",()=>{p.blocks.splice(i,1);selected=Math.max(0,Math.min(i,p.blocks.length-1));draw();change()}));box.append(row);$("blocks").append(box)
 });
 drawInspector();drawLook();refreshPreview();
}
function move(i,delta){const p=page(),j=i+delta;if(j<0||j>=p.blocks.length)return;[p.blocks[i],p.blocks[j]]=[p.blocks[j],p.blocks[i]];selected=j;draw();change()}
function drawInspector(){
 const b=item(),target=$("inspector-fields");target.replaceChildren();if(!b){$("source-info").textContent="Add a block to begin.";return}
 for(const key of C.TYPES[b.type].fields){
  const caption={door:"Instrument",heading:"Heading",body:"Description",button:"Button label",eyebrow:"Small heading",mode:"Playlist mode",tracks:"Track numbers, comma separated"}[key]||key;
  const f=el("div"),lab=el("label",caption,{for:"field-"+key});let input;
  if(key==="door"){input=el("select",null,{id:"field-"+key});const allowed=Object.entries(C.DOORS).filter(([id,r])=>page().audience==="owner"||r.audience==="public");options(input,allowed.map(([id,r])=>[id,r.name]),b[key]);input.onchange=()=>{const replacement=C.door(input.value);Object.assign(b,replacement);draw();change()}}
  else if(key==="mode"){input=el("select",null,{id:"field-"+key});options(input,[["all","Whole MUTANT POP album"],["track","One track"],["mix","Three-song mix"]],b[key]);input.onchange=()=>{b.mode=input.value;if(b.mode==="track")b.tracks="1";if(b.mode==="mix")b.tracks="1,5,9";draw();change()}}
  else{input=el(key==="body"?"textarea":"input",null,{id:"field-"+key,maxlength:key==="body"?"1600":"160"});input.value=b[key];input.oninput=()=>{b[key]=input.value;change();const selectedButton=$("blocks").querySelector(".active > button");if(selectedButton&&key==="heading")selectedButton.textContent=(selected+1)+". "+(b.heading||C.TYPES[b.type].name)}}
  if(key==="tracks"&&b.mode==="all")continue;f.append(lab,input);target.append(f);
 }
 const source=b.type==="door"?C.DOORS[b.door].source:C.TYPES[b.type].source, pin=pins.find(x=>x.path===source&&x.status==="main");
 $("source-info").replaceChildren();if(pin){$("source-info").append(document.createTextNode("Source: "));const link=el("a",source,{href:"https://github.com/"+pin.repo+"/blob/"+pin.commit+"/"+pin.path,target:"_blank",rel:"noopener"});$("source-info").append(link)}else $("source-info").textContent="New authored material (no executable donor)."
}
const currentLook=()=>W.check(page().look||W.fromTheme(C.THEMES[page().theme]));
function setLook(look){page().look=C.clone(W.check(look));drawLook();change()}
function showContrast(){const warnings=W.warnings(currentLook());$("contrast").textContent=warnings.join(" · ")||"Text contrast is readable."}
function drawLook(){
 const s=currentLook(),target=$("look-fields");target.replaceChildren();const grid=el("div",null,{class:"look-grid"});
 const names={bg:"Page background",ink:"Text",panel:"Cards",accent:"Buttons",muted:"Small text",border:"Lines",font:"Typeface",layout:"Layout",width:"Page width",spacing:"Spacing",radius:"Rounded corners",shape:"Ornament",seed:"Art seed",density:"Art density"};
 for(const key of [...W.colors,"font","layout","width","spacing","radius","shape","seed","density"]){
  const f=el("div"),label=el("label",names[key],{for:"look-"+key});let input;
  const rows=key==="font"?[["sans","Modern"],["serif","Bookish"],["mono","Typewriter"]]:key==="layout"?[["folio","Single column"],["editorial","Two columns"],["atlas","Three columns"]]:key==="shape"?W.shapes.map(v=>[v,v==="phi-weather"?"HUMKIN φ weather":v]):null;
  if(rows){input=el("select",null,{id:"look-"+key});options(input,rows,s[key]);}
  else{const bounds={width:[640,1200,10],spacing:[12,48,2],radius:[0,32,1],density:[8,64,1],seed:[0,4294967295,1]}[key];input=el("input",null,{id:"look-"+key,type:W.colors.includes(key)?"color":key==="seed"?"number":"range",...(bounds?{min:bounds[0],max:bounds[1],step:bounds[2]}:{})});input.value=s[key];}
  input.oninput=()=>{try{const value=typeof s[key]==="number"?Number(input.value):input.value;const next={...currentLook(),[key]:value};W.check(next);page().look=next;candidate=null;dreams=[];drawDreams();showContrast();change();}catch(e){msg(e.message,true)}};
  f.append(label,input);grid.append(f)
 }
 target.append(grid);candidate=null;dreams=[];drawDreams();showContrast();
}
function drawDreams(){
 const target=$("dreams");target.replaceChildren();$("trait-picks").hidden=!candidate;
 const grid=el("div",null,{class:"palette"});
 dreams.forEach((s,i)=>{const b=button(["Botanical","Editorial","Geometric","Signal weather"][i],()=>{candidate=s;drawDreams();clearTimeout(timer);const trial=C.clone(data);trial.pages.find(p=>p.id===pageId).look=C.clone(s);$("preview").srcdoc=C.render(trial,pageId,{preview:true});msg("Trying this look. Keep selected traits or keep editing your original.");});b.setAttribute("class","dream-card");b.setAttribute("aria-pressed",String(s===candidate));const art=el("div");art.innerHTML=W.ornament(s);b.append(art);for(const color of [s.bg,s.ink,s.accent,s.border])b.append(el("span",null,{class:"swatch",style:"background:"+color}));grid.append(b);});target.append(grid);
 const picks=$("traits");picks.replaceChildren();for(const group of Object.keys(W.traits)){const label=el("label",null,{class:"trait-control"}),input=el("input",null,{type:"checkbox",id:"trait-"+group});input.checked=true;label.append(input,el("span",group));picks.append(label)}
}
function addPage(p){if(data.pages.length>=12)throw Error("Project already has twelve pages.");const q=C.clone(p);q.id=nextId(q.id);data.pages.push(q);pageId=q.id;selected=0;draw();change()}
function download(name,content,type){const url=URL.createObjectURL(new Blob([content],{type})),a=el("a",null,{href:url,download:name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000)}
function guarded(fn){return()=>{try{fn()}catch(e){msg(e.message,true)}}}
$("project").oninput=()=>{data.name=$("project").value;change()};$("page").onchange=()=>{pageId=$("page").value;selected=0;draw()};
$("page-name").oninput=()=>{page().name=$("page-name").value;change()};
$("theme").onchange=()=>{page().theme=$("theme").value;delete page().look;drawLook();change()};$("audience").onchange=()=>{const p=page(),old=p.audience;p.audience=$("audience").value;try{C.validate(data);draw();change()}catch(e){p.audience=old;$("audience").value=old;msg(e.message,true)}};
$("add-page").onclick=guarded(()=>addPage(C.starter($("starter").value)));$("duplicate-page").onclick=guarded(()=>addPage({...page(),name:page().name+" copy"}));
$("remove-page").onclick=guarded(()=>{if(data.pages.length<2)return;data.pages=data.pages.filter(x=>x.id!==pageId);pageId=data.pages[0].id;selected=0;draw();change()});
$("reset-look").onclick=()=>{delete page().look;drawLook();change()};
$("dream").onclick=guarded(()=>{dreams=W.alternatives(currentLook());candidate=null;drawDreams();msg("Four new looks. Pick one to preview, then keep only what you like.")});
$("keep-traits").onclick=guarded(()=>{if(candidate)setLook(W.inherit(currentLook(),candidate,Object.keys(W.traits).filter(k=>$("trait-"+k).checked)))});
$("look-export").onclick=guarded(()=>{download("humkin-look.json",JSON.stringify(currentLook(),null,2),"application/json");msg("Look saved: colors, layout, type and artwork only.")});
$("look-copy").onclick=()=>{copied=C.clone(currentLook());$("look-paste").disabled=false;msg("Look copied. Choose another page and paste.")};
$("look-paste").onclick=guarded(()=>{if(copied)setLook(copied)});
$("look-import").onchange=async()=>{try{const f=$("look-import").files[0];if(!f)return;if(f.size>8192)throw Error("Look file too large.");setLook(W.check(JSON.parse(await f.text())));msg("Saved look applied. Page content unchanged.")}catch(e){msg(e.message,true)}finally{$("look-import").value=""}};
$("save").onclick=guarded(()=>{C.validate(data);localStorage.setItem(KEY,JSON.stringify(data));msg("Saved on this browser. Export a project to move it to another machine.")});
$("project-export").onclick=guarded(()=>{C.validate(data);download("humkin-face-project.json",JSON.stringify(data,null,2),"application/json");msg("Editable project exported.")});
$("template-export").onclick=guarded(()=>{const t=C.makeTemplate(page());download(pageId+"-template.json",JSON.stringify(t,null,2),"application/json");msg("Reusable page template exported.")});
$("html-export").onclick=guarded(()=>{download(pageId+".html",C.render(data,pageId),"text/html");msg("Standalone page exported. Nothing deployed.")});
$("package").onclick=guarded(()=>{const files=C.packFiles(data,pins);download("humkin-site-package.zip",C.zip(files),"application/zip");msg("Site ZIP exported: HTML pages, editable project and source manifest.")});
$("phone").onclick=()=>{$("preview-wrap").classList.add("phone")};$("desktop").onclick=()=>{$("preview-wrap").classList.remove("phone")};
$("import").onchange=async()=>{pending=null;$("import-page").disabled=true;$("import-project").disabled=true;try{const f=$("import").files[0];if(!f)return;if(f.size>1024*1024)throw Error("Project file too large.");pending=C.validate(JSON.parse(await f.text()));$("import-page").disabled=false;$("import-project").disabled=false;msg("Imported "+pending.pages.length+" page(s) ready. Choose to add or open.")}catch(e){msg(e.message,true)}};
$("import-page").onclick=guarded(()=>{if(!pending)return;if(data.pages.length+pending.pages.length>12)throw Error("Too many pages; open as separate project.");for(const p of pending.pages)addPage(p);msg("Added imported pages; existing pages kept.")});
$("import-project").onclick=guarded(()=>{if(!pending)return;data=C.clone(pending);pageId=data.pages[0].id;selected=0;draw();msg("Opened imported project (save to keep locally).")});
draw();
})();
