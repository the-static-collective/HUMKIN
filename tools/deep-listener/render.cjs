const fs=require('node:fs'),path=require('node:path'),S=require('./seeker-core.js');const root=__dirname;
function render(data,out,seed=null){
 const text=p=>fs.readFileSync(path.join(root,p),'utf8'),catalog=S.validateCatalog(data);
 const safe=JSON.stringify(catalog).replace(/</g,'\\u003c');
 let config=null;
 if(seed!==null){
  if(seed.schema!==S.PROFILE||!Array.isArray(seed.profiles)||seed.profiles.length<1||seed.profiles.length>8)throw Error('Invalid local profile seed');
  const profiles=seed.profiles.map(S.validateProfile);
  const picks=(seed.picks??[]).map(x=>{const row=catalog.recordings.find(r=>r.sha256===x.sha256);if(!row)throw Error('Example identity not in catalog');return {sha256:row.sha256,title:row.title}});
  config={schema:S.PROFILE,profiles,picks};
 }
 const html=text('seeker-template.html').replace('/*CORE*/',()=>text('seeker-core.js')).replace('/*WEEK*/',()=>text('../../fm/iphone/week-core.js')).replace('/*DATA*/null',()=>safe).replace('/*PROFILES*/null',()=>JSON.stringify(config).replace(/</g,'\\u003c')).replace('/*APP*/',()=>text('seeker-app.js'));
 fs.writeFileSync(out,html);
}
if(require.main===module){const [input,out,seed]=process.argv.slice(2);if(!input||!out)throw Error('node render.cjs CATALOG_JSON OUTPUT_HTML [LOCAL_PROFILE_SEED_JSON]');render(JSON.parse(fs.readFileSync(input)),out,seed?JSON.parse(fs.readFileSync(seed)):null)}
module.exports={render};
