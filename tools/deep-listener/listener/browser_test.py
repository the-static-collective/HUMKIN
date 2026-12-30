import os
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_BIN') or None,args=['--no-sandbox','--allow-file-access-from-files'])
 page=browser.new_page(viewport={'width':390,'height':844},accept_downloads=True);errors=[];external=[]
 page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:external.append(r.url) if r.url.startswith(('http:','https:')) else None)
 page.goto(Path(os.environ['LISTEN_REPORT']).resolve().as_uri())
 assert page.locator('#cards').inner_text().find('00:32:00')>=0
 page.locator('#chapters button').nth(1).click();assert 'Selected' in page.locator('#proof').inner_text()
 page.locator('#note').fill('Synthetic human observation');page.locator('#save').click();assert 'Synthetic human observation' in page.locator('#notes').inner_text()
 page.reload();assert 'Synthetic human observation' in page.locator('#notes').inner_text()
 with page.expect_download() as d:page.locator('#export').click()
 assert d.value.suggested_filename=='listening-notes.json'
 assert not errors and not external,(errors,external)
 browser.close();print('6 browser controls passed; no external requests.')
