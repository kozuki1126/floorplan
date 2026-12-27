"""KPA2 explicit accent V2 public B-only Undo boundary; exact V1 active exports; no A0/A1 or browser before root grant."""
import argparse,functools,hashlib,http.server,json,re,socketserver,threading,traceback,copy
from pathlib import Path
from playwright.sync_api import sync_playwright,expect,TimeoutError as PlaywrightTimeoutError
BASE=(1189,'6f2ef1edd080a0a4385aeff54539e2bc668b3094592c4c0e504666fdc330a6d2')
CANDIDATE=(1194,'8ef3782bb78269ff5b9ed2374b2f1a1580d6c1ccf02f53b322a8c5924b6b8eec')
DATA=(318,'7f054abdbcabb0e3f5ac7cb02081b0e17832f07088fea8a8676c894384c2b168')
ADIST=(7,'6d70b4c4c4342269ff04940c9819244c0c9df0946ae8da4937600a32f76ea563')
AINDEX='a0a90b6c1cb244cfa23f10a739f903b9ce485b7c2973b5decc50357a2fce8abd'
BDIST=(7,'de8c2ae59570c3fe33f1bb2309dba3857b5a8bd76709a976803399d3e62e99aa')
BINDEX='004c2457c8c77311c4fe98636be261988c482226c8ec6eaa5396987e8923b9c8'
PASSIVE_GLTF='2a4f33fdc32b8d707c63ed51b82931b21ac0a8aa3908e9bc4293e9a0105567a1'
CHROME='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
PROJECT='28d550e18ba202a99c0064eac0415dd5b1c18ec9110626aea927bb61039ecbdc'
LEGACY='f0651b954cf332577229a14ef039c3f2b4b0f08271a2751ce82e10889d8b6541'
ORDINARY='f1aae038942c38b2d374b2c582e44b4fcd3067ef8f459aeeeb43d925cc2cdc41'
CEILING='ceiling-fictional-cafe-morning-light-reference-v1'
PASSIVE='標準白天井・補助発光なし（試作）'
NORMAL={'json':'JSON プロジェクト保存','svg':'SVG図面','dxf':'DXF','fixtures.csv':'什器表CSV','zones.csv':'面積表CSV','specifications.csv':'仕様根拠CSV'}
def sha(p):
 with p.open('rb')as f:return hashlib.file_digest(f,'sha256').hexdigest()
