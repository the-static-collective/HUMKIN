// Selection is an explicit review of catalog identities and metadata, not a search query.
export function eligibleDraft(row) {
 return Boolean(row?.id && !row.published_at && row.kind === "song" &&
   (row.storage_provider !== "r2_private" || row.r2_upload_verified_at));
}
export function draftMatches(row, query) {
 const needle=String(query||"").trim().toLowerCase();
 return [row.title,row.artist,row.album].some(value=>String(value||"").toLowerCase().includes(needle));
}
export function reviewKey(row) {
 return JSON.stringify([row.id,row.sha256,row.storage_path,row.title,row.artist,row.album,
   row.kind,row.is_single,row.bytes,row.duration_seconds,row.storage_provider,row.r2_upload_verified_at]);
}
export function reviewedRows(rows, selection) {
 const catalog=new Map(rows.map(row=>[row.id,row]));
 const result=[];
 for(const [id,key] of selection) {
   const row=catalog.get(id);
   if(!eligibleDraft(row)||reviewKey(row)!==key)return null;
   result.push(row);
 }
 return result;
}
export function preflight(items, maxBytes) {
 const counts={ready:0,staged:0,duplicate:0,error:0,check:0};
 for(const item of items) {
   if(item.status==="STAGED")counts.staged++;
   else if(item.status==="DUPLICATE")counts.duplicate++;
   else if(item.status==="ERROR")counts.error++;
   else if(item.status==="NEEDS CHECK"||!item.duration||!item.title.trim()||
     !item.artist.trim()||!item.album.trim()||
     (/\.mp3$/i.test(item.file.name)&&item.file.size>maxBytes)||
     (item.towerDigest&&!item.towerMeta&&!item.edited.title))counts.check++;
   else counts.ready++;
 }
 return counts;
}
