// Optional local Chromium crossing. No outside requests or actual songs.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),base='https://humkin.abundent.org/p/',hash=crypto.createHash('sha256').update('synthetic data fixture, not audio').digest('hex'),id='print-'+'1'.repeat(24),id2='print-'+'2'.repeat(24),asset='asset-'+hash.slice(0,32),where='printstore/main/'+hash+'/fictional.mp3';
const registry={schema:'sia/print-public/v1',base,prints:[id,id2].map(id=>({id,assetId:asset,edition:'Fictional card '+id.slice(-1)})),artifacts:[{id:asset,kind:'music',title:'Fictional song card',filename:'fictional.mp3',mime:'audio/mpeg',sha256:hash,bytes:33,status:'active',location:where}],links:{schema:'sia/linkbank/v0',assets:[{id:asset,type:'music',title:'Fictional song card',status:'active',locations:[{url:'https://humkin.abundent.org/'+where,since:'2026-12-30T00:00:00.000Z',reason:'Synthetic fixture'}]}],packets:[id,id2].map(id=>({id,title:'Fictional song card',items:[{asset_id:asset}]}))}};
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.webmanifest':'application/manifest+json'};
let hold=false;
const server=http.createServer((req,res)=>{try{const url=new URL(req.url,'http://localhost'),p=url.pathname;
 if(p==='/print-registry.json'){const out=JSON.parse(JSON.stringify(registry));if(hold){out.artifacts[0].status='held';out.artifacts[0].location=null;out.links.assets[0].status='held'}res.setHeader('Content-Type','application/json');return res.end(JSON.stringify(out))}
 if(p==='/fm/r2-tracks.json'){res.setHeader('Content-Type','application/json');return res.end(JSON.stringify({schema:'humkin.radio.r2/v1',tracks:[{id:'fictional-song',object_key:'fixtures/fictional.mp3',title:'Fictional song card',approved:true,duration_seconds:120,sha256:hash}]}))}
 if(/\.(mp3|wav|m4a|aac|ogg|opus)$/i.test(p)){res.statusCode=404;return res.end()}
 let file=path.resolve(root,'.'+p+(p.endsWith('/')?'index.html':''));if(!file.startsWith(root+path.sep))throw Error();res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file))
 }catch{res.statusCode=404;res.end('not found')}});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{const ctx=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block',acceptDownloads:true});
  await ctx.route('**/*',route=>{const u=route.request().url();if(u.startsWith(origin+'/'))return route.continue();if(u.includes('.supabase.co/rest/'))return route.fulfill({json:[]});return route.abort()});
  const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/p/?id='+id);await page.getByText('COLLECT IN iTwonCarp').click();
  await page.locator('#cards-input').waitFor({state:'visible'});assert.equal(await page.locator('#cards-input').inputValue(),id);
  await page.getByRole('button',{name:'Collect song',exact:true}).click();
  await page.getByText('1 distinct recordings · 1 collected cards').waitFor();
  assert.match(page.url(),/collect\.html/);
  await page.getByRole('link',{name:'Open in iTwonCarp composer',exact:true}).click();
  await page.locator('#cards-list').waitFor({state:'visible'});
  await page.waitForFunction(h=>window.HUMKIN_RADIO.compositionCatalog().some(t=>t.sha256===h),hash);
  await page.getByRole('button',{name:'Add to score',exact:true}).click();
  await page.getByText('Collected recording added to score.').waitFor();
  assert.match(await page.locator('#week-summary').innerText(),/1 positions/);
  await page.locator('#week-save').click();
  await page.locator('#cards-input').fill(id2);await page.getByRole('button',{name:'Collect song',exact:true}).click();
  await page.getByText('1 distinct recordings · 2 collected cards').waitFor();
  await page.getByRole('button',{name:'☆ Favorite',exact:true}).first().click();
  const before=await page.evaluate(()=>JSON.parse(localStorage.getItem('humkin.song-cards.v1')));assert.equal(before.cards[0].favorite,true);
  await page.reload();await page.getByText('1 distinct recordings · 2 collected cards').waitFor();
  await page.waitForFunction(()=>document.querySelector('#cards-list').innerText.includes('Available'));
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('humkin.song-cards.v1'))),before);
  assert.equal(await page.locator('#week-summary').innerText().then(s=>s.startsWith('1 positions')),true);
  if(process.env.SONG_CARDS_SCREENSHOT)await page.locator('#cards-desk').screenshot({path:process.env.SONG_CARDS_SCREENSHOT});
  hold=true;await page.locator('#cards-refresh').click();await page.getByText('Checked current editions.').waitFor();
  assert.equal(await page.getByRole('button',{name:'Add to score',exact:true}).count(),0);
  assert.equal(await page.locator('#cards-list a').count(),0);
  assert.equal(await page.getByText('1 distinct recordings · 2 collected cards').count(),1);
  assert.deepEqual(errors,[]);
  console.log('PASS mobile-width Chromium: print doorway → 2 cards/1 song → native score → favorite → reload → held refusal. External requests intercepted; no audio decoded.');
 }finally{await browser.close();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);process.exit(1)});
