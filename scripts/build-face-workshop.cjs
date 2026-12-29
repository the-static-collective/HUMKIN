require("./build-wardrobe.cjs");
const fs=require("node:fs"),path=require("node:path");
const dir=path.join(__dirname,"..","compose"),read=n=>fs.readFileSync(path.join(dir,n),"utf8");
const pins=JSON.stringify(JSON.parse(read("sources.json"))).replace(/</g,"\\u003c");
const html=read("shell.html").replace("__PINS__",()=>pins).replace("__WARDROBE__",()=>read("wardrobe.js")).replace("__COMIC_ART__",()=>read("comic-cover.js")).replace("__CORE__",()=>read("core.js")).replace("__APP__",()=>read("app.js"));
fs.writeFileSync(path.join(dir,"index.html"),html);
console.log("Built standalone Face Workshop",Buffer.byteLength(html),"bytes");
