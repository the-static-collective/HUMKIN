from pathlib import Path
from playwright.sync_api import sync_playwright
import json, os, zipfile
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
 ctx=b.new_context(viewport={'width':1280,'height':900},accept_downloads=True)
 errors=[];remote=[]
 ctx.on("request",lambda r:remote.append(r.url) if r.url.startswith(("http:","https:")) else None)
 page=ctx.new_page();page.on("pageerror",lambda e:errors.append(str(e)))
 page.goto((root/'compose/index.html').as_uri())
 preview=page.frame_locator('#preview')
 page.locator('#look-font').select_option('serif')
 page.locator('#look-layout').select_option('editorial')
 page.locator('#look-shape').select_option('phi-weather')
 preview.locator('svg').wait_for()
 assert preview.locator('h1').evaluate('(n)=>getComputedStyle(n).fontFamily').startswith('Georgia')
 page.locator('#dream').click();assert page.locator('.dream-card').count()==4
 page.locator('.dream-card').nth(2).click()
 for trait in ['colors','typography','layout']:page.locator('#trait-'+trait).uncheck()
 page.locator('#keep-traits').click()
 assert page.locator('#look-font').input_value()=='serif'
 assert page.locator('#look-shape').input_value()=='geometric'
 page.locator('#look-copy').click();page.locator('#page').select_option('records');page.locator('#look-paste').click()
 assert page.locator('#look-shape').input_value()=='geometric'
 page.locator('#save').click();page.reload()
 assert page.locator('#look-shape').input_value()=='geometric'
 with page.expect_download() as dl: page.locator('#look-export').click()
 look=json.loads(Path(dl.value.path()).read_text())
 assert look['schema']=='humkin.look/v1' and 'blocks' not in look
 page.locator('#page').select_option('backstage')
 page.locator('#look-import').set_input_files({'name':'look.json','mimeType':'application/json','buffer':json.dumps(look).encode()})
 assert page.locator('#look-shape').input_value()=='geometric'
 page.locator('#phone').click();page.set_viewport_size({'width':390,'height':844})
 preview.locator('svg').wait_for()
 assert preview.locator('body').evaluate('(n)=>n.scrollWidth <= n.clientWidth+1')
 assert page.locator('body').evaluate('(n)=>n.scrollWidth <= n.clientWidth+1')
 with page.expect_download() as dl:page.locator('#package').click()
 with zipfile.ZipFile(dl.value.path()) as z:
  assert z.testzip() is None
  assert b'/fm/load/' in z.read('backstage.html')
  assert b'/fm/load/' not in z.read('home.html')
  assert b'<svg' in z.read('home.html')
 assert not remote,remote
 assert not errors,errors
 page.set_viewport_size({'width':1280,'height':900});page.locator('#page').select_option('home');page.wait_for_timeout(150)
 page.screenshot(path=str(root/'wardrobe-preview.png'),full_page=False)
 print('Chromium: live fonts, generated ornament, 4 candidates, selective inheritance, copy/paste, restart, style import/export, phone fit, ZIP integrity, zero remote requests.')
 b.close()
