"""KPA2 passive-white material-only public artifact arm; no browser before root grant."""
import argparse,functools,hashlib,http.server,json,re,socketserver,threading,traceback
from pathlib import Path
from playwright.sync_api import sync_playwright,expect,TimeoutError as PlaywrightTimeoutError
BASE=(1188,'89b40b90257bb62e54a5a7dc3648151fdfa89d15803eac79dc72d207e18a6819')
CANDIDATE=(1189,'6f2ef1edd080a0a4385aeff54539e2bc668b3094592c4c0e504666fdc330a6d2')
DATA=(318,'7f054abdbcabb0e3f5ac7cb02081b0e17832f07088fea8a8676c894384c2b168')
ADIST=(7,'416a4130d97d2ce4cfbd3cd4c27255e575394d900d711088df49eef0bf5e51c0')
AINDEX='a56dbe71cce30e253673fd944ec56a1e6ea7a8a7a579777151c9b68a5f36aa61'
CHROME='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
PROJECT_A='d0ab4139c1405b169b755c4457bf2d7c17ce1be62725198e59efc61f34a0ede9'
PROJECT_B='1d57f37ae36c3cf6a0f8a26932e0cef24deb93e8782f796ce6f1c6e45050f858'
LEGACY='b9033127c45a168f706dad8a60ed2af085de352689a55acb725655069b7a1ef3'
ORDINARY='46af823f82b1f45cb13c32dcdf259fc9bff2072a710335644a4ae52988aa62d5'
PASSIVE_RAW='57e779314c32c96092f4d9c6bbac839a24fc2c55ce5c1177d2205ab2d24a456a'
CEILING='ceiling-fictional-bakery-mugi-reference-v1'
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
 p.add_argument('--arm',choices=['A0','B','A1'],required=True);a=p.parse_args();is_b=a.arm=='B';PROJECT=PROJECT_B if is_b else PROJECT_A
 assert a.out.resolve().is_relative_to(Path('/tmp'))and not a.out.exists()and sha(a.chromium)==CHROME and sha(a.project)==PROJECT
 assert a.root.resolve()==Path('/tmp/cg-passive-ceiling-MUGI-v2-source')
 expected=dict(source=CANDIDATE,data=DATA,dist=(7,'6d70b4c4c4342269ff04940c9819244c0c9df0946ae8da4937600a32f76ea563'),index='a0a90b6c1cb244cfa23f10a739f903b9ce485b7c2973b5decc50357a2fce8abd')
 pins=lambda:dict(source=inv(a.root,'src'),data=inv(a.root,'assets/public/scripts'),dist=inv(a.root,'dist'),index=sha(a.root/'dist/index.html'))
 assert pins()==expected
 source=json.loads(a.project.read_bytes());assert source['project']['id']=='fictional-bakery-mugi-20261227' and len(source['fixtures'])==(29 if is_b else 17) and len(source['assets'])==(15 if is_b else 14) and len(source['zones'])==7 and len(source['ceilings'])==1
 assert source['ceilings'][0]['id']==CEILING and source['ceilings'][0]['materialId']=='mat_ceiling_white'
 assert source['viewSettings']['template']=='work' and source['viewSettings']['layers']['ceilings'] is True
 assert [z['frontWallAuthorityV1'] for z in source['zones'] if 'frontWallAuthorityV1' in z]==[{'wallId':'wall-fictional-bakery-mugi-20261227-partition','openingIds':['opening-fictional-bakery-mugi-20261227-production-view','opening-fictional-bakery-mugi-20261227-replenish']}], 'KPA2 exact authored authority'
 a.out.mkdir();r={'terminal':'HOLD','arm':a.arm,'width':1440,'pins':expected,'inputSHA':sha(a.project),'checks':[],'screens':{},'screenFailures':{},'screenTerminal':'PENDING','downloads':{},'errors':[]}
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
   try:
    pg.goto(url+'/',wait_until='domcontentloaded');pg.evaluate('document.fonts.ready')
    q=right('出力');q.locator('input[type=file][accept*="json"]').set_input_files(str(a.project));btn('読み込んで置き換える').click();expect(q.get_by_role('status').filter(has_text='読み込みました')).to_be_visible();close()
    pg.locator('button[data-group-value="plan"]').click();btn('図面全体を表示').click();screen('01-import-fit')
    baseline=standard('json','baseline');ck('import exact source excluding only updatedAt',norm(json.loads(baseline.read_bytes()))==norm(source))
    q=right('出力');std=q.locator('[data-role="standard-plan-exports"]');disc=q.locator('[data-role="cg-glb-disclosure"]')
    ck('CG remains outside standard export group',std.locator('[data-role="cg-glb-disclosure"]').count()==0 and disc.count()==1)
    ck('CG remains closed by default',disc.get_attribute('open')is None);disc.locator(':scope > summary').scroll_into_view_if_needed();screen('02-cg-closed');close()
    before=six('before');ck('baseline fixed-clock raw exact',sha(before['json'])==sha(baseline))
    historical=Path('/tmp/mugi-ceiling-reference-actual/B')
    if not is_b:
     for k in NORMAL:ck('historical MUGI ordinary exact '+k,sha(before[k])==sha(historical/('before.'+k)))
    ordinary=standard('glb','ordinary');
    if not is_b:ck('historical ordinary MUGI exact raw',sha(ordinary)==ORDINARY)
    included=cg('include-registered','cg-legacy');
    if not is_b:ck('historical MUGI legacy include CG exact raw',sha(included)==LEGACY)
    disclosure('omit-cutaway');close() # disabled-only proof; no extra omitted raw export
    passive=cg('include-registered','cg-passive',True)
    ck('passive is distinct byte artifact',sha(passive)!=sha(included))
    if not is_b:ck('historical MUGI passive include CG exact raw',sha(passive)==PASSIVE_RAW)
    ck('legacy CG raw exact after passive',sha(cg('include-registered','cg-legacy-after'))==sha(included))
    ck('ordinary GLB raw after CG',sha(standard('glb','ordinary-after'))==sha(ordinary))
    after=six('after')
    for k in NORMAL:ck('ordinary before/after '+k,sha(before[k])==sha(after[k]))
    ck('source/data/build unchanged',pins()==expected);ck('source original file unchanged',sha(a.project)==PROJECT);ck('no uncaught browser errors',not r['errors'])
    screen('final');r['screenTerminal']='HOLD_SCREEN_CAPTURE_ONLY' if r['screenFailures'] else 'PASS_SCREEN_CAPTURE_ONLY'
    expected_screens={'01-import-fit','02-cg-closed','cg-legacy-control','final'}|{'cg-passive-control','cg-legacy-after-control'}
    assert set(r['screens'])|set(r['screenFailures'])==expected_screens and not(set(r['screens'])&set(r['screenFailures']))
    r['terminal']='PASS_PUBLIC_DOWNLOADS_RAW_COMPARE_PENDING'
   except Exception as exc:
    r['terminal']='HOLD';r['failure']=str(exc);r['traceback']=traceback.format_exc()
    try:screen('HOLD-actual-screen')
    except Exception:pass
   finally:persist();ctx.close();br.close()
 finally:srv.shutdown();srv.server_close()
 print(json.dumps({'terminal':r['terminal'],'checks':len(r['checks']),'out':str(a.out)},ensure_ascii=False));raise SystemExit(1 if r['terminal']=='HOLD'else 0)
if __name__=='__main__':main()
