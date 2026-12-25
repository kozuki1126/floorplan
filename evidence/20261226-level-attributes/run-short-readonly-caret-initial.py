"""Actual 2D ViewPanel level attributes disclosure A0/B/A1.
SHORT-NAME READ-ONLY comparator only; same pinned NKB sample and tenant reference.
Long-name navigation/Undo/Redo/locking/editing are explicitly unresolved; retain separate original HOLD. This comparator is not full feature approval.
No real-device/Windows/GPU/construction claims."""
import argparse,copy,hashlib,json,re,threading,http.server,socketserver,functools,traceback
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
a=argparse.ArgumentParser();a.add_argument('dist',type=Path);a.add_argument('--expected-build',required=True);a.add_argument('--lane',choices=['A0','B','A1'],required=True);a.add_argument('--baseline-receipt',type=Path);a.add_argument('--out',type=Path,required=True);a.add_argument('--widths',nargs='+',type=int,choices=[1281,390,320],default=[1281,390,320]);args=a.parse_args()
out=args.out.resolve();out.mkdir(parents=True,exist_ok=False);sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(args.dist/'index.html')==args.expected_build
if args.lane in ('A0','A1'):assert args.expected_build=='77924218667049b45a4b6d9b681620e32939817046c1a18557f8c624c964a8ff'
nkb=Path('/tmp/nkb120-drawing-candidate/actual-2d-p3i-v3/loaded.json')
tenant=Path('/workspace/scratch/ccdb7c42ce26/corner-tenant-lease-reference-ui-proof/actual-desktop-A0/inline/1440/before.json')
assert sha(nkb)=='e5e58e0f5fb2c102c5056fc69f12846f1d1f44035853aa361e84e67166042ca7'
assert sha(tenant)=='1220390eb642dbaeb66876e985f1a7a44c4242695547c76ff882f3d2cd10781b'
def canon(p):d=json.loads(p.read_text());d.pop('updatedAt',None);return d
original=canon(nkb);assert len(original['levels'])==1 and len(original['fixtures'])==11
td=canon(tenant);assert td['levels'][0]['elevation']==1.2345 and td['project']['tenantContext']
report={'scope':'Actual Chromium 2D ViewPanel short-name read-only disclosure only, 1281/390/320; long-name navigation and edit/Undo/Redo gate NOT tested here','lane':args.lane,'build':args.expected_build,'widths':args.widths,'inputSha':{'nkb':sha(nkb),'tenant':sha(tenant)},'clock':'2026-12-25T13:35:00.000Z','screenshotCaret':'initial','runs':{},'pass':False,'notAssessed':['long-name navigation/overlapping tabs','level editing','Undo/Redo','lock mutation','full-feature adoption']}
base=json.loads(args.baseline_receipt.read_text())if args.baseline_receipt else None
if args.lane in ('B','A1'):assert base and base['pass'] and base['lane']=='A0' and base['build']=='77924218667049b45a4b6d9b681620e32939817046c1a18557f8c624c964a8ff' and all(base[k]==report[k]for k in ('widths','inputSha','clock','screenshotCaret'))
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(args.dist.resolve())));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright()as pw:
 browser=pw.chromium.launch(executable_path='/tmp/gk-chromium/chromium',headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage'])
 try:
  for w in args.widths:
   h={1281:900,390:844,320:720}[w];mobile=w<=480;sub=out/str(w);sub.mkdir();r={'checks':{},'errors':[],'metrics':{},'exports':{},'states':{},'layouts':{}};report['runs'][str(w)]=r
   ctx=browser.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=mobile,has_touch=mobile,accept_downloads=True,reduced_motion='reduce');page=ctx.new_page();page.clock.set_fixed_time(report['clock']);page.set_default_timeout(25000);page.on('pageerror',lambda e:r['errors'].append(str(e)))
   body=page.locator('#right-tabpanel');view=body.locator('.view-panel');active=view.locator('#active-level-panel');details=active.locator('[data-role="level-attributes-disclosure"]');summary=details.locator('summary');leveltabs=view.get_by_role('tablist',name='編集する階',exact=True)
   def ck(k,v,d=None):
    r['checks'][k]=bool(v)
    if d is not None:r['metrics'][k]=d
    assert v,(k,d)
   def btn(s):return page.get_by_role('button',name=s,exact=True)
   def right(tab):
    q=page.get_by_role('dialog',name='プロジェクト条件とゾーン',exact=True)
    if q.count()and q.is_visible():q.get_by_role('button',name='条件パネルを閉じる',exact=True).click()
    q=btn('編集パネルを開く')
    if q.count()and q.is_visible():q.click()
    page.get_by_role('tab',name=tab,exact=True).click()
   def close_right():
    if mobile:
     q=page.locator('.right-panel[role="dialog"]')
     if q.count()and q.is_visible():q.get_by_role('button',name='編集パネルを閉じる',exact=True).click();q.wait_for(state='hidden');page.locator('.panel-scrim').wait_for(state='hidden')
   def show_view():right('表示');active.wait_for(state='visible')
   def save(label,filename):
    right('出力')
    with page.expect_download(timeout=60000)as dl:page.get_by_role('button',name=re.compile('^'+re.escape(label))).click()
    p=sub/filename;dl.value.save_as(str(p));r['exports'][filename]={'sha':sha(p),'bytes':p.stat().st_size};return p
   def read(tag):
    data=canon(save('JSON プロジェクト保存',tag+'.json'));r['states'][tag]=data;return data
   def normal(tag):return {ext:save(label,tag+'.'+ext)for label,ext in [('JSON プロジェクト保存','json'),('SVG図面','svg'),('DXF','dxf'),('什器表CSV','csv'),('面積表CSV','zones.csv'),('仕様根拠CSV','spec.csv')]}
   def cap(tag):page.wait_for_timeout(150);page.screenshot(path=str(sub/(tag+'.png')),caret='initial')
   def load(p,tag):
    right('出力');page.locator('input[type=file][accept*="json"]').set_input_files(str(p));btn('読み込んで置き換える').click()
    d=read(tag);ck(tag+'-import-exact',d==canon(p));show_view();return d
   def field(k):return active.locator('label.field').filter(has=page.get_by_text(k,exact=True)).locator('input')
   def lock():return active.get_by_role('checkbox')
   def opened():return details.get_attribute('open')is not None
   def ensure(state):
    show_view()
    if args.lane=='B'and opened()!=state:
     summary.click()
     if state:expect(details).to_have_attribute('open','')
     else:expect(details).not_to_have_attribute('open','')
   def num_text(f):
    # Exact source numeric input value without formatting assumptions.
    v=float(f);return str(int(v))if v.is_integer()else str(v)
   def identity(level,tag):
    ck(tag+'-one-name-FL-H',all(field(k).count()==1 for k in ('名称','FL','階高')) and lock().count()==1)
    ck(tag+'-input-name',field('名称').input_value()==level['name'])
    ck(tag+'-input-FL',float(field('FL').input_value())==level['elevation'])
    ck(tag+'-input-height',float(field('階高').input_value())==level['height'])
    ck(tag+'-lock-state',lock().is_checked()==level['locked']and lock().is_visible())
    if args.lane=='B':
     fl=num_text(level['elevation']);height=num_text(level['height'])
     ck(tag+'-full-precise-aria',summary.get_attribute('aria-label')==f'階属性：現在階 {level["name"]}、FL {fl}m、階高 {height}m')
     ck(tag+'-full-name-visible',summary.locator('.level-attributes-disclosure-title').text_content()=='現在階: '+level['name'])
     ck(tag+'-full-FL-H-visible',summary.locator('.level-attributes-disclosure-value').text_content()==f'FL {fl}m · 階高 {height}m')
     ck(tag+'-fields-only-open',all(field(k).is_visible()==opened()for k in ('名称','FL','階高')))
    else:ck(tag+'-old-fields-visible',all(field(k).is_visible()for k in ('名称','FL','階高')))
   def measure(tag):
    show_view();body.evaluate('e=>e.scrollTop=0');page.wait_for_timeout(100)
    m=view.evaluate("""v=>{const b=e=>{const r=e.getBoundingClientRect();return {top:r.top,bottom:r.bottom,height:r.height,width:r.width,left:r.left,right:r.right}};const body=document.querySelector('#right-tabpanel'),r=body.getBoundingClientRect(),card=v.querySelector(':scope > section:first-of-type'),facade=v.querySelector('[data-role=facade-elevation-summary]'),layer=[...v.querySelectorAll('h2')].find(e=>e.textContent==='レイヤー');return {card:b(card),active:b(v.querySelector('#active-level-panel')),facadeOffset:facade.getBoundingClientRect().top-r.top+body.scrollTop,layerOffset:layer.getBoundingClientRect().top-r.top+body.scrollTop,scrollWidth:body.scrollWidth,clientWidth:body.clientWidth,otherSections:[...v.querySelectorAll(':scope > section')].slice(1).map(e=>e.outerHTML),levelTabs:v.querySelector('[aria-label=編集する階]').outerHTML}}""")
    ck(tag+'-no-horizontal-overflow',m['scrollWidth']<=m['clientWidth']+1)
    r['layouts'][tag]=m;cap(tag+'-top')
    layer=view.get_by_role('heading',name='レイヤー',exact=True);layer.scroll_into_view_if_needed();m['layerScroll']=body.evaluate('e=>e.scrollTop');cap(tag+'-layers')
    if base:
     old=base['runs'][str(w)]['layouts'][tag];ck(tag+'-other-sections-exact',m['otherSections']==old['otherSections']and m['levelTabs']==old['levelTabs'])
     if args.lane=='B':
      reduction=old['card']['height']-m['card']['height'];ck(tag+'-card-reduction',reduction>=60,reduction)
      ck(tag+'-facade-reach-reduction',old['facadeOffset']-m['facadeOffset']>=55)
      ck(tag+'-layer-reach-reduction',old['layerOffset']-m['layerOffset']>=55)
     else:ck(tag+'-rollback-layout-exact',m==old)
    return m
   def keyboard(tag):
    if args.lane!='B':return
    summary.focus();summary.press('Enter');expect(details).to_have_attribute('open','')
    for k in ('名称','FL','階高'):
     page.keyboard.press('Tab');ck(tag+'-keyboard-'+k,field(k).evaluate('e=>document.activeElement===e'))
    page.keyboard.press('Tab');ck(tag+'-tab-lock',lock().evaluate('e=>document.activeElement===e'))
    for k in ('階高','FL','名称'):
     page.keyboard.press('Shift+Tab');ck(tag+'-shift-tab-'+k,field(k).evaluate('e=>document.activeElement===e'))
    page.keyboard.press('Shift+Tab');ck(tag+'-shift-tab-summary',summary.evaluate('e=>document.activeElement===e'))
    cap(tag+'-opened');summary.press('Space');expect(details).not_to_have_attribute('open','');ck(tag+'-space-focus',summary.evaluate('e=>document.activeElement===e'))
    ck(tag+'-closed-focusable-no-input-tab',not any(field(k).is_visible()for k in ('名称','FL','階高'))and lock().is_visible())
   try:
    page.goto('http://127.0.0.1:'+str(srv.server_address[1]));close_right();page.locator('button[data-group-value=plan]').click()
    d0=load(nkb,'nkb-loaded');before=normal('nkb-before');show_view();identity(d0['levels'][0],'nkb')
    if args.lane=='B':ck('nkb-initial-closed',not opened());box=summary.bounding_box();ck('summary44',box['height']>=43.5 and box['width']>=43.5,box)
    measure('nkb')
    keyboard('nkb')
    after=normal('nkb-after')
    for ext in before:ck('nkb-noop-'+ext,before[ext].read_bytes()==after[ext].read_bytes())
    ten=load(tenant,'tenant-loaded');tb=normal('tenant-before');show_view();identity(ten['levels'][0],'tenant-precise')
    if args.lane=='B':ck('tenant-closed-exact-FL',not opened());box=summary.bounding_box();ck('tenant-summary44',box['height']>=43.5 and box['width']>=43.5,box);cap('tenant-precise-FL')
    measure('tenant');keyboard('tenant')
    ta=normal('tenant-after')
    for ext in tb:ck('tenant-noop-'+ext,tb[ext].read_bytes()==ta[ext].read_bytes())
    if base:
     br=base['runs'][str(w)];ck('cross-readonly-source-states-exact',r['states']==br['states'])
     for filename,meta in r['exports'].items():ck('cross-raw-output-'+filename,meta==br['exports'][filename])
    ck('no-page-errors',not r['errors'])
   except Exception as e:r['errors'].append(str(e));r['traceback']=traceback.format_exc();cap('HOLD')
   finally:ctx.close();(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
 finally:browser.close();srv.shutdown();srv.server_close()
report['pass']=len(report['runs'])==len(args.widths)and all(not r['errors']and all(r['checks'].values())for r in report['runs'].values())
(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));print(json.dumps({'scope':'short-name read-only only; long/Undo gate unresolved','pass':report['pass'],'checks':sum(len(r['checks'])for r in report['runs'].values()),'errors':{w:r['errors']for w,r in report['runs'].items()}},ensure_ascii=False));raise SystemExit(0 if report['pass']else 1)
