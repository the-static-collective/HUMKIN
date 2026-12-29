from pathlib import Path
from playwright.sync_api import sync_playwright
import io, wave, struct, math, os, json, zipfile
root=Path(__file__).resolve().parents[1]
# Non-musical test tone, not a recording or catalog entry.
buf=io.BytesIO()
with wave.open(buf,"wb") as w:
 w.setnchannels(1);w.setsampwidth(2);w.setframerate(8000)
 w.writeframes(b"".join(struct.pack("<h",int(1200*math.sin(2*math.pi*440*i/8000))) for i in range(8000*14)))
audio=buf.getvalue()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"],args=["--no-sandbox"])
 c=b.new_context(viewport={"width":390,"height":844},accept_downloads=True)
 errors=[];outside=[]
 def serve(route):
  url=route.request.url
  if not url.startswith("https://humkin.test/"):outside.append(url);route.abort();return
  path=url.split("?",1)[0].split("https://humkin.test/")[1]
  if path=="fm/rotation.json":route.fulfill(json={"tracks":[{"id":"fixture","title":"Synthetic test tone","src":"fixture.wav","artwork":"../cover.jpg"}]});return
  if path=="fm/fixture.wav":route.fulfill(body=audio,content_type="audio/wav");return
  if path=="cover.jpg":route.fulfill(body=b"",content_type="image/jpeg");return
  f=root/path
  if f.is_dir():f=f/"index.html"
  if f.is_file():route.fulfill(path=f);return
  route.fulfill(status=404,body="")
 c.route("**/*",serve)
 page=c.new_page();page.on("pageerror",lambda e:errors.append(str(e)))
 page.goto("https://humkin.test/fm/orchard/?face=comic")
 page.locator("#comic-world").wait_for()
 assert page.locator("#comic-cover").evaluate("(e)=>e.complete && e.naturalWidth>0")
 assert page.locator("#comic-issue").inner_text().startswith("PROLOGUE")
 page.evaluate("""()=>sessionStorage.setItem("comic-fixture","yes")""")
 page.add_init_script("""if(window===window.top && sessionStorage.getItem("comic-fixture")){sessionStorage.removeItem("comic-fixture");const s=JSON.parse(localStorage.getItem("humkin-orchard-v1"));s.listenSeconds=239;s.xp=59;localStorage.setItem("humkin-orchard-v1",JSON.stringify(s));}""")
 page.reload();page.locator("#comic-world").wait_for()
 page.locator("#comic-listen").click()
 page.wait_for_function("document.querySelector('#comic-issue').textContent.includes('ISSUE 001')", timeout=12000)
 page.evaluate("window.audioIdentity=document.querySelector('#orchard-audio')")
 page.locator("#comic-toggle").click()
 assert page.evaluate("window.audioIdentity===document.querySelector('#orchard-audio') && !window.audioIdentity.paused")
 page.locator("#comic-toggle").click()
 assert page.evaluate("window.audioIdentity===document.querySelector('#orchard-audio') && !window.audioIdentity.paused")
 page.locator("#comic-listen").click()
 page.locator("#tab-shop").click()
 page.locator("#shop-items button").first.click()
 assert "LIT" in page.locator("#comic-map article").nth(1).inner_text()
 page.reload();assert "ISSUE 001" in page.locator("#comic-issue").inner_text()
 assert "LIT" in page.locator("#comic-map article").nth(1).inner_text()
 assert page.locator("body").evaluate("(e)=>e.scrollWidth <= e.clientWidth+1")
 page.screenshot(path=str(root/"comic-mobile.png"),full_page=True)
 page.goto("https://humkin.test/compose/")
 page.locator("#starter").select_option("comic");page.locator("#add-page").click()
 image=page.frame_locator("#preview").locator(".comic-cover");image.wait_for()
 assert image.evaluate("(e)=>e.complete && e.naturalWidth>0")
 assert page.frame_locator("#preview").locator("h1").text_content()=="The Orchard That Hears."
 page.locator("#save").click();page.reload();page.locator("#page").select_option("comic");image.wait_for()
 with page.expect_download() as dl:page.locator("#package").click()
 with zipfile.ZipFile(dl.value.path()) as z:
  assert z.testzip() is None
  assert b"data:image/webp;base64," in z.read("comic.html")
  assert b"/fm/orchard/?face=comic" in z.read("comic.html")
  assert b"listenSeconds" not in z.read("project.json")
 assert not errors,errors
 assert all(u.startswith("https://fonts.googleapis.com/css2?") for u in outside),outside
 print("Chromium: native audio element advanced fixture across 240s threshold; same playing element on both face switches; native purchase and cold return; phone fit; editable graphic template and ZIP replay. Only inherited font requests attempted and blocked; no external music.")
 b.close()
