"""Actual 2D mobile footprint toolbar A0/B. Desktop pixel exact, mobile 1/2 rows;
real existing authoring/cancel/valid independent hole commit/Undo, controls and accessibility.
No WebGL/native device/legal certification."""
import argparse,copy,hashlib,json,re,traceback,threading,http.server,socketserver,functools
from pathlib import Path
from PIL import Image,ImageChops
from playwright.sync_api import sync_playwright
a=argparse.ArgumentParser();a.add_argument('dist',type=Path);a.add_argument('--expected-build',required=True);a.add_argument('--lane',choices=['A0','B'],required=True);a.add_argument('--baseline-receipt',type=Path);a.add_argument('--out',type=Path,required=True);a.add_argument('--widths',nargs='+',type=int,choices=[1440,390,320],default=[1440,390,320]);args=a.parse_args()
out=args.out.resolve();out.mkdir(parents=True,exist_ok=False)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(args.dist/'index.html')==args.expected_build==('c44c66785f5285cd7995c0237898a8480b1f09700aa1abe4e9baf802dc726e44'if args.lane=='A0'else'd8650950e84709a93f5da917b731c1b6dd51d63c4839dd6a3788f4d1bc414b17')
source=Path('/tmp/nkb120-drawing-candidate/actual-2d-p3i-v3/loaded.json');assert sha(source)=='e5e58e0f5fb2c102c5056fc69f12846f1d1f44035853aa361e84e67166042ca7'
doc=json.loads(source.read_text());assert len(doc['fixtures'])==11 and len(doc['zones'])==4 and len(doc['levels'])==1 and doc['project']['frontage']==8 and doc['project']['depth']==12
empty=copy.deepcopy(doc)
for k in ('fixtures','fixtureTypes','assets','zones','walls','openings','ceilings','obstacles','underlays','verticalConnections'):empty[k]=[]
empty['project'].pop('planningReference',None);empty['project']['id']='qa-toolbar-hole-empty';empty['project']['name']='QA 外形操作（空区画）'
locked=copy.deepcopy(doc);locked['levels'][0]['locked']=True
inputs={}
for k,v in [('empty',empty),('locked',locked)]:
 p=out/(k+'.json');p.write_text(json.dumps(v,ensure_ascii=False,sort_keys=True));inputs[k]=sha(p)
