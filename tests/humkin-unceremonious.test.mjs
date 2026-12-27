import test from "node:test";
import assert from "node:assert/strict";
import {FractalSignalPattern,envelope,staticBuffer,createSignalWeather} from "../fmstudio/receiver/signal-weather.mjs";
import {loadCatalog,personalRotation} from "../fmstudio/receiver/catalog.mjs";
import {createReceiver} from "../fmstudio/receiver/engine.mjs";

test("native golden walk: fixed seed vectors, cue bounds and envelope",()=>{
  // Independent 64-bit reference computation from the pinned Java source.
  const p=new FractalSignalPattern(12345);
  assert.deepEqual(Array.from({length:4},()=>p.next()),[
    {delayMs:28043,durationMs:562,depth:.20062965154647827},
    {delayMs:11739,durationMs:322,depth:.08829012513160706},
    {delayMs:27391,durationMs:605,depth:.1857573688030243},
    {delayMs:23478,durationMs:370,depth:.13883723318576813}
  ]);
  for(let i=0;i<500;i++){
    const {delayMs,durationMs,depth}=p.next();
    assert.ok(delayMs>=9700&&delayMs<=34400);
    assert.ok(durationMs>=280&&durationMs<=640);
    assert.ok(depth>=.07999&&depth<=.22001);
  }
  assert.equal(envelope(0),0);assert.equal(envelope(.1),.5);
  assert.equal(envelope(.2),1);assert.equal(envelope(.38),1);
  assert.ok(Math.abs(envelope(.69)-.5)<1e-6);assert.equal(envelope(1),0);
});
test("independent noise has stereo samples, quiet bounded output, and native sample rate",()=>{
  const ctx={createBuffer(channels,frames,rate){
    assert.equal(channels,2);assert.equal(rate,22050);
    const data=Array.from({length:channels},()=>new Float32Array(frames));
    return {getChannelData:i=>data[i]};
  }};
  const b=staticBuffer(ctx);
  let peak=0;const l=b.getChannelData(0),r=b.getChannelData(1);
  for(let i=0;i<l.length;i++)peak=Math.max(peak,Math.abs(l[i]),Math.abs(r[i]));
  assert.ok(peak>0&&peak<.1);assert.notEqual(l[100],r[100]);
});
test("signal shutdown cancels pending dips and restores the user volume",()=>{
  let now=0,pending,serial=0;
  const audio={paused:false,volume:1};
  const w=createSignalWeather(audio,{Context:null,seed:12345,now:()=>now,
    schedule:(fn,delay)=>{pending={fn,delay,id:++serial};return serial},
    cancel:()=>{pending=null}});
  const advance=ms=>{now+=ms;const f=pending.fn;pending=null;f()};
  w.setVolume(.6);w.sync(true);
  assert.equal(pending.delay,28043);advance(28043);advance(150);
  assert.ok(audio.volume<.6);
  w.setVolume(.4);assert.ok(audio.volume<.4);
  w.sync(false);assert.equal(audio.volume,.4);assert.equal(pending,null);
  w.sync(true);w.setEnabled(false);assert.equal(pending,null);
  w.sync(true);assert.equal(pending,null);
});
test("catalog honors publication, static disable, R2 approval, identity and one-hour memory",async()=>{
  const origin=new URL("https://humkin.abundent.org/fm/");
  const hash="a".repeat(64), storagePath="12345678-1234-1234-1234-123456789abc/"+hash+".mp3";
  const staticTrack={id:"base",title:"Base",duration:120,src:"../audio/base.mp3"};
  const fixture={
    "rotation.json":{tracks:[staticTrack,{...staticTrack,id:"off"}]},
    "humkin_radio_tracks":[{id:"a",enabled:true,title:"Crate",storage_path:storagePath,duration_seconds:100,kind:"song"},
      {id:"off",enabled:false,title:"Off",storage_path:storagePath,duration_seconds:100}],
    "r2-tracks.json":{schema:"humkin.radio.r2/v1",tracks:[
      {id:"approved",approved:true,title:"R2",object_key:"approved.mp3",duration_seconds:120},
      {id:"unapproved",approved:false,title:"No",object_key:"no.mp3",duration_seconds:120}]},
    "humkin_radio_static_overrides":[{track_id:"off",enabled:false}],
    "humkin_radio_art_assets":[]
  };
  const data=await loadCatalog(async u=>{
    const key=Object.keys(fixture).find(k=>String(u).includes(k));
    return {ok:!!key,json:async()=>fixture[key]};
  },origin);
  assert.deepEqual(data.tracks.map(t=>t.id),["base","crate-a","r2-approved"]);
  const storage={value:"",getItem(){return this.value},setItem(k,v){this.value=v}};
  const q=personalRotation(data,{storage,seed:1,clock:()=>360000000});
  const first=q.next();q.heard(first);
  const next=q.next();assert.notEqual(next.id,first.id);q.heard(next);
  const q2=personalRotation(data,{storage,seed:1,clock:()=>360000000});
  assert.ok(![first.id,next.id].includes(q2.next().id));
  assert.equal(q2.next(new Set(data.tracks.map(t=>t.id))),null);
});
test("home recovery uses media progress in hidden tabs and advances on a real stall",()=>{
  const old={document:globalThis.document,fetch:globalThis.fetch,setInterval:globalThis.setInterval,clearInterval:globalThis.clearInterval,now:Date.now};
  let tick,now=0;const listeners=new Map();
  const audio={paused:true,currentTime:0,src:"",
    addEventListener(k,f){listeners.set(k,f)},canPlayType(){return "maybe"},load(){},
    removeAttribute(){this.src=""},pause(){this.paused=true},play(){this.paused=false;listeners.get("playing")();return Promise.resolve()}};
  globalThis.document={hidden:true,addEventListener(){}};
  globalThis.fetch=async()=>({ok:false});
  globalThis.setInterval=f=>{tick=f;return 1};globalThis.clearInterval=()=>{};Date.now=()=>now;
  const r=createReceiver(audio,()=>{},()=>({hls:"live",status:"status",longwave:"backup"}),{homeRecovery:true});
  try{
    r.tune("station-one");now=35000;audio.currentTime=35;tick();
    assert.equal(r.state.mode,"hls");
    listeners.get("waiting")();now=70000;tick();
    assert.equal(r.state.mode,"longwave");listeners.get("error")();
    assert.equal(r.state.mode,"unavailable");
  }finally{r.stop();Date.now=old.now;delete old.now;Object.assign(globalThis,old)}
});
