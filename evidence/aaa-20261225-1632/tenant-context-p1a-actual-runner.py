"""P1a tenant context authoring actual QA. Synthetic QA files only; no WebGL, no private APIs.
Usage: python p1a-actual.py DIST [OUTPUT_DIR]; optional FLOORPLAN_QA_WIDTHS=1440,390,320.
Requires existing public UI-importable synthetic docs from M1/M24 proof.
"""
from pathlib import Path
from functools import partial
import json,sys,re,hashlib,http.server,socketserver,threading,os
from playwright.sync_api import sync_playwright
dist=Path(sys.argv[1]).resolve()
out=Path(sys.argv[2] if len(sys.argv)>2 else '/tmp/tenant-p1a-ui-actual').resolve();out.mkdir(parents=True,exist_ok=True)
standalone=Path(os.environ.get('P1A_STANDALONE','/tmp/tenant-context-m1-ui-scratch/matching-fixtures/inline-standalone.json'))
existing=Path(os.environ.get('P1A_EXISTING','/workspace/scratch/ccdb7c42ce26/m24-concept-proof/inline.json'))
assert standalone.is_file() and existing.is_file()
srv=socketserver.TCPServer(('127.0.0.1',0),partial(http.server.SimpleHTTPRequestHandler,directory=str(dist)));threading.Thread(target=srv.serve_forever,daemon=True).start()
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
report={'scope':'P1a 合成QA・施設/施工/規約/法令/貸主承認なし。2Dのみ','buildSha':sha(dist/'index.html'),'fixtureHashes':{'standalone':sha(standalone),'existing':sha(existing)},'cases':[]}
def canon(p,strip=False):
 d=json.loads(p.read_text());d.pop('updatedAt',None)
 if strip:d['project'].pop('tenantContext',None)
 return d
def svg_canon(p):
 s=p.read_text()
 for pattern,replace in [(r'data-document-revision="[^"]+"','data-document-revision="REVISION"'),(r'&quot;revision&quot;:&quot;[^&]+&quot;','&quot;revision&quot;:&quot;REVISION&quot;'),(r'(floorplan · schema v[0-9]+ · )\d{4}/\d{2}/\d{2} \d{2}:\d{2}:\d{2} JST',r'\1REVISION')]:
  s,n=re.subn(pattern,replace,s);assert n==1,(p.name,pattern,n)
 return s
