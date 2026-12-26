"""Clean footprint witness actual geometry test. Prior whole viewport/precision HOLD remains separate."""
import argparse,hashlib,json,threading,http.server,socketserver,functools,time,traceback,re,math
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
p=argparse.ArgumentParser();p.add_argument('--stage',type=Path,required=True);p.add_argument('--dist',type=Path,required=True);p.add_argument('--phase',choices=['A0','A1','B0','B1'],required=True);p.add_argument('--width',type=int,choices=[1440,1281,768,390,320],required=True);p.add_argument('--case',choices=['standalone','tenant'],required=True);p.add_argument('--tenant-input',type=Path,required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--chrome',required=True);a=p.parse_args()
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest();D=a.stage.resolve();dist=a.dist.resolve();O=a.out.resolve();B=a.phase.startswith('B')
build='7ba550e041658ce2c4e9c093e5de8488fa876da8fafb3c04a77dbb10e517c0d4'if B else'74917e8f6a38fa3ed59702a4419787acbc81128cf2e47eeef8c2e19d3a873094';assert dist.parent==D and sha(dist/'index.html')==build
files={f.relative_to(D).as_posix():sha(f)for f in (D/'src').rglob('*')if f.is_file()};inventory=hashlib.sha256(json.dumps(files,sort_keys=True,separators=(',',':')).encode()).hexdigest()
assert len(files)==(1002 if B else 1000) and inventory==('6cd4e3d10cb0ddb6311cdb7de65a33b35e226e47c373760e15ba6d2fd0ace09d'if B else'10221323d9ed804952eb84945fc8b4a887ed9cf12a2318ac56058970adefedf7')
assert files['src/components/Editor2D.tsx']==('8342a5bf6f32863bfa32af5b1c429ed4260f0077eb8cca8fe44af2c0accab58d'if B else'40f6b0dbc2574f95a3bd36555ca6e73f59d2a4d028e9d141e2a3bdf09866bf40')
assert {f.relative_to(D).as_posix():sha(f)for f in dist.rglob('*')if f.is_file()}=={'dist/index.html':build,'dist/tenant-pdf-fonts/v1.floorplan-pdf-fontpack.json':'8d2aafb3c19fec0eb707d0445e3a8f6ce0e458ffa94757b3af170e8b22ee1396'}
assert sha(Path(a.chrome))=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
sample='bakery-nkb120-display-trial';src=D/'assets/samples'/(sample+'.json');assert sha(src)=='a563d11608beab1014868fd20e0e4426bb3851146f29c9ce3f4569289d44ec2b'
assert sha(a.tenant_input)=='70468e1e0cdf18ec328fb27d8855d754be0cdcef363319e46b23e7ece2e23940'
sourceSha=sha(src if a.case=='standalone' else a.tenant_input);fixtureId='fixture-'+sample+'-nkb120-reference-1'if a.case=='standalone'else'fixture-apparel-smalltop-checkout-stock'
O.mkdir(parents=True,exist_ok=False);w=a.width;h={1440:900,1281:900,768:1024,390:844,320:720}[w];mobile=w<=1024
r={'scope':'clean direct floor witness deterministic geometry; old strict pixel HOLD remains','phase':a.phase,'case':a.case,'width':w,'build':build,'inventory':inventory,'sourceSha':sourceSha,'browserSha':sha(Path(a.chrome)),'clock':'2026-12-26T03:40:00.000Z','checks':{},'capture':{},'exports':{},'manual':{},'baselineGeometryDeficits':[],'errors':[],'complete':False,'candidateLocalPass':False}
def ck(k,v):r['checks'][k]=bool(v);assert v,k
def geom(k,v):
 r['checks'][k]=bool(v)
 if not v:
  if B:raise AssertionError(k)
  r['baselineGeometryDeficits'].append(k)
def canon(f):d=json.loads(f.read_text());d.pop('updatedAt',None);return d
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(dist)));threading.Thread(target=srv.serve_forever,daemon=True).start()
origin='http://127.0.0.1:'+str(srv.server_address[1]);OFFSETS=(2500,4000,5000)
JS="""()=>{const started=performance.now(),svg=document.querySelector('svg.editor2d-svg'),g=svg?.querySelector(':scope > g[transform]');if(!g)return {available:false};const matrix=m=>m?[m.a,m.b,m.c,m.d,m.e,m.f]:null,rect=e=>{if(!e)return null;const q=e.getBoundingClientRect();return [q.x,q.y,q.width,q.height,q.right,q.bottom]};const editor=svg.parentElement,tools=editor.querySelector('.editor2d-tools'),status=editor.querySelector('.editor2d-status');const ext=[...svg.querySelectorAll('[data-fit-extent=true]')].map(rect).filter(q=>q&&q[2]>0&&q[3]>0),u=ext.length?[Math.min(...ext.map(q=>q[0])),Math.min(...ext.map(q=>q[1])),Math.max(...ext.map(q=>q[4])),Math.max(...ext.map(q=>q[5]))]:null;return {available:true,pose:{transform:g.getAttribute('transform'),ctm:matrix(g.getCTM()),screen:matrix(g.getScreenCTM()),svgScreen:matrix(svg.getScreenCTM()),svgRect:rect(svg),container:[editor.clientWidth,editor.clientHeight],toolsRect:rect(tools),statusRect:rect(status),extentCount:ext.length,extentUnion:u},state:{selection:[...svg.querySelectorAll('[data-editor-entity][aria-pressed=true]')].map(q=>q.id),font:document.fonts.status,focus:[document.activeElement?.tagName??null,document.activeElement?.id??null],viewport:[innerWidth,innerHeight,devicePixelRatio],mode:svg.getAttribute('aria-label')},observationMs:performance.now()-started}}"""
key=lambda x:json.dumps([x['pose'],x['state']],sort_keys=True,ensure_ascii=False)
def pose(t):
 m=re.fullmatch(r'translate\(([^ ]+) ([^)]+)\) scale\(([^)]+)\)',t);assert m,t;return tuple(map(float,m.groups()))
