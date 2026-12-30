const WeaverEngine=(()=>{

// WEAVER 001: bounded deterministic design compiler. No network or authority.
const grammars=["botanical","editorial","geometric","orbital"];
const palettes={"earth":["#f1ead9","#233e35","#a7502b","#b6be91"],"ink":["#f8f4eb","#202d38","#a33138","#c7d1d5"],"night":["#142333","#f6ead3","#f4c278","#607d8b"]};
const sample={"title":"Make Earth Great Again","eyebrow":"MEGA / FIELD NOTES","intro":"Make more good things possible.","description":"A proposed network for regenerative land stewardship, practical invention and independent cooperation.","sections":[{"id":"ground","title":"Ground","body":"Observe the field. Make one useful intervention. Return to learn."},{"id":"neighbors","title":"Neighbors","body":"Find what is already happening. Offer one useful handoff."},{"id":"treasury","title":"Treasury","body":"Keep gifts, loans, services and funds distinct."},{"id":"workshop","title":"Workshop","body":"Recover, make, test and teach practical capabilities."},{"id":"covenant","title":"Covenant","body":"Keep participation voluntary and authority particular."}]};
function escapeText(s){return s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}

function validate(g){
 if(!g||Object.keys(g).sort().join(",")!=="density,geometry,layout,palette,schema,seed,typography"||g.schema!=="webz.weaver/v1"||!Number.isInteger(g.seed)||g.seed<0||g.seed>4294967295||!grammars.includes(g.geometry)||!Object.hasOwn(palettes,g.palette)||!["editorial","atlas","folio"].includes(g.layout)||!["serif","sans","mono"].includes(g.typography)||!Number.isInteger(g.density)||g.density<8||g.density>64)throw Error("Invalid design genome");
 return {schema:g.schema,seed:g.seed,geometry:g.geometry,palette:g.palette,layout:g.layout,typography:g.typography,density:g.density};
}

function checkContent(c){
 const str=(s,n)=>typeof s==="string"&&s.trim().length>0&&s.length<=n;
 if(!c||Object.keys(c).sort().join(",")!=="description,eyebrow,intro,sections,title"||!str(c.title,100)||!str(c.eyebrow,80)||!str(c.intro,150)||!str(c.description,500)||!Array.isArray(c.sections)||!c.sections.length||c.sections.length>12)throw Error("Invalid content");
 let ids=new Set();for(const s of c.sections){if(!s||Object.keys(s).sort().join(",")!=="body,id,title"||typeof s.id!=="string"||!/^[a-z][a-z0-9-]{0,30}$/.test(s.id)||ids.has(s.id)||!str(s.title,80)||!str(s.body,700))throw Error("Invalid section");ids.add(s.id);}return c;
}

function genome(geometry,seed){let i=grammars.indexOf(geometry);return validate({schema:"webz.weaver/v1",seed,geometry,palette:["earth","ink","earth","night"][i],layout:["atlas","editorial","folio","atlas"][i],typography:["serif","sans","mono","serif"][i],density:32});}

function inherit(a,b,traits){a=validate(a);b=validate(b);if(!Array.isArray(traits)||new Set(traits).size!==traits.length||traits.some(t=>!["seed","geometry","palette","layout","typography","density"].includes(t)))throw Error("Invalid traits");for(const t of traits)a[t]=b[t];return validate(a);}

function random(seed){let x=seed>>>0;return ()=>{x=(Math.imul(1664525,x)+1013904223)>>>0;return x/4294967296;};}

function ornament(input){
 const g=validate(input),r=random(g.seed),p=palettes[g.palette],parts=[],f=n=>n.toFixed(3);
 for(let i=0;i<g.density;i++){
  const angle=i*137.507764+360*r(), rad=16+Math.sqrt(i)*15, color=p[2+i%2], op=f(.26+r()*.48);
  if(g.geometry==="botanical"){const a=angle*Math.PI/180,x=160+Math.cos(a)*rad,y=160+Math.sin(a)*rad;parts.push(`<path transform="translate(${f(x)} ${f(y)}) rotate(${f(angle+90)})" d="M0 0Q-18 -18 0 -47Q18 -18 0 0Z" fill="${color}" opacity="${op}"/>`);}
  if(g.geometry==="editorial"){const x=12+Math.floor(r()*260),y=12+Math.floor(r()*280);parts.push(`<path d="M${x} ${y}h${12+Math.floor(r()*48)}v${2+i%8}h-${12+Math.floor(r()*48)}" fill="none" stroke="${color}" stroke-width="${1+i%3}" opacity="${op}"/>`);}
  if(g.geometry==="geometric"){const x=20+(i%8)*40,y=20+Math.floor(i/8)*40;parts.push(`<g transform="translate(${x} ${y}) rotate(${90*Math.floor(r()*4)})"><path d="M-19 -19H19V19Z" fill="${color}" opacity="${op}"/><circle r="13" fill="none" stroke="${p[1]}" opacity=".55"/></g>`);}
  if(g.geometry==="orbital"){parts.push(`<ellipse cx="160" cy="160" rx="${18+i*2}" ry="${9+i*1.6}" transform="rotate(${f(angle)} 160 160)" stroke="${color}" stroke-width="1" opacity="${op}" fill="none"/>`);}
 }
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320" aria-hidden="true" focusable="false"><rect width="320" height="320" fill="${p[0]}"/>${parts.join("")}<circle cx="160" cy="160" r="5" fill="${p[1]}"/></svg>`;
}

function render(input,content){
 const g=validate(input),c=checkContent(content),p=palettes[g.palette],e=escapeText,fonts={serif:"Georgia,serif",sans:"system-ui,sans-serif",mono:"ui-monospace,monospace"};
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(c.title)}</title><style>
*{box-sizing:border-box}html{scroll-behavior:auto}body{margin:0;background:${p[0]};color:${p[1]};font:1rem/1.65 system-ui,sans-serif}a{color:inherit;text-underline-offset:.25em}a:focus-visible{outline:3px solid currentColor;outline-offset:4px}header,main,footer{max-width:76rem;margin:auto;padding:clamp(1rem,4vw,3rem)}nav{display:flex;flex-wrap:wrap;gap:1rem;border-bottom:1px solid currentColor;padding-bottom:1rem}header small,footer{letter-spacing:.12em;font-size:.85rem}.hero{display:grid;grid-template-columns:1.2fr 1fr;align-items:center;gap:clamp(1rem,4vw,4rem);padding-block:2rem}h1,h2{font-family:${fonts[g.typography]};line-height:1.1;overflow-wrap:anywhere}h1{font-size:clamp(2.5rem,7vw,6rem);margin:.3em 0}h2{font-size:clamp(1.4rem,3vw,2.3rem);margin:.2em 0}svg{display:block;width:100%;max-width:32rem;height:auto}.intro{font-size:clamp(1.25rem,2vw,1.8rem)}.sections{display:grid;grid-template-columns:${g.layout==="editorial"?"repeat(2,minmax(0,1fr))":g.layout==="atlas"?"repeat(3,minmax(0,1fr))":"minmax(0,1fr)"};gap:1.5rem}section{min-width:0;border-top:2px solid ${p[2]};padding:1rem 0;overflow-wrap:anywhere}section p{max-width:65ch}section span{font: .85rem ui-monospace,monospace}footer{border-top:1px solid currentColor} @media(max-width:720px){.hero,.sections{grid-template-columns:1fr}}@media print{nav{display:none}section{break-inside:avoid}body{background:white;color:black}}
</style><body><header><small>${e(c.eyebrow)}</small><nav aria-label="Sections">${c.sections.map(s=>`<a href="#${s.id}">${e(s.title)}</a>`).join("")}</nav></header><main><div class="hero"><div><h1>${e(c.title)}</h1><p class="intro">${e(c.intro)}</p><p>${e(c.description)}</p></div>${ornament(g)}</div><div class="sections">${c.sections.map((s,i)=>`<section id="${s.id}"><span>${String(i+1).padStart(2,"0")}</span><h2>${e(s.title)}</h2><p>${e(s.body)}</p></section>`).join("")}</div></main><footer>WEAVER / ${g.geometry} / ${g.seed} · Proposed edition</footer></body></html>`;
}

return {grammars,palettes,validate,genome,inherit,ornament,render,sample};})();
const WeaverCues=(()=>{

// Mathematical port of HUMKIN FractalSignalPattern, exact source in donor-lock.json.
// Visual use is new; Java/JS numerical parity is not yet independently tested.
const STEP=2/(1+Math.sqrt(5)), BEAT=60000/92;
const u=x=>BigInt.asUintN(64,x), fract=x=>x-Math.floor(x);
function escape(cx,cy){let x=0,y=0;for(let i=0;i<48;i++){const nx=x*x-y*y+cx;y=2*x*y+cy;x=nx;const m=x*x+y*y;if(m>4)return Math.min(1,Math.max(0,(i+1-Math.log(Math.log(Math.sqrt(m)))/Math.log(2))/48));}return 1;}
function cues(seed,count){
 if(!Number.isInteger(seed)||seed<0||seed>4294967295||!Number.isInteger(count)||count<1||count>500)throw Error('Invalid cue bounds');
 let b=BigInt(seed);b=u((b^(b>>30n))*0xbf58476d1ce4e5b9n);b=u((b^(b>>27n))*0x94d049bb133111ebn);b^=b>>31n;
 const px=Number(b>>11n)/2**53;b^=0x9e3779b97f4a7c15n;b=u((b^(b>>30n))*0xbf58476d1ce4e5b9n);b^=b>>27n;const py=Number(b>>11n)/2**53;
 return Array.from({length:count},(_,i)=>{const s=i+1,x=fract(px+s*STEP),y=fract(py+s*STEP*STEP),e=escape(-1.9+2.6*x,-1.2+2.4*y),d=fract(.58*x+.25*y+.17*e+.09*Math.sin(s*STEP*Math.PI));return {x,y,escape:e,delayMs:Math.round(Math.round((10000+24000*d)/BEAT)*BEAT),durationMs:Math.round(280+360*(.5*e+.5*x)),depth:Math.fround(.08+.14*(.55*e+.45*y))};});
}
function envelope(p){if(p<=0||p>=1)return 0;const ease=x=>Math.fround(x*x*(3-2*x));return p<.20?ease(p/.20):p<.38?1:Math.fround(1-ease((p-.38)/.62));}

return {cues,envelope};})();
const WeaverChromosomes=(()=>{
const {validate,render,palettes,ornament,genome,sample}=WeaverEngine;const {cues}=WeaverCues;
const ops=['native-field','phi-weather','rose-lattice','contour'];
const f=n=>n.toFixed(3);
const keys=(o,k)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join(',')===k;
function check(g){if(!keys(g,'base,layers,schema')||g.schema!=='webz.weaver.chromosomes/v1'||!Array.isArray(g.layers)||g.layers.length<1||g.layers.length>4)throw Error('Invalid chromosome genome');
 const base=validate(g.base),layers=g.layers.map(l=>{if(!keys(l,'count,op,seed,strength')||!ops.includes(l.op)||!Number.isInteger(l.seed)||l.seed<0||l.seed>4294967295||!Number.isInteger(l.count)||l.count<8||l.count>64||!Number.isInteger(l.strength)||l.strength<1||l.strength>100)throw Error('Invalid layer');return {op:l.op,seed:l.seed,count:l.count,strength:l.strength};});return {schema:g.schema,base,layers};}
function founder(seed=13){return check({schema:'webz.weaver.chromosomes/v1',base:genome('botanical',seed),layers:[{op:'native-field',seed,count:32,strength:75},{op:'phi-weather',seed,count:48,strength:85}]});}
function cross(a,b,index,donorIndex){a=check(a);b=check(b);if(!Number.isInteger(index)||index<0||index>=a.layers.length||!Number.isInteger(donorIndex)||donorIndex<0||donorIndex>=b.layers.length)throw Error('Invalid crossing');a.layers[index]=b.layers[donorIndex];return check(a);}
function compile(g){g=check(g);const p=palettes[g.base.palette];return g.layers.map(l=>{const c=p[2],d=p[3],opacity=l.strength/100;
 if(l.op==='native-field'){const svg=ornament({...g.base,seed:l.seed,density:l.count});const inner=svg.slice(svg.indexOf('/>')+2,svg.lastIndexOf('</svg>'));return '<g opacity="'+f(opacity)+'">'+inner+'</g>';}
 if(l.op==='phi-weather')return '<g opacity="'+f(opacity)+'">'+cues(l.seed,l.count).map((q,i)=>'<ellipse cx="'+f(20+280*q.x)+'" cy="'+f(20+280*q.y)+'" rx="'+f(3+30*q.escape)+'" ry="'+f(2+q.durationMs/75)+'" transform="rotate('+f(q.delayMs/100)+' '+f(20+280*q.x)+' '+f(20+280*q.y)+')" stroke="'+(i%2?c:d)+'" stroke-width="'+f(1+q.depth*8)+'" fill="none"/>').join('')+'</g>';
 if(l.op==='rose-lattice')return '<g opacity="'+f(opacity)+'">'+Array.from({length:l.count},(_,i)=>{const t=2*Math.PI*i/l.count,r=75+50*Math.cos((3+l.seed%5)*t);return '<circle cx="'+f(160+r*Math.cos(t))+'" cy="'+f(160+r*Math.sin(t))+'" r="'+f(8+12*Math.sin(t)**2)+'" fill="none" stroke="'+(i%2?c:d)+'"/>';}).join('')+'</g>';
 return '<g opacity="'+f(opacity)+'">'+Array.from({length:l.count},(_,i)=>'<ellipse cx="160" cy="160" rx="'+f(8+140*i/l.count)+'" ry="'+f(6+100*i/l.count)+'" transform="rotate('+f((l.seed%180)+i*1.618)+' 160 160)" stroke="'+(i%2?c:d)+'" fill="none"/>').join('')+'</g>';
 });}
function edition(g,content){g=check(g);const p=palettes[g.base.palette],s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320" aria-hidden="true" focusable="false"><rect width="320" height="320" fill="'+p[0]+'"/>'+compile(g).join('')+'</svg>';return render(g.base,content).replace(/<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"[\s\S]*?<\/svg>/,()=>s);}
function packet(g,content){g=check(g);edition(g,content);return {schema:'webz.weaver.edition/v1',genome:g,content:JSON.parse(JSON.stringify(content))};}
function restore(p){if(!keys(p,'content,genome,schema')||p.schema!=='webz.weaver.edition/v1')throw Error('Invalid edition packet');return edition(p.genome,p.content);}

return {check,compile,founder,cross,edition,packet,restore};})();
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
