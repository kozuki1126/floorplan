"""PASSIVE-CEIL1 current MUGI public artifact arm; no browser before root grant."""
import argparse,functools,hashlib,http.server,json,re,socketserver,threading,traceback
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
BASE=(1188,'89b40b90257bb62e54a5a7dc3648151fdfa89d15803eac79dc72d207e18a6819')
CANDIDATE=(1189,'6f2ef1edd080a0a4385aeff54539e2bc668b3094592c4c0e504666fdc330a6d2')
DATA=(318,'7f054abdbcabb0e3f5ac7cb02081b0e17832f07088fea8a8676c894384c2b168')
ADIST=(7,'416a4130d97d2ce4cfbd3cd4c27255e575394d900d711088df49eef0bf5e51c0')
AINDEX='a56dbe71cce30e253673fd944ec56a1e6ea7a8a7a579777151c9b68a5f36aa61'
CHROME='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
PROJECT='56557e6d7ec132e4b7744a74bdb7d9809b0d6b497296b19385f3abde2b19d8e7'
LEGACY='6782ae7ed6a2d078a909d5c4643b121db113d3b051bd04253dc61006e9e5a663'
ORDINARY='ecf4660910dd8819944d9b94ee08589304758d0c783dd23715d7ed2c3872a562'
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
 p.add_argument('--arm',choices=['A0','B','A1'],required=True);p.add_argument('--b-index');p.add_argument('--b-dist');a=p.parse_args();is_b=a.arm=='B'
 assert a.out.resolve().is_relative_to(Path('/tmp'))and not a.out.exists()and sha(a.chromium)==CHROME and sha(a.project)==PROJECT
 if is_b:assert a.b_index and re.fullmatch('[a-f0-9]{64}',a.b_index)and a.b_dist and re.fullmatch('[a-f0-9]{64}',a.b_dist)
 expected=dict(source=CANDIDATE if is_b else BASE,data=DATA,dist=(7,a.b_dist)if is_b else ADIST,index=a.b_index if is_b else AINDEX)
 pins=lambda:dict(source=inv(a.root,'src'),data=inv(a.root,'assets/public/scripts'),dist=inv(a.root,'dist'),index=sha(a.root/'dist/index.html'))
 assert pins()==expected
 source=json.loads(a.project.read_bytes());assert source['project']['id']=='business-sample-fictional-cafe-morning-light' and len(source['fixtures'])==40 and len(source['assets'])==14 and len(source['zones'])==7 and len(source['ceilings'])==1
 assert source['ceilings'][0]['id']==CEILING and source['ceilings'][0]['materialId']=='mat_ceiling_white'
 assert source['viewSettings']['template']=='work' and source['viewSettings']['layers']['ceilings'] is True
 assert all('frontWallAuthorityV1' not in z for z in source['zones']),'original E no MUGI explicit front link'
 a.out.mkdir();r={'terminal':'HOLD','arm':a.arm,'width':1440,'pins':expected,'inputSHA':sha(a.project),'checks':[],'screens':{},'downloads':{},'errors':[]}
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
    q.get_by_role('tab',name=tab,exact=True).click();return q
   def screen(n):
    path=a.out/(n+'.png');pg.screenshot(path=str(path),timeout=30000);r['screens'][n]={'sha256':sha(path),'bytes':path.stat().st_size};persist()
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
    ck('passive button presence '+policy,passive.count()==(1 if is_b else 0))
    entries=[('summary',summary),('select',sel),('legacy',legacy)]+([('passive',passive)]if is_b else [])
    for n,t in entries:
     t.scroll_into_view_if_needed();b=t.bounding_box();ck(n+' 44px '+policy,b is not None and b['height']>=44)
    if is_b:ck('passive enabled iff included '+policy,passive.is_enabled()==(policy=='include-registered'))
    ck('CG no horizontal overflow',pg.evaluate('document.documentElement.scrollWidth <= innerWidth'))
    ck('registered ceiling count','登録天井 1件'in q.inner_text())
    return passive if is_b else None,legacy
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
    ordinary=standard('glb','ordinary');ck('historical ordinary E exact raw',sha(ordinary)==ORDINARY)
    included=cg('include-registered','cg-legacy');ck('historical E legacy include CG exact raw',sha(included)==LEGACY)
    omitted=cg('omit-cutaway','cg-omit')
    if is_b:
     passive=cg('include-registered','cg-passive',True)
     ck('passive is distinct byte artifact',sha(passive)!=sha(included))
     ck('legacy CG raw exact after passive',sha(cg('include-registered','cg-legacy-after'))==LEGACY)
     ck('legacy omit raw exact after passive',sha(cg('omit-cutaway','cg-omit-after'))==sha(omitted))
    ck('ordinary GLB raw after CG',sha(standard('glb','ordinary-after'))==sha(ordinary))
    after=six('after')
    for k in NORMAL:ck('ordinary before/after '+k,sha(before[k])==sha(after[k]))
    ck('source/data/build unchanged',pins()==expected);ck('source original file unchanged',sha(a.project)==PROJECT);ck('no uncaught browser errors',not r['errors'])
    screen('final');r['terminal']='PASS_PUBLIC_DOWNLOADS_RAW_COMPARE_PENDING'
   except Exception as exc:
    r['terminal']='HOLD';r['failure']=str(exc);r['traceback']=traceback.format_exc()
    try:screen('HOLD-actual-screen')
    except Exception:pass
   finally:persist();ctx.close();br.close()
 finally:srv.shutdown();srv.server_close()
 print(json.dumps({'terminal':r['terminal'],'checks':len(r['checks']),'out':str(a.out)},ensure_ascii=False));raise SystemExit(1 if r['terminal']=='HOLD'else 0)
if __name__=='__main__':main()
