(function(){
"use strict";
const W=window.HumkinComicWorld,$=id=>document.getElementById(id);
if(!W)return;
let state=null,view=null,reading=null,signature="",shown=new URL(location.href).searchParams.get("face")==="comic";
const root=$("comic-world"),toggle=$("comic-toggle");
function text(id,value){$(id).textContent=value;}
function apply(){
 document.body.classList.toggle("comic-face",shown);root.hidden=!shown;toggle.setAttribute("aria-pressed",String(shown));toggle.textContent=shown?"Classic Orchard":"Comic Orchard";
 signature="";if(shown&&state)paint(state);
}
toggle.onclick=()=>{shown=!shown;const url=new URL(location.href);if(shown)url.searchParams.set("face","comic");else url.searchParams.delete("face");history.replaceState(null,"",url);apply()};
if(window.HumkinComicArt)$("comic-cover").src=window.HumkinComicArt;
function paint(s){
 state=s;if(!shown)return;
 const p=W.project(s,reading);view=p;
 const key=JSON.stringify([p.chosen,p.total,reading,p.level,p.objects,p.placed,p.audits,Math.ceil(p.next/60),p.map]);if(key===signature)return;signature=key;
 text("comic-issue",p.total?"ISSUE "+String(p.chosen).padStart(3,"0")+" / "+p.total:"PROLOGUE · THE FIRST SIGNAL");
 text("comic-page-title",p.chapter?p.chapter.district:"The station is asleep.");
 text("comic-story",p.chapter?p.chapter.fiction:"CARP-9 finds a radio sitting on an empty road. It would like to hear one song. No hurry.");
 text("comic-evidence",p.chapter?"This issue corresponds to "+Math.floor(p.chapter.seconds/60)+" minutes in your device’s native listening total. The story is fiction.":"Your first page opens at four minutes of measured listening.");
 text("comic-next",Math.ceil(p.next/60)+" min to the next issue · no streaks, no deadline");
 $("comic-prev").disabled=!p.total||p.chosen<=1;$("comic-next-page").disabled=!p.total||p.chosen>=p.total;
 $("comic-latest").disabled=reading===null;
 const map=$("comic-map");map.replaceChildren();
 for(const d of p.map){const a=document.createElement("article");a.className=d.status==="LIT"?"lit":"";const title=document.createElement("strong");title.textContent=d.icon+" "+d.title;const line=document.createElement("small");line.textContent=d.status+" · "+d.line;a.append(title,line);map.append(a)}
 const next=$("comic-offer");next.textContent=p.offer.label+" ↗";next.href=p.offer.target==="signal"?"../signal/":"#"+p.offer.target;
}
$("comic-prev").onclick=()=>{if(view&&view.chosen>1){reading=view.chosen-1;paint(state)}};
$("comic-next-page").onclick=()=>{if(view&&view.chosen<view.total){reading=view.chosen+1;paint(state)}};
$("comic-latest").onclick=()=>{reading=null;if(state)paint(state)};
const audio=$("orchard-audio");
 function tune(){text("comic-listen",audio.paused?"▶ Listen to the Orchard":"Ⅱ Pause the Orchard");text("comic-now-playing",$("on-dial-heading").textContent);}
 $("comic-listen").onclick=()=>$("toggle-radio").click();
 for(const ev of ["play","pause","ended","loadedmetadata"])audio.addEventListener(ev,tune);
 new MutationObserver(tune).observe($("on-dial-heading"),{childList:true,subtree:true,characterData:true});
 window.HumkinComicFace={paint};apply();tune();
})();
