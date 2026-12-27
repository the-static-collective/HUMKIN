import {createReceiver} from "./fmstudio/receiver/engine.mjs";
import {STREAM_BASE, safeArt, streamForStation} from "./fmstudio/receiver/core.mjs";
import {loadCatalog,personalRotation} from "./fmstudio/receiver/catalog.mjs";
import {createSignalWeather} from "./fmstudio/receiver/signal-weather.mjs";

const el=id=>document.getElementById(id);
const directory=el("directory"),dialog=document.querySelector("dialog");
if(dialog.showModal){
  const home=directory.parentNode,close=directory.querySelector("[data-close]");
  document.querySelectorAll("[data-open]").forEach(link=>link.onclick=event=>{
    event.preventDefault();dialog.append(directory);close.hidden=false;dialog.showModal();dialog.scrollTop=0;
  });
  close.onclick=()=>dialog.close();
  dialog.onclose=()=>{close.hidden=true;home.append(directory)};
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
}
const audio=new Audio();
audio.preload="none";
const weather=createSignalWeather(audio);
const buttons=[...document.querySelectorAll("[data-tune]")];
const names={one:"HUMKIN Radio",road:"Road Shuffle"};
const base=new URL("./fm/",document.baseURI);
let catalog,rotation,mode,layer,run=0,wanted=false,song,localTimer,readyTimer,heard=false;
let bad=new Set(),lastTime=0,lastProgress=0,stalled=false,localLoading=false,needsGesture=false;
const storage=()=>{try{return window.localStorage}catch{return undefined}};
function catalogReady(){
  if(!catalog)catalog=loadCatalog(fetch,base).then(data=>{
    if(!data.tracks.length)catalog=null;
    return data;
  });
  return catalog;
}
function clearLocal(){clearInterval(localTimer);clearTimeout(readyTimer);localTimer=readyTimer=null;}
const cloud=STREAM_BASE+"/autopilot/station-one/";
const receiver=createReceiver(audio,updateRadio,id=>id==="cloud"
  ?{hls:cloud+"live.m3u8",status:cloud+"status",longwave:STREAM_BASE+"/live.mp3"}
  :{...streamForStation(id),longwave:null},{homeRecovery:true});
