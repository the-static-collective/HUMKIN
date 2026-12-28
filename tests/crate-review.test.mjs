import assert from "node:assert/strict";
import {eligibleDraft,draftMatches,reviewKey,reviewedRows,preflight} from "../fm/load/crate-review.mjs";
import {readFileSync} from "node:fs";
const draft = (id, album="Fruit") => ({id,title:"Song "+id,artist:"HUMKIN",album,sha256:id,kind:"song",storage_provider:"r2_private",r2_upload_verified_at:"yes",published_at:null});
const a=draft("a"),b=draft("b","Other"),c={...draft("c"),kind:"bumper"},d={...draft("d"),r2_upload_verified_at:null},e={...draft("e"),published_at:"yes"};
assert.equal(eligibleDraft(a),true);
for(const row of [c,d,e,{...a,kind:"unknown"}])assert.equal(eligibleDraft(row),false);
assert.equal(draftMatches(a,"fruit"),true);
assert.equal(draftMatches(b,"fruit"),false);
assert.deepEqual(reviewedRows([a,b,c,d],new Map([[a.id,reviewKey(a)]])),[a]);
assert.deepEqual(reviewedRows([b,a],new Map([[a.id,reviewKey(a)],[b.id,reviewKey(b)]])),[a,b]);
for(const changed of [{...a,album:"New"},{...a,sha256:"tampered"},{...a,r2_upload_verified_at:null},{...a,published_at:"now"},{...a,kind:"bumper"}]){
 assert.equal(reviewedRows([changed,b],new Map([[a.id,reviewKey(a)]])),null);
}
assert.equal(reviewedRows([b],new Map([[a.id,reviewKey(a)]])),null);
const file={name:"demo.mp3",size:20};
const item={file,duration:60,title:"demo",artist:"HUMKIN",album:"Fruit",status:"READY",edited:{}};
assert.deepEqual(preflight([item,{...item,status:"STAGED"},{...item,status:"DUPLICATE"},{...item,status:"ERROR"},{...item,album:""},{...item,file:{...file,size:101}}],100),{ready:1,staged:1,duplicate:1,error:1,check:2});
const app=readFileSync("fm/load/loader.js","utf8");
assert(app.includes("const snapshot=new Map(reviewed)"));
assert(app.includes("reviewedRows(drafts.filter(row=>row.kind!==\"bumper\"),snapshot)"));
assert(app.includes("reviewed.delete(row.id)"));
assert(app.includes(".range(offset,offset+499)"));
console.log("Crate review: exact selection, changes held, private/bumper controls, preflight and pagination integration checks passed.");

// Execute the actual loader functions against isolated transport/DOM doubles.
import {runInNewContext} from "node:vm";
const readFunction=(name,next)=>app.slice(app.indexOf("async function "+name+"("),app.indexOf(next,app.indexOf("async function "+name+"(")));
const sources=Array.from({length:1203},(_,i)=>({...draft("p"+i),published_at:"yes"}));
const calls=[],context={
 db:{from(){return {select(){return this},order(){return this},range(first,last){calls.push([first,last]);return Promise.resolve({data:sources.slice(first,last+1)})}}}},
 known:[],drafts:[],drawDrafts(){},$(){return {}},fmtBytes:x=>x,fmtTime:x=>x,featureDesk:null,livingControl:null
};
await runInNewContext(readFunction("loadKnown","function drawDrafts(")+"\nloadKnown()",context);
assert.equal(context.known.length,1203);
assert.deepEqual(calls,[[0,499],[500,999],[1000,1499]]);
const messages=[],sent=[],confirms=[];
const review=new Map([[a.id,reviewKey(a)]]);
const state={busy:false,reviewed:review,drafts:[a,b,c,d],ensureSession:async()=>{},loadKnown:async()=>{},
 reviewedRows,setBusy(value){state.busy=value},feedback(msg){messages.push(msg)},confirm(msg){confirms.push(msg);return true},
 publishStorage:async(row)=>{sent.push(row.id);return "mock"},log(){}};
const publish=readFunction("publish","async function publishOne");
await runInNewContext(publish+"\npublish()",state);
assert.deepEqual(sent,["a"]);assert.equal(state.reviewed.size,0);assert.equal(state.busy,false);assert.equal(confirms.length,1);
state.reviewed.set(a.id,reviewKey(a));state.drafts=[{...a,album:"Changed"},b,c,d];
await runInNewContext(publish+"\npublish()",state);
assert.deepEqual(sent,["a"]);assert.equal(confirms.length,1);assert.equal(state.busy,false);
assert.match(messages.at(-1),/changed or are unavailable/);
console.log("Actual loader functions with isolated doubles: 1,203 rows fetched; selected-only publish; changed metadata aborts before confirmation.");
