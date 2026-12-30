const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const S=require('./seeker-core.js'),C=require('../../fm/iphone/week-core.js'),M=require('../../fm/iphone/movement-core.js'),{compile,publicMatch}=require('./compile.cjs');
const os=require('node:os'),path=require('node:path'),{render}=require('./render.cjs');
const {catalog:demo,config:demoSeed,syntheticReceipts,syntheticPublicRows}=require('./examples.cjs');
const sha=i=>i.toString(16).padStart(64,'0');
function fixture(i,v){return {sha256:sha(i),title:'Fixture '+i,seconds:120,bytes:1,features:Object.fromEntries(S.keys.map((k,j)=>[k,v[j]])),activeSeconds:120,windows:24,public_ref:null,receiptHash:null,source:'synthetic'}}
function receipt(){
 const windows=Array.from({length:4},(_,i)=>({start:i*5,end:(i+1)*5,rms_db:-20+i,centroid_hz:500+i*10,flux:.3,silence_fraction:0,pitch_class_power:[1,...Array(11).fill(0)]}));
 return {schema:'humkin.deep-listener/v1',source:{sha256:sha(123),name:'Fixture.mp3',size:123},coverage:{decoded_samples:441000,sample_rate_hz:22050,decoded_seconds:20,continuous_from:0,continuous_to:20,gaps_in_decoded_stream:0,duration_disagreement:false,windows:4},windows}
}
test('whole-receipt extraction rejects incomplete, malformed and silent observations',()=>{
 const r=receipt(),x=S.extract(r);assert.equal(x.features.focus,1);assert.equal(x.seconds,20);
 for(const bad of [q=>q.coverage.gaps_in_decoded_stream=1,q=>q.windows[1].start=6,q=>q.coverage.duration_disagreement=true,q=>q.windows[0].rms_db=NaN,q=>q.windows.length=3,q=>q.windows.forEach(x=>x.silence_fraction=1)]){const t=receipt();bad(t);assert.throws(()=>S.extract(t))}
});
test('relative percentile ties, exact hash dedup and fixed scale despite eligibility filters',()=>{
 const rows=[fixture(1,[1,1,1,1,1,1]),fixture(2,[2,2,2,2,2,2]),fixture(3,[2,2,2,2,2,2]),fixture(4,[4,4,4,4,4,4])];rows[3].seconds=600;rows[3].activeSeconds=120;
 const data={schema:S.SCHEMA,recordings:rows},p=S.presets().slice(0,2);
 const ranks=S.calibrate(data);assert.equal(ranks.get(sha(2)).level,50);assert.equal(ranks.get(sha(2)).level,ranks.get(sha(3)).level);
 const a=S.scoreAll(data,p,{max:360}),b=S.scoreAll(data,p,{max:900});assert.deepEqual(a.rows.find(x=>x.sha256===sha(2)).percentiles,b.rows.find(x=>x.sha256===sha(2)).percentiles);
 assert.equal(S.mergeCatalog(data,[rows[0]]).added,0);assert.throws(()=>S.validateCatalog({...data,recordings:[...rows,rows[0]]}));
});
test('opposing ears favor a bridge; single profile and overlap differ',()=>{
 const data={schema:S.SCHEMA,recordings:[fixture(1,[1,1,1,1,1,1]),fixture(2,[2,2,2,2,2,2]),fixture(3,[3,3,3,3,3,3])]};
 const p=S.presets().slice(0,2);p[0].targets=Object.fromEntries(S.keys.map(k=>[k,0]));p[1].targets=Object.fromEntries(S.keys.map(k=>[k,100]));p.forEach(x=>x.weights=Object.fromEntries(S.keys.map(k=>[k,1])));
 const r=S.scoreAll(data,p);assert.equal(r.rows[0].sha256,sha(2));assert.equal(r.rows[0].overlap,50);assert.equal(S.scoreAll(data,p,{lens:0}).rows[0].sha256,sha(1));assert.equal(S.scoreAll(data,p,{lens:1}).rows[0].sha256,sha(3));assert.ok(r.rows.every(x=>x.pareto));
 // Independent reference score calculation against the same six normalized axes.
 for(const row of r.rows){for(let i=0;i<p.length;i++){const err=S.keys.reduce((n,k)=>n+Math.abs(row.percentiles[k]-p[i].targets[k])*p[i].weights[k],0),weight=S.keys.reduce((n,k)=>n+p[i].weights[k],0);assert.equal(row.fits[i].score,100-err/weight)}assert.equal(row.overlap,Math.min(...row.fits.map(x=>x.score)))}
});
test('no missing evidence guessed, no zero-weight profile, exemplary targets derive only from chosen tracks',()=>{
 const rows=[fixture(1,[1,1,1,1,null,1]),fixture(2,[2,2,2,2,2,2])],data={schema:S.SCHEMA,recordings:rows};
 const p=S.presets()[0];let r=S.scoreAll(data,[p]);assert.equal(r.held[0].reason,'missing weighted feature');p.weights.focus=0;r=S.scoreAll(data,[p]);assert.equal(r.rows.length,2);
 assert.throws(()=>S.validateProfile({...p,weights:Object.fromEntries(S.keys.map(k=>[k,0]))}));assert.throws(()=>S.fromExamples(p,[sha(8)],S.calibrate(data)));
 const ex=S.fromExamples(p,[sha(2)],S.calibrate(data));assert.equal(ex.targets.level,100);assert.equal(ex.examples.length,1);
});
test('synthetic complete receipt shapes reach native nested score; publication metadata matches exact identity only',()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'seeker-'));
 try{
  const dir=path.join(tmp,'receipts');fs.mkdirSync(dir);
  for(const [i,r] of syntheticReceipts().entries())fs.writeFileSync(path.join(dir,i+'.json'),JSON.stringify(r));
  const pub=path.join(tmp,'public.json');fs.writeFileSync(pub,JSON.stringify(syntheticPublicRows()));
  const {data,held}=compile(dir,pub);assert.equal(held.length,0);assert.equal(data.recordings.length,5);
  const p=S.presets().slice(0,3),report=S.scoreAll(data,p);assert.equal(report.rows.length,4);assert.equal(data.recordings.filter(x=>x.public_ref).length,3);
  const choices=S.scoreAll(data,p,{publicOnly:true}).rows;assert.equal(choices.length,3);assert.ok(choices.every(r=>r.public_ref));
  const score=S.nativeScore(choices,C),catalog=C.catalog(choices.map(x=>({id:x.public_ref.id,title:x.title,duration:x.public_ref.ms/1000,sha256:x.sha256})));
  assert.equal(C.inspect(score,catalog).missing.length,0);assert.deepEqual(M.flatten(M.fromScore(score)).items,score.items);
  assert.throws(()=>S.nativeScore([report.rows.find(x=>!x.public_ref)],C));
  for(const r of report.rows)for(let i=0;i<p.length;i++){const w=p[i].weights,t=p[i].targets;let e=0,d=0;for(const k of S.keys){e+=w[k]*Math.abs(t[k]-r.percentiles[k]);d+=w[k]}assert.ok(Math.abs(r.fits[i].score-(100-e/d))<1e-9)}
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
});
test('exact public source bridge refuses wrong digest, duration, staging location and ambiguous row',()=>{
 const r=receipt(),h=r.source.sha256,id='11111111-1111-4111-8111-111111111111',row={id,title:'Fixture',sha256:h,bytes:123,duration_seconds:20,enabled:true,published_at:'2026-12-01',kind:'song',storage_path:id+'/'+h+'.mp3',storage_provider:'r2',r2_object_key:'tracks/'+id+'/'+h+'.mp3'};
 assert.equal(publicMatch(r,[row]).public_ref.sha256,h);for(const x of [{...row,sha256:sha(1)},{...row,duration_seconds:19},{...row,storage_provider:'r2',r2_object_key:'stage/file.mp3'},row,row]){if(x===row)continue;assert.deepEqual(publicMatch(r,[x]),{})}assert.deepEqual(publicMatch(r,[row,row]),{});
});
test('standalone HTML application runs actual browser module using a DOM adapter: choose profiles, select three, export native public score',async()=>{
 class E{constructor(tag='div'){this.tagName=tag;this.children=[];this.value='';this.checked=false;this.disabled=false;this.open=false;this.style={};this.textContent='';}append(...xs){this.children.push(...xs)}prepend(...xs){this.children.unshift(...xs)}replaceChildren(...xs){this.children=xs}setAttribute(){}get options(){return this.children}click(){return this.onclick?.()}remove(){}}
 const template=fs.readFileSync('seeker-template.html','utf8'),ids=new Map([...template.matchAll(/id="([^"]+)"/g)].map(x=>[x[1],new E()]));
 ids.get('min').value='60';ids.get('max').value='360';ids.get('lens').value='overlap';
 const storage=new Map(),blobs=[],ctx={document:{getElementById:id=>ids.get(id),createElement:tag=>new E(tag),body:new E()},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},Blob,URL:{createObjectURL:b=>{blobs.push(b);return 'blob:test'},revokeObjectURL:()=>{}},setTimeout:()=>{},seedCatalog:demo,seedConfig:demoSeed,console};ctx.window=ctx;vm.createContext(ctx);
 for(const f of ['seeker-core.js','../../fm/iphone/week-core.js','seeker-app.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx);
 assert.equal(ids.get('hero-title').textContent,S.scoreAll(demo,demoSeed.profiles).rows[0].title);assert.match(ids.get('selected-count').textContent,/2 selected · 2 public/);assert.match(ids.get('stats').textContent,/5 full-track receipts · 4 eligible/);
 ids.get('top-three').click();assert.match(ids.get('selected-count').textContent,/3 selected · 3 public/);
 ids.get('export-score').click();assert.equal(blobs.length,1);const exportData=JSON.parse(await blobs[0].text());assert.equal(C.validate(exportData).items.length,3);
 ids.get('public-only').checked=true;ids.get('public-only').onchange();assert.match(ids.get('stats').textContent,/3 eligible/);
});

test('two examples remain explicit; agreement weights emphasize shared acoustic features',()=>{
 const ranks=S.calibrate(demo),ids=demoSeed.picks.map(x=>x.sha256),p=S.agreementProfile({...S.presets()[3],name:'Synthetic agreement'},ids,ranks);
 assert.equal(demoSeed.profiles.length,4);assert.deepEqual(demoSeed.profiles[3],p);assert.throws(()=>S.agreementProfile(p,[ids[0]],ranks));
 assert.equal(p.weights.motion,5);assert.ok(p.weights.level<p.weights.motion);
 const next=S.scoreAll(demo,[p]).rows.filter(x=>!ids.includes(x.sha256));assert.equal(next.length,2);
});
test('standalone render is explicit, with safe escaping and no implicit private seed',()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'seeker-html-'));
 try{
  const out=path.join(tmp,'demo.html');render(demo,out);let html=fs.readFileSync(out,'utf8');assert.ok(html.includes('const seedConfig=null;'));
  const hostile=structuredClone(demo);hostile.recordings[0].title='</script><script>alert(1)</script>';
  render(hostile,out,demoSeed);html=fs.readFileSync(out,'utf8');assert.ok(!html.includes('</script><script>alert(1)'));assert.ok(html.includes('Synthetic agreement'));
  assert.throws(()=>render(demo,out,{schema:S.PROFILE,profiles:demoSeed.profiles,picks:[{sha256:sha(999)}]}));
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
});