function paint(status,track){
  el("player").hidden=!mode;
  for(const b of buttons){
    const id=b.dataset.tune,active=id===mode&&wanted;
    b.setAttribute("aria-pressed",String(active));
    b.querySelector("use").setAttribute("href",active?"#pause":id==="road"?"#shuffle":"#play");
    const label=b.querySelector("span");
    if(label)label.textContent=active?"Pause":id==="road"?"Road Shuffle":"Listen";
    b.setAttribute("aria-label",active?"Pause "+names[id]:"Play "+names[id]);
  }
  if(!mode)return;
  el("toggle").setAttribute("aria-label",wanted?"Pause":"Play");
  el("toggle").querySelector("use").setAttribute("href",wanted?"#pause":"#play");
  el("next").hidden=mode!=="road";
  el("return").hidden=mode==="one"&&layer==="live";
  el("state").textContent=status||"";
  const title=track?.title||names[mode],artist=track?.artist||"";
  el("song").textContent=[title,artist&&artist!=="HUMKIN"?artist:""].filter(Boolean).join(" · ");
  el("song").title=el("song").textContent;
  const cover="./postcards/"+(mode==="road"?"thyme":"rainy-song")+".webp";
  const art=track?.artwork?safeArt(track.artwork,document.baseURI):cover;
  el("art").onerror=()=>{el("art").onerror=null;el("art").src=cover};
  if(el("art").getAttribute("src")!==art)el("art").src=art;
  if("mediaSession" in navigator&&window.MediaMetadata){
    navigator.mediaSession.metadata=new MediaMetadata({title,artist:artist||"HUMKIN",album:names[mode],
      artwork:[{src:new URL(art,document.baseURI).href}]});
    navigator.mediaSession.playbackState=wanted&&!audio.paused?"playing":"paused";
  }
}
function failed(message="Tap play"){
  needsGesture=message==="Tap play";wanted=false;clearLocal();weather.stop();
  if(layer!=="local")receiver.pause();else audio.pause();
  paint(message,song||receiver.state.track);
}
function updateRadio(state){
  if(!mode||layer==="local"||state.mode==="idle"||!wanted)return;
  if(state.mode==="unavailable"){
    weather.stop();
    if(layer==="live"){layer="cloud";receiver.tune("cloud");}
    else {layer="local";receiver.stop();void playLocal(++run);}
    return;
  }
  if(state.status.startsWith("Tap Play"))return failed();
  weather.sync(mode==="one"&&state.playing);
  const status=state.playing?(state.mode==="longwave"?"Radio · backup":layer==="cloud"?"Radio · shared program":"On air"):
    state.status.startsWith("Buffer")?"Buffering…":"Tuning…";
  // Only playback-aligned HLS cues are authoritative. A wall-clock schedule
  // may be ahead of buffered audio, so do not substitute its title.
  paint(status,state.track);
}
async function playLocal(n){
  clearLocal();weather.stop();heard=false;stalled=true;localLoading=true;
  const data=await catalogReady();
  if(n!==run||!wanted||layer!=="local")return;
  if(!rotation)rotation=personalRotation(data,{storage:storage()});
  song=rotation.next(bad);localLoading=false;
  if(!song){rotation=null;catalog=null;return failed("No playable tracks · Retry");}
  audio.src=song.src;lastProgress=Date.now();lastTime=0;
  paint("Loading…",song);
  watchLocal(n);
  try{await audio.play();}
  catch(e){if(n===run&&wanted){if(e?.name==="NotAllowedError")failed();else if(e?.name!=="AbortError")localError();}}
}
function watchLocal(n){
  localTimer=setInterval(()=>{
    if(n!==run||!wanted)return;
    if(!audio.paused&&audio.currentTime!==lastTime){
      lastTime=audio.currentTime;lastProgress=Date.now();stalled=false;
    }
    if(Date.now()-lastProgress>30000&&(!document.hidden||stalled))localError();
  },5000);
}
function localError(){
  if(layer!=="local"||!wanted||!song||localLoading)return;
  bad.add(song.id);void playLocal(++run);
}
audio.addEventListener("playing",()=>{
  if(!wanted){audio.pause();return;}
  if(layer!=="local")return;
  lastProgress=Date.now();stalled=false;
  if(!heard&&song){rotation.heard(song);heard=true;}
  weather.sync(mode==="one");
  paint(mode==="road"?"Road Shuffle":"Radio · local rotation",song);
});
audio.addEventListener("waiting",()=>{weather.stop();if(layer==="local"&&wanted){stalled=true;paint("Buffering…",song);}});
audio.addEventListener("pause",()=>weather.stop());
audio.addEventListener("ended",()=>{if(layer==="local"&&wanted)void playLocal(++run);});
audio.addEventListener("error",()=>{if(layer==="local"&&audio.error)localError();});
function stop(){
  ++run;wanted=false;clearLocal();weather.stop();
  mode=layer=song=null;localLoading=false;needsGesture=false;receiver.stop();paint();
  if("mediaSession" in navigator){navigator.mediaSession.metadata=null;navigator.mediaSession.playbackState="none";}
}
function start(id){
  stop();mode=id;wanted=true;bad=new Set();weather.unlock();paint("Tuning…");
  if(id==="road"){layer="local";void playLocal(run);return;}
  layer="live";
  void catalogReady();
  const n=run;
  let tuned=false;
  const tune=()=>{if(n===run&&wanted&&!tuned){tuned=true;clearTimeout(readyTimer);receiver.tune("station-one");}};
  // Don't wait indefinitely for a missing CDN. Native HLS needs no library.
  if(!window.Hls&&!audio.canPlayType("application/vnd.apple.mpegurl")&&document.readyState!=="complete"){
    window.addEventListener("load",tune,{once:true});readyTimer=setTimeout(tune,4000);
  }else tune();
}
function toggle(){
  if(!mode)return;
  if(wanted){
    ++run;wanted=false;clearLocal();weather.stop();
    if(layer==="local")audio.pause();else receiver.pause();
    paint("Paused",song||receiver.state.track);
  }else if(needsGesture&&layer!=="local"){
    needsGesture=false;wanted=true;weather.unlock();receiver.resume();
  }else if((mode==="road"||needsGesture)&&layer==="local"&&song&&!audio.error){
    needsGesture=false;
    wanted=true;weather.unlock();const n=++run;lastProgress=Date.now();watchLocal(n);
    audio.play().catch(()=>{if(n===run)failed()});
  }else start(mode);
}
buttons.forEach(b=>b.onclick=()=>b.dataset.tune===mode?toggle():start(b.dataset.tune));
el("toggle").onclick=toggle;
el("stop").onclick=stop;
el("next").onclick=()=>{if(mode==="road"){wanted=true;bad=new Set();void playLocal(++run);}};
el("return").onclick=()=>start("one");
el("volume").oninput=e=>weather.setVolume(Number(e.target.value));
el("static").onchange=e=>{weather.setEnabled(e.target.checked);weather.sync(wanted&&mode==="one"&&!audio.paused&&audio.readyState>=2);};
if("mediaSession" in navigator){
  for(const [action,handler] of Object.entries({play:()=>{if(!wanted)toggle()},pause:()=>{if(wanted)toggle()},stop})){
    try{navigator.mediaSession.setActionHandler(action,handler)}catch{}
  }
}
// Non-playing exploration uses a separate browsing context; existing audio
// destinations stay ordinary same-tab links so explicit record playback is clean.
window.addEventListener("pagehide",stop);
paint();
