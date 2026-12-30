/* HUMKIN Pocket Receiver · iOS 14 home-screen shell.
   The real radio.js drives the ONLY audio element. This file adds no independent
   rotation, tracking, audio player, account, or server state. */
(function(){
"use strict";
function el(id){return document.getElementById(id);}
var audio=el("air");
var radio=window.HUMKIN_RADIO;
var albumScreen=el("album-screen");
var albumList=el("album-list");
var radioTab=el("tab-radio");
var albumTab=el("tab-albums");
var oldTitle="",oldArtist="",history=[];
var root=new URL("../../",document.baseURI);
function picture(album,artwork){
  var name=String(album||"").toLowerCase();
  if(name==="everywhere;near you")return new URL("releases/everywhere-near-you/cover.jpg",root).href;
  if(name==="mutant pop")return new URL("cover.jpg",root).href;
  try{
    var url=new URL(artwork);
    if(url.protocol==="https:"&&url.username===""&&url.password==="")return url.href;
  }catch(e){}
  return new URL("cover.jpg",root).href;
}
function addText(parent,tag,content,cls){
  var node=document.createElement(tag);
  node.textContent=content;
  if(cls)node.className=cls;
  parent.appendChild(node);
  return node;
}
function showShelf(open){
  albumScreen.hidden=!open;
  albumTab.classList.toggle("active",open);
  radioTab.classList.toggle("active",!open);
  if(open){
    albumTab.setAttribute("aria-current","page");
    radioTab.removeAttribute("aria-current");
    albumScreen.scrollIntoView();
  }else{
    radioTab.setAttribute("aria-current","page");
    albumTab.removeAttribute("aria-current");
    window.scrollTo(0,0);
  }
}
var shelfQuery=new URLSearchParams(location.search);
var selectedAlbum=shelfQuery.get("album")||"",selectedTrack=shelfQuery.get("track")||"",libraryRequested=shelfQuery.has("library")||shelfQuery.has("redeem")||!!selectedAlbum||shelfQuery.has("release");
var latestCatalog=[], releases=[],releaseError="",releaseRequested=shelfQuery.get("release");
function loadReleases(){
 fetch("https://kbhqacsdvjsstzyplqij.supabase.co/rest/v1/humkin_public_releases?select=id,title,track_ids,published_at&order=published_at.desc&limit=100",{headers:{apikey:"sb_publishable_Bv9JuOctSQTmnE3O1dP8RA_MKRNSD-o"}}).then(function(r){if(!r.ok)throw Error("Release catalog unavailable");return r.json()}).then(function(rows){releases=rows;if(releaseRequested&&/^[0-9a-f-]{36}$/i.test(releaseRequested)&&!rows.some(function(r){return r.id===releaseRequested})){return fetch("https://kbhqacsdvjsstzyplqij.supabase.co/rest/v1/humkin_public_releases?select=id,title,track_ids,published_at&id=eq."+encodeURIComponent(releaseRequested),{headers:{apikey:"sb_publishable_Bv9JuOctSQTmnE3O1dP8RA_MKRNSD-o"}}).then(function(r){if(!r.ok)throw Error("Shared release unavailable");return r.json()}).then(function(extra){releases=extra.concat(rows);renderShelf()})}renderShelf()}).catch(function(e){releaseError=e.message;renderShelf()});
}
function renderReleases(search){
 if(releaseError)addText(albumList,"p",releaseError);
 var rows=releases.slice().sort(function(a,b){return Number(b.id===releaseRequested)-Number(a.id===releaseRequested)});
 if(releaseRequested&&!rows.some(function(r){return r.id===releaseRequested}))addText(albumList,"p","Shared release not loaded or unavailable.");
 rows.forEach(function(r){
 if(search&&r.title.toLowerCase().indexOf(search)<0)return;
 var row=document.createElement("article");row.className="share-album";
 addText(row,"h3",r.title);addText(row,"small","Published release · "+r.track_ids.length+" tracks");
 var play=function(i){if(!radio.playRelease(r.title,r.track_ids,i)){el("album-share-status").textContent="One or more recordings are unavailable. Release order has not been changed.";return}showShelf(false)};
 row.appendChild(shelfButton("Play release",function(){play(0)}));
 row.appendChild(shelfButton("Share release",function(){var u=new URL(location.pathname,location.origin);u.searchParams.set("release",r.id);if(navigator.share)navigator.share({title:r.title,url:u.href}).catch(function(){});else window.prompt("Copy release link",u.href)}));
 var ol=document.createElement("ol");r.track_ids.forEach(function(id,i){var t=latestCatalog.find(function(x){return x.id==="crate-"+id});var li=addText(ol,"li",t?t.title:"Unavailable recording");li.appendChild(shelfButton("Play",function(){play(i)}))});row.appendChild(ol);albumList.appendChild(row);
 });
}
loadReleases();
function shareRecording(album,id){
  var u=new URL(location.pathname,location.origin);
  u.searchParams.set("album",album);
  if(id)u.searchParams.set("track",id);
  var url=u.href;
  var feedback=el("album-share-status");
  function fallback(){
    if(navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(url).then(function(){feedback.textContent="Link copied."},function(){window.prompt("Copy this listening link:",url)});
    }else window.prompt("Copy this listening link:",url);
  }
  if(navigator.share){
    navigator.share({title:album+" · HUMKIN",url:url}).catch(function(e){if(e.name!=="AbortError")fallback()});
  }else fallback();
}
function shelfButton(label,handler){
  var b=document.createElement("button");b.type="button";b.textContent=label;b.addEventListener("click",handler);return b;
}
function playSelection(name,id){
  if(!window.HUMKIN_RADIO||!window.HUMKIN_RADIO.playAlbum(name,id)){
    el("album-share-status").textContent="This recording is not available right now.";return;
  }
  showShelf(false);el("current-title").scrollIntoView();
}
function renderShelf(){
  var grouping=Object.create(null),names=[],search=el("album-search").value.trim().toLowerCase();
  latestCatalog.forEach(function(song){
    var album=String(song.album||"HUMKIN RADIO").trim();
    if(!grouping[album]){grouping[album]=[];names.push(album)}
    grouping[album].push(song);
  });
  var first=["MUTANT POP","everywhere;near you"];
  names.sort(function(a,b){
    if(a===selectedAlbum)return -1;if(b===selectedAlbum)return 1;
    var ai=first.indexOf(a),bi=first.indexOf(b);
    if(ai>=0||bi>=0)return (ai<0?99:ai)-(bi<0?99:bi);
    return a.localeCompare(b);
  });
  albumList.textContent="";
  renderReleases(search);
  if(selectedAlbum&&!grouping[selectedAlbum]){
    addText(albumList,"p","That shared album is not in the available catalog. Explore the other records below.");
  }
  names.forEach(function(name){
    var songs=grouping[name];
    if(search&&name.toLowerCase().indexOf(search)<0&&!songs.some(function(s){return String(s.title+" "+s.artist).toLowerCase().indexOf(search)>=0}))return;
    var row=document.createElement("article");row.className="share-album";
    var tile=document.createElement("div");tile.className="album-tile";
    var img=document.createElement("img");img.src=picture(name,songs[0].artwork);img.alt="";img.width=67;img.height=67;img.loading="lazy";
    img.addEventListener("error",function(){var fallback=new URL("cover.jpg",root).href;if(img.src!==fallback)img.src=fallback});
    tile.appendChild(img);
    var info=addText(tile,"span","","info");addText(info,"b",name);addText(info,"small",songs.length+" "+(songs.length===1?"recording":"recordings"));
    row.appendChild(tile);
    var actions=addText(row,"div","","share-actions");
    actions.appendChild(shelfButton("Play album",function(){playSelection(name)}));
    actions.appendChild(shelfButton("Share album",function(){shareRecording(name)}));
    var details=document.createElement("details");addText(details,"summary","Track list");details.open=name===selectedAlbum;
    var tracks=document.createElement("ol");
    songs.forEach(function(song){
      var li=document.createElement("li");
      if(song.id===selectedTrack&&name===selectedAlbum)li.className="shared-track";
      addText(li,"span",song.title+" — "+song.artist);
      var a=addText(li,"div","","share-actions");a.appendChild(shelfButton("Play",function(){playSelection(name,song.id)}));a.appendChild(shelfButton("Share",function(){shareRecording(name,song.id)}));tracks.appendChild(li);
    });
    details.appendChild(tracks);row.appendChild(details);albumList.appendChild(row);
  });
  if(!albumList.children.length)addText(albumList,"p","No matching recordings.");
}
function buildShelf(){
  if(!radio||!radio.albumCatalog)return false;
  latestCatalog=radio.albumCatalog();
  if(!latestCatalog.length)return false;
  renderShelf();
  if(libraryRequested){libraryRequested=false;showShelf(true)}
  return true;
}
el("album-search").addEventListener("input",renderShelf);
function recordingChange(){
  var title=el("current-title").textContent.trim();
  var artist=el("current-artist").textContent.trim();
  if(title===oldTitle)return;
  if(oldTitle && oldTitle!=="FINDING A SONG…" && oldTitle!=="THE RADIO NEEDS A SIGNAL"){
    history.unshift({title:oldTitle,artist:oldArtist});
    history=history.slice(0,3);
    var ol=el("just-heard");ol.textContent="";
    history.forEach(function(item){addText(ol,"li",item.title);});
  }
  oldTitle=title;oldArtist=artist;
}
function wave(){
  el("waveform").classList.toggle("is-playing",!audio.paused && !audio.ended);
}
function homeScreenHelp(){
  var isApple=/iPad|iPhone|iPod/.test(navigator.userAgent);
  var standalone=navigator.standalone===true ||
    (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches);
  var dismissed=false;
  try{dismissed=sessionStorage.getItem("humkin-iphone-install-dismissed")==="yes";}catch(e){}
  if(isApple&&!standalone&&!dismissed)el("install-help").hidden=false;
}
el("dismiss-install").addEventListener("click",function(){
  el("install-help").hidden=true;
  try{sessionStorage.setItem("humkin-iphone-install-dismissed","yes");}catch(e){}
});
el("tab-albums").addEventListener("click",function(event){libraryRequested=false;try{showShelf(!albumScreen.hidden);event.preventDefault();}catch(e){/* Follow the real collection link if receiver UI fails. */}});
el("close-albums").addEventListener("click",function(){showShelf(false);});
el("tab-radio").addEventListener("click",function(){
  showShelf(false);
  if(window.HUMKIN_RADIO && window.HUMKIN_RADIO.state.mode==="album"){
    window.HUMKIN_RADIO.changeMode("clock");
  }
});
audio.addEventListener("play",wave);audio.addEventListener("playing",wave);
audio.addEventListener("pause",wave);audio.addEventListener("ended",wave);
var observer=new MutationObserver(recordingChange);
observer.observe(el("current-title"),{childList:true,characterData:true,subtree:true});
recordingChange();
homeScreenHelp();
if(libraryRequested){libraryRequested=false;showShelf(true);}
var tries=0,timer=setInterval(function(){
  tries++;
  if(buildShelf()||tries>=35)clearInterval(timer);
},700);
if("serviceWorker" in navigator){
  window.addEventListener("load",function(){
    navigator.serviceWorker.register("./sw.js",{scope:"./"}).catch(function(){});
  });
}
})();