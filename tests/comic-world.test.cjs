const assert=require("node:assert/strict"),M=require("../fm/orchard/model.js"),W=require("../fm/orchard/comic-world.js"),C=require("../compose/core.js");
const s=M.fresh(1);const before=JSON.stringify(s);assert.equal(W.project(s).total,0);assert.equal(JSON.stringify(s),before);
M.grow(s,3600001);assert.equal(W.count(s),0,"idle time alone must not create a page");
assert(M.buy(s,"crooked-lamp",2).ok);assert.equal(W.project(s).map[1].status,"LIT");assert.equal(W.count(s),0);
assert(M.place(s,s.inventory[0].uid,0));assert.equal(W.project(s).map[2].status,"LIT");
for(let i=0;i<48;i++)M.listen(s,5,3);
assert.equal(W.count(s),1);assert.equal(W.project(s).chapter.seconds,240);
for(let g=2;g<=22;g++){for(let i=0;i<144;i++)M.listen(s,5,g);assert.equal(W.count(s),g);assert.equal(W.project(s).chapter.number,g);}
assert.equal(W.project(s,3).chapter.number,3);assert.equal(W.project(s,999999).chosen,22);
const snap=JSON.stringify(s);W.project(s);assert.equal(JSON.stringify(s),snap);
const loaded=M.normalize(JSON.parse(snap),Date.now());assert.equal(W.project(loaded).total,22);
assert.equal(W.project(loaded).map[3].status,"WAITING");assert(M.workReward(loaded,"2026-01-01","a".repeat(64),4).ok);assert.equal(W.project(loaded).map[3].status,"LIT");
assert.equal(W.count(loaded),22);assert.equal(W.chapter(loaded,23),null);
const page=C.starter("comic","comic");const project={schema:C.SCHEMA,name:"Comic world",pages:[page]};const preview=C.render(project,"comic",{preview:true});const html=C.render(project,"comic");
assert(preview.includes("data:image/webp;base64,"));assert(!preview.includes("https://humkin.abundent.org/fm/orchard/?face=comic"));
assert(html.includes('href="https://humkin.abundent.org/fm/orchard/?face=comic"'));assert(html.includes("img-src data:"));assert(!html.includes("<script>"));
assert.deepEqual(C.makeTemplate(page).pages[0],page);assert.equal(C.packFiles(project,[])["comic.html"],html);
console.log("Comic: native no-idle credit, 22 issue generations, page history, placement, audit, read-only projection, save return, clean template/export passed.");
