const fs=require("node:fs"),path=require("node:path"),dir=path.join(__dirname,"../compose");
const read=n=>fs.readFileSync(path.join(dir,n),"utf8");
const strip=s=>s.replace(/^import.*\n/gm,"").replace(/^export \{.*\};\n/gm,"").replace(/^export /gm,"");
const wrap=(name,src,imports,keys)=>"const "+name+"=(()=>{\n"+imports+"\n"+strip(src)+"\nreturn {"+keys+"};})();\n";
const code=wrap("WeaverEngine",read("vendor/engine.mjs"),"","grammars,palettes,validate,genome,inherit,ornament,render,sample")+wrap("WeaverCues",read("vendor/humkin-cues.mjs"),"","cues,envelope")+wrap("WeaverChromosomes",read("vendor/chromosomes.mjs"),"const {validate,render,palettes,ornament,genome,sample}=WeaverEngine;const {cues}=WeaverCues;","check,compile,founder,cross,edition,packet,restore")+read("wardrobe-source.js");
fs.writeFileSync(path.join(dir,"wardrobe.js"),code);
