import {createClient} from "https://esm.sh/@supabase/supabase-js@2.57.0";
const db=createClient("https://kbhqacsdvjsstzyplqij.supabase.co","sb_publishable_Bv9JuOctSQTmnE3O1dP8RA_MKRNSD-o");
const stations=[["station-one","Night Shift / Station One"],["lo-fi","Lo-fi"],["mutant","Mutant"]];
const node=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n};
const btn=(text,action)=>{const b=node("button",text);b.type="button";b.addEventListener("click",action);return b};
const guest=()=>{let k=sessionStorage.getItem("humkin-room-guest");if(!/^[a-f0-9]{32}$/.test(k||"")){k=Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,"0")).join("");sessionStorage.setItem("humkin-room-guest",k)}return k};
export function mountRoom(root){
 const status=node("p","Open the room to connect.");status.setAttribute("role","status");
 const station=node("select");station.setAttribute("aria-label","Frequency");
 for(const [id,name] of stations){const o=node("option",name);o.value=id;station.append(o)}
 const log=node("div");log.className="room-log";log.setAttribute("role","log");log.setAttribute("aria-live","polite");
 const name=node("input");name.placeholder="Nickname";name.maxLength=40;name.setAttribute("aria-label","Public nickname");
 const body=node("input");body.placeholder="Say something…";body.maxLength=400;body.setAttribute("aria-label","Public message");
 const note=node("small","Public conversation. Do not post private details. A request is not permission to broadcast your words. Recent messages visible for 24 hours.");
 let channel=null,serial=0,host=false,open=true,busy=false,records=new Map(),refreshing=false,dirty=false;
 function say(t){status.textContent=t}
 const send=async kind=>{if(busy||!root.open||(!host&&!open))return;busy=true;try{const r=await db.rpc("humkin_room_post",{p_station:station.value,p_guest_key:host?null:guest(),p_name:name.value,p_kind:kind,p_body:body.value});if(r.error)throw r.error;if(kind!=="presence")body.value="";say("Message posted.");await refresh(serial)}catch(e){say(e.message||"Could not post.")}finally{busy=false;controls()}};
 const here=btn("I'm here",()=>send("presence")),comment=btn("Send",()=>send("comment")),request=btn("Request",()=>send("request")),pause=btn("Pause guest posting",()=>moderate(null,!open));
 async function moderate(id,next){if(!host)return;const s=serial;try{const r=await db.rpc("humkin_room_moderate",{p_station:station.value,p_message_id:id,p_open:next});if(r.error)throw r.error;await refresh(s)}catch(e){say(e.message)}}
 function controls(){name.hidden=host;pause.hidden=!host;pause.textContent=open?"Pause guest posting":"Resume guest posting";for(const b of [here,comment,request])b.disabled=busy||(!open&&!host)}
 function render(){log.replaceChildren();const rows=[...records.values()].filter(r=>!r.hidden).sort((a,b)=>a.id-b.id).slice(-60);if(!rows.length)log.append(node("p","The room is quiet. Ring the doorbell if you like."));for(const r of rows){const row=node("article");const label=node("strong",r.is_host?"HUMKIN · Host":r.display_name);row.append(label,node("small"," · "+new Date(r.created_at).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})+(r.kind==="request"?" · REQUEST":r.kind==="presence"?" · HERE":"")),node("p",r.body));if(host)row.append(btn("Remove",()=>{if(confirm("Remove this public message?"))moderate(r.id,null)}));log.append(row)}log.scrollTop=log.scrollHeight;controls()}
 async function refresh(s){if(s!==serial||!root.open||document.hidden)return;if(refreshing){dirty=true;return}refreshing=true;try{const st=station.value;const [a,b]=await Promise.all([db.from("humkin_listening_room_messages").select("id,station,display_name,body,kind,is_host,hidden,created_at").eq("station",st).order("id",{ascending:false}).limit(60),db.from("humkin_listening_rooms").select("is_open").eq("station",st).single()]);if(s!==serial)return;if(a.error||b.error)throw a.error||b.error;records=new Map(a.data.map(r=>[r.id,r]));open=b.data.is_open;render()}catch(e){if(s===serial)say("Room read failed: "+e.message)}finally{refreshing=false;if(dirty){dirty=false;refresh(serial)}}}
 async function close(){serial++;const c=channel;channel=null;if(c)await db.removeChannel(c);records.clear();log.replaceChildren();say("Room disconnected.");}
 async function connect(){await close();if(!root.open||document.hidden)return;const s=serial;try{const session=await db.auth.getSession();if(s!==serial)return;host=false;if(session.data?.session){const a=await db.rpc("humkin_room_host_status");if(s!==serial)return;host=a.data===true}controls();const st=station.value;channel=db.channel("humkin-room-"+st+"-"+s).on("postgres_changes",{event:"*",schema:"public",table:"humkin_listening_room_messages",filter:"station=eq."+st},()=>refresh(s)).on("postgres_changes",{event:"UPDATE",schema:"public",table:"humkin_listening_rooms",filter:"station=eq."+st},()=>refresh(s)).subscribe(state=>{if(s!==serial)return;if(state==="SUBSCRIBED"){say(host?"Host connected.":"Room connected.");refresh(s)}else if(["CHANNEL_ERROR","TIMED_OUT","CLOSED"].includes(state))say("Live connection unavailable; use Refresh.")});await refresh(s)}catch(e){say(e.message)}}
 const controlsRow=node("div");controlsRow.className="room-actions";controlsRow.append(here,comment,request,pause,btn("Refresh",()=>refresh(serial)));
 root.append(node("summary","Listening Room · live comments & requests"),station,status,log,name,body,controlsRow,note);
 root.addEventListener("toggle",()=>root.open?connect():close());station.addEventListener("change",connect);document.addEventListener("visibilitychange",()=>document.hidden?close():root.open&&connect());window.addEventListener("pagehide",close);body.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();send("comment")}});controls();
 if(root.open)connect();
}
document.querySelectorAll("[data-humkin-room]").forEach(mountRoom);
