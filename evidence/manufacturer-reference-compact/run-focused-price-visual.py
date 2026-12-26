"""Independent single-case actual explicit F control; original natural-fit divergence remains HOLD."""
import argparse,hashlib,json,threading,http.server,socketserver,functools,re,traceback
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
p=argparse.ArgumentParser();p.add_argument('dist',type=Path);p.add_argument('--source-root',type=Path,required=True);p.add_argument('--expected-build',required=True);p.add_argument('--lane',choices=['A0','B'],required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args()
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
builds={'A0':'a05c7336976918eae6adc087d71b8ead0a3f4df494df6c6f78b0ac49844b2f14','B':'d057305060da1b655f6637faaa8b5599a373aab891ad13dcce2884d61d3552d4'}
assert sha(a.dist/'index.html')==a.expected_build==builds[a.lane]and a.dist.resolve()==(a.source_root/'dist').resolve()
shared={'src/components/Editor2D.tsx':'40f6b0dbc2574f95a3bd36555ca6e73f59d2a4d028e9d141e2a3bdf09866bf40','src/App.tsx':'de302073ae66617edbd54a9ffeaf4a032d1bd1bca339d59cccd3bb5d6407e33d','src/styles.css':'6428962dee6894f16be7b94461d5101927888e9b0b023c88e19ece75e898ec90'}
for f,h in shared.items():assert sha(a.source_root/f)==h
assert sha(a.source_root/'src/components/MetricsPanel.tsx')==('bf5ef786c5c821659fb4350315f8562adb9c4103f330cb376e76f2453ffdd00b'if a.lane=='A0'else'6b7a70ff822b53962cc01dd04b8e7a22d209d3e9f6d2ff049b57e978b10a2ec3')
if a.lane=='B':
 for f,h in {'ManufacturerReferenceBudgetSummary.tsx':'381edea974d9aaf8c2022c72354192a1b3e2c75e8267cbe5202603e3980dd957','ManufacturerReferenceBudgetSummary.css':'a08b09ec0506dd3cfea1684a46624a8fbb88ad4abbe210f605e292313253c22b','ManufacturerReferenceBudgetSummary.test.tsx':'a999a5a2404b001194cb66b4e1e46ab0cf506cb33d45173d44bab834cadf19d3'}.items():assert sha(a.source_root/'src/components'/f)==h
inp=Path('/workspace/scratch/ccdb7c42ce26/sar-es90fu-fl-footer-proof/actual-2d/base-loaded.json');assert sha(inp)=='ed9b459d5503893a2f56e8cd7794c83ba0507bc612bc5748c24561cdf378a30f'
def canon(f):d=json.loads(f.read_text());d.pop('updatedAt',None);return d
original=canon(inp);assert len(original['fixtures'])==63
fid='fixture-mini-super-rcs612n-bagging-trial-bagging-rcs612n-1';f=next(q for q in original['fixtures']if q['id']==fid);assert [f[k]for k in ('x','y','width','depth','rotation')]==[3.1,18.075,1.825,.6,0]
out=a.out.resolve();out.mkdir(parents=True,exist_ok=False)
r={'scope':'explicit public F selected fixture focus control only; prior natural whole-view/fit divergence remains HOLD, no claim of whole-project fit','lane':a.lane,'build':a.expected_build,'inputSha':sha(inp),'fixtureId':fid,'clock':'2026-12-25T13:35:00.000Z','viewport':[1440,900],'sourcePins':shared,'checks':{},'errors':[],'exports':{},'states':{},'outcome':'HOLD'}
def ck(k,v,d=None):r['checks'][k]=bool(v);assert v,(k,d)
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.dist.resolve())));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright()as pw:
 browser=pw.chromium.launch(executable_path='/tmp/gk-chromium/chromium',headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage']);ctx=browser.new_context(viewport={'width':1440,'height':900},device_scale_factor=1,accept_downloads=True,reduced_motion='reduce');page=ctx.new_page();page.clock.set_fixed_time(r['clock']);page.set_default_timeout(25000);page.on('pageerror',lambda e:r['errors'].append(str(e)))
 svg=page.locator('svg.editor2d-svg');target=page.locator('#floorplan-editor-fixture-'+fid);label=svg.locator('[data-role=selected-fixture-dimension-label]')
 def btn(s):return page.get_by_role('button',name=s,exact=True)
 def tab(s):page.get_by_role('tab',name=s,exact=True).click()
 def save(l,name):
  tab('出力')
  with page.expect_download(timeout=60000)as dl:page.get_by_role('button',name=re.compile('^'+re.escape(l))).click()
  f=out/name;dl.value.save_as(str(f));r['exports'][name]=sha(f);return f
 def normal(tag):return {ext:save(l,tag+'.'+ext)for l,ext in [('JSON プロジェクト保存','json'),('SVG図面','svg'),('DXF','dxf'),('什器表CSV','csv'),('面積表CSV','zones.csv'),('仕様根拠CSV','spec.csv')]}
 def pose():
  return svg.evaluate("""s=>{const g=s.querySelector(':scope > g[transform]'),rect=s.getBoundingClientRect(),m=g?.getCTM(),sm=g?.getScreenCTM(),label=s.querySelector('[data-role=selected-fixture-dimension-label]');const arr=q=>q?[q.a,q.b,q.c,q.d,q.e,q.f]:null;return {transform:g?.getAttribute('transform'),ctm:arr(m),screenCTM:arr(sm),rect:[rect.x,rect.y,rect.width,rect.height],fontStatus:document.fonts.status,selectedId:label?.getAttribute('data-fixture-id')||null,selectedText:label?.textContent||null,clipRootScroll:[scrollX,scrollY]}}""")
 def snapshot(tag,anchor=None,strict=True):
  page.mouse.move(4,4)
  samples=[]
  for _ in range(3):page.wait_for_timeout(500);samples.append(pose())
  stable=all(x==samples[0]for x in samples)and samples[0]['ctm']is not None and samples[0]['fontStatus']=='loaded'
  if strict:ck(tag+'-actual-pose-stable',stable,samples)
  t=samples[-1];whole=out/(tag+'-full.png');im=out/(tag+'-svg.png')
  page.screenshot(path=str(whole),caret='initial');svg.screenshot(path=str(im),caret='initial');post=pose()
  if strict:ck(tag+'-capture-pose-exact',post==t)
  if anchor:ck(tag+'-public-focus-pose-exact',t==anchor['terminal']and post==t)
  r['states'][tag]={'samples':samples,'stable':stable,'terminal':t,'postCapture':post,'fullSha256':sha(whole),'svgSha256':sha(im)}
  return r['states'][tag]
 try:
  page.goto('http://127.0.0.1:'+str(srv.server_address[1]));tab('出力');page.locator('input[type=file][accept*="json"]').set_input_files(str(inp));btn('読み込んで置き換える').click();page.locator('button[data-group-value=plan]').click();tab('指標');page.locator('[data-role=manufacturer-reference-budget]').wait_for()
  snapshot('natural',strict=False) # evidence only, not reused to pass natural viewport equality
  before=normal('before');ck('input-exact',canon(before['json'])==original)
  tab('編集');target.focus();target.press('Enter');expect(target).to_have_attribute('aria-pressed','true');expect(label).to_have_attribute('data-fixture-id',fid);expect(label).to_be_visible()
  prior=pose();svg.focus();page.keyboard.press('f')
  focus=snapshot('explicit-F');ck('public-F-changed-and-selected',focus['terminal']['transform']!=prior['transform']and focus['terminal']['selectedId']==fid)
  tab('指標');panel=page.locator('.metrics');card=panel.locator('[data-role=manufacturer-reference-budget]');scope=panel.get_by_role('group',name='指標の集計範囲を選択')
  for name,tag in [('現在階','active'),('全館','building')]:
   q=scope.get_by_role('button',name=name,exact=True);q.click();expect(q).to_have_attribute('aria-pressed','true');expect(card.locator('[data-role=manufacturer-reference-subtotal]')).to_have_text('—（資料一致単価なし）')
   ck(tag+'-exact-price-counts',all(t in card.text_content()for t in ('新設配置 63件','価格資料一致 0台','メーカー価格未確認 63件','参照条件外 0件','重複ID除外 0件','既設・撤去除外 0件')))
   snapshot(tag,anchor=focus)
   ck(tag+'-actual-SVG-pixel-exact-within-lane',(out/(tag+'-svg.png')).read_bytes()==(out/'explicit-F-svg.png').read_bytes())
  scope.get_by_role('button',name='現在階',exact=True).click()
  after=normal('after');ck('restored-source-exact',canon(after['json'])==original)
  for ext in before:ck('raw-output-exact-'+ext,before[ext].read_bytes()==after[ext].read_bytes())
  ck('no-webgl',page.locator('canvas[aria-label="店舗3Dプレビュー"]').count()==0);ck('no-errors',not r['errors'])
  r['outcome']='EXPLICIT_F_LOCAL_VISUAL_PASS'
 except Exception as e:
  r['errors'].append(str(e));r['traceback']=traceback.format_exc()
  try:page.screenshot(path=str(out/'HOLD.png'),caret='initial')
  except Exception:pass
 finally:
  ctx.close();browser.close();srv.shutdown();srv.server_close();(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2))
print(r['outcome'],r['errors']);raise SystemExit(0 if r['outcome']!='HOLD'else 2)
