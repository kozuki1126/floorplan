"""P1b reference audit actual UI, synthetic QA context only; existing model geometry preserved.
Usage: python p1b-actual.py DIST [OUTPUT_DIR]. No Vite, no WebGL, public UI only.
"""
from pathlib import Path
from functools import partial
import json,sys,re,hashlib,http.server,socketserver,threading,os
from playwright.sync_api import sync_playwright
dist=Path(sys.argv[1]).resolve();out=Path(sys.argv[2] if len(sys.argv)>2 else '/tmp/tenant-p1b-ui-actual').resolve();out.mkdir(parents=True,exist_ok=True)
standalone=Path(os.environ.get('P1B_STANDALONE','/tmp/tenant-context-m1-ui-scratch/matching-fixtures/inline-standalone.json'))
existing=Path(os.environ.get('P1B_EXISTING','/workspace/scratch/ccdb7c42ce26/m24-concept-proof/inline.json'))
assert standalone.is_file() and existing.is_file()
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
source=json.loads(existing.read_text());old_fixtures=json.dumps(source['fixtures'],sort_keys=True)
# Synthetic borrowed boundary y<=10, existing case crosses common. The CAD/fixture
# geometry is NOT moved; only reference metadata is altered in this QA input.
ctx=source['project']['tenantContext'];ctx['id']='synthetic-p1b-inline';ctx['facilityName']='合成QA施設・実在なし'
for v in ctx['vertices']:
 if v['y']==12:v['y']=10
ctx['commonAreas'][0]['polygon']=[{'x':0,'y':10},{'x':8,'y':10},{'x':8,'y':14},{'x':0,'y':14}]
ctx['commonAreas'][0]['evidence']={'state':'unknown'}
ctx['fixedReferences'][0]['polygon']=[{'x':.4,'y':.35},{'x':.5,'y':.35},{'x':.5,'y':.5},{'x':.4,'y':.5}]
ctx['fixedReferences'][0]['bottomFlM']=2.0999;ctx['fixedReferences'][0]['topFlM']=2.5
ctx['heightLimits'][0]['polygon']=[{'x':.3,'y':.3},{'x':1.5,'y':.3},{'x':1.5,'y':.75},{'x':.3,'y':.75}]
ctx['heightLimits'][0]['maxFlM']=2.0999
source['project'].pop('tenantFrontageLayouts',None)
assert json.dumps(source['fixtures'],sort_keys=True)==old_fixtures
synthetic=out/'synthetic-reference-input.json';synthetic.write_text(json.dumps(source,ensure_ascii=False,indent=2))
report={'scope':'合成QA・既存什器位置変更なし・図上参考のみ・法令/貸主/施工承認なし','buildSha':sha(dist/'index.html'),'sources':{'standalone':sha(standalone),'existing':sha(existing),'synthetic':sha(synthetic)},'cases':[]}
srv=socketserver.TCPServer(('127.0.0.1',0),partial(http.server.SimpleHTTPRequestHandler,directory=str(dist)));threading.Thread(target=srv.serve_forever,daemon=True).start()
def canon(p):
 d=json.loads(p.read_text());d.pop('updatedAt',None);return d
def svg_canon(p):
 s=p.read_text()
 for pattern,replace in [(r'data-document-revision="[^"]+"','data-document-revision="REVISION"'),(r'&quot;revision&quot;:&quot;[^&]+&quot;','&quot;revision&quot;:&quot;REVISION&quot;'),(r'(floorplan · schema v[0-9]+ · )\d{4}/\d{2}/\d{2} \d{2}:\d{2}:\d{2} JST',r'\1REVISION')]:
  s,n=re.subn(pattern,replace,s);assert n==1,(p.name,pattern,n)
 return s