def inv(root,groups):
 m={str(p.relative_to(root)):sha(p)for g in groups.split('/')for p in(root/g).rglob('*')if p.is_file()}
 return len(m),hashlib.sha256(json.dumps(m,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def norm(d):return {k:v for k,v in d.items()if k!='updatedAt'}
def main():
 p=argparse.ArgumentParser()
 for k in ['root','project','chromium','out']:p.add_argument('--'+k,type=Path,required=True)
 p.add_argument('--arm',choices=['B'],required=True);a=p.parse_args();is_b=a.arm=='B';is_candidate=a.arm in ('B0','B')
 assert a.out.resolve().is_relative_to(Path('/tmp'))and not a.out.exists()and sha(a.chromium)==CHROME and sha(a.project)==PROJECT
 assert a.root.resolve()==Path('/tmp/KPA2-accent-v2-passive1194-source' if is_candidate else '/tmp/cg-passive-ceiling-MUGI-v2-source')
 expected=dict(source=CANDIDATE if is_candidate else BASE,data=DATA,dist=BDIST if is_candidate else ADIST,index=BINDEX if is_candidate else AINDEX)
 pins=lambda:dict(source=inv(a.root,'src'),data=inv(a.root,'assets/public/scripts'),dist=inv(a.root,'dist'),index=sha(a.root/'dist/index.html'))
 assert pins()==expected
 source=json.loads(a.project.read_bytes());assert source['project']['id']=='business-sample-fictional-cafe-morning-light' and len(source['fixtures'])==40 and len(source['assets'])==14 and len(source['zones'])==7 and len(source['ceilings'])==1
 assert source['ceilings'][0]['id']==CEILING and source['ceilings'][0]['materialId']=='mat_ceiling_white'
 assert source['viewSettings']['template']=='work' and source['viewSettings']['layers']['ceilings'] is True
 assert [z['frontWallAuthorityV1'] for z in source['zones'] if 'frontWallAuthorityV1' in z]==[{'wallId':'wall-fictional-cafe-E-kitchen-front-authored','openingIds':['opening-fictional-cafe-E-kitchen-clear-passage']}], 'KPA2 exact authored authority'
 a.out.mkdir();r={'terminal':'HOLD','arm':a.arm,'width':1440,'pins':expected,'inputSHA':sha(a.project),'checks':[],'screens':{},'screenFailures':{},'screenTerminal':'PENDING','scope':'V2 fresh B-only Undo history; V1 original HOLD remains; no A0/A1 or adoption','priorRawProofSHA':'383afa0c134c2486594babe62ac552730cc3219a313e38c3ebde4c876e2da55e','downloads':{},'errors':[]}
 def persist():(a.out/'report.json').write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n')
 def ck(n,v):r['checks'].append({'name':n,'pass':bool(v)});persist();assert v,n
 class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*_):pass
 srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(H,directory=str(a.root/'dist')));threading.Thread(target=srv.serve_forever,daemon=True).start();url='http://127.0.0.1:'+str(srv.server_address[1])
 try:
  with sync_playwright()as pw:
   args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']
   br=pw.chromium.launch(executable_path=str(a.chromium),headless=True,args=args)
   ctx=br.new_context(viewport={'width':1440,'height':900},device_scale_factor=1,accept_downloads=True)
   ctx.route('**/*',lambda rt:rt.continue_()if rt.request.url.startswith((url+'/','blob:','data:'))else rt.abort())
   pg=ctx.new_page();pg.set_default_timeout(22000);pg.clock.set_fixed_time('2026-12-26T04:35:00.000Z');pg.on('pageerror',lambda e:r['errors'].append(str(e)))
   dl_events=[];pg.on('download',lambda d:dl_events.append(d.suggested_filename));r['engine']={'name':'Chromium','version':br.version,'launchArgs':args}
   def btn(n):return pg.get_by_role('button',name=n,exact=True)
   def close():
    for cls,label in [('.sidebar','条件パネルを閉じる'),('.right-panel','編集パネルを閉じる')]:
     q=pg.locator(cls+'[role="dialog"]')
     if q.count()and q.is_visible():q.get_by_role('button',name=label,exact=True).click();expect(q).to_be_hidden();pg.locator('.panel-scrim').wait_for(state='hidden')
   def right(tab):
    q=pg.locator('.right-panel')
    if not q.is_visible():close();btn('編集パネルを開く').click();expect(q).to_be_visible()
    t=q.get_by_role('tab',name=tab,exact=True);expect(t).to_have_count(1)
    if t.get_attribute('aria-selected')!='true':t.click()
    expect(t).to_have_attribute('aria-selected','true');return q
   def screen(n):
    path=a.out/(n+'.png')
    try:pg.screenshot(path=str(path),timeout=30000)
    except PlaywrightTimeoutError as exc:
     # Screenshot proof is independent from native public downloads. Preserve
     # first timeout, do not retry or silently fabricate an image. Raw checks
     # continue only if page is still live; all strict download/source gates
     # remain required. Separate screenTerminal explicitly remains HOLD.
     failure={'kind':'PLAYWRIGHT_SCREENSHOT_TIMEOUT','message':str(exc),'pageClosed':pg.is_closed()}
     if path.exists():failure['partialFile']={'sha256':sha(path),'bytes':path.stat().st_size}
     r['screenFailures'][n]=failure;r['screenTerminal']='HOLD_SCREEN_CAPTURE_ONLY';persist()
     if pg.is_closed():raise
     return
    assert path.stat().st_size>0
    r['screens'][n]={'sha256':sha(path),'bytes':path.stat().st_size};persist()
   def dl(target,name,glb=False):
    count=len(dl_events)
    with pg.expect_download(timeout=120000 if glb else 65000)as ev:target.click()
    path=a.out/name;ev.value.save_as(str(path));assert path.stat().st_size>0
    r['downloads'][name]={'sha256':sha(path),'bytes':path.stat().st_size,'suggested':ev.value.suggested_filename};persist()
    ck(name+' exactly one download event',len(dl_events)==count+1)
    if glb:
     with path.open('rb')as f:ck(name+' GLB2',f.read(8)==b'glTF\x02\x00\x00\x00')
    return path
   def standard(key,prefix):
    q=right('出力').locator('[data-role="standard-plan-exports"]')
    label='GLB 3Dモデル'if key=='glb'else NORMAL[key]
    t=q.get_by_role('button',name=re.compile('^'+re.escape(label)));expect(t).to_have_count(1)
    path=dl(t,prefix+'.'+key,key=='glb')
    if key=='glb':ck(prefix+' ordinary filename',r['downloads'][path.name]['suggested'].endswith('.glb')and '_CG_'not in r['downloads'][path.name]['suggested'])
    close();return path
   def six(prefix):return {k:standard(k,prefix)for k in NORMAL}
   def disclosure(policy):
    q=right('出力').locator('[data-role="cg-glb-disclosure"]');expect(q).to_have_count(1)
    summary=q.locator(':scope > summary')
    if q.get_attribute('open')is None:summary.click()
    expect(q).to_have_attribute('open','');sel=q.get_by_role('combobox',name='CG用GLBの天井方針',exact=True);sel.select_option(policy);expect(sel).to_have_value(policy)
    legacy=q.get_by_role('button',name='CG用GLBを書き出す',exact=True);passive=q.get_by_role('button',name=PASSIVE,exact=True)
    ck('passive button presence '+policy,passive.count()==1)
    entries=[('summary',summary),('select',sel),('legacy',legacy)]+[('passive',passive)]
    for n,t in entries:
     t.scroll_into_view_if_needed();b=t.bounding_box();ck(n+' 44px '+policy,b is not None and b['height']>=44)
    ck('passive enabled iff included '+policy,passive.is_enabled()==(policy=='include-registered'))
    ck('CG no horizontal overflow',pg.evaluate('document.documentElement.scrollWidth <= innerWidth'))
    ck('registered ceiling count','登録天井 1件'in q.inner_text())
    return passive,legacy
   def cg(policy,name,new=False):
    passive,old=disclosure(policy);target=passive if new else old
    assert target is not None
    target.scroll_into_view_if_needed();screen(name+'-control')
    path=dl(target,name+'.glb',True)
    suffix='_CG_'+policy+('_passive-white'if new else '')+'.glb';ck(name+' exact CG filename suffix',r['downloads'][path.name]['suggested'].endswith(suffix))
    close();return path
   def left():
    q=pg.locator('.sidebar')
    if not q.is_visible():close();btn('条件パネルを開く').click();expect(q).to_be_visible()
    return q
   def facade_controls():
    q=left().locator('[data-role="facade-design-panel"]');expect(q).to_have_count(1)
    if q.get_attribute('open')is None:q.locator(':scope > summary').click()
    expect(q).to_have_attribute('open','')
    sel=q.locator('[data-role="facade-accent-tint-authority"]');col=q.get_by_label('サイン・庇',exact=True)
    expect(col).to_have_count(1);ck('accent mode control candidate presence',sel.count()==(1 if is_candidate else 0))
    return q,sel,col
   def state(mode,color,disabled=False):
    q,sel,col=facade_controls();expect(col).to_have_value(color)
    if is_candidate:
     expect(sel).to_have_value(mode)
     for name,t in [('authority',sel),('accent color',col)]:
      t.scroll_into_view_if_needed();box=t.bounding_box();ck(name+' actual 44px',box is not None and box['height']>=44);ck(name+' native disabled state',t.evaluate("e=>e.matches(':disabled')")==disabled)
     ck('facade no horizontal overflow',pg.evaluate('document.documentElement.scrollWidth <= innerWidth'))
    return q,sel,col
   def group(name):
    close();x=pg.locator('button[data-group-value="'+name+'"]');expect(x).to_have_count(1)
    if x.get_attribute('aria-pressed')!='true':x.click()
    expect(x).to_have_attribute('aria-pressed','true')
   def source_doc(path):return json.loads(path.read_bytes())
   def same_doc(path,d,tag):ck(tag,source_doc(path)==d)
   def undo():close();target=btn('元に戻す');expect(target).to_be_enabled();target.click()
   def redo():close();target=btn('やり直す');expect(target).to_be_enabled();target.click()
   def load_project(file):
    q=right('出力');q.locator('input[type=file][accept*="json"]').set_input_files(str(file));btn('読み込んで置き換える').click();expect(q.get_by_role('status').filter(has_text='読み込みました')).to_be_visible();close()
   def export_bundle():
    before=six('before');ordinary=standard('glb','ordinary');included=cg('include-registered','cg-legacy');passive=cg('include-registered','cg-passive',True)
    return before,ordinary,included,passive
   try:
    pg.goto(url+'/',wait_until='domcontentloaded');pg.evaluate('document.fonts.ready');load_project(a.project)
    group('editing');pg.locator('button[data-group-value="plan"]').click();expect(pg.locator('button[data-group-value="plan"]')).to_have_attribute('aria-pressed','true');btn('図面全体を表示').click()
    # Default disclosure stays closed in both base and candidate; open deliberately for actual control witness.
    disc=left().locator('[data-role="facade-design-panel"]');ck('facade disclosure default closed',disc.get_attribute('open')is None)
    state('preset','#b18455');screen('01-legacy-facade-control');close()
    baseline=standard('json','baseline');base=source_doc(baseline);ck('import exact source excluding only updatedAt',norm(base)==norm(source));ck('default absent source authority','authoredAccentTintV1' not in base['project']['facade'])
    if is_b:
     q,sel,col=state('preset','#b18455');frozen=pg.evaluate('Date.now()');col.fill('#88613f');expect(col).to_have_value('#88613f');col.fill('#6b452b');expect(col).to_have_value('#6b452b');expect(sel).to_have_value('preset');ck('intentional frozen-clock rapid two color edits',pg.evaluate('Date.now()')==frozen);close()
     draft_source=copy.deepcopy(base);draft_source['project']['facade']['accentColor']='#6b452b';same_doc(standard('json','draft'),draft_source,'actual existing color input source-only while off');draft_glb=standard('glb','draft')
     q,sel,col=state('preset','#6b452b');sel.select_option('authored');expect(sel).to_have_value('authored');state('authored','#6b452b');screen('02-active-authored-control');close()
     active=copy.deepcopy(draft_source);active['project']['facade']['authoredAccentTintV1']={'schemaVersion':1,'mode':'authored-accent-color'}
     before,ordinary,included,passive=export_bundle();same_doc(before['json'],active,'active source only authorized marker/color');same_doc(standard('json','after-active'),active,'all active exports source exact no writes')
     ck('active ordinary/legacy/passive all distinct from historical',sha(ordinary)!=ORDINARY and sha(included)!=LEGACY and sha(passive)!=PASSIVE_GLTF)
     prior=Path('/tmp/KPA2-accent-v1-actual-1440/B');proof=prior.parent/'compare-acquired-raw-only.json';ck('prior acquired raw proof unchanged',sha(proof)==r['priorRawProofSHA']);ck('prior original HOLD explicitly retained',json.loads(proof.read_bytes())['originalUndoHold']=='PRESERVED')
     for name,path in [('before.'+k,v)for k,v in before.items()]+[('ordinary.glb',ordinary),('cg-legacy.glb',included),('cg-passive.glb',passive)]:ck('V1 acquired active raw exact '+name,sha(path)==sha(prior/name))
     group('viewing');state('authored','#6b452b',True);screen('03-viewer-protection');close();same_doc(standard('json','viewing'),active,'viewing native exact no write')
     group('editing');q=right('表示');lock=q.get_by_role('checkbox',name='ロック',exact=True);expect(lock).not_to_be_checked();lock.check();close();state('authored','#6b452b',True);screen('04-level-lock-protection');close()
     locked=copy.deepcopy(active);assert len(locked['levels'])==1 and locked['levels'][0]['locked'] is False;locked['levels'][0]['locked']=True;same_doc(standard('json','locked'),locked,'level lock only source delta, accent protected')
     undo();state('authored','#6b452b');close();same_doc(standard('json','undo-lock'),active,'level-lock Undo restores active source')
     q,sel,col=state('authored','#6b452b');sel.select_option('preset');expect(sel).to_have_value('preset');close();same_doc(standard('json','disabled'),draft_source,'disable removes marker but retains authored color');ck('disabled effective ordinary exact draft',sha(standard('glb','disabled'))==sha(draft_glb))
     undo();state('authored','#6b452b');close();same_doc(standard('json','undo-disable'),active,'Undo disable exact active')
     undo();state('preset','#6b452b');close();same_doc(standard('json','undo-enable'),draft_source,'Undo enable exact draft')
     undo();state('preset','#b18455');close();same_doc(standard('json','restored'),base,'Undo color exact original');ck('restored ordinary historical exact',sha(standard('glb','restored'))==ORDINARY)
     redo();state('preset','#6b452b');close();same_doc(standard('json','redo-colors'),draft_source,'Redo grouped two colors exact draft')
     redo();state('authored','#6b452b');close();same_doc(standard('json','redo-enable'),active,'Redo enable independent exact active')
     redo();state('preset','#6b452b');close();same_doc(standard('json','redo-disable'),draft_source,'Redo disable exact draft')
     ck('frozen clock remained during all separate history transitions',pg.evaluate('Date.now()')==frozen)
     load_project(before['json']);state('authored','#6b452b');screen('05-reload-authored-control');close();same_doc(standard('json','reload-active'),active,'real public native reload roundtrip exact active marker/color')
    else:
     before,ordinary,included,passive=export_bundle();same_doc(before['json'],base,'default ordinary source exact')
     historical=Path('/tmp/E-MUGI-kitchen-front-native-actual-v3/B')
     for k in NORMAL:ck('historical KPA2 ordinary exact '+k,sha(before[k])==sha(historical/('before.'+k)))
     ck('default historical ordinary exact',sha(ordinary)==ORDINARY);ck('default historical legacy exact',sha(included)==LEGACY);ck('default historical passive exact',sha(passive)==PASSIVE_GLTF)
     same_doc(standard('json','after-default'),base,'all default exports source exact no writes')
    ck('source/data/build unchanged',pins()==expected);ck('original source fixture unchanged',sha(a.project)==PROJECT);ck('no uncaught browser errors',not r['errors'])
    r['screenTerminal']='HOLD_SCREEN_CAPTURE_ONLY' if r['screenFailures'] else 'PASS_SCREEN_CAPTURE_ONLY'
    required_screens={'01-legacy-facade-control','cg-legacy-control','cg-passive-control'}|({'02-active-authored-control','03-viewer-protection','04-level-lock-protection','05-reload-authored-control'} if is_b else set())
    assert set(r['screens'])|set(r['screenFailures'])==required_screens and not(set(r['screens'])&set(r['screenFailures']))
    r['terminal']='PASS_V2_B_ONLY_UNDO_BOUNDARY_PRIOR_ACTIVE_RAW_EXACT'
   except Exception as exc:
    r['terminal']='HOLD';r['failure']=str(exc);r['traceback']=traceback.format_exc()
    try:screen('HOLD-actual-screen')
    except Exception:pass
   finally:persist();ctx.close();br.close()
 finally:srv.shutdown();srv.server_close()
 print(json.dumps({'terminal':r['terminal'],'checks':len(r['checks']),'out':str(a.out)},ensure_ascii=False));raise SystemExit(1 if r['terminal']=='HOLD'else 0)
if __name__=='__main__':main()