with sync_playwright()as pw:
 browser=pw.chromium.launch(executable_path=a.chrome,headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage']);r['browserVersion']=browser.version;assert browser.version=='158.0.8127.0'
 ctx=browser.new_context(viewport={'width':w,'height':h},device_scale_factor=1,has_touch=mobile,accept_downloads=True,reduced_motion='reduce');page=ctx.new_page();page.clock.set_fixed_time(r['clock']);page.set_default_timeout(25000);page.on('pageerror',lambda e:r['errors'].append(str(e)))
 svg=page.locator('svg.editor2d-svg')
 def btn(label,scope=None):return (page if scope is None else scope).get_by_role('button',name=label,exact=True)
 def act(q):q.tap()if mobile else q.click()
 def close_right():
  d=page.locator('.right-panel[role="dialog"]')
  if d.count()and d.is_visible():act(btn('編集パネルを閉じる',d));d.wait_for(state='hidden');page.locator('.panel-scrim').wait_for(state='hidden')
 def right(tab):
  q=page.get_by_role('dialog',name='プロジェクト条件とゾーン',exact=True)
  if q.count()and q.is_visible():act(btn('条件パネルを閉じる',q))
  q=btn('編集パネルを開く')
  if q.count()and q.is_visible():act(q)
  act(page.get_by_role('tab',name=tab,exact=True))
 def normal(tag):
  right('出力');out={}
  for label,ext in [('JSON プロジェクト保存','json'),('SVG図面','svg'),('DXF','dxf'),('什器表CSV','csv'),('仕様根拠CSV','spec.csv'),('面積表CSV','zones.csv')]:
   with page.expect_download(timeout=60000)as dl:act(page.locator('[data-role="standard-plan-exports"]').get_by_role('button',name=re.compile('^'+re.escape(label))))
   f=O/(tag+'.'+ext);dl.value.save_as(str(f));out[ext]=sha(f)
  r['exports'][tag]=out
  return canon(O/(tag+'.json'))
 def observe(tag):
  page.mouse.move(1,1)
  page.evaluate('async()=>{await document.fonts.ready;return document.fonts.status}')
  t=time.monotonic();rows=[]
  for off in OFFSETS:
   delay=off-1000*(time.monotonic()-t)
   if delay>0:page.wait_for_timeout(delay)
   d=page.evaluate(JS);d['elapsedMs']=(time.monotonic()-t)*1000;rows.append(d)
  ck(tag+'-valid-observations',all(v['available']and v['state']['font']=='loaded'for v in rows))
  stable=all(key(q)==key(rows[-1])for q in rows)
  q=rows[-1]['pose'];sr,tr,st,u=q['svgRect'],q['toolsRect'],q['statusRect'],q['extentUnion'];top=max(sr[1]+12,tr[5]+12);pb=min(sr[5]-12,st[1]-12);bottom=pb if pb-top>=96 else sr[5]-12
  safe=bool(u and u[0]>=sr[0]+12 and u[2]<=sr[4]-12 and u[1]>=top and u[3]<=bottom)
  raw=svg.evaluate('(e)=>e.outerHTML').encode();f=O/(tag+'.html');f.write_bytes(raw)
  screen=O/(tag+'.png');page.screenshot(path=str(screen),full_page=False,caret='initial');after=page.evaluate(JS)
  rawAfter=svg.evaluate('(e)=>e.outerHTML').encode()
  r['capture'][tag]={'rows':rows,'terminal':rows[-1],'stable':stable,'safe12':safe,'rawSha':sha(f),'rawAfterExact':raw==rawAfter,'pngSha':sha(screen),'stateAfterExact':key(after)==key(rows[-1])}
  geom(tag+'-stable-pose',stable);geom(tag+'-safe12',safe);geom(tag+'-raw-state-capture-exact',raw==rawAfter and key(after)==key(rows[-1]))
  return rows[-1]
 def manual_read():return pose(page.evaluate(JS)['pose']['transform'])
 def manual(tag,want):
  page.wait_for_timeout(250);x=manual_read();page.wait_for_timeout(1500);y=manual_read();r['manual'][tag]={'expected':want,'actual':x,'late':y};ck(tag+'-exact-no-late-drift',tuple(want)==x==y)
 try:
  page.goto(origin+'/');right('出力')
  if a.case=='standalone':
   page.get_by_role('combobox',name='業態別設計サンプル').select_option(sample);act(btn('選択中の業態サンプルを読み込む'))
  else:page.locator('input[type=file][accept*="json"]').set_input_files(str(a.tenant_input))
  act(btn('読み込んで置き換える'));close_right();act(page.locator('button[data-group-value="plan"]'));right('表示');close_right()
  natural=observe('natural');act(btn('図面全体を表示'));explicit=observe('explicit-fit')
  ck('natural-explicit-selection-same',natural['state']['selection']==explicit['state']['selection'])
  geom('natural-explicit-pose-exact',natural['pose']==explicit['pose'])
  before=normal('before');orig=next(f for f in before['fixtures']if f['id']==fixtureId)
  if a.case=='standalone':ck('sample-exact-source',before['project']['id']=='business-sample-'+sample and len(before['fixtures'])==11 and (orig['x'],orig['y'],orig['width'],orig['depth'],orig['height'],orig['rotation'])==(5.25,7.4,1.2,.6,1.5,180))
  else:ck('tenant-exact-source',before==canon(a.tenant_input))
  r['fixture']={k:orig[k]for k in ('id','x','y','width','depth','height','rotation')}
  right('編集');close_right();q=svg.locator('#floorplan-editor-fixture-'+fixtureId);q.focus();q.press('Enter');expect(q).to_have_attribute('aria-pressed','true')
  act(btn('図面全体を表示'));selected=observe('selected-fit');ck('selected-exact',[q.get_attribute('id')]==selected['state']['selection'])
  x,y,ss=pose(selected['pose']['transform']);cw,ch=selected['pose']['container'];px,py=cw/2,ch/2;ns=max(2,min(400,ss*1.25));expectZoom=(px-(px-x)/ss*ns,py-(py-y)/ss*ns,ns)
  act(btn('図面を拡大'));manual('manual-zoom',expectZoom)
  if not mobile:
   sr=selected['pose']['svgRect'];sx,sy=sr[0]+50,sr[1]+100
   page.mouse.move(sx,sy);page.evaluate("""()=>{window.qaFitWheelEvent=null;window.addEventListener('wheel',e=>{window.qaFitWheelEvent={trusted:e.isTrusted,clientX:e.clientX,clientY:e.clientY,deltaY:e.deltaY,deltaMode:e.deltaMode};},{capture:true,once:true,passive:true});}""")
   page.mouse.wheel(0,-79);page.wait_for_timeout(250);e=page.evaluate('window.qaFitWheelEvent');ck('trusted-wheel',e and e['trusted']and e['deltaY']==-79)
   want=page.evaluate("""({e,p,sr})=>{const [x,y,s]=p;const df=e.deltaMode===1?16:e.deltaMode===2?sr[3]:1;const d=Math.min(240,Math.max(-240,e.deltaY*df));const scale=Math.min(400,Math.max(2,s*Math.exp(-d*0.0018)));const px=e.clientX-sr[0],py=e.clientY-sr[1];return [px-(px-x)/s*scale,py-(py-y)/s*scale,scale];}""",{'e':e,'p':expectZoom,'sr':sr});manual('manual-wheel',want)
   sx,sy=sr[0]+25,sr[1]+100;dx,dy=37,29;page.mouse.move(sx,sy);page.mouse.down(button='middle');page.mouse.move(sx+dx,sy+dy,steps=3);page.mouse.up(button='middle');manual('manual-pan',(want[0]+dx,want[1]+dy,want[2]))
  act(btn('図面全体を表示'));restored=observe('restored-selected-fit');geom('selected-restore-pose-exact',selected['pose']==restored['pose']);geom('selected-restore-raw-exact',r['capture']['selected-fit']['rawSha']==r['capture']['restored-selected-fit']['rawSha'])
  after=normal('after');ck('document-exact',before==after);ck('six-raw-exports-exact',r['exports']['before']==r['exports']['after']);ck('no-trace-no-WebGL-no-errors',page.evaluate('()=>!("__floorplanFitTrace2D" in window)')and page.locator('canvas[aria-label="店舗3Dプレビュー"]').count()==0 and not r['errors'])
 except Exception as e:r['errors'].append(str(e));r['traceback']=traceback.format_exc()
 finally:
  if r['errors']:
   try:page.screenshot(path=str(O/'HOLD.png'),full_page=False,caret='initial')
   except Exception:pass
  ctx.close();browser.close();srv.shutdown();srv.server_close()
r['complete']=not r['errors']and all(sha(D/f)==v for f,v in files.items());r['candidateLocalPass']=B and r['complete']and all(r['checks'].values());(O/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n');print('B_LOCAL_PASS'if r['candidateLocalPass']else'A_DIAGNOSTIC_COMPLETE'if r['complete']else'HOLD',len(r['checks']),r['baselineGeometryDeficits'],r['errors']);raise SystemExit(0 if r['complete']else 1)
