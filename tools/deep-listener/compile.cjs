/* Compile native Listener reports and optional already-public owner metadata.
   No title guessing, no network, no audio returned. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),S=require('./seeker-core.js');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
function publicMatch(r,rows){
 const d=r.coverage.decoded_seconds,h=r.source.sha256;
 const found=rows.filter(x=>x.enabled===true&&x.published_at&&x.kind!=='bumper'&&x.sha256===h&&Number(x.bytes)===r.source.size&&Math.abs(Number(x.duration_seconds)-d)<.15&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(String(x.id))&&/^[a-f0-9-]{36}\/[a-f0-9]{64}\.mp3$/.test(String(x.storage_path))&&String(x.storage_path).endsWith('/'+h+'.mp3')&&(x.storage_provider!=='r2'||x.r2_object_key==='tracks/'+x.id+'/'+h+'.mp3'));
 return found.length===1?{title:found[0].title,public_ref:{id:'crate-'+found[0].id,sha256:h,ms:Math.round(+found[0].duration_seconds*1000)}}:{};
}
function compile(dir,publicPath=null){
 const rows=publicPath?read(publicPath):[],out=[],held=[],seen=new Set();
 for(const name of fs.readdirSync(dir).sort()){
  if(!name.endsWith('.json'))continue;
  const p=path.join(dir,name);try{
   if(fs.statSync(p).size>20000000)throw Error('Receipt size limit');
   const bytes=fs.readFileSync(p),r=JSON.parse(bytes);
   if(r.schema!=='humkin.deep-listener/v1')continue;
   if(seen.has(r.source.sha256))continue;
   const record=S.extract(r,{...publicMatch(r,rows),receiptHash:crypto.createHash('sha256').update(bytes).digest('hex')});seen.add(record.sha256);out.push(record)
  }catch(e){held.push({file:name,reason:e.message})}
 }
 return {data:S.validateCatalog({schema:S.SCHEMA,recordings:out}),held};
}
if(require.main===module){
 const [dir,out,pub]=process.argv.slice(2);if(!dir||!out)throw Error('node compile.cjs RECEIPT_DIRECTORY OUTPUT_JSON [PUBLIC_CATALOG_JSON]');
 const result=compile(dir,pub);fs.writeFileSync(out,JSON.stringify(result.data,null,2)+'\n');console.log(JSON.stringify({recordings:result.data.recordings.length,held:result.held},null,2));
}
module.exports={compile,publicMatch};
