/* Comic projection of the original Orchard model. Never writes economy or awards anything. */
(function(root){
"use strict";
const M=typeof module!=="undefined"?require("./model.js"):root.HumkinOrchard;
const districts=[
 ["The Signal Tower","📡","A dead frequency flickers. CARP-9 insists the moon has opinions.","Listen to the actual music."],
 ["The Tape Archive","📼","A new shelf grows out of the wall. Nobody remembers putting it there.","Collect and place something from your cabinet."],
 ["The Listening Orchard","🌱","The roots have started humming in an unfamiliar meter.","Let the garden grow while you enjoy the music."],
 ["The Little Engine","⚙","Somewhere underneath the radio, a very small machine stretches.","Try the existing local catalog check when it opens."],
 ["The Other Side of the Dial","✳","An empty station appears on the far edge of the map.","Make a little Signal or explore a new program."]
];
const notes=["A gold filament travels from one light to another.","The paper sky folds into a new shape.","A tiny door opens under the dial.","The wind carries a possibility to the next page.","CARP-9 puts the glimmer away for later."];
const bounded=x=>Number.isSafeInteger(Math.floor(x))&&x>=0?Math.floor(x):0;
function count(s){const seconds=bounded(s.listenSeconds);return seconds<240?0:1+Math.floor((seconds-240)/720)}
function chapter(s,n){if(!Number.isSafeInteger(n)||n<1||n>count(s))return null;const d=districts[(n-1)%districts.length];return {number:n,district:d[0],icon:d[1],fiction:d[2]+" "+notes[(n*3)%notes.length],seconds:240+(n-1)*720};}
function project(s,page){
 const total=count(s),level=M.level(s.xp),placed=Object.keys(s.placements).length,objects=s.inventory.length,audits=s.receipts.length;
 const chosen=Math.max(1,Math.min(Math.max(1,total),Number.isSafeInteger(page)?page:Math.max(1,total)));
 const next=total===0?240:240+total*720;
 const map=districts.map((d,i)=>({title:d[0],icon:d[1],line:d[3],status:i===4?(level>=3?"OPEN":"WAITING"):([s.listenSeconds>0,objects>0,placed>0,audits>0][i]?"LIT":"WAITING")}));
 const offer=!objects?{label:"Find a curious object",target:"collection"}:!placed?{label:"Place something in your room",target:"collection"}:level>=4&&!audits?{label:"Try the Little Engine",target:"collection"}:level>=3?{label:"Make a little Signal",target:"signal"}:{label:"Keep listening if you feel like it",target:"orchard-audio"};
 return {total,chosen,chapter:chapter(s,chosen),seconds:bounded(s.listenSeconds),next:next-bounded(s.listenSeconds),map,level,objects,placed,audits,offer};
}
const api={count,chapter,project};if(typeof module!=="undefined")module.exports=api;else root.HumkinComicWorld=api;
})(globalThis);