report={'lane':args.lane,'build':args.expected_build,'widths':args.widths,'sourceSha':sha(source),'syntheticInputs':inputs,'clock':'2026-12-25T13:35:00.000Z','scope':'Actual Chromium 2D emulation, desktop screenshot exact; mobile coarse touch viewport, not physical device/Windows/IME/GPU/installation approval. Empty QA footprint commit only.','runs':{},'pass':False}
base=json.loads(args.baseline_receipt.read_text())if args.baseline_receipt else None
if args.lane=='B':assert base and base['pass'] and all(base[k]==report[k]for k in ('widths','sourceSha','syntheticInputs','clock'))
def canon(p):d=json.loads(p.read_text());d.pop('updatedAt',None);return d
def pixel_equal(a,b):
 a=Image.open(a).convert('RGB');b=Image.open(b).convert('RGB');return a.size==b.size and ImageChops.difference(a,b).getbbox() is None
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(args.dist.resolve())));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright()as pw:
 b=pw.chromium.launch(executable_path='/tmp/gk-chromium/chromium',headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage'])
 try:
  for w in args.widths:
   h={1440:900,390:844,320:720}[w];mobile=w<=480;sub=out/str(w);sub.mkdir();r={'checks':{},'metrics':{},'exports':{},'errors':[],'screens':{}};report['runs'][str(w)]=r
   ctx=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=mobile,has_touch=mobile,accept_downloads=True);page=ctx.new_page();page.clock.set_fixed_time(report['clock']);page.set_default_timeout(20000);page.on('pageerror',lambda e:r['errors'].append(str(e)))
   svg=page.locator('.editor2d-svg');tools=page.get_by_role('toolbar',name='2D表示・スナップ設定',exact=True)
   trigger=tools.locator('.mobile-footprint-tools-trigger');group=tools.locator('.mobile-footprint-tools-group')
   outer=tools.locator('[data-footprint-outer-toggle]');hole=tools.locator('[data-footprint-hole-toggle]');shell=tools.locator('[data-shell-edit-toggle]')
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
     if q.count()and q.is_visible():q.get_by_role('button',name='編集パネルを閉じる',exact=True).click()
     q.wait_for(state='hidden');page.locator('.panel-scrim').wait_for(state='hidden')
   def load(path):
    right('出力');page.locator('input[type=file][accept*="json"]').set_input_files(str(path));btn('読み込んで置き換える').click();right('編集');close_right();page.locator('button[data-group-value="plan"]').click();btn('図面全体を表示').click()
   def save(label,name):
    right('出力')
    with page.expect_download(timeout=45000)as e:page.get_by_role('button',name=re.compile('^'+re.escape(label))).click()
    p=sub/name;e.value.save_as(str(p));r['exports'][name]={'sha':sha(p),'bytes':p.stat().st_size};return p
   def normal(prefix):return {ext:save(label,prefix+'.'+ext)for label,ext in [('JSON プロジェクト保存','json'),('SVG図面','svg'),('DXF','dxf'),('什器表CSV','csv')]}
   def fit_and_close(tab='編集'):
    right(tab);close_right();btn('図面全体を表示').click();page.wait_for_timeout(150)
   def snap(name):
    page.wait_for_timeout(120);p=sub/(name+'.png');page.screenshot(path=str(p));r['screens'][name]=sha(p);return p
   def trans():return svg.locator(':scope > g[transform]').first.get_attribute('transform')
   def measure():
    return tools.evaluate("""t=>{
      const box=e=>{const b=e.getBoundingClientRect();return {left:b.left,top:b.top,right:b.right,bottom:b.bottom,width:b.width,height:b.height}};
      const a=[...t.querySelectorAll('button')].map(e=>({label:e.getAttribute('aria-label'),title:e.title,short:e.getAttribute('aria-keyshortcuts'),pressed:e.getAttribute('aria-pressed'),disabled:e.disabled,visible:!!e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden',...box(e)}));
      const shown=a.filter(e=>e.visible),ys=[];for(const e of shown)if(!ys.some(y=>Math.abs(y-e.top)<=2))ys.push(e.top);
      return {toolbar:box(t),buttons:a,visible:shown.map(e=>e.label),rows:ys.length,scrollWidth:t.scrollWidth,clientWidth:t.clientWidth,pageWidth:document.documentElement.scrollWidth};
    }""")
   def bounds(k):
    m=measure();b=m['toolbar'];shown=[x for x in m['buttons']if x['visible']];ck(k+'-bounds',b['left']>=-1 and b['right']<=w+1 and m['scrollWidth']<=m['clientWidth']+1 and m['pageWidth']<=w+1 and all(x['left']>=b['left']-1 and x['right']<=b['right']+1 for x in shown),m)
    if mobile:ck(k+'-44px',all(x['width']>=43.5 and x['height']>=43.5 for x in shown))
    return m
   def shot_and_metrics(k):
    m=bounds(k);r.setdefault('layouts',{})[k]=m;p=snap(k)
    if base:
     old=base['runs'][str(w)]['layouts'][k]
     # Only visible mobile layout differs; desktop original buttons all same exact positions.
     if not mobile:
      def no_new(x):return {**x,'buttons':[v for v in x['buttons']if v['label']not in ('外形編集ツールを開く','外形編集ツールを閉じる','外形編集中：外形編集ツール表示中')]}
      ck(k+'-desktop-layout-exact',no_new(m)==no_new(old));ck(k+'-desktop-pixels-exact',pixel_equal(p,args.baseline_receipt.parent/str(w)/(k+'.png')))
     else:
      ck(k+'-mobile-height-down44',old['toolbar']['height']-m['toolbar']['height']>=44,{'old':old['toolbar'],'new':m['toolbar']})
      ck(k+'-row-limit',m['rows']<=(1 if k=='default' else 2),m['rows'])
    return m
   def key(k):svg.focus();page.keyboard.press(k)
   def cancel():
    key('Escape');page.wait_for_function("!document.querySelector('.editor2d-svg')?.hasAttribute('data-footprint-authoring-mode')")
   def history(k):close_right();key(k);page.wait_for_timeout(150)
   def tap_world(x,y):
    p=svg.locator(':scope > g[transform]').first.evaluate("(g,p)=>{let q=new DOMPoint(p[0],p[1]).matrixTransform(g.getScreenCTM());return {x:q.x,y:q.y}}",[x,y])
    hit=page.evaluate("(p)=>document.elementFromPoint(p.x,p.y)?.closest('svg.editor2d-svg')!==null",p);ck('world-hit-'+str(len(r['checks'])),hit,p)
    # Public pointer location, no internal state or runtime scripts.
    if mobile:page.touchscreen.tap(p['x'],p['y'])
    else:page.mouse.click(p['x'],p['y'])
   def props():
    return {x.get_attribute('aria-label'):x.get_attribute('title')for x in tools.get_by_role('button').all()if x.is_visible()}
   try:
    page.goto('http://127.0.0.1:'+str(srv.server_address[1]));load(source)
    before=normal('before');d0=canon(before['json']);ck('source-exact',d0=={k:v for k,v in doc.items()if k!='updatedAt'})
    fit_and_close();key('Escape');m=shot_and_metrics('default')
    ck('common-visible-single',all(len([x for x in m['visible']if (x or '').startswith(label)])==1 for label in ['マグネットスナップ','グリッド表示','図面を縮小','図面を拡大','図面全体を表示']))
    if args.lane=='B'and mobile:
     ck('closed-default',trigger.is_visible()and trigger.get_attribute('aria-expanded')=='false'and not outer.is_visible()and not hole.is_visible()and not shell.is_visible())
     pre=trans();trigger.focus();page.keyboard.press('Enter');ck('enter-open',group.get_attribute('data-expanded')=='true'and all(x.is_visible()for x in (outer,hole,shell)));bounds('expanded');snap('expanded')
     ck('open-no-pan',trans()==pre);trigger.focus();page.keyboard.press('Tab');ck('tab-to-original-outer',outer.evaluate('e=>document.activeElement===e'))
     page.keyboard.press('Shift+Tab');ck('shift-tab-to-trigger',trigger.evaluate('e=>document.activeElement===e'))
     page.keyboard.press('Space');ck('space-close',trigger.get_attribute('aria-expanded')=='false'and trans()==pre)
     trigger.click();outer.focus();page.keyboard.press('Escape');ck('escape-closes-focus',trigger.get_attribute('aria-expanded')=='false'and trigger.evaluate('e=>document.activeElement===e'))
    else:ck('legacy-authoring-visible',all(x.is_visible()for x in (outer,hole,shell)))
    # Common actual one-click actions preserve view/data after restoring.
    pre=trans();btn('図面を縮小').click();ck('zoom-out',trans()!=pre);btn('図面を拡大').click();btn('図面全体を表示').click()
    grid=btn('グリッド表示');snapbtn=tools.get_by_role('button',name=re.compile('^マグネットスナップ'))
    for name,q in [('grid',grid),('snap',snapbtn)]:
     was=q.get_attribute('aria-pressed');q.click();ck(name+'-toggle',q.get_attribute('aria-pressed')!=was);q.click();ck(name+'-restore',q.get_attribute('aria-pressed')==was)
    # Selected ordinary fixture: existing overlap remains 1-click and named.
    f=page.locator('#floorplan-editor-fixture-'+doc['fixtures'][-1]['id']);f.focus();f.press('Enter');m=shot_and_metrics('selected')
    overlap=tools.get_by_role('button',name='選択什器に重なる什器を選択',exact=True);ck('overlap-visible',overlap.is_visible());overlap.click();ck('overlap-opens',overlap.get_attribute('aria-expanded')=='true');overlap.click();ck('overlap-closes',overlap.get_attribute('aria-expanded')=='false')
    key('Escape')
    # Existing keyboard O/H/B: no active authoring can be hidden on mobile.
    for k in ['o','h','b']:
     key(k)
     if k!='b':page.wait_for_function("k=>document.querySelector('.editor2d-svg')?.getAttribute('data-footprint-authoring-mode')===k",arg={'o':'outer','h':'hole'}[k])
     else:ck('shell-active',shell.get_attribute('aria-pressed')=='true')
     ck(k+'-active-controls-visible',all(x.is_visible()for x in (outer,hole,shell)))
     if args.lane=='B'and mobile:ck(k+'-active-forced-open',group.get_attribute('data-expanded')=='true'and trigger.is_disabled()and trigger.get_attribute('aria-expanded')=='true')
     snap(k+'-active')
     if k!='b':cancel()
     else:key('b');ck('shell-toggle-off',shell.get_attribute('aria-pressed')=='false')
     if args.lane=='B'and mobile:ck(k+'-keyboard-cancel-closes',trigger.get_attribute('aria-expanded')=='false')
    after=normal('noop')
    for ext in before:ck('noop-export:'+ext,before[ext].read_bytes()==after[ext].read_bytes())
    # Empty independent plan: genuine H ring commit at exact interior coordinates.
    load(out/'empty.json');eb=save('JSON プロジェクト保存','empty-before.json');e0=canon(eb);fit_and_close()
    key('h');page.wait_for_function("document.querySelector('.editor2d-svg')?.getAttribute('data-footprint-authoring-mode')==='hole'")
    for i,(x,y) in enumerate([(3,5),(4,5),(4,6),(3,6)]):
     tap_world(x,y);page.wait_for_function("n=>document.querySelector('.editor2d-svg')?.getAttribute('data-footprint-authoring-points')===String(n)",arg=i+1)
    snap('hole-four-vertices');key('Enter');page.wait_for_function("!document.querySelector('.editor2d-svg')?.hasAttribute('data-footprint-authoring-mode')")
    committed=save('JSON プロジェクト保存','hole-committed.json');e1=canon(committed)
    fp=e1['project']['footprint'];over=[x for x in fp['levelOverrides']if x['levelId']==e0['levels'][0]['id']]
    # Avoid guessing internal ID; assert genuine 4-point hole in active override,
    # exact world meters and preserved base/other model fields.
    def findholes(o):
     if isinstance(o,dict):return [h for h in o.get('holes',[])]+[h for k,v in o.items()if k!='holes'for h in findholes(v)]
     if isinstance(o,list):return [h for v in o for h in findholes(v)]
     return []
    holes=findholes(fp);ck('one-exact-hole',len(holes)==1 and {(p['x'],p['y'])for p in holes[0]['points']}=={(3,5),(4,5),(4,6),(3,6)},holes)
    ck('base-footprint-unchanged',fp['base']==e0['project']['footprint']['base'])
    ck('other-design-fields-unchanged',{k:v for k,v in e1.items()if k!='project'}=={k:v for k,v in e0.items()if k!='project'} and {k:v for k,v in e1['project'].items()if k!='footprint'}=={k:v for k,v in e0['project'].items()if k!='footprint'})
    r['committedCanonical']=e1
    history('Control+z');u=save('JSON プロジェクト保存','hole-undo.json');ck('one-hole-undo-exact',canon(u)==e0)
    history('Control+y');rr=save('JSON プロジェクト保存','hole-redo.json');ck('one-hole-redo-exact',canon(rr)==e1)
    if base:ck('cross-hole-commit-exact',e1==base['runs'][str(w)]['committedCanonical'])
    # Read-only viewing keeps original disabled authoring buttons, common controls.
    close_right();page.locator('button[data-group-value="viewing"]').click()
    if args.lane=='B'and mobile:trigger.click()
    ck('viewing-authoring-disabled',all(x.is_disabled()for x in (outer,hole,shell)));ck('viewing-fit-enabled',btn('図面全体を表示').is_enabled())
    snap('viewing-protected')
    close_right();page.locator('button[data-group-value="editing"]').click();load(out/'locked.json');fit_and_close()
    if args.lane=='B'and mobile and trigger.get_attribute('aria-expanded')=='false':trigger.click()
    ck('locked-authoring-disabled',all(x.is_disabled()for x in (outer,hole,shell)))
    ck('no-page-errors',not r['errors'])
    if base:
     for name,v in r['exports'].items():ck('cross-export:'+name,v==base['runs'][str(w)]['exports'][name])
   except Exception as e:r['errors'].append(str(e));r['traceback']=traceback.format_exc();snap('HOLD')
   finally:ctx.close();(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
 finally:b.close();srv.shutdown();srv.server_close()
report['pass']=len(report['runs'])==len(args.widths)and all(not r['errors']and all(r['checks'].values())for r in report['runs'].values())
(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));print(json.dumps({'pass':report['pass'],'checks':sum(len(r['checks'])for r in report['runs'].values()),'errors':{k:r['errors']for k,r in report['runs'].items()if r['errors']}},ensure_ascii=False));raise SystemExit(0 if report['pass']else 1)
