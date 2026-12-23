import argparse,json,os,threading,socketserver,http.server,hashlib,base64
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('--dist',type=Path,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args();out=a.out.resolve();out.mkdir(parents=True,exist_ok=True);os.chdir(a.dist)
srv=socketserver.TCPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler);threading.Thread(target=srv.serve_forever,daemon=True).start()
r={'distSha256':hashlib.sha256(Path('index.html').read_bytes()).hexdigest(),'errors':[],'cards':[]}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True);c=b.new_context(viewport={'width':1280,'height':720});page=c.new_page();page.on('pageerror',lambda e:r['errors'].append(str(e)))
 try:
  page.goto('http://127.0.0.1:'+str(srv.server_address[1]),wait_until='domcontentloaded');page.get_by_role('tab',name='編集').click(timeout=15000)
  s=page.get_by_role('searchbox',name='実寸プリセットを検索')
  if not s.is_visible():page.get_by_text('実寸プリセット',exact=True).click()
  session=c.new_cdp_session(page)
  def cap(n):page.wait_for_timeout(350);(out/(n+'.png')).write_bytes(base64.b64decode(session.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']))
  for q in ['冷蔵','BSM1-126R','M-822E']:
   s.fill(q);page.wait_for_timeout(400);cards=page.locator('button[data-asset-preset]').all();r['cards'].append({'query':q,'results':[{'id':x.get_attribute('data-asset-preset'),'text':x.inner_text(),'aria':x.get_attribute('aria-label'),'title':x.get_attribute('title')} for x in cards if x.is_visible()]});
   if cards: cards[0].scroll_into_view_if_needed(timeout=10000)
   cap(q.replace('/','-'))
  page.get_by_role('tab',name='出力').click();page.get_by_role('button',name='GLB 3Dモデル',exact=False).scroll_into_view_if_needed();r['exportNote']=page.get_by_role('button',name='GLB 3Dモデル',exact=False).inner_text();cap('export')
 except Exception as e:r['errors'].append(str(e))
 finally:b.close();srv.shutdown()
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps(r,ensure_ascii=False)[:6000])
