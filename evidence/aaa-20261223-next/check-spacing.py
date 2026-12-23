from playwright.sync_api import sync_playwright
from pathlib import Path
import threading,http.server,socketserver,os,json,hashlib,re,argparse
p=argparse.ArgumentParser();p.add_argument('--dist',type=Path,required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--chromium',required=True);a=p.parse_args()
out=a.out.resolve();out.mkdir(parents=True,exist_ok=True);os.chdir(a.dist)
srv=socketserver.TCPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler);threading.Thread(target=srv.serve_forever,daemon=True).start()
res={'distSha256':hashlib.sha256(Path('index.html').read_bytes()).hexdigest(),'environment':'VM actual browser; artificial QA document only'}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=a.chromium,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'],headless=True)
 c=b.new_context(viewport={'width':1280,'height':720},accept_downloads=True);page=c.new_page()
 try:
  page.goto('http://127.0.0.1:'+str(srv.server_address[1]),wait_until='domcontentloaded')
  page.get_by_role('tab',name='出力').click(timeout=20000)
  with page.expect_download(timeout=20000) as d:page.get_by_role('button',name=re.compile('^JSON プロジェクト保存')).click()
  d.value.save_as(str(out/'baseline.json'))
  doc=json.loads((out/'baseline.json').read_text());doc=doc.get('document',doc)
  lev=doc['levels'][0]['id'];doc['project']['name']='QA配置間隔テスト'
  doc['zones']=[{'id':'qa-zone','name':'QA狭小配置室','kind':'custom','levelId':lev,'x':3,'y':3,'width':2.2,'depth':1,'color':'#9da0a0','locked':False,'required':False,'notes':''}]
  doc['fixtures']=[{'id':'qa-first','name':'QA既存什器','kind':'custom','levelId':lev,'x':3,'y':3,'width':1,'depth':1,'height':1,'rotation':0,'color':'#aa9877','locked':False}]
  for k in ['walls','openings','ceilings','obstacles','verticalConnections','fixtureTypes','assets','underlays']:doc[k]=[]
  (out/'qa.json').write_text(json.dumps(doc,ensure_ascii=False))
  page.locator('input[accept=".json,application/json"]').set_input_files(str(out/'qa.json'))
  page.wait_for_timeout(800)
  print(page.locator('body').inner_text()[-3000:])
  if page.get_by_role('dialog').count():
   print('dialog',page.get_by_role('dialog').inner_text())
   buttons=page.get_by_role('dialog').get_by_role('button').all()
   print([x.inner_text() for x in buttons])
   for button in buttons:
    if re.search('読み込|上書き|実行|置き換え',button.inner_text()):button.click();break
  page.wait_for_timeout(800)
  page.get_by_role('tab',name='編集').click()
  print(page.locator('svg').evaluate_all("(els)=>els.flatMap(e=>Array.from(e.querySelectorAll('[data-zone-id]')).map(x=>({id:x.getAttribute('data-zone-id'),rect:x.getBoundingClientRect().toJSON()}))).slice(0,10)"))
  zone=page.locator('svg [data-zone-id="qa-zone"]').first
  if zone.count(): zone.click(position={'x':70,'y':10},timeout=5000)
  else: page.mouse.click(447,215)
  page.wait_for_timeout(300)
  page.get_by_text('基本什器',exact=True).click()
  page.get_by_role('button',name='その他什器',exact=True).click(timeout=5000)
  dia=page.get_by_role('dialog');dia.wait_for(timeout=5000)
  res['warning']=dia.inner_text();res['pass']='什器の配置間隔を縮めました' in res['warning'] and '50 mm' in res['warning']
  page.screenshot(path=str(out/'warning.png'))
 except Exception as e:res['error']=str(e);page.screenshot(path=str(out/'failure.png'))
 finally:(out/'receipt.json').write_text(json.dumps(res,ensure_ascii=False,indent=2));b.close();srv.shutdown();print(res)
