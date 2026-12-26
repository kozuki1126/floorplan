"""Independent public actual 3D section-box controls layout QA in 2D; no WebGL or app instrumentation."""
import argparse,copy,hashlib,json,re,threading,http.server,socketserver,functools,traceback
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
p=argparse.ArgumentParser();p.add_argument('dist',type=Path);p.add_argument('--expected-build',required=True);p.add_argument('--source-root',type=Path,required=True);p.add_argument('--input',type=Path,required=True);p.add_argument('--lane',choices=['A0','B','A1'],required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--widths',nargs='+',choices=[1440,1281,390,320],type=int,default=[1440,1281,390,320]);a=p.parse_args()
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest();assert sha(a.dist/'index.html')==a.expected_build
if a.lane!='B':assert a.expected_build=='d0df0e6d0126b0b05b61e20650750d79bb9c8f1dcbc49b193e8ea86a53915797'
assert sha(a.input)=='289e1cd911e34fa0ff3ce58de68bc370f91f83e5f14b976e502bcac2bfa7aaa2'
assert sha(a.source_root/'src/components/ViewPanel.tsx')==('0e0868c44e66808e2cebae956c79c3ab8794b95a6cc79919dcdff01afffa8d07'if a.lane=='B'else'945e232e00c29dccd3b749dac88c6d427cfe963794d77a82d50b8fbc580777e3')
if a.lane=='B':
 for f,h in {'ViewSectionBoxControls.tsx':'6df6229b3c60fbd22b249ba50de93800dd361cb1da7dda770cdd8ff2d1f9481c','ViewSectionBoxControls.css':'b97830ed8807fdd177ffe2434e8eb6989fc3443b1cf3755d7bc727dbbee5d627','ViewSectionBoxControls.test.tsx':'e999a6b1d47f1729bb72a1efaea508b73236210febfcc9efdb98f2fc4f7298bd'}.items():assert sha(a.source_root/'src/components'/f)==h
for f,h in {'src/components/ApparelLg90CheckoutComparison.test.tsx': '664da51b169dd88e458f452cfd18211e1d841437cf8088b4cdec100d024cb0fa', 'src/components/ApparelLg90CheckoutComparison.tsx': '25f9271732ef6c530f63bafcb4430eb4fc3cfa1a52da4c9634b71c066c653016', 'src/components/BakeryNarrowCheckoutComparison.test.tsx': '6a8736b8e30c06a36efa91492c9b3f38ab2dcd46668d1e00e38905f6d210236f', 'src/components/BakeryNarrowCheckoutComparison.tsx': '27a338fee6ca20c39459305aec262c1f107c553952c346b6033eb4351889003d', 'src/components/PlanningReservationReference.tsx': '055e454986b0c4f749ba97691d698f5c28cf20cdb0fdf89ab9e6e2c49c37c63b', 'src/lib/apparelLg90CheckoutComparison.ts': '594d4929d67bb278bcde98bafc9836a3dfdca67a3c2e2cee9f4f2f022cf8b546', 'src/lib/bakeryNarrowCheckoutComparison.ts': '0ce3929c2483ebeb364bd7bc0ba5854d87f754262e961ccdb5ab51fd7c4f0dcd'}.items():assert sha(a.source_root/f)==h
for f,h in {'src/App.tsx': 'de302073ae66617edbd54a9ffeaf4a032d1bd1bca339d59cccd3bb5d6407e33d', 'src/components/TenantEntranceRevealDetailDownload.test.tsx': '77ea1213436cc944858fddf65e3ae4201dac7a8b03737774f3ba210700fa4790', 'src/components/TenantEntranceRevealDetailDownload.tsx': '7747836915c86acca2da394100acd2b295cd0b719f2ae55882d53b5f5c6d1a25', 'src/lib/tenantEntranceRevealDetailSvg.test.ts': '7de381eaa40c291a6cf48f5e44bfd750390392fd92cd7216f0ff065047499ef4', 'src/lib/tenantEntranceRevealDetailSvg.ts': 'da9c14b7f801dc0444583cacdc58c7d8e70732c3bbfdf15a0b67c37765908f9e'}.items():assert sha(a.source_root/f)==h
assert a.dist.resolve()==(a.source_root/'dist').resolve()
def canon(f):d=json.loads(f.read_text());d.pop('updatedAt',None);return d
original=canon(a.input);assert len(original['fixtures'])==26 and original['project']['id']=='business-sample-cafe-compact'
old=original['viewSettings']['sectionBox'];assert old['enabled']is False
keys=['minX','maxX','minY','maxY','minZ','maxZ'];labels=['X最小','X最大','高さ最小','高さ最大','Y最小','Y最大'];test_values=[-3.2,9.8,-0.3,2.6,-7.1,8.4]
out=a.out.resolve();out.mkdir(parents=True,exist_ok=False);report={'scope':'section box compact off controls only; public 2D UI/persistence/layout, no actual 3D or full viewport pixel certification','lane':a.lane,'build':a.expected_build,'inputSha':sha(a.input),'clock':'2026-12-25T13:35:00.000Z','widths':a.widths,'runs':{}}
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.dist.resolve())));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright()as pw:
 browser=pw.chromium.launch(executable_path='/tmp/gk-chromium/chromium',headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage'])
 try:
  for w in a.widths:
   h={1440:900,1281:900,390:844,320:720}[w];mobile=w<=480;sub=out/str(w);sub.mkdir();r={'checks':{},'errors':[],'metrics':{},'exports':{}};report['runs'][str(w)]=r
   ctx=browser.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=mobile,has_touch=mobile,accept_downloads=True,reduced_motion='reduce');page=ctx.new_page();page.clock.set_fixed_time(report['clock']);page.set_default_timeout(25000);page.on('pageerror',lambda e:r['errors'].append(str(e)))
   body=page.locator('#right-tabpanel');view=body.locator('.view-panel');card=view.locator(':scope > section').filter(has=page.get_by_role('heading',name='3D断面ボックス',exact=True));numbers=card.locator('input[type=number]');enable=card.get_by_role('checkbox',name='断面を有効化',exact=True);summary=card.locator('summary')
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
   def show_view():
    right('表示');card.wait_for(state='visible')
   def scroll_to(target,anchor=False):
    # Ordinary trusted wheel events only, including emulated mobile viewports.
    # DOM reads provide target delta; never assign scrollTop/scrollLeft.
    trace=[]
    for _ in range(6):
     m=target.evaluate("""e=>{const p=document.querySelector('#right-tabpanel'),r=e.getBoundingClientRect(),b=p.getBoundingClientRect();return {top:r.top,bottom:r.bottom,pTop:b.top,pBottom:b.bottom,pX:b.x,pW:b.width,pH:b.height,scroll:p.scrollTop,max:p.scrollHeight-p.clientHeight,scrollLeft:p.scrollLeft}}""")
     delta=m['top']-m['pTop']-8 if anchor else (m['top']-m['pTop']-8 if m['top']<m['pTop']+4 else m['bottom']-m['pBottom']+8 if m['bottom']>m['pBottom']-4 else 0)
     if abs(delta)<=1:break
     desired=max(0,min(m['max'],m['scroll']+delta));delta=round(desired-m['scroll'])
     if delta==0:break
     body.evaluate("""e=>{const events=[];const record=v=>events.push({trusted:v.isTrusted,deltaY:v.deltaY});e.addEventListener('wheel',record,{capture:true,passive:true});window.__layerScrollObservation=()=>{e.removeEventListener('wheel',record,true);return events}}""")
     page.mouse.move(m['pX']+m['pW']/2,m['pTop']+min(100,m['pH']/2));page.mouse.wheel(0,delta);page.wait_for_timeout(180)
     events=page.evaluate("()=>window.__layerScrollObservation()");assert events and all(v['trusted']for v in events)
     trace.append({'sentWheelY':delta,'priorScroll':m['scroll'],'actualTrustedWheel':events})
    final=target.evaluate("""e=>{const p=document.querySelector('#right-tabpanel'),r=e.getBoundingClientRect(),b=p.getBoundingClientRect();return {top:r.top,bottom:r.bottom,pTop:b.top,pBottom:b.bottom,scroll:p.scrollTop,scrollLeft:p.scrollLeft}}""")
    assert abs(final['scrollLeft'])<=1 and (abs(final['top']-final['pTop']-8)<=1 if anchor else final['top']>=final['pTop']-.5 and final['bottom']<=final['pBottom']+.5),('natural-scroll anchor unavailable',final)
    r.setdefault('naturalScrollTrace',[]).append({'anchor':anchor,'events':trace,'final':final})
   def align():
    show_view();scroll_to(card,True)
   def save(label,filename):
    right('出力')
    with page.expect_download(timeout=60000)as dl:page.get_by_role('button',name=re.compile('^'+re.escape(label))).click()
    f=sub/filename;dl.value.save_as(str(f));r['exports'][filename]={'sha':sha(f),'bytes':f.stat().st_size};return f
   def read(tag):return canon(save('JSON プロジェクト保存',tag+'.json'))
   def normal(tag):return {ext:save(label,tag+'.'+ext)for label,ext in [('JSON プロジェクト保存','json'),('SVG図面','svg'),('DXF','dxf'),('什器表CSV','csv'),('面積表CSV','zones.csv')]}
   def cap(tag):page.wait_for_timeout(200);page.screenshot(path=str(sub/(tag+'.png')),caret='initial')
   def pose():
    return page.evaluate("""()=>{const svg=document.querySelector('svg.editor2d-svg'),g=svg?.querySelector(':scope > g[transform]'),m=g?.getScreenCTM();return {transform:g?.getAttribute('transform'),ctm:m?[m.a,m.b,m.c,m.d,m.e,m.f]:null,rect:svg?Array.from([svg.getBoundingClientRect().left,svg.getBoundingClientRect().top,svg.getBoundingClientRect().width,svg.getBoundingClientRect().height]):null}}""")
   def settled_pose():
    page.wait_for_timeout(300);a0=pose();page.wait_for_timeout(300);a1=pose();ck('pose-available-'+str(len(r['checks'])),a0==a1 and a1['ctm']is not None);return a1
   def same_camera(before,tag):
    ck(tag+'-camera-exact',settled_pose()==before)
   def tap(q):
    scroll_to(q);b=q.bounding_box();assert b
    if mobile:page.touchscreen.tap(b['x']+b['width']/2,b['y']+b['height']/2)
    else:page.mouse.click(b['x']+b['width']/2,b['y']+b['height']/2)
   def state(enabled,vals,visible):
    if enabled:expect(enable).to_be_checked()
    else:expect(enable).not_to_be_checked()
    expect(numbers).to_have_count(6)
    for i in range(6):
     if visible:expect(numbers.nth(i)).to_be_visible()
     else:expect(numbers.nth(i)).to_be_hidden()
     expect(numbers.nth(i)).to_have_value(str(vals[keys[i]]))
    ck('state-'+str(len(r['checks'])),enable.is_checked()==enabled and numbers.count()==6 and [float(numbers.nth(i).input_value())for i in range(6)]==[float(vals[k])for k in keys] and [numbers.nth(i).is_visible()for i in range(6)]==[visible]*6)
    ck('labels-'+str(len(r['checks'])),numbers.evaluate_all("es=>es.map(e=>e.closest('label').querySelector('span').textContent)")==labels)
   def open_ranges():
    if a.lane=='B' and not summary.locator('xpath=..').evaluate('e=>e.open'):tap(summary)
   def doc(box):
    q=copy.deepcopy(original);q['viewSettings']['sectionBox']=dict(box);return q
   def measure(tag):
    align()
    m=card.evaluate("""e=>{const rect=q=>{if(!q)return null;const r=q.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom}};const p=document.querySelector('#right-tabpanel'),c=e.querySelector('label.check'),s=e.querySelector('summary'),n=e.nextElementSibling?.querySelector('h2');return {card:rect(e),panel:rect(p),enable:rect(c),summary:rect(s),nextHeader:rect(n),bodyScrollTop:p.scrollTop,bodyScrollWidth:p.scrollWidth,bodyClientWidth:p.clientWidth,otherSections:[...e.parentElement.querySelectorAll(':scope > section')].filter(q=>q!==e).map(q=>q.outerHTML),controls:[...e.querySelectorAll('input[type=number]')].map(q=>({value:q.value,step:q.step,rect:rect(q)}))}}""")
    r['metrics'][tag]=m;ck(tag+'-no-horizontal-overflow',m['bodyScrollWidth']<=m['bodyClientWidth']+1)
    if a.lane=='B':
     ck(tag+'-hit44',m['enable']['height']>=44 and (m['summary']is None or m['summary']['height']>=44))
     if tag.startswith('active') or tag in ('off-expanded','off-configured'):ck(tag+'-input44',all(x['rect']['height']>=44 for x in m['controls']))
    cap(tag);return m
   def undo():
    close_right();btn('元に戻す').click();page.wait_for_timeout(200)
   try:
    page.goto('http://127.0.0.1:'+str(srv.server_address[1]));close_right();page.locator('button[data-group-value=plan]').click()
    right('出力');page.locator('input[type=file][accept*="json"]').set_input_files(str(a.input));btn('読み込んで置き換える').click();show_view()
    # Authentic first View retained, prior to anchor scroll or exports.
    r['metrics']['natural-order']=body.evaluate("""p=>{const q=p.querySelector('[data-role=planning-reservation-panel]'),v=p.querySelector('.view-panel');return {scrollTop:p.scrollTop,reservationMounted:!!q,reservationPrecedesView:!!(q&&v&&(q.compareDocumentPosition(v)&Node.DOCUMENT_POSITION_FOLLOWING)),topLevels:[...p.children].map(e=>e.getAttribute('data-role')||e.className)}}""")
    ck('reservation-prior',r['metrics']['natural-order']['reservationMounted'] and r['metrics']['natural-order']['reservationPrecedesView'])
    cap('natural-before-scroll');ck('loaded-exact',read('loaded')==original)
    before=normal('before');show_view();state(False,old,a.lane!='B');measure('off-initial')
    baseline_pose=settled_pose()
    if a.lane=='B':
     # Real native summary keyboard open/close, not onUpdate or synthetic state.
     scroll_to(summary);summary.focus();ck('summary-focused',summary.evaluate('e=>document.activeElement===e'));summary.press('Enter');state(False,old,True);same_camera(baseline_pose,'Enter-open');measure('off-expanded')
     scroll_to(summary);summary.press('Space');state(False,old,False);same_camera(baseline_pose,'Space-close')
     tap(summary);state(False,old,True);same_camera(baseline_pose,'pointer-open');tap(summary);state(False,old,False)
     ck('disclosure-no-write',read('disclosure-only')==original)
    # Existing setting update and Undo from a clean input; active always six visible.
    show_view();pre=settled_pose();tap(enable.locator('xpath=..'));state(True,old,True);same_camera(pre,'active-toggle');measure('active-original')
    if a.lane=='B':
     ck('active-no-disclosure',summary.count()==0)
     for i in range(6):scroll_to(numbers.nth(i))
    changed=dict(old,enabled=True);ck('enable-only-write',read('enabled')==doc(changed));undo();ck('enable-Undo-exact',read('enabled-undo')==original)
    # Off-state preconfiguration preserves exact six ordinary numeric updates.
    show_view();open_ranges();state(False,old,True)
    for i,value in enumerate(test_values):
     q=numbers.nth(i);scroll_to(q);q.fill(str(value));q.blur();ck('edit-'+keys[i],float(q.input_value())==value)
    configured={**old,**dict(zip(keys,test_values))}
    state(False,configured,True);measure('off-configured');ck('off-configured-JSON',read('off-configured')==doc(configured))
    show_view();pre=settled_pose();tap(enable.locator('xpath=..'));state(True,configured,True);same_camera(pre,'preconfigured-enable');measure('active-configured')
    ck('active-configured-JSON',read('active-configured')==doc(dict(configured,enabled=True)))
    # Viewing mode still permits only display settings, exactly as the base.
    close_right();mode=page.locator('button[data-group-value=viewing]');mode.click();page.wait_for_function("document.querySelector('#interaction-mode-status strong')?.textContent==='編集保護'")
    show_view();state(True,configured,True);ck('viewing-controls-enabled',enable.is_enabled()and all(numbers.nth(i).is_enabled()for i in range(6)))
    pre=settled_pose();tap(enable.locator('xpath=..'));state(False,configured,a.lane!='B');same_camera(pre,'viewing-disable');ck('viewing-disable-JSON',read('viewing-disabled')==doc(configured))
    close_right();page.locator('button[data-group-value=editing]').click();page.wait_for_function("document.querySelector('#interaction-mode-status strong')?.textContent==='編集可能'")
    show_view();open_ranges();state(False,configured,True)
    for i,k in enumerate(keys):
     q=numbers.nth(i);scroll_to(q);q.fill(str(old[k]));q.blur()
    state(False,old,True)
    if a.lane=='B':tap(summary);state(False,old,False)
    measure('off-restored');after=normal('after')
    ck('restored-json-exact',canon(after['json'])==original)
    for ext in before:ck('raw-output-exact-'+ext,before[ext].read_bytes()==after[ext].read_bytes())
    ck('no-webgl',page.locator('canvas[aria-label="店舗3Dプレビュー"]').count()==0);ck('no-page-errors',not r['errors'])
   except Exception as e:r['errors'].append(str(e));r['traceback']=traceback.format_exc();cap('HOLD')
   finally:ctx.close();(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
 finally:browser.close();srv.shutdown();srv.server_close()
report['outcome']='STRICT_SECTION_BOX_UI_PASS' if len(report['runs'])==len(a.widths)and all(not r['errors']and all(r['checks'].values())for r in report['runs'].values())else'HOLD'
(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));print(report['outcome'],{k:v['errors']for k,v in report['runs'].items()});raise SystemExit(1 if report['outcome']=='HOLD' else 0)
