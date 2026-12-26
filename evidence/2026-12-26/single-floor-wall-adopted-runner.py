"""Latest-adopted read-only UI discovery. Synthetic multi-level inputs only, never user geometry."""
import argparse,hashlib,json,re,threading,http.server,socketserver,functools,copy,sys,time,struct
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
p=argparse.ArgumentParser();p.add_argument('--stage',type=Path,required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--lane',choices=['A0','B','A1'],required=True);p.add_argument('--pin',type=Path,required=True);p.add_argument('--width',type=int,choices=[1440,390,320],required=True);a=p.parse_args();D=a.stage.resolve();O=a.out.resolve();assert not O.exists();O.mkdir();W=D.parent
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
pin=json.loads(a.pin.read_text());isB=a.lane=='B';build=pin['candidateBuild' if isB else 'baseBuild'];assert sha(D/'dist/index.html')==build and pin['candidate' if isB else 'base']==str(D)
sourceFiles=pin['candidateFiles' if isB else 'baselineFiles']
def inventory():return {str(f.relative_to(D)):sha(f)for k in ('src','assets','scripts')for f in (D/k).rglob('*')if f.is_file()}
assert inventory()==sourceFiles
single=W/'facade-kpi-select44-v2-actual/A0-1440/mini-super-mpr3-receiving-trial-before.json'
old=json.loads((single.parent/'receipt.json').read_text());assert sha(single)==old['downloads'][single.name]['sha256']
sd=json.loads(single.read_text());assert len(sd['levels'])==1 and not sd['verticalConnections'] and len(sd['fixtures'])==61
empty=W/'facade-a1-recovered-1118/default-empty.json';assert sha(empty)=='cd23272ba1583fec505d20a439aae2bfd3b2e3a9767ca7db02bf968fb3f74468'
ed=json.loads(empty.read_text());assert len(ed['levels'])==1 and not ed['verticalConnections'];base=ed['levels'][0]
def synthetic(name,fl,locked,connections):
 d=copy.deepcopy(ed);d['project']['id']='qa-vertical-'+name;d['project']['name']='QA 階間 '+name;d['project'].pop('planningReference',None)
 d['levels'].append({**base,'id':'qa_upper','name':'QA 2階','elevation':fl,'locked':locked})
 if connections:
  d['verticalConnections']=[{'id':'qa_stair','name':'QA 階段','kind':'stair','fromLevelId':base['id'],'toLevelId':'qa_upper','from':{'x':2,'y':2},'to':{'x':2,'y':2},'direction':'both','accessible':False,'locked':False,'width':1.2,'depth':1.8},{'id':'qa_ev','name':'QA EV','kind':'elevator','fromLevelId':base['id'],'toLevelId':'qa_upper','from':{'x':5,'y':2},'to':{'x':5,'y':2},'direction':'both','accessible':True,'locked':False,'width':1.8,'depth':1.8}]
 q=O/(name+'.json');q.write_text(json.dumps(d,ensure_ascii=False,sort_keys=True));return q
inputs={'single':single,'multi-empty':synthetic('multi-empty',3.5,False,False),'near-fl':synthetic('near-fl',0.1,False,False),'existing-unlocked':synthetic('existing-unlocked',3.5,False,True),'existing-locked':synthetic('existing-locked',3.5,True,True)}
wallSource=W/'general-wall-ui-actual-1643-desktop/input.json';assert sha(wallSource)=='e54348a696b818f63131757f8d93b8d5686cc1d689d69db115a90df9fbdd741f';inputs['wall-control']=wallSource

report={'scope':'Explicit single-floor reference disclosure UI only; two fixed navigation anchors, exact 7 ordinary 2D exports, native keyboard, all multi cases exact. Added independent previously adopted wall reference control+GLB (no ordinary WebGL GLB). Prior baseline preserved.','lane':a.lane,'width':a.width,'pinSHA256':sha(a.pin),'runnerSHA256':sha(Path(__file__)),'build':build,'inputs':{k:sha(v)for k,v in inputs.items()},'clock':'2026-12-26T04:35:00.000Z','runs':{},'pass':False}
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(D/'dist')));threading.Thread(target=srv.serve_forever,daemon=True).start();origin=f'http://127.0.0.1:{srv.server_address[1]}'
exports={'json':('JSON','プロジェクト保存・再読込用'),'svg':('SVG図面','A3・標準尺度・mm寸法'),'dxf':('DXF','R12・1単位=1m／取込時にm指定・自動倍率非保証'),'fixtures.csv':('什器表CSV','階ID・階名付き什器一覧'),'zones.csv':('面積表CSV','階ID・階名付きゾーン一覧'),'specifications.csv':('仕様根拠CSV','現在階・登録寸法差／価格出典（参考）'),'pdf':('A3設計図PDF','標準尺度・100%印刷用（規格適合未認証）')}
chrome=W/'restore-browser/chromium/chromium';assert sha(chrome)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
try:
 with sync_playwright()as pw:
  browser=pw.chromium.launch(executable_path=str(chrome),headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage'])
  try:
   for width,case in [(a.width,'single')]+([(1440,k)for k in inputs if k!='single']if a.width==1440 else []):
    h={1440:900,390:844,320:720}[width];tag=f'{case}-{width}';sub=O/tag;sub.mkdir();r={'checks':{},'errors':{},'downloads':{},'metrics':{},'screens':{}};report['runs'][tag]=r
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
     f=sub/(name+'.png');pg.screenshot(path=str(f));r['screens'][name]=sha(f)
    try:
     pg.goto(origin+'/',wait_until='domcontentloaded');right('出力');pg.locator('input[type=file][accept*="json"]').set_input_files(str(inputs[case]));btn('読み込んで置き換える').click();close_drawer();pg.locator('button[data-group-value="plan"]').click()
     before=normal('before')if case in ('single','wall-control')else {'json':dl('json','before.json')};doc=json.loads(before['json'].read_text());src=json.loads(inputs[case].read_text())
     ck('authored-exact-levels',doc['levels']==src['levels']);ck('authored-project-id',doc['project']['id']==src['project']['id']);ck('authored-connection-roster',[(z['id'],z['kind'],z['fromLevelId'],z['toLevelId'],z['locked'])for z in doc['verticalConnections']]==[(z['id'],z['kind'],z['fromLevelId'],z['toLevelId'],z['locked'])for z in src['verticalConnections']])
     if case=='wall-control':
      main=next(z for z in doc['walls']if z['id']=='wall-main');ck('wall-original-source-identity',main['locked'] and main['start']=={'x':3,'y':8} and main['end']=={'x':7.2,'y':8} and main['thickness']==.2 and main['height']==3 and len(doc['openings'])==2 and len(doc['walls'])==2 and doc['project']['tenantContext']==src['project']['tenantContext'])
      close_drawer();q=pg.get_by_role('button',name=re.compile('^'+re.escape('壁 登録壁')));expect(q).to_have_count(1);q.press('Enter');expect(q).to_have_attribute('aria-pressed','true');right('編集')
      dis=pg.locator('[data-role=registered-wall-design-reference-disclosure]');expect(dis).to_have_count(1);expect(dis).not_to_have_attribute('open','');summary=dis.locator(':scope > summary');summary.scroll_into_view_if_needed();ck('wall-control-native-summary44',summary.bounding_box()['height']>=44);screen('wall-control-collapsed')
      summary.press('Enter');panel=pg.locator('[data-role=registered-wall-design-reference-download]');expect(panel).to_be_visible()
      edge=pg.get_by_role('combobox',name='登録壁参考 正面辺',exact=True);common=pg.get_by_role('combobox',name='登録壁参考 共用資料',exact=True);save=pg.get_by_role('button',name='設計寸法GLB保存',exact=True);status=pg.locator('[data-role=registered-wall-design-reference-status]')
      expect(edge).to_have_value('');expect(common).to_have_value('');expect(save).to_be_disabled();ck('wall-control-explicit-empty44',all(z.bounding_box()['height']>=44 for z in (edge,common,save)))
      observations=[]
      for e,c,reason in [('e0','common-ref','wall-edge-contact'),('e2','wrong-common','tenant-common-half-domain'),('e2','common-ref','ready')]:
       edge.select_option(e);common.select_option(c);expect(status).to_have_attribute('data-reason',reason);ck('wall-control-source-'+e+'-'+c,save.is_enabled()==(reason=='ready'));observations.append({'edge':e,'common':c,'reason':reason,'status':status.inner_text(),'enabled':save.is_enabled()})
      ck('wall-control-dimensions-exact',all(t in status.inner_text()for t in ('L4200','t200','H3000','開口2件')));save.scroll_into_view_if_needed();screen('wall-control-ready')
      pg.wait_for_function("""()=>{const x=JSON.parse(localStorage.getItem('floorplan.autosave.v4')||'null');return x&&x.project.id==='generic-wall-source'&&x.walls.length===2}""")
      snapshot=pg.evaluate("""()=>{const x=JSON.parse(localStorage.getItem('floorplan.autosave.v4'));return JSON.stringify({project:x.project,levels:x.levels,walls:x.walls,openings:x.openings,materials:x.materials});}""")
      snap=sub/'reference.source.json';snap.write_text(snapshot);r['downloads'][snap.name]={'sha256':sha(snap),'bytes':snap.stat().st_size};ck('wall-source-snapshot-exact',json.loads(snapshot)=={k:doc[k]for k in ('project','levels','walls','openings','materials')})
      ck('wall-reference-no-actual-WebGL-before',pg.locator('canvas[aria-label*="3D"]').count()==0)
      with pg.expect_download(timeout=30000)as ev:save.click()
      ck('wall-reference-distinct-filename',ev.value.suggested_filename=='registered-wall_wall-main_l1_design-reference.glb');glb=sub/'reference.glb';ev.value.save_as(str(glb));r['downloads'][glb.name]={'sha256':sha(glb),'bytes':glb.stat().st_size}
      raw=glb.read_bytes();magic,version,length=struct.unpack_from('<4sII',raw);n,kind=struct.unpack_from('<I4s',raw,12);ck('wall-reference-raw-header',magic==b'glTF' and version==2 and length==len(raw) and kind==b'JSON');j=json.loads(raw[20:20+n]);extras=j['nodes'][j['scenes'][j.get('scene',0)]['nodes'][0]]['extras'];ck('wall-reference-source-scope-exact',extras['scope']=='registered-wall-design-dimension-reference-v1' and extras['sourceSnapshotSha']==sha(snap) and extras['upperShell']=='not-in-reference-scope' and extras['wallId']=='wall-main' and extras['openingIds']==['door-a','win-b'] and extras['expectedTriangles']==120 and extras['volumeTicks3']=='1902000000000')
      expect(status).to_have_text('GLBの保存を開始しました。');ck('wall-reference-no-actual-WebGL-after',pg.locator('canvas[aria-label*="3D"]').count()==0);screen('wall-reference-saved')
      r['wallControl']={'observations':observations,'summary':summary.text_content(),'sourceMeta':extras}
      summary.click();expect(panel).to_have_count(0);summary.press('Enter');expect(edge).to_have_value('');expect(common).to_have_value('');expect(save).to_be_disabled();ck('wall-reference-collapse-reset',True);summary.click()
      after=normal('after');ck('wall-seven-ordinary-raw-exact-after-independent-control',all(before[k].read_bytes()==after[k].read_bytes()for k in before))
      (O/'progress.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print(tag,'PASS',len(r['checks']),flush=True);continue
     if case=='single':pose0=fit_pose('before')
     x=right('表示');sec=x.get_by_role('region',name='階間接続',exact=True);expect(sec).to_be_visible();sec.evaluate('e=>e.scrollIntoView({block:"start",inline:"nearest"})');pg.evaluate('async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))}')
     m=sec.evaluate("""e=>{const rect=z=>{const q=z.getBoundingClientRect();return[q.x,q.y,q.width,q.height,q.right,q.bottom]},body=document.querySelector('#right-tabpanel'),b=rect(body),next=e.nextElementSibling,buttons=[...next.querySelectorAll('button')],controls=[...e.querySelectorAll('button,select,input')].map(z=>({tag:z.tagName,text:z.textContent,label:z.getAttribute('aria-label')||z.closest('label')?.textContent||'',disabled:z.disabled,checked:z.checked,value:z.value,options:z.tagName==='SELECT'?[...z.options].map(q=>[q.value,q.textContent]):null,box:rect(z)}));return {card:rect(e),body:b,bodyScroll:[body.clientWidth,body.scrollWidth,body.clientHeight,body.scrollHeight,body.scrollTop],text:e.textContent,html:e.outerHTML,paragraphs:[...e.querySelectorAll('p')].map(q=>({text:q.textContent,role:q.getAttribute('role'),box:rect(q)})),controls,template:{box:rect(next),heading:next.querySelector('h2').textContent,buttons:buttons.map(z=>({text:z.textContent,pressed:z.getAttribute('aria-pressed'),box:rect(z),fullyVisible:rect(z)[1]>=b[1]&&rect(z)[5]<=b[5]&&rect(z)[1]>=0&&rect(z)[5]<=innerHeight}))},statuses:[...e.querySelectorAll('[role=status]')].map(z=>z.textContent)}}""")
     m['AX']=sec.aria_snapshot();r['metrics']=m;screen('vertical-template-baseline')
     if case=='single':
      anchors={}
      def nav_measure():
       return sec.evaluate("""e=>{const body=document.querySelector('#right-tabpanel'),next=e.nextElementSibling,heading=next.querySelector('h2'),buttons=[...next.querySelectorAll('button')],rect=z=>{const q=z.getBoundingClientRect();return[q.x,q.y,q.width,q.height,q.right,q.bottom]},b=rect(body),limit=Math.min(innerHeight,b[5]),top=Math.max(0,b[1]),rr=buttons.map(z=>({text:z.textContent,box:rect(z)})),first=rr[0],last=Math.max(...rr.map(z=>z.box[5]));return {scrollTop:body.scrollTop,scrollHeight:body.scrollHeight,clientHeight:body.clientHeight,body:b,anchorCard:rect(e.previousElementSibling),verticalCard:rect(e),heading:rect(heading),buttons:rr,fullyVisible:rr.filter(z=>z.box[1]>=top&&z.box[5]<=limit).length,requiredScrollFirst:Math.max(0,first.box[5]-limit),requiredScrollAll:Math.max(0,last-limit),limit,top};}""")
      for anchor in ('tab-top','facade-top'):
       if anchor=='tab-top':pg.locator('#right-tabpanel').evaluate('e=>e.scrollTop=0')
       else:sec.evaluate('e=>e.previousElementSibling.scrollIntoView({block:"start",inline:"nearest"})')
       pg.evaluate('async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))}')
       z=nav_measure();ck(anchor+'-complete-template-source',len(z['buttons'])==4 and [q['text']for q in z['buttons']]==['作業','調整','プレゼン','歩行'])
       if anchor=='tab-top':ck(anchor+'-actual-scroll0',z['scrollTop']==0)
       else:ck(anchor+'-facade-top-visible',z['anchorCard'][1]>=z['top']-1 and z['anchorCard'][1]<z['limit'])
       anchors[anchor]=z;screen(anchor+'-before-navigation')
       # Deterministic measured scrolling; direct DOM scroll is only a QA viewport
       # action, not application data or an assertion of UI interaction success.
       pg.locator('#right-tabpanel').evaluate('(e,d)=>e.scrollTop+=Math.ceil(d)',z['requiredScrollAll']);pg.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
       rr=nav_measure();anchors[anchor+'-reached']=rr;screen(anchor+'-all-template-reached');ck(anchor+'-measured-distance-reaches-four',rr['fullyVisible']==4 and abs((rr['scrollTop']-z['scrollTop'])-z['requiredScrollAll'])<=1)
      r['navigationAnchors']=anchors

     ck('template-four-controls',[q['text']for q in m['template']['buttons']]==['作業','調整','プレゼン','歩行']);ck('full-building-explanation-exact','全館動線は最低FL階の出入口を外部避難点とし、各乗降点までの平面経路、通行方向、バリアフリー属性を含めて評価します。' in m['text'])
     if case=='single':
      ck('single-floor-only-two-original-paragraphs',len(m['paragraphs'])==2 and '階を追加すると、避難・バリアフリー動線を結ぶ階段またはEVを登録できます。' in m['paragraphs'][0]['text'] and not m['controls'])
      det=sec.locator('details[data-role="single-floor-vertical-reference"]')
      if isB:
       ck('single-default-closed-native',det.count()==1 and det.get_attribute('open')is None)
       q=det.locator('summary');sec.evaluate('e=>e.scrollIntoView({block:"start",inline:"nearest"})');expect(q).to_be_visible()
       ck('summary-44px-and-name',q.bounding_box()['height']>=44 and q.bounding_box()['width']>=44 and q.text_content()=='単一階・階間接続なし')
       ck('collapsed-text-not-visible',all(not z.is_visible()for z in det.locator('p.hint').all()))
       def native(tag,expanded):
        tree=cdp.send('DOM.getDocument');node=cdp.send('DOM.querySelector',{'nodeId':tree['root']['nodeId'],'selector':'details[data-role="single-floor-vertical-reference"] > summary'})['nodeId'];ax=cdp.send('Accessibility.getPartialAXTree',{'nodeId':node,'fetchRelatives':False})['nodes'][0];value={'name':ax['name']['value'],'role':ax['role']['value'],'expanded':next(p['value']['value']for p in ax['properties']if p['name']=='expanded')};r.setdefault('nativeAX',{})[tag]=value;ck(tag+'-native-role-name-expanded',value=={'name':'単一階・階間接続なし','role':'DisclosureTriangle','expanded':expanded})
       native('closed',False)
       def canvas_pose():
        return pg.evaluate("""()=>{const g=document.querySelector('svg.editor2d-svg > g[transform]');if(!g)return null;const m=g.getCTM();return [m.a,m.b,m.c,m.d,m.e,m.f]}""")
       can0=canvas_pose();ck('actual-canvas-transform-present',can0 is not None)
       for opener,closer in [('click','Enter'),('Space','Space')]:
        if opener=='click':q.click()
        else:q.focus();q.press(opener)
        expect(det).to_have_attribute('open','');native(opener+'-open',True)
        ps=det.locator('p.hint').all();ck(opener+'-full-original-text-visible',len(ps)==2 and all(z.is_visible()for z in ps) and [z.text_content()for z in ps]==[z['text']for z in m['paragraphs']]);screen(opener+'-expanded')
        ck(opener+'-canvas-unchanged',canvas_pose()==can0)
        q.focus();q.press(closer);expect(det).not_to_have_attribute('open','');native(opener+'-closed',False)
        ck(opener+'-focus-restored',q.evaluate('e=>document.activeElement===e') and canvas_pose()==can0)
       ck('all-summary-interactions-restored',det.get_attribute('open')is None)
      else:ck('legacy-single-no-details',det.count()==0)
      close_drawer();pg.locator('button[data-group-value="viewing"]').click();xx=right('表示');ro=xx.get_by_role('region',name='階間接続',exact=True);ro.evaluate('e=>e.scrollIntoView({block:"start",inline:"nearest"})');screen('readonly')
      if isB:
       d=ro.locator('details[data-role="single-floor-vertical-reference"]');qq=d.locator('summary');ck('readonly-summary-native44',d.get_attribute('open')is None and qq.bounding_box()['height']>=44);qq.click();expect(d).to_have_attribute('open','');ck('readonly-full-original-text',d.locator('p.hint').all_text_contents()==[z['text']for z in m['paragraphs']]);qq.click();expect(d).not_to_have_attribute('open','')
      else:ck('readonly-old-paragraphs-visible',ro.locator('details[data-role="single-floor-vertical-reference"]').count()==0 and all(q.is_visible()for q in ro.locator('p.hint').all()))
      close_drawer();pg.locator('button[data-group-value="editing"]').click()
      pose1=fit_pose('restored');r['fitPose']={'before':pose0,'restored':pose1};ck('settled-fit-geometry-restored',pose0==pose1)
     elif case=='near-fl':
      ck('near-fl-status-and-no-add-controls',any('同一・近接FL' in z for z in m['statuses']) and not any(z['text']=='階段を追加'for z in m['controls']))
     elif case=='multi-empty':
      ck('multi-empty-add-and-warning-visible','現在階に接続する階段・EVはありません。全館検証では階間動線未接続として扱われます。' in m['text'] and all(any(q['text']==z and not q['disabled']for q in m['controls'])for z in ('階段を追加','EVを追加')))
     else:
      ck('existing-stair-ev-controls-and-warnings',len(sec.locator('[data-vertical-design-status]').all())==2 and '階段はバリアフリー階間経路に指定できません。' in m['text'] and 'EV施工仕様' in m['text'] and '階段施工仕様' in m['text'])
      ck('endpoint-expected-lock-state',all(q['disabled']==(case=='existing-locked')for q in m['controls']if q['text']=='削除') and len([q for q in m['controls']if q['text']=='削除'])==2)
      if case=='existing-locked':ck('locked-warning-visible','接続先の階がロック中のため、この階間接続は編集できません。' in m['text'])
     if case!='single':ck('multi-no-disclosure',sec.locator('details[data-role="single-floor-vertical-reference"]').count()==0)
     after=normal('after')if case=='single'else {'json':dl('json','after.json')};ck('all-export-bytes-unchanged-after-read-only-observation',all(before[k].read_bytes()==after[k].read_bytes()for k in before))
    except Exception as e:
     r['errors']['fatal']=str(e);screen('HOLD');raise
    finally:ctx.close()
    (O/'progress.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n'); print(tag,'PASS',len(r['checks']), 'height',m['card'][3], 'template-visible',sum(z['fullyVisible']for z in m['template']['buttons']),flush=True)
  finally:browser.close()
except Exception as e:report['fatal']=str(e)
finally:srv.shutdown();srv.server_close()
report['sourceExactAfter']=inventory()==sourceFiles and sha(D/'dist/index.html')==build
report['pass']=not report.get('fatal') and report['sourceExactAfter'] and len(report['runs'])==(6 if a.width==1440 else 1) and all(all(r['checks'].values()) and not r['errors']for r in report['runs'].values());(O/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print('PASS'if report['pass']else'HOLD',sum(len(x['checks'])for x in report['runs'].values()));sys.exit(0 if report['pass']else 1)