BOUNDS="""e=>{const br=x=>{const r=x.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height}};
 const body=e.querySelector('.tc-author-body'),foot=e.querySelector('footer');
 return {box:br(e),body:br(body),foot:br(foot),scrollWidth:body.scrollWidth,clientWidth:body.clientWidth,scrollHeight:body.scrollHeight,clientHeight:body.clientHeight,
 controls:[...e.querySelectorAll('input,select,button')].filter(x=>x.getClientRects().length).map(br),activeInside:e.contains(document.activeElement)};}"""
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('P1A_CHROMIUM','/tmp/gk-chromium/chromium'),args=['--no-sandbox','--disable-gpu','--disable-webgl'],headless=True)
 for wid,hei in [(1440,900),(390,844),(320,720)]:
  if os.environ.get('FLOORPLAN_QA_WIDTHS') and wid not in [int(x) for x in os.environ['FLOORPLAN_QA_WIDTHS'].split(',')]:continue
  p=out/str(wid);p.mkdir(exist_ok=True);c=browser.new_context(viewport={'width':wid,'height':hei},accept_downloads=True)
  pg=c.new_page();pg.set_default_timeout(12000)
  r={'width':wid,'errors':[],'states':{},'exports':{}};report['cases'].append(r);pg.on('pageerror',lambda e:r['errors'].append(str(e)))
  def right():
   b=pg.get_by_role('button',name='編集パネルを開く',exact=True)
   if b.count()==1 and b.is_visible():b.click()
  def close():
   d=pg.get_by_role('dialog',name='編集と検証',exact=True)
   if d.count()==1 and d.is_visible():d.get_by_role('button',name='編集パネルを閉じる',exact=True).click();return
   b=pg.get_by_role('button',name='編集パネルを閉じる',exact=True)
   if b.count()==1 and b.is_visible():b.click()
  def tab(n):right();pg.get_by_role('tab',name=n,exact=True).click()
  def load(file):
   tab('出力');pg.locator('input[type=file][accept*="json"]').set_input_files(str(file));pg.get_by_role('button',name='読み込んで置き換える',exact=True).click()
   tab('編集');close();pg.locator('button[data-group-value="plan"]').click()
  def download(label,name):
   tab('出力')
   with pg.expect_download(timeout=30000) as d:pg.get_by_role('button',name=re.compile('^'+re.escape(label))).click()
   f=p/name;d.value.save_as(str(f));r['exports'][name]={'sha':sha(f),'bytes':f.stat().st_size};return f
  def json_save(n):return download('JSON プロジェクト保存',n)
  def snap(n):pg.wait_for_timeout(100);pg.screenshot(path=str(p/(n+'.png')))
  def entry():tab('表示');return pg.locator('[data-role="tenant-context-author-entry"]')
  def open_form(kind):
   b=entry().get_by_role('button',name='施設内区画を'+kind,exact=True);assert b.is_enabled();b.click()
   dlg=pg.locator('dialog.tc-author-dialog[open]');dlg.wait_for(state='visible');return dlg,b
  def btn(d,n):return d.get_by_role('button',name=n,exact=True)
  def select(d,n,v):d.get_by_label(n,exact=True).select_option(v)
  def bounds(d,key):
   m=d.evaluate(BOUNDS);r['states'][key]=m
   assert m['box']['left']>=-1 and m['box']['right']<=wid+1 and m['box']['top']>=-1 and m['box']['bottom']<=hei+1,(key,'outside viewport')
   assert m['body']['height']>50 and m['foot']['bottom']<=hei+1 and m['scrollWidth']<=m['clientWidth']+2,(key,'scroll overflow')
   assert all(x['height']>=43.5 and x['left']>=m['box']['left']-1 and x['right']<=m['box']['right']+1 for x in m['controls']),(key,'input dimensions')
   assert m['activeInside'],(key,'focus escaped')
  def history(button,key):
   b=pg.get_by_role('button',name=button,exact=True)
   if b.count()==1 and b.is_visible():assert b.is_enabled();b.click()
   else:close();pg.locator('.editor2d-svg').focus();pg.keyboard.press(key)
   pg.wait_for_timeout(150)
  def set_edge(d,i,role,owner,ev='unknown'):
   select(d,f'境界辺 {i} 役割',role);select(d,f'境界辺 {i} 所有',owner);select(d,f'境界辺 {i} 資料 出典の状態',ev)
  try:
   pg.goto('http://127.0.0.1:'+str(srv.server_address[1]));load(standalone)
   before=json_save('new-before.json');assert 'tenantContext' not in canon(before)['project'];svg0=download('SVG図面','new-before.svg');csv0=download('什器表CSV','new-before.csv')
   d,op=open_form('追加');save=btn(d,'参考区画を保存');assert save.is_disabled();assert d.get_by_label('区画資料 出典の状態',exact=True).input_value()==''
   btn(d,'頂点').click();assert d.get_by_text('頂点はまだありません。',exact=False).is_visible();snap('00-blank')
   for i in range(4):btn(d,'末尾に頂点を追加').click()
   coords=[(0,0),('8000.1',0),('8000.1',12000),(0,12000)]
   for i,(x,y) in enumerate(coords,1):
    d.get_by_label(f'頂点 {i} X mm',exact=True).fill(str(x));d.get_by_label(f'頂点 {i} Y mm',exact=True).fill(str(y))
   d.get_by_label('頂点 2 X mm',exact=True).fill('8000.12');assert save.is_disabled();assert d.get_by_label('頂点 2 X mm',exact=True).get_attribute('aria-invalid')=='true'
   d.get_by_label('頂点 2 X mm',exact=True).fill('8000.1');bounds(d,'vertices');snap('01-vertices')
   btn(d,'境界辺').click()
   assert d.get_by_label('境界辺 1 役割',exact=True).input_value()=='' and d.get_by_label('指定正面辺',exact=True).input_value()==''
   for i,role,owner in [(1,'service','unknown'),(2,'party-wall','landlord'),(3,'mall-front','tenant'),(4,'unknown','unknown')]:set_edge(d,i,role,owner)
   front=d.get_by_label('指定正面辺',exact=True);option=front.locator('option').nth(2).get_attribute('value');assert option.startswith('id:');front.select_option(option)
   bounds(d,'edges');snap('02-ownership')
   btn(d,'区画・資料').click();d.get_by_label('施設名',exact=True).fill('合成施設P1a');d.get_by_label('区画名',exact=True).fill('区画P1a')
   assert save.is_disabled();select(d,'区画資料 出典の状態','reference');assert save.is_disabled();d.get_by_label('資料名',exact=True).fill('合成資料・未承認')
   assert save.is_enabled();bounds(d,'createReady');snap('03-create-ready')
   save.click();d.wait_for(state='hidden');assert op.evaluate('e=>document.activeElement===e')
   after=json_save('new-after.json');created=canon(after)['project']['tenantContext'];assert canon(after,True)==canon(before,True)
   assert [(v['x'],v['y']) for v in created['vertices']]==[(0,0),(8.0001,0),(8.0001,12),(0,12)];assert created['primaryFrontEdgeId']==option[3:];assert created['evidence']['state']=='reference';assert all(e['evidence']=={'state':'unknown'} for e in created['edges']);assert len({e['id'] for e in created['edges']})==4
   svg1=download('SVG図面','new-after.svg');csv1=download('什器表CSV','new-after.csv');assert svg_canon(svg0)==svg_canon(svg1) and csv0.read_bytes()==csv1.read_bytes()
   history('元に戻す','Control+z');assert canon(json_save('new-undo.json'))==canon(before)
   history('やり直す','Control+y');assert canon(json_save('new-redo.json'))==canon(after)
   r['createOneUndoRedoAndNormalOutputExact']=True
   # Existing layout references intentionally retained, not projected to new edge.
   load(existing);old=json_save('existing-before.json');old_doc=canon(old);old_ctx=old_doc['project']['tenantContext'];assert old_ctx['primaryFrontEdgeId']=='inline-e2'
   assert len(old_doc['project']['tenantFrontageLayouts'])==1
   d,op=open_form('編集');save=btn(d,'参考区画を保存');assert save.is_disabled();btn(d,'頂点').click();btn(d,'頂点 4 を削除').click()
   btn(d,'境界辺').click();set_edge(d,3,'mall-front','unknown');select(d,'指定正面辺','none')
   btn(d,'区画・資料').click();select(d,'区画資料 出典の状態','unknown')
   impact=d.locator('[data-role="tenant-context-impact"]');assert impact.is_visible();assert 'inline-e2' in impact.inner_text() and 'm24-layout-inline-e2' in impact.inner_text();assert save.is_disabled()
   btn(d,'影響一覧へ').click();bounds(d,'impact');snap('04-impact')
   btn(d,'この影響を確認した').click();assert save.is_enabled()
   # Any edit removes acknowledgement and re-requires the exact impact.
   d.get_by_label('区画名',exact=True).fill('変更検証');assert save.is_disabled()
   pg.keyboard.press('Escape');assert d.get_by_text('入力中の案を破棄しますか？',exact=False).is_visible();snap('05-discard')
   btn(d,'案を破棄').click();d.wait_for(state='hidden');assert canon(json_save('cancelled.json'))==old_doc
   d,op=open_form('編集');save=btn(d,'参考区画を保存');btn(d,'頂点').click();btn(d,'頂点 4 を削除').click()
   btn(d,'境界辺').click();set_edge(d,3,'mall-front','unknown');select(d,'指定正面辺','none');btn(d,'区画・資料').click();select(d,'区画資料 出典の状態','unknown')
   btn(d,'影響一覧へ').click();btn(d,'この影響を確認した').click();assert save.is_enabled();save.click();d.wait_for(state='hidden')
   changed=json_save('existing-after.json');new_doc=canon(changed);new_ctx=new_doc['project']['tenantContext'];assert canon(changed,True)==canon(old,True)
   assert new_ctx['id']==old_ctx['id'] and len(new_ctx['vertices'])==3 and new_ctx['primaryFrontEdgeId'] is None
   assert [e['id'] for e in new_ctx['edges'][:2]]==['inline-e0','inline-e1'];assert all(new_ctx[k]==old_ctx[k] for k in ['commonAreas','fixedReferences','heightLimits','utilityHandoffs'])
   assert new_doc['project']['tenantFrontageLayouts']==old_doc['project']['tenantFrontageLayouts']
   history('元に戻す','Control+z');assert canon(json_save('existing-undo.json'))==old_doc
   history('やり直す','Control+y');assert canon(json_save('existing-redo.json'))==new_doc
   r['impactCancelAndOneUndoRedo']=True
   # No private state changes: actual lock and browsing controls.
   e=entry();pg.locator('#active-level-panel').get_by_label('ロック',exact=True).check();assert e.get_by_role('button',name='施設内区画を編集',exact=True).is_disabled();snap('06-locked')
   pg.locator('#active-level-panel').get_by_label('ロック',exact=True).uncheck()
   e=entry();close();pg.locator('button[data-group-value="viewing"]').click()
   e=entry();assert e.get_by_role('button',name='施設内区画を編集',exact=True).is_disabled();snap('07-viewing')
   close();pg.locator('button[data-group-value="editing"]').click();assert entry().get_by_role('button',name='施設内区画を編集',exact=True).is_enabled()
   r['lockAndViewingDisabled']=True
   # Actual stale external mutation is deliberately not bypassed: native modal blocks it.
   # The pure P1a targeted stale-session tests provide exact fingerprint evidence.
   assert not r['errors'],r['errors'];r['pass']=True
  except Exception as exc:r['pass']=False;r['errors'].append(str(exc));pg.screenshot(path=str(p/'error.png'))
  finally:c.close()
 browser.close();srv.shutdown();srv.server_close()
(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
assert all(c.get('pass') for c in report['cases']) and report['cases'],report
