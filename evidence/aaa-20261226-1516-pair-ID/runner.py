"""Actual left project summaries only — no total-canvas pixel claim."""
import argparse,hashlib,json,re,functools,http.server,socketserver,threading,sys
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
P=argparse.ArgumentParser();P.add_argument('--lane',choices=['A0','B','A1'],required=True);P.add_argument('--pin',type=Path,required=True);P.add_argument('--stage',type=Path,required=True);P.add_argument('--build',required=True);P.add_argument('--width',type=int,choices=[320,390,480,481,768,1280,1281,1440],required=True);P.add_argument('--case',choices=['all','bakery-nkb120-display-trial','mini-super-mpr3-receiving-trial'],default='all');P.add_argument('--out',type=Path,required=True);P.add_argument('--chrome',default='/workspace/scratch/ccdb7c42ce26/restore-browser/chromium/chromium');P.add_argument('--long-control',action='store_true');P.add_argument('--expected-map',type=Path,required=True);a=P.parse_args()
D=a.stage.resolve();O=a.out.resolve();dist=D/'dist';sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();pin=json.loads(a.pin.read_text());b=a.lane=='B';assert D==Path(pin['candidate'if b else'base']) and a.build==pin['candidateBuild'if b else'baseBuild']==sha(dist/'index.html')
def pinned():return {str(p.relative_to(D)):sha(p)for k in ('src','assets','scripts')for p in (D/k).rglob('*')if p.is_file()}==pin['candidateFiles'if b else'baselineFiles']
assert pinned()and len(pin['changes'])==2
assert sha(a.expected_map)=='df78a4c0a6f3bf2b9b6cd4f4bd7d952b8364e4de42a2ce96733585ce7d4a0d44'
expected=json.loads(a.expected_map.read_text());assert len(expected['rows'])==44 and a.case=='mini-super-mpr3-receiving-trial'
compact=a.width<=480 or a.width>=1281
chrome=Path(a.chrome);assert sha(chrome)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
cases={'bakery-nkb120-display-trial':(11,4,8,'manifest-v1-fnv32-08f85599-6026'),'mini-super-mpr3-receiving-trial':(61,8,9,'manifest-v1-fnv32-dc4acaab-17037')}
selection=list(cases)if a.case=='all'else[a.case];h={320:720,390:844,480:844,481:844,768:1024,1280:900,1281:900,1440:900}[a.width]
assert not O.exists();O.mkdir(parents=True)
r={'lane':a.lane,'build':a.build,'width':a.width,'height':h,'cases':selection,'scope':'pair ID-only bug fix; legacy duplicate expected negative, candidate 44 unique; old warnings and focus primary target and six exports exact; compact candidate excluded','compactEnabled':compact,'sourcePinSHA256':sha(a.pin),'runnerSHA256':sha(Path(__file__)),'clock':'2026-12-26T04:35:00.000Z','longControl':a.long_control,'expectedMapSHA256':sha(a.expected_map),'console':[],'checks':{},'metrics':{},'downloads':{},'screens':{},'errors':{}}
def ck(k,v):r['checks'][k]=bool(v);assert v,k
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(dist)));threading.Thread(target=srv.serve_forever,daemon=True).start();origin=f'http://127.0.0.1:{srv.server_address[1]}'
exports={'json':('JSON','プロジェクト保存・再読込用'),'svg':('SVG図面','A3・標準尺度・mm寸法'),'dxf':('DXF','R12・1単位=1m／取込時にm指定・自動倍率非保証'),'fixtures.csv':('什器表CSV','階ID・階名付き什器一覧'),'zones.csv':('面積表CSV','階ID・階名付きゾーン一覧'),'specifications.csv':('仕様根拠CSV','現在階・登録寸法差／価格出典（参考）')}
def canon(doc):return {k:v for k,v in doc.items()if k!='updatedAt'}
def caproot(d):return d['project']
try:
 with sync_playwright()as pw:
  browser=pw.chromium.launch(executable_path=str(chrome),headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage']);assert browser.version=='158.0.8127.0';r['browserVersion']=browser.version
  try:
   for sid in selection:
    ctx=browser.new_context(viewport={'width':a.width,'height':h},device_scale_factor=1,has_touch=a.width<=1280,accept_downloads=True,reduced_motion='reduce')
    ctx.route('**/*',lambda q:q.continue_()if q.request.url.startswith(origin+'/')or q.request.url.startswith(('blob:','data:'))else q.abort())
    pg=ctx.new_page();pg.clock.set_fixed_time(r['clock']);pg.set_default_timeout(25000);pg.on('pageerror',lambda e:r['errors'].update({sid+':pageerror':str(e)}));pg.on('console',lambda m:r['console'].append({'type':m.type,'text':m.text}) if m.type in ('warning','error') else None)
    cdp=ctx.new_cdp_session(pg)
    def c(k,v):ck(sid+':'+k,v)
    def btn(label,scope=None):return (pg if scope is None else scope).get_by_role('button',name=label,exact=True)
    def close_drawer():
     for cls,label in (('.sidebar','条件パネルを閉じる'),('.right-panel','編集パネルを閉じる')):
      x=pg.locator(cls+'[role="dialog"]')
      if x.count()and x.is_visible():btn(label,x).click();x.wait_for(state='hidden');pg.locator('.panel-scrim').wait_for(state='hidden')
    def left():
     x=pg.locator('.sidebar')
     if x.count()and x.is_visible():return x
     close_drawer();btn('条件パネルを開く').click();expect(x).to_be_visible();return x
    def right():
     close_drawer();x=pg.locator('.right-panel')
     if x.count()and x.is_visible():return x
     btn('編集パネルを開く').click();expect(x).to_be_visible();return x
    def tab(t):
     x=right();x.get_by_role('tab',name=t,exact=True).click();return x
    def dl(kind,name):
     x=tab('出力').locator('[data-role="standard-plan-exports"]');title,note=exports[kind];loc=x.get_by_role('button',name=re.compile('^'+re.escape(title)+r'\s*'+re.escape(note)+'$'));expect(loc).to_have_count(1)
     with pg.expect_download(timeout=60000)as ev:loc.click()
     f=O/f'{sid}-{name}';ev.value.save_as(str(f));r['downloads'][f.name]={'sha256':sha(f),'bytes':f.stat().st_size};return f
    def normal(prefix):return {k:dl(k,prefix+'.'+k)for k in exports}
    def right_top():
     body=pg.locator('#right-tabpanel')
     body.evaluate('e=>e.scrollTo(0,0)')
     pg.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
     return body
    def checktab():
     x=right();q=x.locator('#right-tab-check');expect(q).to_be_visible();q.click();v=x.locator('.validation');expect(v).to_be_visible()
     expect(v.locator('.issue-list')).not_to_have_attribute('aria-busy','true');right_top()
     return v
    def screenshot(name):
     f=O/f'{sid}-{name}.png';pg.screenshot(path=str(f),full_page=False);r['screens'][f.name]=sha(f)
    def measure(v,tag):
     m=v.evaluate("""e=>{const body=document.querySelector('#right-tabpanel'),br=body.getBoundingClientRect(),bounds=x=>{const z=x.getBoundingClientRect();return [z.x,z.y,z.width,z.height]},all=[...e.querySelectorAll('.issue-list [data-validation-issue-id]')];const rows=all.map(x=>{const b=x.getBoundingClientRect(),msg=x.querySelector('.issue-copy > span:first-child'),meta=x.querySelector('.issue-meta'),tag=meta?.querySelector('.rule-tag');return {id:x.dataset.validationIssueId,action:x.dataset.validationAction,active:x.dataset.validationActive??null,ariaCurrent:x.getAttribute('aria-current'),ariaLabel:x.getAttribute('aria-label'),tagName:x.tagName,severity:x.querySelector('.issue-icon')?.getAttribute('class'),message:msg?.textContent??'',nonRuleMeta:[...(meta?.children??[])].filter(z=>!z.classList.contains('rule-tag')).map(z=>[z.className,z.textContent]),ruleText:tag?.textContent??null,ruleFont:tag?parseFloat(getComputedStyle(tag).fontSize):null,messageFont:msg?parseFloat(getComputedStyle(msg).fontSize):null,box:bounds(x),scrollW:x.scrollWidth,clientW:x.clientWidth,visible:b.top>=Math.max(br.top,0)-.25&&b.bottom<=Math.min(br.bottom,innerHeight)+.25};});const h=e.querySelector('.validation-rule-id-toggle'),scope=e.querySelector('[aria-label="検証範囲"]'),score=e.querySelector('.score-row'),basis=e.querySelector('[data-validation-basis]');return {validation:bounds(e),content:[body.clientHeight,body.scrollHeight,body.scrollTop,body.clientWidth,body.scrollWidth],scope:scope.innerText,scopeButtons:[...scope.querySelectorAll('[aria-pressed]')].filter(z=>!z.classList.contains('validation-rule-id-toggle')).map(z=>[z.textContent,z.getAttribute('aria-pressed')]),scopeTag:scope.querySelector('.rule-tag').textContent,score:score.innerText,basis:basis.innerText,repair:e.querySelector('.golden-repair-card')?.outerHTML??null,rows,complete:rows.filter(x=>x.visible).length,toggle:h?{label:h.innerText,ax:h.getAttribute('aria-label'),pressed:h.getAttribute('aria-pressed'),box:bounds(h)}:null};}""")
     c(tag+'-no-horizontal-overflow',m['content'][4]<=m['content'][3]+1 and all(z['scrollW']<=z['clientW']+1 for z in m['rows']))
     c(tag+'-top-normalized',m['content'][2]==0)
     r.setdefault('rosterDiagnostic',{})[sid]={'measureTag':tag,'rawRows':m['rows'],'reportedScoreText':m['score'],'rowCount':len(m['rows']),'uniqueIds':len({z['id']for z in m['rows']}),'duplicateGroups':{i:[z for z in m['rows']if z['id']==i]for i in {z['id']for z in m['rows']}if sum(z['id']==i for z in m['rows'])>1}}
     c(tag+'-exact-44-row-roster',len(m['rows'])==44)
     c(tag+'-exact-expected-source-id-order',[z['id']for z in m['rows']]==[z['newId' if b else 'oldId']for z in expected['rows']])
     c(tag+'-candidate-unique-or-legacy-expected-negative',len({z['id']for z in m['rows']})==(44 if b else 38))
     return m
    def stable_rows(m):return [{k:z[k]for k in ('id','action','tagName','severity','message','ariaLabel','nonRuleMeta')}for z in m['rows']]
    def rule_texts(m):return [z['ruleText']for z in m['rows']]
    def focus_item(v,index,tag):
     row=expected['rows'][index];ident=row['newId' if b else 'oldId'];target=row['target']
     allrows=v.locator('.issue-list [data-validation-issue-id]');expect(allrows).to_have_count(44);q=allrows.nth(index)
     c(tag+'-row-id',q.get_attribute('data-validation-issue-id')==ident);c(tag+'-actual-navigable',q.get_attribute('data-validation-action')=='locate-target')
     q.focus();q.press('Enter')
     active=v.locator('.issue-list [data-validation-active="true"]')
     oldCount=sum(z['oldId']==row['oldId']for z in expected['rows'])
     actualCount=active.count();c(tag+'-active-exact-candidate-single-or-baseline-legacy-collision',actualCount==(1 if b else oldCount))
     c(tag+'-clicked-aria-current',q.get_attribute('aria-current')=='location')
     overlay=pg.locator('[data-role="validation-focus-overlay"]');expect(overlay).to_have_count(1);expect(overlay).to_have_attribute('data-validation-focus-issue',ident);expect(overlay).to_have_attribute('data-validation-focus-type','fixture')
     targets=overlay.locator('[data-validation-focus-target]');c(tag+'-same-legacy-primary-target',targets.count()==1 and targets.first.get_attribute('data-validation-focus-target')==target)
     shape=overlay.evaluate("""e=>[...e.querySelectorAll('[data-validation-focus-target]')].map(g=>({target:g.getAttribute('data-validation-focus-target'),geometry:[...g.querySelectorAll('rect,polygon,line,path,circle')].map(p=>[p.tagName,...['x','y','x1','x2','y1','y2','width','height','rx','ry','points','d','cx','cy','r','transform'].map(k=>p.getAttribute(k))])}))""")
     c(tag+'-real-overlay-geometry',bool(shape and shape[0]['geometry']))
     # Close the actual drawer before proof image on mobile; no forced clicks.
     close_drawer();screenshot(tag+'-focus')
     v=checktab()
     return v,{'index':index,'id':ident,'target':target,'activeCount':actualCount,'geometry':shape}
    try:
     pg.goto(origin+'/',wait_until='domcontentloaded')
     x=tab('出力');menu=x.get_by_role('combobox',name='業態別設計サンプル');c('menu27',menu.locator('option').count()==27);menu.select_option(sid);btn('選択中の業態サンプルを読み込む',x).click();btn('読み込んで置き換える').click();close_drawer();pg.locator('button[data-group-value="plan"]').click()
     before=normal('before');doc=json.loads(before['json'].read_text());n,z,g,ver=cases[sid];c('exact-source-case',doc['project']['id']=='business-sample-'+sid and len(doc['fixtures'])==n and len(doc['zones'])==z and len(doc['project']['planningReference']['gaps'])==g and doc['project']['planningReference']['origin']['sourceVersion']==ver)
     v=checktab();initial=measure(v,'original');r['metrics'][sid]={'initial':initial};screenshot('validation-default')
     c('no-compact-toggle-on-either-side',initial['toggle'] is None)
     c('exact-warning-body-and-rules',all(x['message']==y['message'] and x['ruleText']==y['ruleText'] and x['severity']==y['severity'] for x,y in zip(initial['rows'],expected['rows'])))
     # Original bug is a mandatory explicit expected-negative baseline, not
     # reclassified as a normally passing unique-id UI. Candidate must fix it.
     r['legacyDuplicateExpectedNegative']=not b;r['metrics'][sid]['focusSteps']=[]
     counts={}
     for z in expected['rows']:counts[z['oldId']]=counts.get(z['oldId'],0)+1
     indices=[z['index']for z in expected['rows']if counts[z['oldId']]>1]
     c('exact-five-duplicate-groups-eleven-rows',len(indices)==11 and len([n for n in counts.values()if n>1])==5)
     # All eleven old-colliding rows, not just a cherry-picked representative.
     for index in indices:
      v,step=focus_item(v,index,'pair-'+str(index));r['metrics'][sid]['focusSteps'].append(step)
     close_drawer();pg.locator('button[data-group-value="viewing"]').click();v=checktab()
     v,readonly=focus_item(v,indices[0],'readonly-pair-'+str(indices[0]));r['metrics'][sid]['readonlyStep']=readonly
     c('same-readonly-primary-target',readonly['target']==r['metrics'][sid]['focusSteps'][0]['target'])
     close_drawer();pg.locator('button[data-group-value="editing"]').click()
     after=normal('after');c('JSON-byte-exact',before['json'].read_bytes()==after['json'].read_bytes());c('six-ordinary-exports-byte-exact',all(before[k].read_bytes()==after[k].read_bytes()for k in before));c('no-page-errors',not r['errors'])
    except Exception as e:
     r['errors'][sid]=str(e)
     try:pg.screenshot(path=str(O/f'{sid}-HOLD.png'),full_page=False)
     except Exception:pass
     raise
    finally:ctx.close()
  finally:browser.close()
except Exception as e:r['errors']['fatal']=str(e)
finally:srv.shutdown();srv.server_close()
r['sourcePinPreserved']=pinned() and sha(dist/'index.html')==a.build;r['pass']=not r['errors'] and r['sourcePinPreserved'] and bool(r['checks']) and all(r['checks'].values())
(O/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n');print('PASS'if r['pass']else'HOLD',len(r['checks']));sys.exit(0 if r['pass']else 1)
