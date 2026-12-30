(function(){
"use strict";const S=window.SINGLE_SEEKER,C=window.HUMKIN_WEEK,$=id=>document.getElementById(id),el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const config=typeof seedConfig==='object'&&seedConfig?.schema===S.PROFILE?seedConfig:null;
const defaults=()=>config?JSON.parse(JSON.stringify(config.profiles)).map(S.validateProfile):S.presets().slice(0,3);
const humanPicks=Array.isArray(config?.picks)?config.picks:[];
let data=S.validateCatalog(seedCatalog),profiles=defaults(),page=0,report=null,chosen=new Set(humanPicks.map(x=>x.sha256));
const key='humkin.single-seeker.profiles.v1';
const msg=t=>$('status').textContent=t,guard=fn=>{try{return fn()}catch(e){msg(e.message||String(e))}};
try{const v=JSON.parse(localStorage.getItem(key)||'null');if(v&&v.schema===S.PROFILE&&Array.isArray(v.profiles)&&v.profiles.length>=1&&v.profiles.length<=8){profiles=v.profiles.map(S.validateProfile);for(const p of defaults().filter(x=>x.examples.length)){if(profiles.length<8&&!profiles.some(x=>x.name===p.name||p.examples.every(id=>x.examples.includes(id))))profiles.push(p)}}}catch{}
function persistProfiles(){try{localStorage.setItem(key,JSON.stringify({schema:S.PROFILE,profiles}))}catch{}}
function download(obj,name){const u=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)+'\n'],{type:'application/json'})),a=el('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000)}
const pct=x=>Math.round(x),time=x=>Math.floor(Math.round(x)/60)+':'+String(Math.round(x)%60).padStart(2,'0');
const button=(txt,fn)=>{let b=el('button',txt);b.type='button';b.onclick=()=>guard(fn);return b};
function opt(v,t){let o=el('option',t);o.value=v;return o}
function options(){const lens=$('lens'),old=lens.value;lens.replaceChildren(opt('overlap','Common ground (weakest fit)'),opt('mean','Highest average fit'));profiles.filter(p=>p.enabled).forEach((p,i)=>lens.append(opt(String(i),'Best for '+p.name)));lens.value=[...lens.options].some(o=>o.value===old)?old:'overlap'}
function controls(){
 const box=$('profiles');box.replaceChildren();
 const rank=S.calibrate(data);
 profiles.forEach((p,index)=>{
  const d=el('details',undefined,'profile');d.open=index<2;const su=el('summary',p.name);d.append(su);
  const name=el('input');name.type='text';name.className='profile-name';name.value=p.name;name.maxLength=80;name.setAttribute('aria-label','Profile name');name.onchange=()=>guard(()=>{if(!name.value.trim())throw Error('Enter a profile name');p.name=name.value.trim();su.textContent=p.name;options();update()});d.append(name);
  const row=el('div',undefined,'row'),lab=el('label','Compare this ear','inline'),enabled=el('input');enabled.type='checkbox';enabled.checked=p.enabled;enabled.onchange=()=>guard(()=>{p.enabled=enabled.checked;options();update()});lab.prepend(enabled);row.append(lab,button('Remove',()=>{if(profiles.length===1)throw Error('Keep at least one profile');profiles.splice(index,1);controls();options();update()}));d.append(row);
  const preset=el('select');preset.append(opt('','Load a different example taste…'));S.presets().forEach((a,i)=>preset.append(opt(String(i),a.name)));preset.onchange=()=>{if(preset.value==='')return;const t=S.presets()[+preset.value];profiles[index]={...t,enabled:p.enabled};controls();options();update()};d.append(preset);
  const test=el('p','Teach by example: choose an existing favorite. Targets become the mean of your selected examples.','quiet'),pick=el('select');pick.append(opt('','Choose a measured favorite…'));data.recordings.slice().sort((a,b)=>a.title.localeCompare(b.title)).forEach(r=>pick.append(opt(r.sha256,r.title)));d.append(test,pick);
  const favorites=el('div',undefined,'row');favorites.append(button('Learn shared traits',()=>{profiles[index]=S.agreementProfile(p,p.examples,rank);controls();update();msg('Suggested importance based on agreement between chosen examples. Adjust if your ears disagree.')}),button('Add example',()=>{if(!pick.value)throw Error('Choose a recording first.');profiles[index]=S.fromExamples(p,[...p.examples,pick.value],rank);controls();update();msg('Profile seeded from '+profiles[index].examples.length+' chosen example(s). Verify it by listening.')}),button('Clear examples',()=>{p.examples=[];controls();update();msg('Example list cleared. Current slider settings preserved.')}));d.append(favorites,el('small',p.examples.length+' example(s)','quiet'));
  for(const a of S.axes){
   const line=el('div',undefined,'axis'),label=el('label',a.name),v=el('b',pct(p.targets[a.id])+'/100');label.append(v);const target=el('input');target.type='range';target.min=0;target.max=100;target.step=1;target.value=pct(p.targets[a.id]);target.setAttribute('aria-label',p.name+' '+a.name+' target');target.oninput=()=>{p.targets[a.id]=+target.value;v.textContent=target.value+'/100';update()};
   const ends=el('small');ends.append(el('span',a.ends[0]),el('span',a.ends[1]));const w=el('input');w.type='number';w.min=0;w.max=5;w.step=1;w.value=p.weights[a.id];w.className='weight';w.setAttribute('aria-label',p.name+' '+a.name+' importance');w.onchange=()=>guard(()=>{const n=+w.value;if(!Number.isFinite(n)||n<0||n>5)throw Error('Importance must be 0–5');if(n===0&&S.keys.every(k=>k===a.id||p.weights[k]===0)){w.value=p.weights[a.id];throw Error('Keep at least one weighted axis');}p.weights[a.id]=n;update()});
   const wl=el('label','Importance (0–5)');wl.append(w);line.append(label,target,ends,wl);d.append(line);
  }box.append(d)
 });
}
function update(){
 try{
  const lens=$('lens').value;
  report=S.scoreAll(data,profiles,{min:+$('min').value,max:+$('max').value,publicOnly:$('public-only').checked,lens:lens==='overlap'||lens==='mean'?lens:+lens});persistProfiles(); 
  const section=$('chosen-section');
  if(section&&humanPicks.length){section.hidden=false;const pickBox=$('human-picks');pickBox.replaceChildren();for(const x of humanPicks){const r=data.recordings.find(y=>y.sha256===x.sha256);const card=el('div',undefined,'leader');card.append(el('small','USER-CHOSEN SINGLE'),el('b',x.title),el('div',r?.public_ref?'Exact public match':'Local / no exact public match','badge local'));pickBox.append(card)}
   const exampleEar=profiles.find(p=>humanPicks.every(x=>p.examples.includes(x.sha256)));
   if(exampleEar){const suggestions=S.scoreAll(data,[{...exampleEar,enabled:true}],{min:+$('min').value,max:+$('max').value,publicOnly:$('public-only').checked}).rows.filter(r=>!humanPicks.some(x=>x.sha256===r.sha256)).slice(0,3);
    $('example-next').replaceChildren(el('p','Next unchosen candidates for this ear: '+(suggestions.map(r=>r.title+' ('+pct(r.overlap)+')').join(' · ')||'none under current filters')+'. Try listening, rather than assuming you will like them.'));}
  }
  const rankedCommon=report.rows.slice().sort((a,b)=>b.overlap-a.overlap||b.mean-a.mean||a.sha256.localeCompare(b.sha256));
  const top=rankedCommon[0];$('stats').textContent=data.recordings.length+' full-track receipts · '+report.rows.length+' eligible · '+data.recordings.filter(x=>x.public_ref).length+' exact public matches';
  $('hero-title').textContent=top?top.title:'No eligible songs';$('hero-fit').textContent=top?pct(top.overlap)+' / 100':'—';
  $('hero-note').textContent=top?'Weakest profile fit '+pct(top.overlap)+' · average '+pct(top.mean)+' · '+(top.public_ref?'already published':'local evidence only')+'. Scores describe these settings, not actual opinions.':'Adjust profiles or duration range; unresolved evidence is not guessed.';
  const leaders=$('leaders');leaders.replaceChildren();report.profiles.forEach((p,i)=>{const r=report.rows.slice().sort((a,b)=>b.fits[i].score-a.fits[i].score||b.overlap-a.overlap)[0];const card=el('div',undefined,'leader');card.append(el('small',p.name),el('b',r?r.title:'No match'),el('span',r?pct(r.fits[i].score)+'/100':'—','large'));leaders.append(card)});
  const h=el('tr');['Pick / track',...report.profiles.map(p=>p.name),'Overlap','Average','Tradeoff'].forEach(t=>h.append(el('th',t)));$('thead').replaceChildren(h);
  let pages=Math.max(1,Math.ceil(report.rows.length/40));page=Math.min(page,pages-1);$('page').textContent=(page+1)+' / '+pages;$('prev').disabled=page===0;$('next').disabled=page===pages-1;
  const list=$('results');list.replaceChildren();
  for(const r of report.rows.slice(page*40,page*40+40)){
    const tr=el('tr'),title=el('td',undefined,'track-title'),sel=el('input');sel.type='checkbox';sel.checked=chosen.has(r.sha256);sel.setAttribute('aria-label','Select '+r.title);sel.onchange=()=>{if(sel.checked)chosen.add(r.sha256);else chosen.delete(r.sha256);count()};const nm=el('label',undefined,'inline');nm.append(sel,el('strong',r.title));title.append(nm,el('div',time(r.seconds)+' · '+(r.public_ref?'Public catalog':'Local source'),r.public_ref?'badge':'badge local'));tr.append(title);
    const meter=(value,cls)=>{const td=el('td',undefined,cls);td.append(el('span',pct(value)));const bar=el('div',undefined,'meter'),fill=el('i');fill.style.width=String(value)+'%';bar.append(fill);td.append(bar);return td};
    r.fits.forEach((f,i)=>{const td=meter(f.score);td.title=report.profiles[i].name+' · largest weighted gap: '+(S.axes.find(a=>a.id===f.largestGap)?.name||'none');tr.append(td)});
    tr.append(meter(r.overlap,'overlap'),meter(r.mean),el('td',report.paretoComputed?(r.pareto?'Frontier':'—'):'Not computed'));list.append(tr);
  } 
  const reason={};for(const h of report.held)reason[h.reason]=(reason[h.reason]||0)+1;$('held').textContent=report.held.length?Object.entries(reason).map(([k,v])=>v+' '+k).join(' · ')+' excluded':'No excluded tracks';count();
 }catch(e){report=null;$('results').replaceChildren();$('thead').replaceChildren();$('leaders').replaceChildren();$('hero-title').textContent='No current comparison';$('hero-fit').textContent='—';$('hero-note').textContent=e.message;count();msg(e.message)}
}
function count(){const active=report?report.rows.filter(r=>chosen.has(r.sha256)):[];$('selected-count').textContent=active.length+' selected · '+active.filter(r=>r.public_ref).length+' public';$('export-shortlist').disabled=!active.length;$('export-score').disabled=!active.some(r=>r.public_ref)}
function selected(){return report.rows.filter(r=>chosen.has(r.sha256))}
$('add-profile').onclick=()=>guard(()=>{if(profiles.length>=8)throw Error('At most 8 ears');profiles.push({...S.presets()[3],name:'Taste '+(profiles.length+1)});controls();options();update()});
$('reset-profiles').onclick=()=>{profiles=defaults();controls();options();update()};
$('export-profiles').onclick=()=>guard(()=>download({schema:S.PROFILE,profiles},'humkin-taste-profiles.json'));
$('import-profiles').onchange=async()=>{try{const f=$('import-profiles').files[0];if(!f)return;if(f.size>250000)throw Error('Profile file too large');const d=JSON.parse(await f.text());if(d.schema!==S.PROFILE||!Array.isArray(d.profiles)||d.profiles.length<1||d.profiles.length>8)throw Error('Not a taste profile file');profiles=d.profiles.map(S.validateProfile);controls();options();update();msg('Profiles loaded.')}catch(e){msg(e.message)}finally{$('import-profiles').value=''}};
for(const k of ['min','max','public-only','lens'])$(k).onchange=()=>{page=0;update()};
$('prev').onclick=()=>{page=Math.max(0,page-1);update()};$('next').onclick=()=>{page++;update()};
$('top-three').onclick=()=>guard(()=>{const rows=report.rows.filter(r=>r.public_ref).sort((a,b)=>b.overlap-a.overlap||b.mean-a.mean);chosen=new Set(rows.slice(0,3).map(r=>r.sha256));update();msg('Selected '+chosen.size+' highest shared-fit public songs. No broadcast or card release changed.')});
$('export-shortlist').onclick=()=>guard(()=>{const rows=selected();download({schema:'humkin.seeker-shortlist/v1',profiles:report.profiles,calibration:'relative to active corpus',range:{min:+$('min').value,max:+$('max').value},recordings:rows.map(r=>({title:r.title,sha256:r.sha256,seconds:r.seconds,features:r.features,percentiles:r.percentiles,public_ref:r.public_ref,overlap:r.overlap,mean:r.mean,profileFits:r.fits.map(x=>x.score)}))},'humkin-single-seeker-shortlist.json');msg('Shortlist exported; no music or publication authority.')});
$('export-score').onclick=()=>guard(()=>{const all=selected(),pub=all.filter(r=>r.public_ref);download(S.nativeScore(pub,C),'humkin-single-seeker-composition.json');msg('Native iTwonCarp score exported with '+pub.length+' exact matches; '+(all.length-pub.length)+' local-only selections excluded.')});
$('import-data').onchange=async()=>{let added=0,failed=[];try{for(const f of $('import-data').files){try{if(f.size>20000000)throw Error('File too large');const d=JSON.parse(await f.text());const rows=d.schema===S.SCHEMA?S.validateCatalog(d).recordings:[S.extract(d)];let r=S.mergeCatalog(data,rows);data=r.data;added+=r.added}catch(e){failed.push(f.name+': '+e.message)}}page=0;controls();options();update();msg('Added '+added+' new exact recordings; other matching hashes kept. '+failed.join(' · '))}finally{$('import-data').value=''}};
$('export-data').onclick=()=>guard(()=>download(data,'humkin-single-seeker-catalog.json'));
for(const a of S.axes)$('axis-notes').append(el('p',a.name+' ('+a.ends.join(' ↔ ')+'): '+a.desc));
controls();options();update();
})();
