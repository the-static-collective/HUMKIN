import assert from 'node:assert/strict';
import {addToRadio,classifyExisting} from '../fm/load/quick-add.mjs';
import {readFileSync} from 'node:fs';
const hash="a".repeat(64), mp3={size:123};
const record={sha256:hash,bytes:mp3.size,title:"Demo",artist:"HUMKIN",album:"Demo",duration_seconds:60,kind:"song"};
const row={id:"track-1",sha256:hash,bytes:123,kind:"song",storage_provider:"r2_private",published_at:null,r2_upload_verified_at:null};
function fixture({existing=null,alreadyStaged=false,brokenVerify=false,failPublish=false,wrongId=false}={}){
 let current=existing,calls=[],putCalls=0;
 const lookup=async h=>{assert.equal(h,hash);return current};
 const request=async (action,fields)=>{
   calls.push(action);
   if(action==="prepare"){
     assert.deepEqual(fields,record);
     current=existing||{...row};
     if(alreadyStaged){current={...row,r2_upload_verified_at:"yes"};return {already_staged:true,track_id:row.id}}
     return {track_id:row.id,put_url:"mock"};
   }
   assert.equal(fields.track_id,row.id);
   if(action==="finalize"){current={...row,r2_upload_verified_at:"yes"};return{staged:true,track_id:row.id,verified_sha256:brokenVerify?"wrong":hash}}
   if(action==="publish"){if(failPublish)throw Error("network");return{published:true,track_id:wrongId?"other":row.id,object_key:"tracks/"+row.id+"/"+hash+".mp3"}}
   throw Error("unexpected action");
 };
 const put=async (file,url)=>{assert.equal(file,mp3);assert.equal(url,"mock");putCalls++};
 return {calls,get putCalls(){return putCalls},run:()=>addToRadio({hash,mp3,record,lookup,request,put})}
}
let f=fixture();assert.deepEqual(await f.run(),{status:"published",id:row.id});assert.deepEqual(f.calls,["prepare","finalize","publish"]);assert.equal(f.putCalls,1);
f=fixture({alreadyStaged:true});assert.equal((await f.run()).status,"published");assert.deepEqual(f.calls,["prepare","publish"]);assert.equal(f.putCalls,0);
f=fixture({existing:{...row,published_at:"yes",enabled:true,storage_provider:"r2"}});assert.equal((await f.run()).status,"already");assert.deepEqual(f.calls,[]);
f=fixture({brokenVerify:true});await assert.rejects(f.run(),/verification/);assert.deepEqual(f.calls,["prepare","finalize"]);
f=fixture({failPublish:true});await assert.rejects(f.run(),/network/);
f=fixture({wrongId:true});await assert.rejects(f.run(),/confirmation/);
for(const [changed,reason] of [[{...row,kind:"bumper"},/bumper/],[{...row,published_at:"yes",enabled:false},/held/],[{...row,storage_provider:"supabase"},/legacy/],[{...row,bytes:2},/identity/]]){f=fixture({existing:changed});await assert.rejects(f.run(),reason);assert.deepEqual(f.calls,[])}
assert.equal(classifyExisting(null,hash,123),"missing");
const app=readFileSync("fm/load/loader.js","utf8"),page=readFileSync("fm/load/index.html","utf8");
const quick=app.slice(app.indexOf("async function quickAdd("),app.indexOf("// Each item can be retried"));
assert(quick.includes("addToRadio("));assert(!quick.includes("confirm("));assert(!quick.includes("publishStorage("));assert(quick.includes("Math.min(3,tasks.length)"));
assert(page.includes('id="quick-add"'));assert(page.includes("uploads and publishes your selected songs"));assert(page.includes("body:not(.advanced) .advanced-only"));
console.log("Quick Add: first-click verified publication, exact retry, already-present skip, invalid/held/legacy refusal, failed verification and publication controls.");

// Run the actual page handler with isolated doubles. No live credentials or audio.
import {runInNewContext} from "node:vm";
const src=app.slice(app.indexOf("async function quickAdd("),app.indexOf("// Each item can be retried"));
const make=(name,h,extra={})=>({file:{name,hash:h,size:123},title:name,artist:"HUMKIN",album:"One",kind:"song",duration:60,status:"READY",...extra});
const one=make("first.mp3","b".repeat(64)),two=make("duplicate.mp3",one.file.hash),three=make("third.mp3","c".repeat(64)),unrelated=make("private.wav","d".repeat(64),{status:"ON RADIO"});
const items=[one,two,three,unrelated],calls=[],feedbacks=[],progress={value:0};
const ctx={selected:items,activeUser:{id:"owner"},directReady:true,busy:false,stopRequested:false,scanPromise:Promise.resolve(),MAX_FILE:1000,
 setBusy(v){ctx.busy=v},$(){return progress},feedback(msg){feedbacks.push(msg)},drawQueue(){},ensureSession:async()=>{},refreshDirectStatus:async()=>{},
 isWav:()=>false,isM4a:()=>false,digest:async f=>f.hash,assertTowerSource:async()=>{},db:{},r2Direct(){throw Error("must use stub")},
 lookupExactHash:async()=>null,putPrivateMp3(){},addToRadio:async ({hash,record})=>{calls.push([hash,record.title]);return {status:"published"}},loadKnown:async()=>{},log(){}};
await runInNewContext(src+"\nquickAdd()",ctx);
assert.equal(calls.length,2);assert.equal(calls.filter(([h])=>h===one.file.hash).length,1);
assert.equal(calls.some(([h])=>h===unrelated.file.hash),false);
assert.equal(items.filter(x=>x.status==="ON RADIO").length,3);assert.equal(items.filter(x=>x.status==="ALREADY ON RADIO").length,1);assert.equal(progress.value,100);
assert.match(feedbacks.at(-1),/2 added to HUMKIN · 1 already on radio · 0 need retry/);assert.equal(ctx.busy,false);
console.log("Actual page handler: same selected hash coalesces, completed items remain untouched, two exact songs published without second confirmation.");
