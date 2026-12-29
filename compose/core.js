/* HUMKIN studio of faces. Adapted Site Forge's data-only recipe/content boundary.
 * Native instruments remain at their source-owned routes. No API calls here. */
(function(root){
"use strict";
const Wardrobe=typeof module!=="undefined"?require("./wardrobe.js"):root.HumkinWardrobe;
const ComicArt=typeof module!=="undefined"?require("./comic-cover.js"):root.HumkinComicArt;
const BASE="https://humkin.abundent.org",SCHEMA="humkin.face-workshop/v1";
const THEMES={
 comic:{name:"Graphic novel",bg:"#171e26",ink:"#fff0d3",panel:"#f7ebce",accent:"#f0c963",muted:"#c6bda7",border:"#18141b"},
 night:{name:"Night Shift",bg:"#101829",ink:"#fff4df",panel:"#1e2a3d",accent:"#ffda76",muted:"#c0cbcf",border:"#4b6074"},
 record:{name:"Record sleeve",bg:"#fff1d3",ink:"#211b38",panel:"#fff9ec",accent:"#fbc7cf",muted:"#554d64",border:"#211b38"},
 tower:{name:"Station desk",bg:"#f1ede4",ink:"#17252f",panel:"#fffdf7",accent:"#c4ffe4",muted:"#53636b",border:"#304452"},
 orchard:{name:"Orchard",bg:"#dcead9",ink:"#1d352a",panel:"#f9f6e6",accent:"#e9b568",muted:"#536658",border:"#456052"}
};
const DOORS={
 comic:{name:"Enter the Comic Orchard",path:"/fm/orchard/?face=comic",source:"fm/orchard/index.html",audience:"public",text:"The same listening room, told as a living graphic novel."},
 radio:{name:"Listen live",path:"/fm/",source:"fm/index.html",audience:"public",text:"The existing radio and its fallback transports."},
 studio:{name:"Radio & Records",path:"/fmstudio/",source:"fmstudio/index.html",audience:"public",text:"Explore the dial, the records and the late screen."},
 album:{name:"The whole record",path:"/",source:"index.html",audience:"public",text:"MUTANT POP and its original full album player."},
 shelf:{name:"Browse albums",path:"/fm/iphone/?library=1",source:"fm/iphone/index.html",audience:"public",text:"Open the existing record shelf."},
 schedule:{name:"The lineup",path:"/fm/schedule/",source:"fm/schedule/index.html",audience:"public",text:"Inspect the published Cloud HOUSE schedule."},
 compost:{name:"The Compost Heap",path:"/fm/mesh-radio/",source:"fm/mesh-radio/index.html",audience:"public",text:"Browse the scattered music inventory in Mesh Radio."},
 upload:{name:"Add music",path:"/fm/load/",source:"fm/load/index.html",audience:"owner",text:"Choose songs and add them to the radio."},
 manager:{name:"Station desk",path:"/fm/manage/",source:"fm/manage/index.html",audience:"owner",text:"Edit the library, programming and production."},
 collections:{name:"Release an album",path:"/fm/load/#collection-library",source:"fm/load/index.html",audience:"owner",text:"Compose an ordered album in the existing collection editor."},
 feature:{name:"Make a show",path:"/fm/load/#feature-desk",source:"fm/load/index.html",audience:"owner",text:"Prepare a feature or recurring program."},
 living:{name:"Run the station",path:"/fm/load/#living-control",source:"fm/load/index.html",audience:"owner",text:"Queue, holds, weights and receipts in the existing controls."},
 mesh:{name:"Index your devices",path:"/fm/mesh-radio/",source:"fm/mesh-radio/index.html",audience:"owner",text:"Open the native inventory tools."}
};
const TYPES={
 hero:{name:"Masthead",source:"index.html",fields:["eyebrow","heading","body"]},
 text:{name:"Text / editorial note",source:null,fields:["heading","body"]},
 door:{name:"Working instrument",source:null,fields:["door","heading","body","button"]},
 player:{name:"MUTANT POP player",source:"embed.html",fields:["heading","body","mode","tracks"]},
 space:{name:"Empty space",source:null,fields:[]}
};
const clone=x=>JSON.parse(JSON.stringify(x));
const known=(x,k)=>Object.prototype.hasOwnProperty.call(x,k);
const esc=x=>String(x).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function str(v,n,required=false){if(typeof v!=="string"||v.length>n||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v)||required&&!v.trim())throw Error("Invalid or oversized text.");return v}
function exact(obj,keys){if(!obj||Object.getPrototypeOf(obj)!==Object.prototype||Object.keys(obj).sort().join("|")!==keys.slice().sort().join("|"))throw Error("Unsupported fields in page file.");}
const slug=v=>{if(typeof v!=="string"||!/^[a-z][a-z0-9-]{0,39}$/.test(v)||v==="index"||v==="assets")throw Error("Page address must be a simple lowercase name, not index or assets.");return v};
function block(type,fields={}){if(!known(TYPES,type))throw Error("Unknown block type.");
 const defaults={hero:{eyebrow:"HUMKIN ✳",heading:"Music for life.",body:"Find something to listen to."},text:{heading:"A note",body:"Write something here."},door:{door:"radio",heading:"Listen live",body:DOORS.radio.text,button:"Listen"},player:{heading:"MUTANT POP · little record player",body:"Press play when you're ready.",mode:"all",tracks:"1,5,9"},space:{}};
 return {type,...defaults[type],...fields};
}
function door(id){if(!known(DOORS,id))throw Error("Unknown instrument.");const d=DOORS[id];return block("door",{door:id,heading:d.name,body:d.text,button:d.name})}
const STARS={
 comic:{name:"The Orchard That Hears · graphic novel",audience:"public",theme:"comic",blocks:[block("hero",{eyebrow:"HUMKIN · THE LIVING FREQUENCY",heading:"The Orchard That Hears.",body:"The radio plays. The world grows. CARP-9 is waiting for another strange little discovery."}),door("comic"),door("radio"),door("shelf")]},
 radio:{name:"Radio front",audience:"public",theme:"night",blocks:[block("hero",{heading:"Music for the long way home.",body:"Come in and listen."}),door("radio"),door("shelf"),door("schedule")]},
 album:{name:"Record sleeve",audience:"public",theme:"record",blocks:[block("hero",{heading:"The whole record is here.",body:"Free music. Pick a song or let the record run."}),block("player"),door("album"),door("shelf")]},
 season:{name:"Radios & records",audience:"public",theme:"orchard",blocks:[block("hero",{heading:"Find your frequency.",body:"Walk from the dial to the record shelf."}),door("radio"),door("studio"),door("shelf"),door("schedule")]},
 backstage:{name:"Backstage",audience:"owner",theme:"tower",blocks:[block("hero",{eyebrow:"HUMKIN / PRIVATE OPERATIONS",heading:"What are we making today?",body:"The tools are here when you need them."}),door("upload"),door("collections"),door("manager"),door("feature"),door("living"),door("mesh")]},
 blank:{name:"Blank page",audience:"public",theme:"record",blocks:[block("hero")]}
};
function starter(id,pageId=id){if(!known(STARS,id))throw Error("Unknown starter.");return {id:slug(pageId),...clone(STARS[id])}}
function newProject(){return {schema:SCHEMA,name:"HUMKIN • my radio house",pages:[starter("radio","home"),starter("album","records"),starter("backstage","backstage")]} }
function validate(project){
 exact(project,["schema","name","pages"]);if(project.schema!==SCHEMA)throw Error("Not a HUMKIN Face Workshop project.");
 str(project.name,100,true);
 if(!Array.isArray(project.pages)||!project.pages.length||project.pages.length>12)throw Error("Use one to twelve pages.");
 let ids=new Set;
 for(const p of project.pages){
  exact(p,["id","name","audience","theme","blocks",...(known(p,"look")?["look"]:[])]);if(known(p,"look"))Wardrobe.check(p.look);slug(p.id);if(ids.has(p.id))throw Error("Duplicate page address.");ids.add(p.id);
  str(p.name,80,true);if(!["public","owner"].includes(p.audience)||!known(THEMES,p.theme))throw Error("Unknown page style or audience.");
  if(!Array.isArray(p.blocks)||p.blocks.length>30)throw Error("Use no more than 30 blocks per page.");
  for(const b of p.blocks){
   if(!b||!known(TYPES,b.type))throw Error("Unknown block type.");exact(b,["type",...TYPES[b.type].fields]);
   for(const f of TYPES[b.type].fields)str(b[f],f==="body"?1600:160);
   if(b.type==="door"){if(!known(DOORS,b.door))throw Error("Unknown instrument.");if(p.audience==="public"&&DOORS[b.door].audience==="owner")throw Error("Owner tools belong on backstage pages.")}
   if(b.type==="player")playerPath(b);
  }
 }
 return project;
}
function playerPath(b){
 if(b.mode==="all")return "/embed.html?all=1";
 if(!["track","mix"].includes(b.mode))throw Error("Choose an available player mode.");
 const a=b.tracks.split(",").map(x=>x.trim());
 if(a.some(x=>! /^(?:[1-9]|1[0-2])$/.test(x))||a.length!==(b.mode==="track"?1:3)||new Set(a).size!==a.length)throw Error("Enter one track number or three distinct numbers, from 1 to 12.");
 return "/embed.html?"+(b.mode==="track"?"track="+a[0]:"mix="+a.map(x=>x.padStart(2,"0")).join("."));
}
const css=t=>`*{box-sizing:border-box}body{margin:0;background:${t.bg};color:${t.ink};font:16px/1.55 system-ui,sans-serif}header,main,footer{max-width:850px;margin:auto;padding:24px}header{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;border-bottom:1px solid ${t.border}}.brand{font-weight:900;font-size:20px}nav{display:flex;gap:12px;flex-wrap:wrap}a{color:inherit}.hero{padding:36px 0 26px}.tag{letter-spacing:.12em;font:700 13px monospace;color:${t.muted}}h1{font-size:clamp(42px,8vw,84px);letter-spacing:-.055em;line-height:.96;margin:16px 0}h2{font-size:26px;line-height:1.15;margin:8px 0}p{white-space:pre-wrap;overflow-wrap:anywhere}.panel{padding:24px;margin:15px 0;background:${t.panel};border:1px solid ${t.border};border-radius:15px}.action{display:inline-block;padding:11px 17px;border-radius:10px;background:${t.accent};color:#211b38;font-weight:800;text-decoration:none;overflow-wrap:anywhere}.note{color:${t.muted};font-size:13px}.space{height:42px}iframe{width:100%;height:420px;border:1px solid ${t.border};border-radius:10px;background:#fff7ea}footer{color:${t.muted};font-size:13px}@media(max-width:480px){header,main,footer{padding:15px}.panel{padding:17px}}`;
function outputFilename(p){return p.id+".html"}
function render(project,id,{preview=false}={}){
 validate(project);const p=project.pages.find(x=>x.id===id);if(!p)throw Error("Page is missing.");
 // Front and backstage stay separate. Owner-only links invoke existing auth.
 const nav=project.pages.filter(x=>x.audience===p.audience).map(x=>'<a href="'+(preview?"#":outputFilename(x))+'">'+esc(x.name)+'</a>').join("");
 const showLink=(label,path)=>preview?'<span class="action">'+esc(label)+' ↗</span>':'<a class="action" href="'+esc(BASE+path)+'" rel="noopener">'+esc(label)+' ↗</a>';
 const blocks=p.blocks.map(b=>{
  if(b.type==="hero")return '<section class="hero">'+(p.theme==="comic"&&ComicArt?'<img class="comic-cover" src="'+ComicArt+'" alt="Illustrated radio tower and orchard in a golden dreamscape">':"")+(p.look?'<div class="hero-copy">':"")+'<p class="tag">'+esc(b.eyebrow)+'</p><h1>'+esc(b.heading)+'</h1><p>'+esc(b.body)+'</p>'+(p.look?'</div>'+(p.look.shape!=="none"?'<div class="ornament">'+Wardrobe.ornament(p.look)+'</div>':""):"")+'</section>';
  if(b.type==="space")return '<div class="space" aria-hidden="true"></div>';
  if(b.type==="door"){const d=DOORS[b.door];return '<section class="panel"><p class="tag">'+esc(d.audience==="owner"?"OWNER TOOL":"HUMKIN INSTRUMENT")+'</p><h2>'+esc(b.heading)+'</h2><p>'+esc(b.body)+'</p>'+showLink(b.button||d.name,d.path)+'</section>'}
  if(b.type==="player"){const path=playerPath(b);return '<section class="panel wide"><h2>'+esc(b.heading)+'</h2><p>'+esc(b.body)+'</p>'+(preview?'<div class="panel"><p class="tag">NATIVE PLAYER / '+esc(b.mode)+'</p><p>▶ MUTANT POP player · activates on exported page</p></div>':'<iframe title="HUMKIN little record player" src="'+esc(BASE+path)+'" loading="lazy" referrerpolicy="no-referrer"></iframe>')+showLink("Open player",path)+'</section>'}
  return '<section class="panel"><h2>'+esc(b.heading)+'</h2><p>'+esc(b.body)+'</p></section>';
 }).join("");
 const csp="default-src 'none'; style-src 'unsafe-inline'; img-src data:; frame-src "+BASE+"; base-uri 'none'; form-action 'none'";
 return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="'+esc(csp)+'"><title>'+esc(p.name)+'</title><style>'+css(THEMES[p.theme])+(p.theme==="comic"?".comic-cover{display:block;width:100%;max-height:460px;object-fit:cover;border:3px solid #0c0c10;box-shadow:5px 5px 0 #0c0c10}.hero h1{font-family:Georgia,serif;text-transform:uppercase}.panel{border:3px solid #0c0c10;border-radius:0;box-shadow:5px 5px 0 #0c0c10}"+(!p.look?".panel{color:#211b2b}.panel .tag{color:#53465e}":""):"")+(p.look?Wardrobe.css(p.look):"")+'</style></head><body><header><span class="brand">HUMKIN ✳</span><nav aria-label="Pages">'+nav+'</nav></header><main>'+blocks+'</main><footer>'+esc(project.name)+(p.audience==="owner"?" · Owner tools require existing HUMKIN sign-in":"")+'</footer></body></html>';
}
function makeTemplate(p){validate({schema:SCHEMA,name:p.name,pages:[p]});return {schema:SCHEMA,name:p.name,pages:[clone(p)]}}
function packFiles(project,pins){
 validate(project);
 const files=Object.fromEntries(project.pages.map(p=>[outputFilename(p),render(project,p.id)]));
 // Index opens the first public page, or first backstage page when owner-only.
 const home=project.pages.find(p=>p.audience==="public")||project.pages[0];
 files["index.html"]=render(project,home.id);
 files["project.json"]=JSON.stringify(project,null,2);files["source-manifest.json"]=JSON.stringify({schema:"humkin.face-source/v1",pins,boundary:"Source-backed layout and native route links; no server, credentials, audio copying or autonomous publication."},null,2);
 files["readme.txt"]="Open index.html. Each .html file is a complete authored page. Native HUMKIN doors and the little player use the live HUMKIN site when online. project.json is editable in Face Workshop. Owner authentication remains with HUMKIN. If hosting the public pages, leave backstage files out unless wanted. This package does not deploy anything.";
 return files;
}
// Bounded, deterministic uncompressed ZIP. UTF-8 names, CRC-32, no timestamps.
function zip(files){
 const enc=new TextEncoder(),parts=[],central=[];let off=0;
 const crc=b=>{let c=0xffffffff;for(const byte of b){c^=byte;for(let i=0;i<8;i++)c=(c>>>1)^(0xedb88320&-(c&1))}return(c^0xffffffff)>>>0};
 const u=(len)=>new Uint8Array(len),put=(a,o,v,n=4)=>{const d=new DataView(a.buffer);n===2?d.setUint16(o,v,true):d.setUint32(o,v,true)};
 for(const [name,text] of Object.entries(files)){
  if(!/^[a-z0-9.-]+$/.test(name))throw Error("Unsafe package path.");const fn=enc.encode(name),b=enc.encode(text),sum=crc(b);
  const l=u(30);put(l,0,0x04034b50);put(l,4,20,2);put(l,6,0x800,2);put(l,12,33,2);put(l,14,sum);put(l,18,b.length);put(l,22,b.length);put(l,26,fn.length,2);
  parts.push(l,fn,b);
  const c=u(46);put(c,0,0x02014b50);put(c,4,20,2);put(c,6,20,2);put(c,8,0x800,2);put(c,14,33,2);put(c,16,sum);put(c,20,b.length);put(c,24,b.length);put(c,28,fn.length,2);put(c,42,off);central.push(c,fn);
  off+=l.length+fn.length+b.length;
 }
 const e=u(22),count=Object.keys(files).length,cdBytes=central.reduce((s,a)=>s+a.length,0);put(e,0,0x06054b50);put(e,8,count,2);put(e,10,count,2);put(e,12,cdBytes);put(e,16,off);
 const out=u(off+cdBytes+22);let pos=0;for(const part of [...parts,...central,e]){out.set(part,pos);pos+=part.length}return out;
}
const api={Wardrobe,BASE,SCHEMA,THEMES,DOORS,TYPES,STARS,clone,block,door,starter,newProject,validate,playerPath,render,packFiles,makeTemplate,zip};
if(typeof module!=="undefined")module.exports=api;else root.HumkinComposer=api;
})(typeof globalThis==="undefined"?this:globalThis);
