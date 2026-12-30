const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const C=require("../compose/core.js"),pins=JSON.parse(fs.readFileSync("compose/sources.json"));
const p=C.newProject();assert.equal(C.validate(p).pages.length,3);
assert.equal(p.pages.filter(x=>x.audience==="owner").length,1);
const front=C.render(p,"home",{preview:true}),final=C.render(p,"home"),owner=C.render(p,"backstage"),record=C.render(p,"records");
assert(front.includes("Music for the long way home."));
assert(!front.includes("https://humkin.abundent.org/fm/"));
assert(final.includes('href="https://humkin.abundent.org/fm/"'));
assert(!final.includes('href="backstage.html"'));
assert(owner.includes('href="https://humkin.abundent.org/fm/load/"'));
assert(owner.includes('href="https://humkin.abundent.org/fm/load/#collection-library"'));
assert(!owner.includes('href="home.html"'));
assert(record.includes('src="https://humkin.abundent.org/embed.html?all=1"'));
assert(!C.render(p,"records",{preview:true}).includes("<iframe"));
assert.equal(C.playerPath(C.block("player",{mode:"mix",tracks:"1,5,9"})),"/embed.html?mix=01.05.09");
assert.throws(()=>C.playerPath(C.block("player",{mode:"mix",tracks:"1,1,9"})));
const x=C.clone(p);x.pages[0].blocks.push(C.door("upload"));assert.throws(()=>C.validate(x),/Owner tools/);
const hostile=C.clone(p);hostile.pages[0].blocks[0].heading="<script>alert(1)</script>";const html=C.render(hostile,"home");assert(!html.includes("<script>"));assert(html.includes("&lt;script&gt;"));
const unknown=C.clone(p);unknown.pages[0].blocks[1].door="javascript:alert(1)";assert.throws(()=>C.validate(unknown));
const bad=C.clone(p);bad.pages[0].id="../unsafe";assert.throws(()=>C.validate(bad));
const extra=C.clone(p);extra.pages[0].blocks[1].onclick="attack";assert.throws(()=>C.validate(extra));
const template=C.makeTemplate(p.pages[1]);assert.equal(template.pages.length,1);assert.deepEqual(template.pages[0],p.pages[1]);
const files=C.packFiles(p,pins);assert.equal(files["home.html"],files["index.html"]);assert.equal(JSON.parse(files["source-manifest.json"]).pins.length,pins.length);
assert.deepEqual(JSON.parse(files["project.json"]),p);assert.deepEqual(C.zip(files),C.zip(C.packFiles(C.clone(p),pins)));
const bundle=fs.readFileSync("compose/index.html","utf8");assert(!bundle.includes("__CORE__"));assert(!bundle.includes("__APP__"));assert(!bundle.includes("__PINS__"));
console.log("Contract, templates, native routes/player, audience separation, XSS refusal, deterministic package and template replay passed.");
// Exercise actual editor events against an isolated DOM/storage/download double.
class Element {
 constructor(tag){this.tagName=tag;this.children=[];this.attrs={};this.textContent="";this.value="";this.disabled=false;
  const classes=new Set();this.classList={add:v=>classes.add(v),remove:v=>classes.delete(v),toggle:(v,b)=>b?classes.add(v):classes.delete(v)}}
 setAttribute(k,v){this.attrs[k]=v;if(k==="id")state.set(v,this)}
 append(...xs){this.children.push(...xs)}
 replaceChildren(...xs){this.children=[...xs]}
 remove(){}
 click(){this.onclick?.()}
 querySelector(){return null}
}
const state=new Map(),storage=new Map(),downloads=[];const elem=id=>{if(!state.has(id))state.set(id,new Element("input"));return state.get(id)};
elem("source-pins").textContent=JSON.stringify(pins);
const ctx={document:{getElementById:elem,createElement:t=>new Element(t),createTextNode:t=>({textContent:t}),body:new Element("body")},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},setTimeout:fn=>{fn();return 0},clearTimeout(){},TextEncoder,Blob,URL:{createObjectURL:b=>{downloads.push(b);return "blob:test"},revokeObjectURL(){}},console};
vm.createContext(ctx);vm.runInContext(fs.readFileSync("compose/wardrobe.js","utf8"),ctx);vm.runInContext(fs.readFileSync("compose/core.js","utf8"),ctx);vm.runInContext(fs.readFileSync("compose/app.js","utf8"),ctx);
assert(elem("preview").srcdoc.includes("Music for the long way home."));
elem("field-heading").value="A new listening room";elem("field-heading").oninput();assert(elem("preview").srcdoc.includes("A new listening room"));
elem("starter").value="album";elem("add-page").click();assert(elem("preview").srcdoc.includes("The whole record"));
elem("save").click();const saved=JSON.parse(storage.get("humkin.face-workshop/v1"));assert.equal(saved.pages.length,4);assert.equal(saved.pages[0].blocks[0].heading,"A new listening room");
elem("template-export").click();elem("package").click();assert.equal(downloads.length,2);assert(downloads[1].size>1000);
vm.runInContext(fs.readFileSync("compose/app.js","utf8"),ctx);assert(elem("preview").srcdoc.includes("A new listening room"));
console.log("Actual editor events: edit heading, new template page, save/reopen and two exports passed with isolated DOM.");

// Wardrobe UI event proof: edit, preview variants, retain only art, copy to another page, export and reopen.
elem("look-font").value="serif";elem("look-font").oninput();
elem("look-shape").value="phi-weather";elem("look-shape").oninput();
assert(elem("preview").srcdoc.includes("<svg"));
elem("dream").click();const cards=elem("dreams").children[0].children;assert.equal(cards.length,4);
cards[2].click();assert(elem("preview").srcdoc.includes("<svg"));
for (const group of ["colors","typography","layout"])elem("trait-"+group).checked=false;
elem("keep-traits").click();
assert.equal(elem("look-font").value,"serif");assert.equal(elem("look-shape").value,"geometric");
elem("look-copy").click();elem("page").value="records";elem("page").onchange();elem("look-paste").click();
assert.equal(elem("look-shape").value,"geometric");
elem("save").click();const styled=JSON.parse(storage.get("humkin.face-workshop/v1"));
assert.equal(styled.pages.find(p=>p.id==="records").look.shape,"geometric");
elem("look-export").click();assert(downloads.at(-1).size<8192);
vm.runInContext(fs.readFileSync("compose/app.js","utf8"),ctx);
assert.equal(elem("look-font").value,"serif");
console.log("Wardrobe editor events: live controls, native alternatives, selective inheritance, copy, export and restart passed.");
