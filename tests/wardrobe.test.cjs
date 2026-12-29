const assert=require("node:assert/strict"),fs=require("node:fs"),crypto=require("node:crypto"),C=require("../compose/core.js"),W=C.Wardrobe;
(async()=>{
const native=await import("../compose/vendor/engine.mjs"),chromosomes=await import("../compose/vendor/chromosomes.mjs");
const s=W.fromTheme(C.THEMES.night),p=C.newProject(),old=C.clone(p),variants=W.alternatives(s);
assert.equal(new Set(variants.map(v=>W.ornament(v))).size,4);
assert.deepEqual(variants,W.alternatives(s));
const adopted=W.inherit(s,variants[3],["art"]);assert.equal(adopted.bg,s.bg);assert.equal(adopted.shape,"phi-weather");
const base=native.genome("orbital",adopted.seed);base.density=adopted.density;const compiled=chromosomes.compile({schema:"webz.weaver.chromosomes/v1",base,layers:[{op:"phi-weather",seed:adopted.seed,count:adopted.density,strength:85}]}).join("");
assert.equal((W.ornament(adopted).match(/<ellipse/g)||[]).length,(compiled.match(/<ellipse/g)||[]).length);
for(const v of variants){p.pages[0].look=v;const html=C.render(p,"home");assert(html.includes("<svg"));assert(html.includes('href="https://humkin.abundent.org/fm/"'));assert(!html.includes('href="backstage.html"'));assert.deepEqual(p.pages[0].blocks,old.pages[0].blocks);assert.deepEqual(C.validate(JSON.parse(JSON.stringify(p))),p)}
assert.throws(()=>W.check({...s,bg:"red;}</style><script>"}));
assert.throws(()=>W.check({...s,density:999}));
assert.throws(()=>W.check({...s,font:"url(evil)"}));
assert.throws(()=>W.check({...s,external:"https://evil.test"}));
assert.throws(()=>W.inherit(s,s,["blocks"]));
assert(W.warnings({...s,bg:s.ink}).length);assert(W.css({...s,bg:s.ink}).includes("color:#000000")||W.css({...s,bg:s.ink}).includes("color:#ffffff"));
assert(C.render(old,"home").includes("Music for the long way home."));
const pins=JSON.parse(fs.readFileSync("compose/sources.json"));for(const pin of pins.filter(x=>x.status==="vendored")){const b=fs.readFileSync("compose/vendor/"+pin.path.split("/").pop());assert.equal(crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex"),pin.blob)}
const files=C.packFiles(p,pins);assert.deepEqual(C.zip(files),C.zip(C.packFiles(JSON.parse(files["project.json"]),pins)));assert(!JSON.stringify(adopted).includes("Music for"));
console.log("Wardrobe: deterministic alternatives, native field agreement, selective traits, content/route preservation, contrast, import refusal, exact donor bytes, export identity passed.");
})().catch(e=>{console.error(e);process.exitCode=1});
