/* Fictional numeric fixtures only; no real recordings, identities, media or receipts. */
const S=require('./seeker-core.js'),{publicMatch}=require('./compile.cjs');
const sha=i=>i.toString(16).padStart(64,'0');
function syntheticReceipts(){
 const vectors=[[-30,250,.2],[-19,650,.2],[-15,1100,.35],[-24,900,.15],[-21,700,.25]];
 return vectors.map(([base,cent,flux],i)=>{
  const n=i===4?100:24, seconds=n*5;
  return {schema:'humkin.deep-listener/v1',source:{sha256:sha(i+1),name:'Synthetic fixture '+(i+1)+'.wav',size:100+i},coverage:{decoded_samples:seconds*22050,sample_rate_hz:22050,decoded_seconds:seconds,continuous_from:0,continuous_to:seconds,gaps_in_decoded_stream:0,duration_disagreement:false,windows:n},windows:Array.from({length:n},(_,j)=>({start:j*5,end:(j+1)*5,rms_db:base+(j%4),centroid_hz:cent+j%3,flux,silence_fraction:0,pitch_class_power:[1,...Array(11).fill(0)]}))};
 });
}
function syntheticPublicRows(){return syntheticReceipts().slice(0,3).map((r,i)=>{
 const id='00000000-0000-4000-8000-'+(i+1).toString().padStart(12,'0'),h=r.source.sha256;
 return {id,title:'Synthetic fixture '+(i+1),sha256:h,bytes:r.source.size,duration_seconds:r.coverage.decoded_seconds,enabled:true,published_at:'2000-01-01',kind:'song',storage_path:id+'/'+h+'.mp3',storage_provider:'r2',r2_object_key:'tracks/'+id+'/'+h+'.mp3'};
});}
const rows=syntheticReceipts(),syntheticPublic=syntheticPublicRows();
const catalog={schema:S.SCHEMA,recordings:rows.map(r=>S.extract(r,publicMatch(r,syntheticPublic)))};
const picks=catalog.recordings.slice(0,2).map(r=>({sha256:r.sha256,title:r.title}));
const config={schema:S.PROFILE,profiles:[...S.presets().slice(0,3),S.agreementProfile({...S.presets()[3],name:'Synthetic agreement'},picks.map(r=>r.sha256),S.calibrate(catalog))],picks};
if(require.main===module){
 const [out]=process.argv.slice(2);if(!out)throw Error('node examples.cjs OUTPUT_HTML');
 // Public demo has NO synthetic publication matches; the native-score test uses a separate simulated catalog.
 const local={schema:S.SCHEMA,recordings:catalog.recordings.map(r=>({...r,public_ref:null}))};
 require('./render.cjs').render(local,out,config);
}
module.exports={catalog,config,syntheticReceipts,syntheticPublicRows};
