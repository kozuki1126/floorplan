"""Public import + read-only dedicated SVG actual A/B, exactly pinned builds. 2D only; fixed Date for byte comparisons, no WebGL."""
import argparse,json,hashlib,re,traceback,threading,http.server,socketserver,functools
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
p=argparse.ArgumentParser();p.add_argument('dist',type=Path);p.add_argument('--mode',choices=['A0','B'],required=True);p.add_argument('--inputs',type=Path,required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--baseline',type=Path);p.add_argument('--widths',nargs='+',type=int,choices=[1440,390,320],default=[1440,390,320]);p.add_argument('--negatives',action='store_true');a=p.parse_args()
PINS={'A0':'f026069c07429fa624976cf03e213120cac8cc7689ce09e16c73767998011c61','B':'d29f5c4f76fe844679409d7417d21be1396ee898f84664c861a36c280a12e23a'};sha=lambda q:hashlib.sha256(q.read_bytes()).hexdigest();assert sha(a.dist/'index.html')==PINS[a.mode];inp=a.inputs.resolve();out=a.out.resolve();out.mkdir(parents=True,exist_ok=False);baseline=json.loads(a.baseline.read_text())if a.baseline else None;assert a.mode=='A0'or (baseline and baseline['pass'] and baseline['mode']=='A0'and baseline['widths']==a.widths and baseline['buildSha256']==PINS['A0']);assert not(a.negatives and a.mode!='B')
receipt={'scope':'Synthetic canonical loaded sources; native hosted Chromium 2D only. Independent A3 reference SVG, no JIS/construction/lease/landlord/clearance/physical printer or native GPU approval. Fixed Date for paired raw outputs, actual timers.','clock':'2026-12-25T13:35:00.000Z','mode':a.mode,'buildSha256':PINS[a.mode],'widths':a.widths,'runs':{},'inputs':{}}
for name in ['inline','corner']:
 f=inp/(name+'-input-receipt.json');meta=json.loads(f.read_text());assert meta['referenceOriginalExact']and meta['contextExact']and meta['levelsExact'];receipt['inputs'][name]={'doc':sha(inp/(name+'-project.json')),'canonicalReference':sha(inp/(name+'-canonical-reference.svg')),'generatorReceipt':sha(f),'fixtureExactInGenerator':meta['fixtureExact']}
if baseline:assert baseline['inputs']==receipt['inputs']
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.dist.resolve())));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright()as pw:
 b=pw.chromium.launch(executable_path='/tmp/gk-chromium/chromium',headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage']);closed=False
 def run(name,w,negative=False):
  sub=out/name/str(w);sub.mkdir(parents=True);key=name+'/'+str(w);r={'checks':{},'details':{},'files':{},'errors':[],'downloads':[]};receipt['runs'][key]=r
  c=b.new_context(viewport={'width':w,'height':{1440:900,390:844,320:720}[w]},accept_downloads=True);page=c.new_page();page.clock.set_fixed_time(receipt['clock']);page.set_default_timeout(25000);page.on('pageerror',lambda e:r['errors'].append(str(e)));page.on('download',lambda d:r['downloads'].append(d.suggested_filename))
  def ck(k,v,d=None):
   r['checks'][k]=bool(v)
   if d is not None:r['details'][k]=d
   assert v,(k,d)
  def btn(s):return page.get_by_role('button',name=s,exact=True)
  def right(tab):
   left=page.get_by_role('dialog',name='プロジェクト条件とゾーン',exact=True)
   if left.count()and left.is_visible():left.get_by_role('button',name='条件パネルを閉じる',exact=True).click()
   q=btn('編集パネルを開く')
   if q.count()and q.is_visible():q.click()
   page.get_by_role('tab',name=tab,exact=True).click()
  def snap(s):page.wait_for_timeout(180);page.screenshot(path=str(sub/(s+'.png')))
  def save(label,name,tab='出力'):
   right(tab);q=page.get_by_role('button',name=re.compile('^'+re.escape(label)));before=len(r['downloads'])
   with page.expect_download(timeout=60000)as dl:q.click()
   f=sub/name;dl.value.save_as(str(f));r['files'][name]={'sha256':sha(f),'bytes':f.stat().st_size};ck('one-download:'+name,len(r['downloads'])==before+1);return f
  def ordinary(prefix):
   for label,ext in [('JSON プロジェクト保存','json'),('SVG図面','svg'),('DXF','dxf'),('什器表CSV','fixtures.csv'),('面積表CSV','zones.csv')]:save(label,prefix+'.'+ext)
  def open_reference():
   right('表示');panel=page.locator('[data-role=tenant-context-panel]');expect(panel).to_be_visible();toggle=panel.get_by_role('button',name='施設内テナント参照を表示',exact=True)
   if toggle.get_attribute('aria-pressed')=='false':toggle.click()
   return panel,toggle
  try:
   page.goto('http://127.0.0.1:'+str(srv.server_address[1]));right('出力');source=inp/(name+'-project.json');page.locator('input[type=file][accept*="json"]').set_input_files(str(source));btn('読み込んで置き換える').click();right('編集')
   # Actual mobile drawer scrim intercepts plan toolbar until the public close action.
   # Snapshot before dismissal, compare byte-exact to the existing post-dismissal export.
   preclose=None
   if w<1280:
    preclose=save('JSON プロジェクト保存','pre-drawer-close.json');right('編集')
    drawer=page.get_by_role('dialog',name='編集と検証',exact=True);expect(drawer).to_be_visible();drawer.get_by_role('button',name='編集パネルを閉じる',exact=True).click()
    expect(page.locator('.panel-scrim')).to_have_count(0);ck('mobile-public-drawer-close-scrim-absent',page.locator('.panel-scrim').count()==0)
   page.locator('button[data-group-value="plan"]').click();btn('図面全体を表示').click()
   if negative:
    before=save('JSON プロジェクト保存','before.json');
    if preclose is not None:ck('public-drawer-close-json-exact',preclose.read_bytes()==before.read_bytes())
    n=len(r['downloads']);right('表示');panel=page.locator('[data-role=tenant-context-panel]')
    if name=='standalone':ck('standalone-no-tenant-card',panel.count()==0 and page.locator('[data-role=tenant-lease-reference-download]').count()==0);snap('standalone-card-absent')
    else:
     panel,toggle=open_reference();card=panel.locator('[data-role=tenant-lease-reference-download]');expect(card).to_be_visible();q=card.get_by_role('button',name='協議図 A3参考SVGを保存',exact=True);ck('geometry-hold-no-action',card.get_attribute('data-output-state')=='hold'and not q.is_enabled()and 'A3 1:50・1:100・1:200の物理尺度' in card.inner_text() and '出力なし'in card.inner_text());card.scroll_into_view_if_needed();snap('scale-HOLD')
    ck('negative-no-auto-download',len(r['downloads'])==n);after=save('JSON プロジェクト保存','after.json');ck('negative-json-exact',before.read_bytes()==after.read_bytes())
   else:
    ordinary('before');
    if preclose is not None:ck('public-drawer-close-json-exact',preclose.read_bytes()==(sub/'before.json').read_bytes())
    d=json.loads((sub/'before.json').read_text());expected=json.loads((inp/(name+'-input-receipt.json')).read_text())['parsedScene'];ck('actual-context-exact',d['project']['tenantContext']==expected['context']);ck('actual-levels-exact',d['levels']==expected['levels']);ck('actual-fixture-exact',d['fixtures']==expected['fixtures'],{'actual':d['fixtures'],'expected':expected['fixtures']} if d['fixtures']!=expected['fixtures'] else None);ck('actual-authored-architecture-exact',all(d[k]==expected.get(k,[])for k in ['walls','openings','ceilings']));before_count=len(r['downloads']);panel,toggle=open_reference();card=panel.locator('[data-role=tenant-lease-reference-download]')
    ck('open-no-auto-download',len(r['downloads'])==before_count)
    if a.mode=='A0':ck('baseline-independent-card-absent',card.count()==0);snap('baseline-reference')
    else:
     expect(card).to_be_visible();q=card.get_by_role('button',name='協議図 A3参考SVGを保存',exact=True);ck('ready-reference-scope',card.get_attribute('data-output-state')=='ready'and card.get_attribute('data-audit-state')=='reference-only'and q.is_enabled());text=card.inner_text();expected_area={'inline':('96','32'),'corner':('76','44')}[name];pure_meta=json.loads((inp/(name+'-input-receipt.json')).read_text())['result'];ck('area-scale-unknown-visible',all(x in text for x in ['施工申請不可','契約面積・有効通路幅は未確認',f'図上の区画 {expected_area[0]} m²',f'共用 {expected_area[1]} m²',f'1:{pure_meta["scale"]}',f'設備引込位置未確認 {pure_meta["omittedUtilityLocationCount"]}件','什器は図示せず','通常平面図・正面展開・数量/費用書類とは別']),text)
     warning=card.locator('.tenant-frontage-svg-warning');ck('warning-aria-describedby',q.get_attribute('aria-describedby')==warning.get_attribute('id'));card.scroll_into_view_if_needed();snap('reference-card-warning');toggle.focus();page.keyboard.press('Tab');ck('keyboard-tab-to-save',q.evaluate('(e)=>document.activeElement===e'));q.scroll_into_view_if_needed();box=q.bounding_box();cb=card.bounding_box();wb=warning.bounding_box();metrics=q.evaluate("e=>({buttonClient:e.clientWidth,buttonScroll:e.scrollWidth,cardClient:e.closest('[data-role=tenant-lease-reference-download]').clientWidth,cardScroll:e.closest('[data-role=tenant-lease-reference-download]').scrollWidth,documentWidth:document.documentElement.scrollWidth,viewportWidth:innerWidth})");ck('responsive-visible-44-no-overflow',box['height']>=44 and box['x']>=-1 and box['x']+box['width']<=w+1 and box['y']>=0 and box['y']+box['height']<=page.viewport_size['height'] and metrics['buttonScroll']<=metrics['buttonClient']+1 and metrics['cardScroll']<=metrics['cardClient']+1 and metrics['documentWidth']<=w+1,{'button':box,'card':cb,'warning':wb,'scroll':metrics});snap('reference-card-focus');n=len(r['downloads'])
     with page.expect_download(timeout=60000)as dl:q.press('Enter')
     artifact=sub/'lease-reference.a3.svg';dl.value.save_as(str(artifact));r['files'][artifact.name]={'sha256':sha(artifact),'bytes':artifact.stat().st_size};ck('one-explicit-svg-download',len(r['downloads'])==n+1 and dl.value.suggested_filename.startswith('tenant-lease_')and dl.value.suggested_filename.endswith('_参考・施工申請不可.svg'),dl.value.suggested_filename);ck('actual-svg-original-pure-byte-exact',artifact.read_bytes()==(inp/(name+'-canonical-reference.svg')).read_bytes(),{'actual':sha(artifact),'canonical':sha(inp/(name+'-canonical-reference.svg'))});expect(card.get_by_role('status')).to_have_text('参考SVGの保存を開始しました。');snap('reference-card-saved');
     if w<1280:
      # Public mobile drawer Escape owns capture; close parent and restore its opener.
      n=len(r['downloads']);q.press('Escape');expect(page.get_by_role('dialog',name='編集と検証',exact=True)).to_have_count(0);expect(page.locator('.panel-scrim')).to_have_count(0);expect(btn('編集パネルを開く')).to_be_focused();ck('mobile-escape-closes-drawer-restores-opener',page.locator('.panel-scrim').count()==0 and btn('編集パネルを開く').evaluate('(e)=>document.activeElement===e') and len(r['downloads'])==n);snap('mobile-escape-restored')
     else:
      q.press('Escape');ck('escape-closes-reference',panel.locator('[data-role=tenant-lease-reference-download]').count()==0 and toggle.get_attribute('aria-pressed')=='false')
    ordinary('after')
    for ext in ('json','svg','dxf','fixtures.csv','zones.csv'):
     f=sub/('before.'+ext);g=sub/('after.'+ext);ck('within-raw-exact:'+ext,f.read_bytes()==g.read_bytes());
     if baseline:
      prior=Path(a.baseline).parent/name/str(w);ck('cross-build-before-raw-exact:'+ext,f.read_bytes()==(prior/f.name).read_bytes());ck('cross-build-after-raw-exact:'+ext,g.read_bytes()==(prior/g.name).read_bytes())
   ck('no-webgl-canvas',page.locator('canvas[aria-label="店舗3Dプレビュー"]').count()==0);ck('no-page-errors',not r['errors'],r['errors']);r['pass']=True
  except Exception as e:
   r['pass']=False;r['failure']=str(e);r['traceback']=traceback.format_exc();
   try:snap('HOLD')
   except:pass
   raise
  finally:c.close()
 try:
  for name in ['inline','corner']:
   for w in a.widths:run(name,w)
  if a.negatives:
   for name in ['standalone','scale-hold']:run(name,1440 if 1440 in a.widths else a.widths[-1],True)
  receipt['pass']=True
 except Exception as e:receipt['pass']=False;receipt['failure']=repr(e)
 finally:b.close();closed=True;srv.shutdown();srv.server_close()
(out/'receipt.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n');print(json.dumps({'pass':receipt['pass'],'checks':sum(len(r['checks'])for r in receipt['runs'].values()),'errors':{k:v.get('failure')for k,v in receipt['runs'].items()if not v.get('pass')}},ensure_ascii=False));raise SystemExit(0 if receipt['pass']else 2)
