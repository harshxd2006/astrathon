from pathlib import Path
from functools import partial
from threading import Thread
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory='dist'));Thread(target=srv.serve_forever,daemon=True).start()
out=Path(r'C:\Users\harsh\.codex\visualizations\2026\12\15\01a278a5-7340-7711-9317-ae8977594021\timeline');out.mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=r'C:\chrome-win64\chrome.exe')
 for w,h in [(1440,900),(768,1024),(390,844)]:
  pg=b.new_page(viewport={'width':w,'height':h},has_touch=w<800)
  errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
  pg.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
  pg.goto('http://127.0.0.1:4175');pg.locator('#timeline').evaluate("e=>e.scrollIntoView()");pg.wait_for_timeout(1350)
  pg.screenshot(path=str(out/f'timeline-{w}.jpg'),quality=82)
  axis=pg.locator('.timeline-axis');top,height=axis.evaluate("e=>[e.getBoundingClientRect().top+scrollY,e.clientHeight]")
  def seek(f):
   pg.evaluate('(y)=>scrollTo(0,y)',round(top+height*f-h*.55));pg.wait_for_timeout(360)
  def state():
   return pg.locator('.trajectory-craft').get_attribute('transform'),pg.locator('.trajectory-progress').evaluate('p=>p.style.strokeDashoffset')
  frames=[]
  for j in range(22):
   seek(j/21)
   if j==7:mid=state()
   if j==16:assert float(state()[1])<float(mid[1])
   if w!=768:
    frame=Image.open(BytesIO(pg.screenshot(type='jpeg',quality=65)));frame.thumbnail((620,490));frames.append(frame)
  seek(7/21);assert state()==mid,(state(),mid)
  if frames:frames[0].save(out/f'flight-{w}.gif',save_all=True,append_images=frames[1:],duration=115,loop=0)
  btn=pg.locator('.phase-badge-btn').nth(2);btn.focus();pg.keyboard.press('Enter');assert btn.get_attribute('aria-pressed')=='true'
  details=pg.locator('#timeline details').nth(2);details.locator('summary').click();assert details.locator('p').is_visible()
  assert pg.locator('#timeline .phase-time').count()==7
  assert pg.evaluate('document.documentElement.scrollWidth===innerWidth')
  print(w,pg.evaluate("""([top,height])=>new Promise(done=>{let start=performance.now(),prev=start,s=[];function f(t){if(t>prev)s.push(t-prev);prev=t;scrollTo(0,top+height*(t-start)/2000-innerHeight*.55);if(t-start<1600)requestAnimationFrame(f);else{ s.sort((a,b)=>a-b);done([Math.round(s.length*1000/(t-start)),s[Math.floor(s.length*.95)]])}}requestAnimationFrame(f)})""",[top,height]),'errors',errors,flush=True)
  assert not errors;pg.close()
 pg=b.new_page(reduced_motion='reduce');pg.goto('http://127.0.0.1:4175'+'/#timeline');assert pg.locator('.trajectory-guide').get_attribute('d');assert pg.locator('.trajectory-craft').is_hidden();print('Reduced motion static path passed')
 b.close()
