import{validate,render,palettes,ornament,genome,sample}from './engine.mjs';
import{cues}from './humkin-cues.mjs';
export const ops=['native-field','phi-weather','rose-lattice','contour'];
const f=n=>n.toFixed(3);
const keys=(o,k)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join(',')===k;
export function check(g){if(!keys(g,'base,layers,schema')||g.schema!=='webz.weaver.chromosomes/v1'||!Array.isArray(g.layers)||g.layers.length<1||g.layers.length>4)throw Error('Invalid chromosome genome');
 const base=validate(g.base),layers=g.layers.map(l=>{if(!keys(l,'count,op,seed,strength')||!ops.includes(l.op)||!Number.isInteger(l.seed)||l.seed<0||l.seed>4294967295||!Number.isInteger(l.count)||l.count<8||l.count>64||!Number.isInteger(l.strength)||l.strength<1||l.strength>100)throw Error('Invalid layer');return {op:l.op,seed:l.seed,count:l.count,strength:l.strength};});return {schema:g.schema,base,layers};}
export function founder(seed=13){return check({schema:'webz.weaver.chromosomes/v1',base:genome('botanical',seed),layers:[{op:'native-field',seed,count:32,strength:75},{op:'phi-weather',seed,count:48,strength:85}]});}
export function cross(a,b,index,donorIndex){a=check(a);b=check(b);if(!Number.isInteger(index)||index<0||index>=a.layers.length||!Number.isInteger(donorIndex)||donorIndex<0||donorIndex>=b.layers.length)throw Error('Invalid crossing');a.layers[index]=b.layers[donorIndex];return check(a);}
export function compile(g){g=check(g);const p=palettes[g.base.palette];return g.layers.map(l=>{const c=p[2],d=p[3],opacity=l.strength/100;
 if(l.op==='native-field'){const svg=ornament({...g.base,seed:l.seed,density:l.count});const inner=svg.slice(svg.indexOf('/>')+2,svg.lastIndexOf('</svg>'));return '<g opacity="'+f(opacity)+'">'+inner+'</g>';}
 if(l.op==='phi-weather')return '<g opacity="'+f(opacity)+'">'+cues(l.seed,l.count).map((q,i)=>'<ellipse cx="'+f(20+280*q.x)+'" cy="'+f(20+280*q.y)+'" rx="'+f(3+30*q.escape)+'" ry="'+f(2+q.durationMs/75)+'" transform="rotate('+f(q.delayMs/100)+' '+f(20+280*q.x)+' '+f(20+280*q.y)+')" stroke="'+(i%2?c:d)+'" stroke-width="'+f(1+q.depth*8)+'" fill="none"/>').join('')+'</g>';
 if(l.op==='rose-lattice')return '<g opacity="'+f(opacity)+'">'+Array.from({length:l.count},(_,i)=>{const t=2*Math.PI*i/l.count,r=75+50*Math.cos((3+l.seed%5)*t);return '<circle cx="'+f(160+r*Math.cos(t))+'" cy="'+f(160+r*Math.sin(t))+'" r="'+f(8+12*Math.sin(t)**2)+'" fill="none" stroke="'+(i%2?c:d)+'"/>';}).join('')+'</g>';
 return '<g opacity="'+f(opacity)+'">'+Array.from({length:l.count},(_,i)=>'<ellipse cx="160" cy="160" rx="'+f(8+140*i/l.count)+'" ry="'+f(6+100*i/l.count)+'" transform="rotate('+f((l.seed%180)+i*1.618)+' 160 160)" stroke="'+(i%2?c:d)+'" fill="none"/>').join('')+'</g>';
 });}
export function edition(g,content){g=check(g);const p=palettes[g.base.palette],s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320" aria-hidden="true" focusable="false"><rect width="320" height="320" fill="'+p[0]+'"/>'+compile(g).join('')+'</svg>';return render(g.base,content).replace(/<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"[\s\S]*?<\/svg>/,()=>s);}
export function packet(g,content){g=check(g);edition(g,content);return {schema:'webz.weaver.edition/v1',genome:g,content:JSON.parse(JSON.stringify(content))};}
export function restore(p){if(!keys(p,'content,genome,schema')||p.schema!=='webz.weaver.edition/v1')throw Error('Invalid edition packet');return edition(p.genome,p.content);}
export {sample};
