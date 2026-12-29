/* Independent look data; no page content, URLs, arbitrary CSS or executable imports. */
(function(root){
"use strict";
const W=WeaverEngine, H=WeaverChromosomes;
const schema="humkin.look/v1", colors=["bg","ink","panel","accent","muted","border"];
const shapes=["none",...W.grammars,"phi-weather","rose-lattice","contour"];
const fonts={sans:"system-ui,sans-serif",serif:"Georgia,serif",mono:"ui-monospace,monospace"};
const layouts=["folio","editorial","atlas"];
const traits={colors, typography:["font"], layout:["layout","width","spacing","radius"], art:["shape","seed","density"]};
const own=(a,k)=>Object.prototype.hasOwnProperty.call(a,k);
function check(s){
 if(!s||Object.keys(s).sort().join(",")!==["schema",...colors,"font","layout","width","spacing","radius","shape","seed","density"].sort().join(",")||s.schema!==schema)throw Error("Not a HUMKIN look file.");
 if(colors.some(k=>typeof s[k]!=="string"||!/^#[0-9a-fA-F]{6}$/.test(s[k])))throw Error("Colors must be six-digit hex.");
 if(!own(fonts,s.font)||!layouts.includes(s.layout)||!shapes.includes(s.shape))throw Error("Unknown style choice.");
 for(const [k,min,max] of [["width",640,1200],["spacing",12,48],["radius",0,32],["seed",0,4294967295],["density",8,64]])if(!Number.isInteger(s[k])||s[k]<min||s[k]>max)throw Error("Style value out of range: "+k);
 return s;
}
function fromTheme(t){return check({schema,...Object.fromEntries(colors.map(k=>[k,t[k]])),font:"sans",layout:"folio",width:850,spacing:24,radius:15,shape:"none",seed:13,density:32})}
function luminance(hex){let v=hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2]}
function ratio(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
function legible(bg,ink){return ratio(bg,ink)>=4.5?ink:ratio(bg,"#000000")>=ratio(bg,"#ffffff")?"#000000":"#ffffff"}
function warnings(s){check(s);return [["page",s.bg,s.ink],["cards",s.panel,s.ink],["small text",s.bg,s.muted]].filter(([,a,b])=>ratio(a,b)<4.5).map(([n])=>n+" text contrast corrected in preview/export")}
function ornament(s){
 check(s);if(s.shape==="none")return "";
 const base=W.genome(W.grammars.includes(s.shape)?s.shape:"orbital",s.seed);base.density=s.density;
 let svg;
 if(W.grammars.includes(s.shape))svg=W.ornament(base);
 else svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320" aria-hidden="true" focusable="false">'+H.compile({schema:"webz.weaver.chromosomes/v1",base,layers:[{op:s.shape,seed:s.seed,count:s.density,strength:85}]}).join("")+'</svg>';
 const pal=W.palettes[base.palette], map=Object.fromEntries(pal.map((v,i)=>[v,[s.bg,s.ink,s.accent,s.border][i]]));
 return svg.replace(/#[0-9a-f]{6}/gi,x=>map[x]||x);
}
function alternatives(s){
 check(s);return W.grammars.map((g,i)=>{
 const seed=(s.seed+Math.imul(2654435761,i+1))>>>0,base=W.genome(g,seed),p=W.palettes[base.palette];
 return check({...s,bg:p[0],ink:p[1],panel:p[0],accent:p[2],muted:p[1],border:p[3],font:base.typography,layout:base.layout,width:base.layout==="atlas"?1150:base.layout==="editorial"?1000:800,spacing:[32,20,16,28][i],radius:[24,4,0,14][i],shape:i===3?"phi-weather":g,seed,density:base.density});
 });
}
function inherit(current,donor,groups){check(current);check(donor);if(!Array.isArray(groups)||groups.some(k=>!own(traits,k)))throw Error("Unknown style trait.");const next={...current};for(const group of groups)for(const k of traits[group])next[k]=donor[k];return check(next)}
function css(input){
 const s=check(input),ink=legible(s.bg,s.ink),panelInk=legible(s.panel,s.ink),muted=legible(s.bg,s.muted),panelMuted=legible(s.panel,s.muted);
 const n=s.layout==="atlas"?3:s.layout==="editorial"?2:1;
 return `body{background:${s.bg};color:${ink}}header,main,footer{max-width:${s.width}px;padding:${s.spacing}px}main{display:grid;grid-template-columns:repeat(${n},minmax(0,1fr));gap:${s.spacing}px}h1,h2{font-family:${fonts[s.font]};overflow-wrap:anywhere}h1{font-size:clamp(36px,7vw,84px)}.hero,.space,.wide{grid-column:1/-1}.hero{display:flex;align-items:center;gap:${s.spacing}px;flex-wrap:wrap}.hero-copy{flex:1 1 240px;min-width:0}.ornament{flex:0 1 280px;width:100%;max-width:280px;margin:auto}.ornament svg{width:100%;height:auto;display:block}.tag,.note,footer{color:${muted}}.panel{margin:0;min-width:0;background:${s.panel};color:${panelInk};padding:${s.spacing}px;border-color:${s.border};border-radius:${s.radius}px}.panel .tag,.panel .note{color:${panelMuted}}.action{background:${s.accent};color:${legible(s.accent,s.ink)};border-radius:${s.radius}px}header,iframe{border-color:${s.border}}iframe{border-radius:${s.radius}px}a:focus-visible{outline:3px solid currentColor;outline-offset:4px}@media(max-width:720px){main{grid-template-columns:1fr}header,main,footer{padding:16px}.panel{padding:16px}.ornament{max-width:200px}}`;
}
const api={schema,colors,shapes,fonts,layouts,traits,check,fromTheme,warnings,ornament,alternatives,inherit,css,ratio};
if(typeof module!=="undefined")module.exports=api;else root.HumkinWardrobe=api;
})(globalThis);
