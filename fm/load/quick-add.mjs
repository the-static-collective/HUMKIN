// An explicit "Upload & add to radio" click owns this exact selected MP3.
// The existing server's owner check, private-byte verification and public
// delivery check still run; no unrelated draft is accepted or published.
export function classifyExisting(row,hash,bytes){
 if(!row)return "missing";
 if(row.sha256!==hash||Number(row.bytes)!==bytes)throw Error("Existing catalog identity does not match these bytes.");
 if(row.kind!=="song")throw Error("This recording is cataloged as a bumper or spoken feature. Open Advanced to manage it.");
 if(row.published_at){
   if(row.enabled!==true)throw Error("Already in the catalog but held from radio. Open Station Manager to release it.");
   return "already";
 }
 if(row.storage_provider!=="r2_private")throw Error("This recording is in legacy private storage. Open Advanced to publish it.");
 return "private";
}
export async function addToRadio({hash,mp3,record,lookup,request,put,onState=()=>{},onProgress=()=>{}}){
 if(record.kind!=="song")throw Error("Spoken features stay in Advanced. Select a song or single.");
 const existing=await lookup(hash);
 if(classifyExisting(existing,hash,mp3.size)==="already")return {status:"already",id:existing.id};
 onState("Uploading");
 const prepared=await request("prepare",record);
 if(prepared.already_cataloged){
   const current=await lookup(hash);
   if(classifyExisting(current,hash,mp3.size)==="already")return {status:"already",id:current.id};
   throw Error("This recording changed in another session. Retry; completed tracks are skipped.");
 }
 const id=prepared.track_id;
 if(typeof id!=="string"||!id)throw Error("Upload service did not return a recording ID.");
 if(!prepared.already_staged){
   if(typeof prepared.put_url!=="string")throw Error("No private upload address returned.");
   await put(mp3,prepared.put_url,onProgress);
   onState("Checking upload");
   const result=await request("finalize",{track_id:id});
   if(result.staged!==true||result.track_id!==id||result.verified_sha256!==hash)throw Error("Upload verification did not match the selected recording.");
 }
 // Re-read the selected hash, never enumerate or publish all drafts.
 const row=await lookup(hash);
 if(classifyExisting(row,hash,mp3.size)==="already")return {status:"already",id:row.id};
 if(!row||row.id!==id||!row.r2_upload_verified_at)throw Error("Private recording verification is not available yet. Retry.");
 onState("Adding to radio");
 const published=await request("publish",{track_id:id});
 if(published.published!==true||published.track_id!==id||!String(published.object_key||"").endsWith("/"+hash+".mp3"))
   throw Error("Radio catalog confirmation unavailable. Retry to check current status.");
 return {status:"published",id};
}
