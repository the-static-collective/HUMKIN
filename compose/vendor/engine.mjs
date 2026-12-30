// WEAVER 001: bounded deterministic design compiler. No network or authority.
export const grammars=["botanical","editorial","geometric","orbital"];
export const palettes={"earth":["#f1ead9","#233e35","#a7502b","#b6be91"],"ink":["#f8f4eb","#202d38","#a33138","#c7d1d5"],"night":["#142333","#f6ead3","#f4c278","#607d8b"]};
export const sample={"title":"Make Earth Great Again","eyebrow":"MEGA / FIELD NOTES","intro":"Make more good things possible.","description":"A proposed network for regenerative land stewardship, practical invention and independent cooperation.","sections":[{"id":"ground","title":"Ground","body":"Observe the field. Make one useful intervention. Return to learn."},{"id":"neighbors","title":"Neighbors","body":"Find what is already happening. Offer one useful handoff."},{"id":"treasury","title":"Treasury","body":"Keep gifts, loans, services and funds distinct."},{"id":"workshop","title":"Workshop","body":"Recover, make, test and teach practical capabilities."},{"id":"covenant","title":"Covenant","body":"Keep participation voluntary and authority particular."}]};
function escapeText(s){return s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}

export function validate(g){
 if(!g||Object.keys(g).sort().join(",")!=="density,geometry,layout,palette,schema,seed,typography"||g.schema!=="webz.weaver/v1"||!Number.isInteger(g.seed)||g.seed<0||g.seed>4294967295||!grammars.includes(g.geometry)||!Object.hasOwn(palettes,g.palette)||!["editorial","atlas","folio"].includes(g.layout)||!["serif","sans","mono"].includes(g.typography)||!Number.isInteger(g.density)||g.density<8||g.density>64)throw Error("Invalid design genome");
 return {schema:g.schema,seed:g.seed,geometry:g.geometry,palette:g.palette,layout:g.layout,typography:g.typography,density:g.density};
}

function checkContent(c){
 const str=(s,n)=>typeof s==="string"&&s.trim().length>0&&s.length<=n;
 if(!c||Object.keys(c).sort().join(",")!=="description,eyebrow,intro,sections,title"||!str(c.title,100)||!str(c.eyebrow,80)||!str(c.intro,150)||!str(c.description,500)||!Array.isArray(c.sections)||!c.sections.length||c.sections.length>12)throw Error("Invalid content");
 let ids=new Set();for(const s of c.sections){if(!s||Object.keys(s).sort().join(",")!=="body,id,title"||typeof s.id!=="string"||!/^[a-z][a-z0-9-]{0,30}$/.test(s.id)||ids.has(s.id)||!str(s.title,80)||!str(s.body,700))throw Error("Invalid section");ids.add(s.id);}return c;
}

export function genome(geometry,seed){let i=grammars.indexOf(geometry);return validate({schema:"webz.weaver/v1",seed,geometry,palette:["earth","ink","earth","night"][i],layout:["atlas","editorial","folio","atlas"][i],typography:["serif","sans","mono","serif"][i],density:32});}

export function inherit(a,b,traits){a=validate(a);b=validate(b);if(!Array.isArray(traits)||new Set(traits).size!==traits.length||traits.some(t=>!["seed","geometry","palette","layout","typography","density"].includes(t)))throw Error("Invalid traits");for(const t of traits)a[t]=b[t];return validate(a);}

function random(seed){let x=seed>>>0;return ()=>{x=(Math.imul(1664525,x)+1013904223)>>>0;return x/4294967296;};}

export function ornament(input){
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

export function render(input,content){
 const g=validate(input),c=checkContent(content),p=palettes[g.palette],e=escapeText,fonts={serif:"Georgia,serif",sans:"system-ui,sans-serif",mono:"ui-monospace,monospace"};
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(c.title)}</title><style>
*{box-sizing:border-box}html{scroll-behavior:auto}body{margin:0;background:${p[0]};color:${p[1]};font:1rem/1.65 system-ui,sans-serif}a{color:inherit;text-underline-offset:.25em}a:focus-visible{outline:3px solid currentColor;outline-offset:4px}header,main,footer{max-width:76rem;margin:auto;padding:clamp(1rem,4vw,3rem)}nav{display:flex;flex-wrap:wrap;gap:1rem;border-bottom:1px solid currentColor;padding-bottom:1rem}header small,footer{letter-spacing:.12em;font-size:.85rem}.hero{display:grid;grid-template-columns:1.2fr 1fr;align-items:center;gap:clamp(1rem,4vw,4rem);padding-block:2rem}h1,h2{font-family:${fonts[g.typography]};line-height:1.1;overflow-wrap:anywhere}h1{font-size:clamp(2.5rem,7vw,6rem);margin:.3em 0}h2{font-size:clamp(1.4rem,3vw,2.3rem);margin:.2em 0}svg{display:block;width:100%;max-width:32rem;height:auto}.intro{font-size:clamp(1.25rem,2vw,1.8rem)}.sections{display:grid;grid-template-columns:${g.layout==="editorial"?"repeat(2,minmax(0,1fr))":g.layout==="atlas"?"repeat(3,minmax(0,1fr))":"minmax(0,1fr)"};gap:1.5rem}section{min-width:0;border-top:2px solid ${p[2]};padding:1rem 0;overflow-wrap:anywhere}section p{max-width:65ch}section span{font: .85rem ui-monospace,monospace}footer{border-top:1px solid currentColor} @media(max-width:720px){.hero,.sections{grid-template-columns:1fr}}@media print{nav{display:none}section{break-inside:avoid}body{background:white;color:black}}
</style><body><header><small>${e(c.eyebrow)}</small><nav aria-label="Sections">${c.sections.map(s=>`<a href="#${s.id}">${e(s.title)}</a>`).join("")}</nav></header><main><div class="hero"><div><h1>${e(c.title)}</h1><p class="intro">${e(c.intro)}</p><p>${e(c.description)}</p></div>${ornament(g)}</div><div class="sections">${c.sections.map((s,i)=>`<section id="${s.id}"><span>${String(i+1).padStart(2,"0")}</span><h2>${e(s.title)}</h2><p>${e(s.body)}</p></section>`).join("")}</div></main><footer>WEAVER / ${g.geometry} / ${g.seed} · Proposed edition</footer></body></html>`;
}