BOUNDS="""e=>{const br=x=>{const r=x.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height}};
 return {box:br(e),scrollWidth:e.scrollWidth,clientWidth:e.clientWidth,controls:[...e.querySelectorAll('button,select,summary')].filter(x=>x.getClientRects().length).map(br)};}"""
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('P1B_CHROMIUM','/tmp/gk-chromium/chromium'),args=['--no-sandbox','--disable-gpu','--disable-webgl'],headless=True)
 for wid,hei in [(1440,900),(390,844),(320,720)]:
  if os.environ.get('FLOORPLAN_QA_WIDTHS') and wid not in [int(x) for x in os.environ['FLOORPLAN_QA_WIDTHS'].split(',')]:continue
  p=out/str(wid);p.mkdir(exist_ok=True);c=browser.new_context(viewport={'width':wid,'height':hei},accept_downloads=True)
  pg=c.new_page();pg.set_default_timeout(12000);r={'width':wid,'errors':[],'states':{},'exports':{}};report['cases'].append(r);pg.on('pageerror',lambda e:r['errors'].append(str(e)))
  def right():
   b=pg.get_by_role('button',name='編集パネルを開く',exact=True)
   if b.count()==1 and b.is_visible():b.click()
  def close():
   d=pg.get_by_role('dialog',name='編集と検証',exact=True)
   if d.count()==1 and d.is_visible():d.get_by_role('button',name='編集パネルを閉じる',exact=True).click();return
   b=pg.get_by_role('button',name='編集パネルを閉じる',exact=True)
   if b.count()==1 and b.is_visible():b.click()
  def tab(n):right();pg.get_by_role('tab',name=n,exact=True).click()
  def check_tab():right();pg.locator('#right-tab-check').click()
  def load(file):
   tab('出力');pg.locator('input[type=file][accept*="json"]').set_input_files(str(file));pg.get_by_role('button',name='読み込んで置き換える',exact=True).click()
   pg.locator('#right-tab-edit').click();close();pg.locator('button[data-group-value="plan"]').click()
  def download(label,name):
   tab('出力')
   with pg.expect_download(timeout=30000) as d:pg.get_by_role('button',name=re.compile('^'+re.escape(label))).click()
   f=p/name;d.value.save_as(str(f));r['exports'][name]={'sha':sha(f),'bytes':f.stat().st_size};return f
  def json_save(n):return download('JSON プロジェクト保存',n)
  def snap(n,loc=None):
   if loc is not None:loc.scroll_into_view_if_needed()
   pg.wait_for_timeout(100);pg.screenshot(path=str(p/(n+'.png')))
  def panel():check_tab();return pg.locator('[data-role="tenant-constraint-audit"]')
  def open_panel(a):
   b=a.get_by_role('button',name=re.compile('^テナント配置参考レビュー'));assert b.get_attribute('aria-expanded')=='false';b.click()
   assert b.get_attribute('aria-expanded')=='true';assert '参考・法令／貸主承認なし' in a.inner_text()
  def bounds(a,key):
   m=a.evaluate(BOUNDS);r['states'][key]=m;assert m['box']['left']>=-1 and m['box']['right']<=wid+1 and m['scrollWidth']<=m['clientWidth']+2,(key,'overflow')
   assert all(x['height']>=43.5 and x['left']>=m['box']['left']-1 and x['right']<=m['box']['right']+1 for x in m['controls']),(key,'controls bounds')
  try:
   pg.goto('http://127.0.0.1:'+str(srv.server_address[1]));load(standalone);assert panel().count()==0
   load(synthetic);before=json_save('before.json');svg0=download('SVG図面','before.svg');csv0=download('什器表CSV','before.csv');a=panel()
   assert a.count()==1 and a.locator('[data-fixture-id]').count()==0;open_panel(a)
   rows=a.locator('li[data-fixture-id]');assert rows.count()==8
   assert a.get_by_text(re.compile('現在階 9什器')).count()==1
   assert a.locator('button[aria-pressed="true"]').count()==0, 'unexpected selection'
   assert pg.locator('[data-role="selected-fixture-dimension-label"]').count()==0
   bounds(a,'initial');snap('00-summary',a.locator('.tap-audit-toggle'))
   a.get_by_role('button',name='次へ',exact=True).click();assert rows.count()==1
   snap('01-page2',a.locator('.tap-audit-pages'));a.get_by_role('button',name='前へ',exact=True).click();assert rows.count()==8
   a.get_by_label('絞り込み',exact=True).select_option('geometric-conflict');assert rows.count()==2
   stock=a.locator('li[data-fixture-id="fixture-apparel-smalltop-checkout-stock"]');case=a.locator('li[data-fixture-id="fixture-apparel-smalltop-checkout-showcase"]')
   assert stock.count()==case.count()==1;assert stock.get_attribute('data-audit-state')==case.get_attribute('data-audit-state')=='geometric-conflict'
   stock.get_by_role('button',name=re.compile('参考詳細$')).click();details=stock.locator('[data-role="tenant-audit-detail"]')
   assert details.is_visible();t=details.inner_text()
   assert '貸主固定物との立体重複' in t and '参考高さ上限超過' in t and '上端 2100 mm' in t and '未確認・要確認' in t
   stock.get_by_text(re.compile('^貸主固定物参照')).click();stock.get_by_text(re.compile('^高さ制約参照')).click()
   assert '重複高 0.1 mm' in details.inner_text() and '上限との差 -0.1 mm' in details.inner_text()
   bounds(a,'stockDetail');snap('02-stock-fixed-height',details.locator('[data-role="tenant-audit-conflicts"]'))
   case.get_by_role('button',name=re.compile('参考詳細$')).click();assert stock.locator('[data-role="tenant-audit-detail"]').count()==0
   details=case.locator('[data-role="tenant-audit-detail"]');t=details.inner_text()
   for term in ['区画外へ越境','共用エリアとの平面重複','賃貸境界外','共用エリア出典未確認','未確認・要確認']:assert term in t,term
   case.get_by_text(re.compile('^境界辺ごとの距離・所有')).click();case.get_by_text(re.compile('^共用エリア参照')).click()
   assert '所有未確認' in details.inner_text();bounds(a,'caseDetail');snap('03-crossing-common-unknown',details.locator('[data-role="tenant-audit-unknowns"]'))
   a.get_by_label('絞り込み',exact=True).select_option('review-required');assert rows.count()==7
   a.get_by_label('絞り込み',exact=True).select_option('no-geometric-conflict-reference');assert rows.count()==0 and '該当する行なし' in a.inner_text()
   a.get_by_label('絞り込み',exact=True).select_option('geometric-conflict')
   case=a.locator('li[data-fixture-id="fixture-apparel-smalltop-checkout-showcase"]');choose=case.get_by_role('button',name=re.compile('を図面で選択$'));assert choose.get_attribute('aria-pressed')=='false';choose.click()
   assert pg.locator('#right-tab-edit').get_attribute('aria-selected')=='true'
   selected=pg.locator('[data-role="selected-fixture-dimension-label"][data-fixture-id="fixture-apparel-smalltop-checkout-showcase"]')
   # Existing annotation layer can hide label at small view; verify exact inspector name and then return to audit selected state.
   assert pg.get_by_text('61-830-39-2 ラテラルショーケース（黒・ガラス棚4枚・閉扉）',exact=True).count()>0 or selected.count()>0 or pg.locator('#right-tabpanel input').evaluate_all("es=>es.some(e=>e.value==='61-830-39-2 ラテラルショーケース（黒・ガラス棚4枚・閉扉）')")
   snap('04-selected');a=panel();open_panel(a);case=a.locator('li[data-fixture-id="fixture-apparel-smalltop-checkout-showcase"]')
   assert case.get_by_role('button',name=re.compile('を図面で選択$')).get_attribute('aria-pressed')=='true'
   r['manualSelectionOnly']=True
   after=json_save('after.json');svg1=download('SVG図面','after.svg');csv1=download('什器表CSV','after.csv')
   assert canon(before)==canon(after) and svg_canon(svg0)==svg_canon(svg1) and csv0.read_bytes()==csv1.read_bytes()
   r['jsonAndNormalExportsUnchanged']=True;assert not r['errors'];r['pass']=True
  except Exception as exc:r['pass']=False;r['errors'].append(str(exc));pg.screenshot(path=str(p/'error.png'))
  finally:c.close()
 browser.close();srv.shutdown();srv.server_close()
(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
assert report['cases'] and all(c.get('pass') for c in report['cases']),report
