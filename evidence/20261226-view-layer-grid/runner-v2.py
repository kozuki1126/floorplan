"""Exact 8 native display-layer operations and layout, isolated A0/B/A1."""
import argparse,hashlib,json,re,threading,http.server,socketserver,functools,sys,time
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
p=argparse.ArgumentParser();p.add_argument('--stage',type=Path,required=True);p.add_argument('--pin',type=Path,required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--lane',choices=['A0','B','A1'],required=True);p.add_argument('--widths',nargs='+',type=int,choices=[1440,1281,768,390,320],default=[1440,1281,390,320]);a=p.parse_args()
D=a.stage.resolve();W=D.parent;O=a.out.resolve();assert not O.exists();O.mkdir();sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
pin=json.loads(a.pin.read_text());isB=a.lane=='B';build=pin['candidateBuild'if isB else'baseBuild'];sourceFiles=pin['candidateFiles'if isB else'baselineFiles'];assert pin['candidate'if isB else'base']==str(D)and build==sha(D/'dist/index.html')
def inventory():return {str(f.relative_to(D)):sha(f)for k in ('src','assets','scripts','public')for f in (D/k).rglob('*')if f.is_file()}
assert inventory()==sourceFiles
cases={'mini-super-mpr3-receiving-trial':(61,8,9,'manifest-v1-fnv32-dc4acaab-17037',8),'bakery-nkb120-display-trial':(11,4,8,'manifest-v1-fnv32-08f85599-6026',4)}
report={'scope':'8 display layers, native order/labels/roles/state and layout only. All 8 edit+readonly clicks and Space, Tab order, source/selection/Fit seven ordinary raw exports exact after restoration. Current A0 independent size observation; B >=44. Desktop grid gain >=45px mobile >=100px, next heading reach improved when not already visible. No WebGL claim.','lane':a.lane,'build':build,'pinSHA256':sha(a.pin),'runnerSHA256':sha(Path(__file__)),'clock':'2026-12-26T04:35:00.000Z','widths':a.widths,'runs':{},'pass':False}
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(D/'dist')));threading.Thread(target=srv.serve_forever,daemon=True).start();origin=f'http://127.0.0.1:{srv.server_address[1]}'
exports={'json':('JSON','プロジェクト保存・再読込用'),'svg':('SVG図面','A3・標準尺度・mm寸法'),'dxf':('DXF','R12・1単位=1m／取込時にm指定・自動倍率非保証'),'fixtures.csv':('什器表CSV','階ID・階名付き什器一覧'),'zones.csv':('面積表CSV','階ID・階名付きゾーン一覧'),'specifications.csv':('仕様根拠CSV','現在階・登録寸法差／価格出典（参考）'),'pdf':('A3設計図PDF','標準尺度・100%印刷用（規格適合未認証）')}
chrome=W/'restore-browser/chromium/chromium';assert sha(chrome)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
try:
 with sync_playwright()as pw:
  browser=pw.chromium.launch(executable_path=str(chrome),headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage']);assert browser.version=='158.0.8127.0'
  try:
   cohort=[(width,'mini-super-mpr3-receiving-trial')for width in a.widths]
   for width,sid in cohort:
    h={1440:900,1281:900,768:1024,390:844,320:720}[width];tag=f'{sid}-{width}';sub=O/tag;sub.mkdir();r={'checks':{},'errors':{},'downloads':{},'metrics':{},'screens':{}};report['runs'][tag]=r
    ctx=browser.new_context(viewport={'width':width,'height':h},device_scale_factor=1,has_touch=width<=1280,accept_downloads=True,reduced_motion='reduce')
    ctx.route('**/*',lambda q:q.continue_()if q.request.url.startswith(origin+'/')or q.request.url.startswith(('blob:','data:'))else q.abort())
    pg=ctx.new_page();cdp=ctx.new_cdp_session(pg);pg.clock.set_fixed_time(report['clock']);pg.set_default_timeout(25000);pg.on('pageerror',lambda e:r['errors'].update({'pageerror':str(e)}))
    def ck(k,v):r['checks'][k]=bool(v);assert v,k
    def btn(label,scope=None):return (pg if scope is None else scope).get_by_role('button',name=label,exact=True)
    def close_drawer():
     for cls,label in (('.sidebar','条件パネルを閉じる'),('.right-panel','編集パネルを閉じる')):
      x=pg.locator(cls+'[role="dialog"]')
      if x.count()and x.is_visible():btn(label,x).click();x.wait_for(state='hidden');pg.locator('.panel-scrim').wait_for(state='hidden')
    def right(tab):
     close_drawer();x=pg.locator('.right-panel')
     if not (x.count()and x.is_visible()):btn('編集パネルを開く').click();expect(x).to_be_visible()
     x.get_by_role('tab',name=tab,exact=True).click();return x
    def left():
     close_drawer();x=pg.locator('.sidebar')
     if not (x.count()and x.is_visible()):btn('条件パネルを開く').click();expect(x).to_be_visible()
     return x
    def dl(kind,name):
     x=right('出力').locator('[data-role="standard-plan-exports"]');title,note=exports[kind];loc=x.get_by_role('button',name=re.compile('^'+re.escape(title)+r'\s*'+re.escape(note)+'$'));expect(loc).to_have_count(1)
     with pg.expect_download(timeout=60000)as ev:loc.click()
     f=sub/name;ev.value.save_as(str(f));r['downloads'][f.name]={'sha256':sha(f),'bytes':f.stat().st_size};return f
    def normal(prefix):return {k:dl(k,prefix+'.'+k)for k in exports}
    def fit_pose(tag):
     close_drawer();btn('図面全体を表示').click();pg.mouse.move(1,1);pg.evaluate('async()=>{await document.fonts.ready;return document.fonts.status}')
     # Existing adopted Fit witness observes the same predeclared 2500/4000/5000ms.
     # No waiting/selection until a value matches, and no old raw string claim.
     start=time.monotonic();observations=[]
     for off in (2500,4000,5000):
      delay=off-1000*(time.monotonic()-start)
      if delay>0:pg.wait_for_timeout(delay)
      value=pg.evaluate("""()=>{const svg=document.querySelector('svg.editor2d-svg'),g=svg?.querySelector(':scope > g[transform]');if(!g)return null;const m=z=>[z.a,z.b,z.c,z.d,z.e,z.f],rect=e=>{const q=e.getBoundingClientRect();return[q.x,q.y,q.width,q.height,q.right,q.bottom]};const ext=[...svg.querySelectorAll('[data-fit-extent=true]')].map(rect).filter(q=>q[2]>0&&q[3]>0),editor=svg.parentElement;return {transform:g.getAttribute('transform'),computedTransform:getComputedStyle(g).transform,ctm:m(g.getCTM()),screen:m(g.getScreenCTM()),svgScreen:m(svg.getScreenCTM()),svgRect:rect(svg),extentCount:ext.length,extentUnion:[Math.min(...ext.map(z=>z[0])),Math.min(...ext.map(z=>z[1])),Math.max(...ext.map(z=>z[4])),Math.max(...ext.map(z=>z[5]))],selection:[...svg.querySelectorAll('[data-editor-entity][aria-pressed=true]')].map(z=>z.id),container:[editor.clientWidth,editor.clientHeight],font:document.fonts.status};}""")
      observations.append(value)
     ck(tag+'-settled-observations-available',all(z and z['font']=='loaded'for z in observations))
     def geometry(z):return{k:v for k,v in z.items()if k not in ('transform','computedTransform')}
     result=geometry(observations[-1]);ck(tag+'-settled-actual-CTM-extent-exact',all(geometry(z)==result for z in observations))
     r.setdefault('fitObservations',{})[tag]={'fixedOffsetsMs':[2500,4000,5000],'raw':observations,'rawTransformStable':len({z['transform']for z in observations})==1,'computedTransformStable':len({z['computedTransform']for z in observations})==1}
     return result
    def screen(name):
     f=sub/(name+'.png');pg.screenshot(path=str(f),caret='initial');r['screens'][name]=sha(f)
    def restore_selection():
     opened=pg.locator('.sidebar[role="dialog"]').count()>0 and pg.locator('.sidebar[role="dialog"]').is_visible()
     close_drawer()
     if opened:
      expect(btn('条件パネルを開く')).to_be_focused();ck('drawer-opener-actual-focus-settled',True)
     svg=pg.locator('svg.editor2d-svg');svg.focus();expect(svg).to_be_focused();pg.keyboard.press('Escape')
     expect(svg.locator('[data-editor-entity=zone][aria-pressed=true]')).to_have_count(0)
     ck('actual-selection-restored',True)

    names=['空間・ゾーン','壁','扉・窓・開口','天井','什器・設備','柱・障害物','寸法・注記・グリッド','下図']
    keys=['spaces','walls','openings','ceilings','fixtures','obstacles','annotations','underlays']
    def settle():pg.evaluate('async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))}')
    def roster():
     return pg.evaluate("""()=>{const s=document.querySelector('svg.editor2d-svg');return [...s.querySelectorAll('[data-editor-entity]')].map(e=>[e.dataset.editorEntity,e.id,e.getAttribute('aria-pressed')]);}""")
    def layer_rows(panel):return panel.locator('.layer-list > .layer-row')
    def metric(panel,tag):
     grid=panel.locator('.layer-list');expect(grid).to_be_visible();settle()
     m=grid.evaluate("""e=>{const rect=z=>{const q=z.getBoundingClientRect();return[q.x,q.y,q.width,q.height,q.right,q.bottom]},body=document.querySelector('#right-tabpanel'),card=e.parentElement,next=card.nextElementSibling,b=rect(body),top=Math.max(0,b[1]),limit=Math.min(innerHeight,b[5]);const rr=[...e.children].map(q=>{const s=q.querySelector('span'),i=q.querySelector('input'),rg=document.createRange();rg.selectNodeContents(s);const box=rect(q),textRects=[...rg.getClientRects()].map(t=>[t.x,t.y,t.width,t.height,t.right,t.bottom]);return{label:s.textContent,html:q.outerHTML,box,checked:i.checked,disabled:i.disabled,font:getComputedStyle(s).fontSize,tabIndex:i.tabIndex,textRects,clipped:textRects.some(t=>t[0]<box[0]-1||t[4]>box[4]+1||t[1]<box[1]-1||t[5]>box[5]+1),overflow:q.scrollWidth>q.clientWidth+1,complete:box[1]>=top&&box[5]<=limit}});const heading=next.querySelector('h2');return{grid:rect(e),card:rect(card),rows:rr,rowCount:new Set(rr.map(q=>q.box[1])).size,fullRows:rr.filter(q=>q.complete).length,body:b,scroll:[body.scrollTop,body.scrollHeight,body.clientHeight,body.clientWidth,body.scrollWidth],nextHeading:rect(heading),nextText:heading.textContent,requiredScrollNext:Math.max(0,rect(heading)[5]-limit),precedingHTML:card.previousElementSibling.outerHTML,nextHTML:next.outerHTML,gridColumns:getComputedStyle(e).gridTemplateColumns};}""")
     m['AX']=grid.aria_snapshot();r['metrics'][tag]=m;screen(tag)
     ck(tag+'-8-full-labels-and-native-roster',[x['label'] for x in m['rows']]==names and all(not x['disabled'] and x['tabIndex']==0 for x in m['rows']))
     ck(tag+'-no-clip-or-horizontal-overflow',all(not x['clipped']and not x['overflow'] for x in m['rows']) and m['scroll'][4]<=m['scroll'][3]+1)
     ck(tag+'-layout-row-count',m['rowCount']==(5 if isB else 8))
     if isB:ck(tag+'-all-eight44',all(x['box'][2]>=44 and x['box'][3]>=44 for x in m['rows']))
     return m
    def states(panel):
     return [x.is_checked() for x in panel.locator('.layer-list input[type=checkbox]').all()]
    def exercise(panel,tag,initial,entities):
     rows=layer_rows(panel);expect(rows).to_have_count(8);first=rows.nth(0).get_by_role('checkbox',name=names[0],exact=True);first.focus();expect(first).to_be_focused()
     for i,name in enumerate(names):
      q=rows.nth(i).get_by_role('checkbox',name=name,exact=True);expect(q).to_be_focused()
      if i<7:pg.keyboard.press('Tab')
     ck(tag+'-native-tab-order-all8',True)
     for i,name in enumerate(names):
      row=rows.nth(i);q=row.get_by_role('checkbox',name=name,exact=True)
      row.click()
      if initial[i]:expect(q).not_to_be_checked()
      else:expect(q).to_be_checked()
      expected=initial.copy();expected[i]=not expected[i]
      ck(tag+'-click-only-'+keys[i],states(panel)==expected)
      settle()
      # The actual MPR authored zones and fixtures exist. Other layers may lack
      # authored entities; do not claim real visible geometry on those.
      role={'spaces':'zone','fixtures':'fixture'}.get(keys[i])
      if role and initial[i]:
       ck(tag+'-actual-hidden-'+role,not [z for z in roster()if z[0]==role])
      q.focus();expect(q).to_be_focused();q.press('Space')
      if initial[i]:expect(q).to_be_checked()
      else:expect(q).not_to_be_checked()
      ck(tag+'-Space-restored-'+keys[i],states(panel)==initial and q.evaluate('e=>document.activeElement===e'))
      settle()
      ck(tag+'-actual-entity-roster-restored-'+keys[i],roster()==entities)
    try:
     pg.goto(origin+'/',wait_until='domcontentloaded');x=right('出力');menu=x.get_by_role('combobox',name='業態別設計サンプル')
     ck('menu27-exact',menu.locator('option').count()==27);menu.select_option(sid);btn('選択中の業態サンプルを読み込む',x).click();btn('読み込んで置き換える').click();close_drawer();pg.locator('button[data-group-value="plan"]').click()
     before=normal('before');doc=json.loads(before['json'].read_text());n,z,g,ver,kinds=cases[sid]
     ck('exact-source-sample',doc['project']['id']=='business-sample-'+sid and len(doc['fixtures'])==n and len(doc['zones'])==z and len(doc['project']['planningReference']['gaps'])==g and doc['project']['planningReference']['origin']['sourceVersion']==ver)
     pose0=fit_pose('before');entities=roster();ck('authored-visible-zones-and-fixtures',len([q for q in entities if q[0]=='zone'])==z and len([q for q in entities if q[0]=='fixture'])==n)
     initial=[doc['viewSettings']['layers'][k] for k in keys]
     panel=right('表示');grid=panel.locator('.layer-list');grid.evaluate('e=>e.parentElement.scrollIntoView({block:"start",inline:"nearest"})');m=metric(panel,'initial-layer-card')
     ck('initial-settings-exact',states(panel)==initial)
     exercise(panel,'editing',initial,entities)
     grid.evaluate('e=>e.parentElement.scrollIntoView({block:"start",inline:"nearest"})');m1=metric(panel,'restored-layer-card');ck('edit-restored-label-value-geometry',m1['rows']==m['rows'] and m1['grid']==m['grid'])
     close_drawer();pg.locator('button[data-group-value="viewing"]').click();panel=right('表示');grid=panel.locator('.layer-list');grid.evaluate('e=>e.parentElement.scrollIntoView({block:"start",inline:"nearest"})');ro=metric(panel,'readonly-layer-card')
     ck('readonly-state-original',states(panel)==initial);exercise(panel,'readonly',initial,entities)
     close_drawer();pg.locator('button[data-group-value="editing"]').click();pose1=fit_pose('restored');r['fitPose']={'before':pose0,'restored':pose1};ck('settled-fit-geometry-restored',pose0==pose1);ck('selection-roster-restored',roster()==entities)
     after=normal('after');ck('all-seven-export-bytes-restored',all(before[k].read_bytes()==after[k].read_bytes() for k in before))
    except Exception as e:
     r['errors']['fatal']=str(e);screen('HOLD');raise
    finally:ctx.close()
    (O/'progress.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print(tag,'PASS',len(r['checks']),'grid',m['grid'][3],'nextReach',m['requiredScrollNext'],flush=True)
  finally:browser.close()
except Exception as e:report['fatal']=str(e)
finally:srv.shutdown();srv.server_close()
report['sourceExactAfter']=inventory()==sourceFiles and sha(D/'dist/index.html')==build
report['pass']=not report.get('fatal') and report['sourceExactAfter'] and len(report['runs'])==len(a.widths) and all(all(r['checks'].values()) and not r['errors'] for r in report['runs'].values())
(O/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print('PASS'if report['pass']else'HOLD',sum(len(x['checks']) for x in report['runs'].values()));sys.exit(0 if report['pass'] else 1)
