"""Actual 2D selected-label projection A0/B/A1 (public inputs only).
No WebGL/real device/Windows certification; synthetic overlap is disposable QA."""
import argparse,copy,hashlib,json,re,threading,http.server,socketserver,functools,traceback,math
from pathlib import Path
from PIL import Image,ImageChops
from playwright.sync_api import sync_playwright,expect
a=argparse.ArgumentParser();a.add_argument('dist',type=Path);a.add_argument('--expected-build',required=True);a.add_argument('--lane',choices=['A0','B','A1'],required=True);a.add_argument('--baseline-receipt',type=Path);a.add_argument('--out',type=Path,required=True);a.add_argument('--widths',nargs='+',type=int,choices=[1440,390,320],default=[1440,390,320]);args=a.parse_args()
out=args.out.resolve();out.mkdir(parents=True,exist_ok=False)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();assert sha(args.dist/'index.html')==args.expected_build
assert args.expected_build==('d0fa6ce7ad81dd6c974693311c26e2ee31b8e435b931a0d699a5610916595b47' if args.lane in ('A0','A1') else 'bfd71e9ea41d49ac2f546db1d69aaeb8660631c741511759c7d96c000b541b59')
source=Path('/tmp/nkb120-drawing-candidate/actual-2d-p3i-v3/loaded.json');assert sha(source)=='e5e58e0f5fb2c102c5056fc69f12846f1d1f44035853aa361e84e67166042ca7'
doc=json.loads(source.read_text());assert len(doc['fixtures'])==11 and len(doc['zones'])==4
source_fixture=doc['fixtures'][-1];peer=doc['fixtures'][-2];assert all(f['placementMode']=='floor' and not f.get('supportFixtureId')for f in (source_fixture,peer))
over=copy.deepcopy(doc);over['project']['id']='qa-direct-focus-overlap';over['project']['name']='QA 重なり選択拡大';over['project'].pop('planningReference',None)
over['fixtures'][-2].update({k:over['fixtures'][-1][k]for k in ('x','y','rotation')})
overfile=out/'synthetic-overlap.json';overfile.write_text(json.dumps(over,ensure_ascii=False,sort_keys=True))
locked=copy.deepcopy(doc);locked['project']['id']='qa-direct-focus-locked';locked['levels'][0]['locked']=True
lockedfile=out/'synthetic-locked.json';lockedfile.write_text(json.dumps(locked,ensure_ascii=False,sort_keys=True))
report={'scope':'Actual 2D existing focus routes, label projection only; A0/A1 diagnostic old behavior, B strict','lane':args.lane,'build':args.expected_build,'widths':args.widths,'sourceSha':sha(source),'syntheticSha':{'overlap':sha(overfile),'locked':sha(lockedfile)},'clock':'2026-12-25T13:35:00.000Z','runs':{},'pass':False}
base=json.loads(args.baseline_receipt.read_text())if args.baseline_receipt else None
if args.lane in ('B','A1'):assert base and base['nonLabelPass'] and base['diagnosticComplete'] and base['lane']=='A0' and base['build']=='d0fa6ce7ad81dd6c974693311c26e2ee31b8e435b931a0d699a5610916595b47'and all(base[k]==report[k]for k in ('widths','sourceSha','syntheticSha','clock'))
def canon(p):d=json.loads(p.read_text());d.pop('updatedAt',None);return d
def equal_pixels(a,b,box):
 a=Image.open(a).convert('RGB').crop(box);b=Image.open(b).convert('RGB').crop(box)
 return a.size==b.size and ImageChops.difference(a,b).getbbox()is None
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(args.dist.resolve())));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright()as pw:
 b=pw.chromium.launch(executable_path='/tmp/gk-chromium/chromium',headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage'])
 try:
  for w in args.widths:
   h={1440:900,390:844,320:720}[w];mobile=w<=480;sub=out/str(w);sub.mkdir();r={'checks':{},'errors':[],'metrics':{},'exports':{},'layouts':{},'focus':{},'overlap':{},'labelFailures':[]};report['runs'][str(w)]=r
   ctx=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=mobile,has_touch=mobile,accept_downloads=True,reduced_motion='reduce');page=ctx.new_page();page.clock.set_fixed_time(report['clock']);page.set_default_timeout(20000);page.on('pageerror',lambda e:r['errors'].append(str(e)))
   svg=page.locator('.editor2d-svg');tools=page.get_by_role('toolbar',name='2D表示・スナップ設定',exact=True);overlap=tools.get_by_role('button',name='選択什器に重なる什器を選択',exact=True);panel=page.locator('.fixture-overlap-panel');focus=page.get_by_role('button',name='選択什器を拡大',exact=True)
   outer=tools.locator('[data-footprint-outer-toggle]');hole=tools.locator('[data-footprint-hole-toggle]');shell=tools.locator('[data-shell-edit-toggle]')
   def ck(k,v,d=None):
    r['checks'][k]=bool(v)
    if d is not None:r['metrics'][k]=d
    assert v,(k,d)
   def label_ck(k,v,result):
    r['checks'][k]=bool(v);r['metrics'][k]=result
    if not v:
     r['labelFailures'].append(k);snap('HOLD-'+k)
     if args.lane=='B':raise AssertionError((k,result))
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
    right('出力');page.locator('input[type=file][accept*="json"]').set_input_files(str(path));btn('読み込んで置き換える').click();right('編集');close_right();page.locator('button[data-group-value="plan"]').click();fit()
   def save(label,name):
    right('出力')
    with page.expect_download(timeout=45000)as e:page.get_by_role('button',name=re.compile('^'+re.escape(label))).click()
    p=sub/name;e.value.save_as(str(p));r['exports'][name]={'sha':sha(p),'bytes':p.stat().st_size};return p
   def normal(tag):return {ext:save(label,tag+'.'+ext)for label,ext in [('JSON プロジェクト保存','json'),('SVG図面','svg'),('DXF','dxf'),('什器表CSV','csv')]}
   fit_count=0
   def fit():
    # Exact public SVG transform convergence, not a new product action or
    # relaxed matrix comparator. Bounded: a still-moving fit fails closed.
    global fit_count
    btn('図面全体を表示').click()
    previous=trans();stable=0;observed=[previous]
    for _ in range(14):
     page.wait_for_timeout(120);current=trans();observed.append(current)
     stable=stable+1 if current==previous else 0
     previous=current
     if stable>=3:break
    fit_count+=1
    ck('fit-settled-'+str(fit_count),stable>=3,observed)
   def snap(tag):
    page.wait_for_timeout(120);p=sub/(tag+'.png');page.screenshot(path=str(p));return p
   def key(k):svg.focus();page.keyboard.press(k);page.wait_for_timeout(120)
   def trans():return svg.locator(':scope > g[transform]').first.get_attribute('transform')
   def measure():
    return tools.evaluate("""t=>{const box=e=>{const b=e.getBoundingClientRect();return {left:b.left,top:b.top,right:b.right,bottom:b.bottom,width:b.width,height:b.height}};const a=[...t.querySelectorAll('button')].map(e=>({label:e.getAttribute('aria-label'),title:e.title,short:e.getAttribute('aria-keyshortcuts'),pressed:e.getAttribute('aria-pressed'),disabled:e.disabled,visible:!!e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden',...box(e)}));const shown=a.filter(e=>e.visible),ys=[];for(const e of shown)if(!ys.some(y=>Math.abs(y-e.top)<=2))ys.push(e.top);return {toolbar:box(t),buttons:a,visible:shown.map(e=>e.label),rows:ys.length,scrollWidth:t.scrollWidth,clientWidth:t.clientWidth,pageWidth:document.documentElement.scrollWidth}}""")
   def layout(tag,selected=False):
    # Freeze public pointer/hover phase before the exact toolbar pixel proof.
    # This deliberately retains keyboard focus, and compares that state too.
    page.mouse.move(2,2);page.wait_for_timeout(250)
    m=measure();tb=m['toolbar'];shown=[b for b in m['buttons']if b['visible']]
    m['matrix']=trans()
    m['interaction']=tools.evaluate("""t=>({hover:t.matches(':hover'),hoverButtons:[...t.querySelectorAll('button:hover')].map(b=>b.getAttribute('aria-label')),focus:document.activeElement?.getAttribute('aria-label')??document.activeElement?.tagName,focusVisible:document.activeElement?.matches(':focus-visible')??false})""")
    ck(tag+'-pointer-neutral',not m['interaction']['hover'] and not m['interaction']['hoverButtons'])
    ck(tag+'-bounds',tb['left']>=-1 and tb['right']<=w+1 and m['scrollWidth']<=m['clientWidth']+1 and m['pageWidth']<=w+1 and all(x['left']>=tb['left']-1 and x['right']<=tb['right']+1 for x in shown))
    if mobile:ck(tag+'-44px',all(x['width']>=43.5 and x['height']>=43.5 for x in shown))
    box=(round(tb['left']),round(tb['top']),round(tb['right']),round(tb['bottom']))
    p0=snap(tag+'-stable1');p=snap(tag)
    ck(tag+'-in-lane-pixels-stable',equal_pixels(p0,p,box))
    ck(tag+'-in-lane-matrix-stable',trans()==m['matrix'])
    r['layouts'][tag]=m
    if base:
     old=base['runs'][str(w)]['layouts'][tag]
     ck(tag+'-toolbar-layout-exact',m==old)
     ck(tag+'-toolbar-pixels-exact',equal_pixels(p,args.baseline_receipt.parent/str(w)/(tag+'.png'),box))
    return m
   def choose(f):
    loc=page.locator('#floorplan-editor-fixture-'+f['id']);loc.focus();loc.press('Enter');expect(loc).to_have_attribute('aria-pressed','true')
    return loc
   def tap(loc):
    loc.tap()if mobile else loc.click()
   def camera(f,tag):
    label=svg.locator('[data-role="selected-fixture-dimension-label"]');expect(label).to_have_attribute('data-fixture-id',f['id'])
    result=svg.evaluate("""(e,f)=>{
     const g=e.querySelector(':scope > g[transform]'),r=e.getBoundingClientRect(),t=document.querySelector('.editor2d-tools').getBoundingClientRect(),s=document.querySelector('.editor2d-status').getBoundingClientRect();
     const cx=f.x+f.width/2,cy=f.y+f.depth/2,a=f.rotation*Math.PI/180,c=Math.cos(a),si=Math.sin(a);
     const points=[[-f.width/2,-f.depth/2],[f.width/2,-f.depth/2],[f.width/2,f.depth/2],[-f.width/2,f.depth/2]].map(p=>new DOMPoint(cx+p[0]*c-p[1]*si,cy+p[0]*si+p[1]*c).matrixTransform(g.getScreenCTM()));
     const safe={left:r.left+16,right:r.right-16,top:Math.max(r.top+16,t.bottom+16),bottom:Math.min(r.bottom-16,s.top-16)},b={left:Math.min(...points.map(p=>p.x)),right:Math.max(...points.map(p=>p.x)),top:Math.min(...points.map(p=>p.y)),bottom:Math.max(...points.map(p=>p.y))};
     const le=e.querySelector('[data-role=selected-fixture-dimension-label]'),l=le.getBoundingClientRect(),logical=e.querySelector('[data-role=selected-fixture-dimension-fit-proxy]')||le;
     const rect=v=>({left:v.left,right:v.right,top:v.top,bottom:v.bottom});
     let local=null,projection=null;try{const m=logical.getBBox(),ctm=g.getScreenCTM(),p=new DOMPoint(m.x,m.y).matrixTransform(ctm),q=new DOMPoint(m.x+m.width,m.y+m.height).matrixTransform(ctm);local={x:m.x,y:m.y,width:m.width,height:m.height};projection={left:p.x,right:q.x,top:p.y,bottom:q.y};}catch{}
     return {matrix:g.getAttribute('transform'),safe,bounds:b,label:rect(l),visibility:getComputedStyle(le).visibility,anchor:le.getAttribute('data-label-anchor')||'preferred',labelText:le.textContent,original:{local,projection,rendered:rect(logical.getBoundingClientRect())},active:e===document.activeElement,selected:le.getAttribute('data-fixture-id')};
    }""",f)
    q=result['safe'];bb=result['bounds'];lb=result['label']
    ck(tag+'-label-text-nonempty',bool(result['labelText'] and result['labelText'].strip()))
    ck(tag+'-safe-bounds',bb['left']>=q['left']-1 and bb['right']<=q['right']+1 and bb['top']>=q['top']-1 and bb['bottom']<=q['bottom']+1,result)
    label_ck(tag+'-label-visible',result['visibility']=='visible' and result['anchor']!='hidden' and lb['right']>lb['left'] and lb['bottom']>lb['top'] and lb['left']>=q['left']-1 and lb['right']<=q['right']+1 and lb['top']>=q['top']-1 and lb['bottom']<=q['bottom']+1 and not (lb['left']<bb['right'] and lb['right']>bb['left'] and lb['top']<bb['bottom'] and lb['bottom']>bb['top']),result)
    ck(tag+'-focus-return',result['active']and result['selected']==f['id']and overlap.get_attribute('aria-expanded')=='false')
    r['focus'][tag]=result;snap(tag)
    return result
   def apply_focus(f,tag,via):
    fit();pre=trans()
    if via=='keyboard':key('f')
    else:
     if via=='legacy' or via=='open-panel':tap(overlap);expect(overlap).to_have_attribute('aria-expanded','true')
     # Public button, always one instance in either route.
     ck(tag+'-single-action',focus.count()==1 and focus.is_visible())
     tap(focus)
    page.wait_for_timeout(180);ck(tag+'-real-zoom',trans()!=pre)
    return camera(f,tag)
   def core(camera):return {k:camera[k]for k in ('matrix','safe','bounds','active','selected','labelText')}
   def check_focus_pair(f,tag):
    first=apply_focus(f,tag+'-pointer','legacy')
    keyboard=apply_focus(f,tag+'-F','keyboard');ck(tag+'-F-pointer-camera-exact',core(first)==core(keyboard))
    open_route=apply_focus(f,tag+'-open-panel','open-panel');ck(tag+'-open-panel-camera-exact',core(first)==core(open_route))
    if base:
     for route in ['pointer','F','open-panel']:ck(tag+'-cross-camera-exact-'+route,core(r['focus'][tag+'-'+route])==core(base['runs'][str(w)]['focus'][tag+'-'+route]))
   try:
    page.goto('http://127.0.0.1:'+str(srv.server_address[1]));load(source)
    before=normal('before');ck('source-exact',canon(before['json'])==canon(source));right('編集');close_right();fit();key('Escape');layout('default')
    ck('no-selection-no-focus',focus.count()==0)
    choose(source_fixture);fit();layout('selected',True)
    ck('existing-focus-still-panel-only',tools.get_by_role('button',name='選択什器を拡大',exact=True).count()==0)
    check_focus_pair(source_fixture,'normal')
    tap(overlap);expect(overlap).to_have_attribute('aria-expanded','true');ck('ordinary-overlap-empty','別の什器はありません' in panel.inner_text());panel.focus();page.keyboard.press('Escape');expect(overlap).to_have_attribute('aria-expanded','false');ck('overlap-Escape-restores',overlap.evaluate('e=>document.activeElement===e'))
    key('Escape');fit()
    for k in ['o','h','b']:
     draft_before=trans();key(k)
     if k!='b':page.wait_for_function("k=>document.querySelector('.editor2d-svg')?.getAttribute('data-footprint-authoring-mode')===k",arg={'o':'outer','h':'hole'}[k])
     else:expect(shell).to_have_attribute('aria-pressed','true')
     ck(k+'-active-controls-visible',all(x.is_visible()for x in (outer,hole,shell)));ck(k+'-none-focus',focus.count()==0);m=layout(k+'-active');ck(k+'-draft-camera-unchanged',m['matrix']==draft_before,{'before':draft_before,'after':m['matrix']})
     if k!='b':key('Escape');page.wait_for_function("!document.querySelector('.editor2d-svg')?.hasAttribute('data-footprint-authoring-mode')")
     else:key('b');expect(shell).to_have_attribute('aria-pressed','false')
    after=normal('after')
    for ext in before:ck('source-noop-'+ext,before[ext].read_bytes()==after[ext].read_bytes())
    # Actual candidate overlap rows/IDs and selection must remain exact.
    load(overfile);ob=normal('over-before');ck('overlap-input-exact',canon(ob['json'])==canon(overfile));right('編集');close_right();fit();choose(source_fixture)
    tap(overlap);expect(overlap).to_have_attribute('aria-expanded','true')
    rows=panel.locator('[data-overlap-candidate-id]').evaluate_all("""b=>b.map(e=>({id:e.dataset.overlapCandidateId,aria:e.getAttribute('aria-label'),text:e.innerText}))""")
    ck('real-overlap-peer',peer['id']in [x['id']for x in rows],rows);r['overlap']['rows']=rows;snap('positive-overlap')
    if base:ck('cross-overlap-identities-exact',rows==base['runs'][str(w)]['overlap']['rows'])
    tap(panel.locator('[data-overlap-candidate-id="'+peer['id']+'"]'));expect(page.locator('#floorplan-editor-fixture-'+peer['id'])).to_have_attribute('aria-pressed','true');ck('select-peer-and-close',overlap.get_attribute('aria-expanded')=='false');check_focus_pair(over['fixtures'][-2],'overlap-peer')
    oe=normal('over-after')
    for ext in ob:ck('overlap-noop-'+ext,ob[ext].read_bytes()==oe[ext].read_bytes())
    # Viewing and level-locked route remain explicit view-only focus.
    close_right();page.locator('button[data-group-value="viewing"]').click();choose(over['fixtures'][-2]);check_focus_pair(over['fixtures'][-2],'viewing')
    ck('viewing-no-write',canon(save('JSON プロジェクト保存','viewing.json'))==canon(ob['json']))
    close_right();page.locator('button[data-group-value="editing"]').click();load(lockedfile);choose(source_fixture);check_focus_pair(source_fixture,'locked');ck('locked-no-write',canon(save('JSON プロジェクト保存','locked.json'))==canon(lockedfile))
    if base:
     for filename,v in r['exports'].items():ck('cross-export:'+filename,v==base['runs'][str(w)]['exports'][filename])
    ck('no-page-errors',not r['errors'])
   except Exception as e:r['errors'].append(str(e));r['traceback']=traceback.format_exc();snap('HOLD')
   finally:ctx.close();(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
 finally:b.close();srv.shutdown();srv.server_close()
report['diagnosticComplete']=len(report['runs'])==len(args.widths) and all(not r['errors']for r in report['runs'].values())
report['nonLabelPass']=report['diagnosticComplete'] and all(all(v for k,v in r['checks'].items()if not k.endswith('-label-visible'))for r in report['runs'].values())
report['pass']=report['nonLabelPass']and all(not r['labelFailures']for r in report['runs'].values())
(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));print(json.dumps({'pass':report['pass'],'checks':sum(len(r['checks'])for r in report['runs'].values()),'errors':{k:r['errors']for k,r in report['runs'].items()if r['errors']}},ensure_ascii=False));raise SystemExit(0 if report['pass']else 1)
