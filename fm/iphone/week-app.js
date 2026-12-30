/* iTwonCarp week composer: local score, same receiver, explicit play. */
(function(){
"use strict";
const C=window.HUMKIN_WEEK, radio=window.HUMKIN_RADIO, $=id=>document.getElementById("week-"+id), root=$("desk");
if(!C||!radio||!root)return;
const KEY="humkin.week-composer.v1", PAGE=40;
let score=C.blank(), catalog=new Map(), cp=0, sp=0, signature="", updateMovement=null;
const fmt=ms=>{const s=Math.round(ms/1000);return Math.floor(s/3600)+"h "+Math.floor(s%3600/60)+"m "+s%60+"s"};
const node=(tag,t)=>{const n=document.createElement(tag);if(t!==undefined)n.textContent=t;return n};
const button=(label,fn,disabled=false)=>{const b=node("button",label);b.type="button";b.disabled=disabled;b.onclick=()=>guard(fn);return b};
function msg(t){$("status").textContent=t}
function guard(fn){try{fn()}catch(e){msg(e.message)}}
function sync(){const next={...score,title:$("title").value.trim(),targetMs:Math.round(Number($("hours").value)*3600000),seed:Number($("seed").value),query:$("query").value,repeat:$("repeat").checked,mode:$("mode").value};score=C.validate(next)}
function fields(){ $("title").value=score.title;$("hours").value=score.targetMs/3600000;$("seed").value=score.seed;$("query").value=score.query;$("repeat").checked=score.repeat;$("mode").value=score.mode; }
function refresh(){const next=C.catalog(radio.compositionCatalog());const sig=JSON.stringify([...next.values()]);if(sig!==signature){signature=sig;catalog=next;draw();if(updateMovement)updateMovement()}}
function draw(){
 const stats=C.inspect(score,catalog), pool=[...catalog.values()].filter(t=>C.match(t,$("query").value)), available=pool.reduce((n,t)=>n+t.ms,0);
 $("summary").textContent=score.items.length+" positions · "+stats.unique+" distinct identities · "+fmt(stats.ms)+" arranged · "+fmt(stats.uniqueMs)+" unique · "+fmt(stats.shortfall)+" short · "+fmt(stats.overshoot)+" over · "+stats.missing.length+" missing/changed";
 $("inventory").textContent=pool.length+" matching of "+catalog.size+" loaded public recordings · "+fmt(available)+" nominal duration (not deduplicated). Catalog may be partial.";
 $("play").disabled=!score.items.length||!!stats.missing.length;
 cp=Math.min(cp,Math.max(0,Math.ceil(pool.length/PAGE)-1));sp=Math.min(sp,Math.max(0,Math.ceil(score.items.length/PAGE)-1));
 const list=$("catalog"), items=$("items");list.replaceChildren();items.replaceChildren();
 for(const t of pool.slice(cp*PAGE,(cp+1)*PAGE)){const li=node("li",t.title+" · "+t.album+" · "+fmt(t.ms)+" ");li.append(button("Add",()=>{sync();if(score.items.length>=C.MAX)throw Error("Score full");score={...score,mode:"fixed",items:[...score.items,C.ref(t)]};fields();draw()}));list.append(li)}
 let at=score.items.slice(0,sp*PAGE).reduce((n,t)=>n+t.ms,0);
 for(let i=sp*PAGE;i<Math.min(score.items.length,(sp+1)*PAGE);i++){const r=score.items[i],t=catalog.get(r.id),li=node("li",fmt(at)+" · "+(t?t.title:r.id)+" · "+fmt(r.ms)+" ");at+=r.ms;li.append(button("↑",()=>{sync();score=C.move(score,i,-1);fields();draw()},i===0),button("↓",()=>{sync();score=C.move(score,i,1);fields();draw()},i===score.items.length-1),button("Remove",()=>{sync();score={...score,mode:"fixed",items:score.items.filter((_,j)=>j!==i)};fields();draw()}),button("Play here",()=>play(i),!!stats.missing.length));items.append(li)}
 $("cat-page").textContent=(cp+1)+" / "+Math.max(1,Math.ceil(pool.length/PAGE));$("score-page").textContent=(sp+1)+" / "+Math.max(1,Math.ceil(score.items.length/PAGE));
}
function play(i){sync();const stats=C.inspect(score,catalog);if(stats.missing.length)throw Error("Missing or changed recording: review before playing");if(!radio.playComposition(score.title,score.items.map(t=>t.id),i))throw Error("Receiver could not resolve score");document.getElementById("close-albums").click();msg("Started exact score at position "+(i+1));}
$("query").oninput=()=>{cp=0;draw()};
$("generate").onclick=()=>guard(()=>{sync();score=C.compile(score,catalog);sp=0;draw();msg("Compiled locally. No broadcast changed.")});
$("save").onclick=()=>guard(()=>{sync();localStorage.setItem(KEY,JSON.stringify(score));draw();msg("Saved to this browser.")});
$("fork").onclick=()=>guard(()=>{sync();score=C.fork(score);fields();draw();msg("Variation opened. Save or export it separately; parent file is unchanged.")});
$("export").onclick=()=>guard(()=>{sync();const u=URL.createObjectURL(new Blob([JSON.stringify(score,null,2)],{type:"application/json"})),a=node("a");a.href=u;a.download="humkin-composition.json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);msg("Reference-only score exported.")});
$("import").onchange=async()=>{try{const f=$("import").files[0];if(!f)return;if(f.size>4000000)throw Error("Score file too large");const next=C.validate(JSON.parse(await f.text()));score=next;fields();sp=0;draw();msg("Imported without changing playback.")}catch(e){msg(e.message)}finally{$("import").value=""}};
$("play").onclick=()=>guard(()=>play(0));
$("clear").onclick=()=>guard(()=>{sync();score={...score,items:[]};sp=0;draw()});
$("cat-prev").onclick=()=>{cp=Math.max(0,cp-1);draw()};$("cat-next").onclick=()=>{cp++;draw()};$("score-prev").onclick=()=>{sp=Math.max(0,sp-1);draw()};$("score-next").onclick=()=>{sp++;draw()};
try{const old=localStorage.getItem(KEY);if(old)score=C.validate(JSON.parse(old))}catch(e){msg("Saved score unreadable; starting fresh.")}
window.HUMKIN_WEEK_ADD_PRINT=(id,hash)=>{refresh();const t=catalog.get(id);if(!t||!hash||t.sha256!==hash)return false;sync();if(score.items.length>=C.MAX)throw Error("Score full");score=C.validate({...score,mode:"fixed",items:[...score.items,C.ref(t)]});fields();root.open=true;draw();msg("Collected recording added to score.");return true};
fields();draw();if(window.mountHumkinMovements)updateMovement=window.mountHumkinMovements({read:()=>{sync();return score},write:s=>{score=C.validate(s);fields();sp=0;draw()},catalog:()=>catalog});root.addEventListener("toggle",()=>{if(root.open)guard(refresh)});setInterval(()=>{if(root.open)guard(refresh)},2500);
})();
