/* Pure public print resolver. Exact identities and locations, no private state. */
import {validateRegistry,resolvePacket,safePublicUrl} from './linkbank-native.mjs';
export const PRINT_SCHEMA='sia/print-public/v1';
export const SERIAL=/^print-[a-f0-9]{24}$/;
export const HASH=/^[a-f0-9]{64}$/;
const SAFEFILE=/^[A-Za-z0-9][A-Za-z0-9._-]{0,100}$/;
const check=(x,m)=>{if(!x)throw Error(m)};
const exact=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===k.length&&k.every(y=>Object.prototype.hasOwnProperty.call(x,y));
export function baseUrl(value){
 safePublicUrl(value);let u=new URL(value);check(u.pathname.endsWith('/p/')&&!u.search&&!u.hash,'Expected stable HTTPS /p/ base');return u;
}
export function artifactId(hash){check(HASH.test(hash),'Invalid digest');return 'asset-'+hash.slice(0,32)}
const R2=/^r2-public\/([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})\/([a-f0-9]{64})\.mp3$/;
export function isR2Location(key){return typeof key==='string'&&R2.test(key)}
export function locationKey(key,hash){ 
 if(isR2Location(key)){check(key.match(R2)[2]===hash,'R2 content address mismatch');return key}
 check(typeof key==='string'&&key.length<=220&&/^printstore\/[a-z0-9-]{1,32}\/[a-f0-9]{64}\/[A-Za-z0-9][A-Za-z0-9._-]{0,100}$/.test(key),'Unsafe location key');
 check(key.split('/')[2]===hash,'Location content address mismatch');return key;
}
export function locationUrl(base,key,hash){
 const k=locationKey(key,hash);baseUrl(base);
 return isR2Location(k)?'https://media.abundent.org/tracks/'+k.split('/').slice(1).join('/'):new URL('../'+k,baseUrl(base)).href;
}
export function resolvePrint(reg,id){
 check(SERIAL.test(id),'Invalid print serial');
 check(exact(reg,['schema','base','links','artifacts','prints'])&&reg.schema===PRINT_SCHEMA,'Unknown print schema');
 const base=baseUrl(reg.base);
 validateRegistry(reg.links);
 check(Array.isArray(reg.artifacts)&&Array.isArray(reg.prints)&&reg.artifacts.length<=10000&&reg.prints.length<=10000,'Registry bounds');
 const prints=reg.prints.filter(x=>x.id===id);
 if(prints.length===0)return {status:'UNKNOWN',id};
 check(prints.length===1,'Ambiguous serial');
 const print=prints[0];
 check(exact(print,['id','assetId','edition'])&&typeof print.edition==='string'&&print.edition.length<=80,'Print record malformed');
 const found=reg.artifacts.filter(a=>a.id===print.assetId);
 check(found.length===1,'Wrong artifact reference');
 const a=found[0];
 check(exact(a,['id','kind','title','filename','mime','sha256','bytes','status','location'])&&HASH.test(a.sha256)&&a.id===artifactId(a.sha256)&&SAFEFILE.test(a.filename)&&typeof a.title==='string'&&a.title.length>0&&a.title.length<=160&&Number.isSafeInteger(a.bytes)&&a.bytes>=0&&a.bytes<=536870912&&['music','book','software','other'].includes(a.kind)&&['audio/mpeg','audio/wav','application/pdf','application/epub+zip','application/zip','application/octet-stream','text/plain'].includes(a.mime),'Artifact identity malformed');
 const p=resolvePacket(reg.links,id);
 check(p&&p.items.length===1&&p.items[0].id===a.id&&p.items[0].title===a.title,'Native Linkbank disagrees with print identity');
 if(a.status==='held'){check(a.location===null&&p.items[0].url===null,'Held artifact has active route');return {status:'HELD',id,title:a.title,edition:print.edition}}
 check(a.status==='active'&&typeof a.location==='string','Unknown artifact status');
 check(!isR2Location(a.location)||(a.kind==='music'&&a.mime==='audio/mpeg'),'R2 song placement required');
 const url=locationUrl(reg.base,a.location,a.sha256);check(p.items[0].url===url&&p.items[0].status==='active','Native Linkbank location mismatch');
 return {status:'READY',id,title:a.title,edition:print.edition,kind:a.kind,filename:a.filename,mime:a.mime,sha256:a.sha256,bytes:a.bytes,url,path:new URL(url).pathname,provider:isR2Location(a.location)?'humkin-r2':'static'};
}
