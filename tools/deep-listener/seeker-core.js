/* HUMKIN Single Seeker — native Listener receipt -> explicit preference fit.
   This compares measurements, not a listener's actual enjoyment or hit probability.
   No network, model, or audio playback. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SINGLE_SEEKER=api})(typeof globalThis==='object'?globalThis:this,function(){
"use strict";
const SCHEMA='humkin.single-seeker/v1',PROFILE='humkin.taste-profiles/v1',HASH=/^[a-f0-9]{64}$/,ID=/^crate-[a-f0-9-]{36}$/;
const axes=[
 {id:'level',name:'Level',ends:['gentle','full'],unit:'dB RMS',desc:'Typical active-window amplitude; not perceived loudness.'},
 {id:'color',name:'Color',ends:['warm / dark','bright'],unit:'Hz',desc:'Spectral centroid of active windows.'},
 {id:'motion',name:'Motion',ends:['steady','busy'],unit:'flux',desc:'Median positive spectral change; not BPM or danceability.'},
 {id:'arc',name:'Dynamic arc',ends:['even','contrasting'],unit:'dB span',desc:'90th to 10th percentile of active-window RMS.'},
 {id:'focus',name:'Pitch focus',ends:['diffuse','concentrated'],unit:'fraction',desc:'Mean concentration of the strongest pitch class; not melody quality or key.'},
 {id:'opening',name:'Opening',ends:['slow build','immediate'],unit:'dB vs body',desc:'First 15 seconds relative to typical level; no hook or vocals inference.'}
];
const keys=axes.map(a=>a.id),check=(ok,msg)=>{if(!ok)throw Error(msg)},finite=x=>typeof x==='number'&&Number.isFinite(x),clamp=x=>Math.max(0,Math.min(100,x)),round=x=>Math.round(x*1000)/1000;
const validRef=(r,h,d)=>r===null||r&&ID.test(r.id)&&r.sha256===h&&Number.isSafeInteger(r.ms)&&r.ms>0&&r.ms<14400000&&Math.abs(r.ms/1000-d)<.15;
function weightedQuantile(xs,q){
 check(xs.length&&xs.every(x=>finite(x.v)&&finite(x.w)&&x.w>0),'No usable sample');
 const sorted=xs.slice().sort((a,b)=>a.v-b.v),total=sorted.reduce((a,b)=>a+b.w,0),cut=total*q;let sum=0;
 for(const x of sorted){sum+=x.w;if(sum>=cut)return x.v}return sorted[sorted.length-1].v;
}
function extract(r,meta={}){
 check(r&&r.schema==='humkin.deep-listener/v1'&&r.source&&HASH.test(r.source.sha256)&&Number.isSafeInteger(r.source.size)&&r.source.size>=0,'Not a Listener source receipt');
 const c=r.coverage,w=r.windows,d=c?.decoded_seconds;
 check(c&&finite(d)&&d>0&&d<=86400&&c.sample_rate_hz===22050&&Number.isSafeInteger(c.decoded_samples)&&Math.abs(c.decoded_samples/c.sample_rate_hz-d)<.001&&c.continuous_from===0&&Math.abs(c.continuous_to-d)<.001&&c.gaps_in_decoded_stream===0&&c.duration_disagreement===false&&Array.isArray(w)&&w.length===c.windows&&w.length<=17280,'Incomplete or inconsistent whole-recording coverage');
 let end=0;const rows=[];
 for(const a of w){
  check(a&&finite(a.start)&&finite(a.end)&&Math.abs(a.start-end)<.001&&a.end>a.start&&(a.end-a.start)<=5.001&&finite(a.rms_db)&&a.rms_db>=-121&&a.rms_db<=12&&finite(a.centroid_hz)&&a.centroid_hz>=0&&a.centroid_hz<=11025&&finite(a.flux)&&a.flux>=0&&a.flux<=2&&finite(a.silence_fraction)&&a.silence_fraction>=0&&a.silence_fraction<=1&&Array.isArray(a.pitch_class_power)&&a.pitch_class_power.length===12&&a.pitch_class_power.every(x=>finite(x)&&x>=0&&x<=1.001),'Malformed or noncontiguous Listener window');
  end=a.end;rows.push({...a,w:a.end-a.start})
 }
 check(Math.abs(end-d)<.001,'Incomplete end coverage');
 const active=rows.filter(a=>a.rms_db>-55&&a.silence_fraction<.95),activeSec=active.reduce((s,a)=>s+a.w,0);
 check(activeSec>=Math.min(10,d*.5),'Insufficient non-silent evidence');
 const quant=(f,q)=>weightedQuantile(active.map(a=>({v:f(a),w:a.w})),q);
 const mean=(xs,f)=>xs.reduce((s,a)=>s+f(a)*a.w,0)/xs.reduce((s,a)=>s+a.w,0);
 const typical=quant(a=>a.rms_db,.5),tone=active.filter(a=>a.pitch_class_power.reduce((s,x)=>s+x,0)>.5);
 const start=rows.filter(a=>a.start<15).map(a=>({...a,w:Math.min(a.end,15)-a.start}));
 const measured={level:round(typical),color:round(quant(a=>a.centroid_hz,.5)),motion:round(quant(a=>a.flux,.5)),arc:round(quant(a=>a.rms_db,.9)-quant(a=>a.rms_db,.1)),focus:tone.length?round(mean(tone,a=>Math.max(...a.pitch_class_power)/a.pitch_class_power.reduce((s,x)=>s+x,0))):null,opening:round(mean(start,a=>a.rms_db)-typical)};
 const title=String(meta.title||r.source.name||'Untitled').replace(/\.(mp3|wav|flac|m4a|ogg|opus|aac|aiff?)$/i,'').slice(0,240);
 const reference=meta.public_ref??null;check(validRef(reference,r.source.sha256,d),'Public reference does not match exact recording');
 return {sha256:r.source.sha256,title,seconds:round(d),bytes:r.source.size,features:measured,activeSeconds:round(activeSec),windows:w.length,public_ref:reference,receiptHash:meta.receiptHash||null,source:'whole Listener receipt'};
}
function validateCatalog(data){
 check(data&&data.schema===SCHEMA&&Array.isArray(data.recordings)&&data.recordings.length<=10000,'Invalid Seeker catalog');
 const ids=new Set();
 for(const r of data.recordings){
  check(r&&HASH.test(r.sha256)&&!ids.has(r.sha256)&&typeof r.title==='string'&&r.title.length>0&&r.title.length<=240&&finite(r.seconds)&&r.seconds>0&&r.seconds<=86400&&Number.isSafeInteger(r.bytes)&&r.bytes>=0&&Number.isInteger(r.windows)&&r.windows>0&&r.windows<=17280&&finite(r.activeSeconds)&&r.activeSeconds>0&&r.activeSeconds<=r.seconds+.001&&r.features&&Object.keys(r.features).length===keys.length&&keys.every(k=>r.features[k]===null||finite(r.features[k]))&&validRef(r.public_ref,r.sha256,r.seconds)&& (r.receiptHash===null||HASH.test(r.receiptHash)),'Invalid or duplicate Seeker recording');ids.add(r.sha256);
 }
 return data;
}
function calibrate(data){
 validateCatalog(data);
 const by=Object.fromEntries(keys.map(k=>[k,data.recordings.map(r=>r.features[k]).filter(finite).sort((a,b)=>a-b)]));
 const lookup={};for(const k of keys){const v=by[k],m=new Map();for(let a=0;a<v.length;){let b=a+1;while(b<v.length&&v[b]===v[a])b++;m.set(v[a],v.length===1||v[0]===v.at(-1)?50:100*(a+(b-a-1)/2)/(v.length-1));a=b}lookup[k]=m}
 const ranks=new Map();
 for(const r of data.recordings){
  const features={};
  for(const k of keys){const x=r.features[k];features[k]=finite(x)?lookup[k].get(x):null;
  }
  ranks.set(r.sha256,features);
 }return ranks;
}
function makeProfile(name,targets,weights){const p={name,targets:Object.fromEntries(keys.map((k,i)=>[k,targets[i]])),weights:Object.fromEntries(keys.map((k,i)=>[k,weights[i]])),examples:[],enabled:true};return validateProfile(p)}
const presets=()=>[
 makeProfile('Quiet & warm',[22,25,20,35,65,35],[4,3,3,1,1,1]),
 makeProfile('Motion & color',[78,78,82,45,50,75],[3,3,5,1,1,3]),
 makeProfile('Form & contrast',[48,49,50,83,72,25],[1,1,1,5,3,2]),
 makeProfile('Everyday balance',[50,50,50,50,50,50],[2,2,2,2,2,2])
];
function validateProfile(p){
 check(p&&typeof p.name==='string'&&p.name.trim()&&p.name.length<=80&&typeof p.enabled==='boolean'&&p.targets&&p.weights&&keys.every(k=>finite(p.targets[k])&&p.targets[k]>=0&&p.targets[k]<=100&&finite(p.weights[k])&&p.weights[k]>=0&&p.weights[k]<=5)&&keys.some(k=>p.weights[k]>0)&&Array.isArray(p.examples)&&p.examples.length<=30&&p.examples.every(x=>HASH.test(x)),'Invalid taste profile (choose at least one nonzero weight)');return p
}
function fit(v,p){
 validateProfile(p);let total=0,error=0;const distances={};
 for(const k of keys){const w=p.weights[k];if(!w)continue;if(!finite(v[k]))return null;distances[k]=w*Math.abs(v[k]-p.targets[k]);error+=distances[k];total+=w}
 if(!total)return null;const order=Object.keys(distances).sort((a,b)=>distances[b]-distances[a]);
 return {score:clamp(100-error/total),closest:order[order.length-1],largestGap:order[0]};
}
function scoreAll(data,profiles,options={}){
 validateCatalog(data);const p=profiles.filter(x=>x.enabled).map(validateProfile);check(p.length>=1&&p.length<=8,'Enable one to eight profiles');
 const low=options.min??60,high=options.max??360;
 check(finite(low)&&finite(high)&&low>=0&&high>=low&&high<=86400,'Invalid duration interval');
 const rank=calibrate(data),rows=[],held=[];
 for(const r of data.recordings){
  if(r.seconds<low||r.seconds>high){held.push({sha256:r.sha256,title:r.title,reason:'length'});continue}
  if(options.publicOnly&&!r.public_ref){held.push({sha256:r.sha256,title:r.title,reason:'not matched to public catalog'});continue}
  const v=rank.get(r.sha256),fits=p.map(x=>fit(v,x));if(fits.some(x=>x===null)){held.push({sha256:r.sha256,title:r.title,reason:'missing weighted feature'});continue}
  const scores=fits.map(x=>x.score),mean=scores.reduce((a,b)=>a+b,0)/scores.length,minimum=Math.min(...scores);
  rows.push({...r,percentiles:v,fits,overlap:minimum,mean,spread:Math.max(...scores)-minimum,pareto:false});
 }
 // Exact nondominance for the bounded interactive candidate pool.
 if(rows.length<=1500)for(const a of rows){a.pareto=!rows.some(b=>b!==a&&b.fits.every((x,i)=>x.score>=a.fits[i].score-1e-9)&&b.fits.some((x,i)=>x.score>a.fits[i].score+1e-9))}
 const lens=options.lens??'overlap',byOverlap=(a,b)=>b.overlap-a.overlap||b.mean-a.mean||a.sha256.localeCompare(b.sha256);
 const sorted=rows.slice().sort((a,b)=>lens==='mean'?b.mean-a.mean||byOverlap(a,b):Number.isInteger(lens)?(b.fits[lens]?.score||0)-(a.fits[lens]?.score||0)||byOverlap(a,b):byOverlap(a,b));
 return {profiles:p,rows:sorted,held,calibration:rank,paretoComputed:rows.length<=1500};
}
function fromExamples(p,ids,rank){
 validateProfile(p);const unique=[...new Set(ids)];check(unique.length&&unique.length<=30&&unique.every(id=>rank.has(id)),'Select measured example recordings');
 const targets={...p.targets};for(const k of keys){const values=unique.map(id=>rank.get(id)[k]).filter(finite);if(values.length)targets[k]=values.reduce((a,b)=>a+b,0)/values.length}
 return validateProfile({...p,targets,examples:unique});
}
// Explicitly suggested weights: value the traits that agree across chosen examples.
// A small within-pick spread is merely a possible shared trait, not causal proof.
function agreementProfile(p,ids,rank){
 const q=fromExamples(p,ids,rank),unique=q.examples;
 check(unique.length>=2,'Choose at least two examples for agreement weights');
 const weights={...q.weights};
 for(const k of keys){const values=unique.map(id=>rank.get(id)[k]).filter(finite);if(values.length!==unique.length){weights[k]=0;continue}
  const span=Math.max(...values)-Math.min(...values);weights[k]=Math.round(1+4*(1-span/100)**2);
 }
 return validateProfile({...q,weights});
}
function mergeCatalog(data,rows){
 validateCatalog(data);const map=new Map(data.recordings.map(x=>[x.sha256,x]));
 let added=0;for(const r of rows){if(map.has(r.sha256))continue;map.set(r.sha256,r);added++}
 return {data:validateCatalog({schema:SCHEMA,recordings:[...map.values()]}),added};
}
function nativeScore(rows,C,title='Single Seeker shortlist'){
 check(C&&rows.length&&rows.every(r=>r.public_ref&&validRef(r.public_ref,r.sha256,r.seconds)),'Select exact public catalog matches only');
 const items=rows.map(r=>({...r.public_ref})),targetMs=items.reduce((n,x)=>n+x.ms,0);
 return C.validate({...C.blank(),title:title.slice(0,160),targetMs:Math.max(1000,targetMs),mode:'fixed',items});
}
return {SCHEMA,PROFILE,axes,keys,extract,validateCatalog,calibrate,presets,validateProfile,fit,scoreAll,fromExamples,agreementProfile,mergeCatalog,nativeScore};
});
