"""Independent public CG GLB A0/B/A1 arm, fixed exact W3 base and candidate. No automatic retries."""
import argparse,copy,functools,hashlib,http.server,json,re,socketserver,sys,threading,traceback
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
BASE=(1173,'dcb2aead3215f63d6fcc3ab697f4677154a56362d73b0f46c681256476e3e8b7')
CANDIDATE=(1175,'1052af4ebec8cdc9aafed4e999f6a186a882d15c758e671c57f98b7e326430fb')
DATA=(318,'7f054abdbcabb0e3f5ac7cb02081b0e17832f07088fea8a8676c894384c2b168')
ADIST=(7,'0cf70f1ebc000a644a5a95529110e6bb61e5a9e1e44f8f56ca0598a3f78b60b6')
AINDEX='b0e16d972e1cb8e1036fafad7ffe154a095e0d155eeacb506181e29622d9635f'
CHROME='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
PROJECTS={'original':'e95789f17a4b1c99762decba0dc460683cb89130fa88758569343e4a370fd2b7','ceil1':'6ecfe2f4bc02e9c2ccdaa4c9dc61aa6be6993cf356b8298d6a0e5c1d5685a602'}
NORMAL={'json':'JSON プロジェクト保存','svg':'SVG図面','dxf':'DXF','fixtures.csv':'什器表CSV','zones.csv':'面積表CSV','specifications.csv':'仕様根拠CSV'}
CEILING_ID='ceiling-fictional-cafe-morning-light-reference-v1'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def inv(root,groups):
 m={str(p.relative_to(root)):sha(p)for g in groups.split('/')for p in(root/g).rglob('*')if p.is_file()}
 return len(m),hashlib.sha256(json.dumps(m,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def norm(d):return {k:v for k,v in d.items()if k!='updatedAt'}
def main():
 p=argparse.ArgumentParser()
 for k in ['root','project','chromium','out']:p.add_argument('--'+k,type=Path,required=True)
 p.add_argument('--arm',choices=['A0','B','A1'],required=True);p.add_argument('--case',choices=sorted(PROJECTS),required=True);p.add_argument('--width',type=int,choices=[1440,390,320],required=True)
 p.add_argument('--b-index');p.add_argument('--b-dist');p.add_argument('--ui-only',action='store_true');a=p.parse_args()
 is_b=a.arm=='B';assert not a.ui_only or a.width<1440
 assert a.out.resolve().is_relative_to(Path('/tmp')) and not a.out.exists()
 assert sha(a.chromium)==CHROME and sha(a.project)==PROJECTS[a.case]
 expect_src=CANDIDATE if is_b else BASE
 if is_b:assert a.b_index and re.fullmatch('[a-f0-9]{64}',a.b_index) and a.b_dist and re.fullmatch('[a-f0-9]{64}',a.b_dist)
 expected_index=a.b_index if is_b else AINDEX;expected_dist=(7,a.b_dist)if is_b else ADIST
 pins=lambda:dict(source=inv(a.root,'src'),data=inv(a.root,'assets/public/scripts'),dist=inv(a.root,'dist'),index=sha(a.root/'dist/index.html'))
 expect_pins=dict(source=expect_src,data=DATA,dist=expected_dist,index=expected_index)
 assert pins()==expect_pins
 source=json.loads(a.project.read_bytes());assert source['project']['id']=='business-sample-fictional-cafe-morning-light' and len(source['fixtures'])==30 and len(source['zones'])==7
 assert source['viewSettings']['template']=='work'
 assert source['viewSettings']['layers']['ceilings']==(a.case=='ceil1')
 assert len(source['ceilings'])==(1 if a.case=='ceil1' else 0)
 if a.case=='ceil1':assert source['ceilings'][0]['id']==CEILING_ID
 a.out.mkdir();r={'terminal':'HOLD','arm':a.arm,'case':a.case,'width':a.width,'uiOnly':a.ui_only,'pins':expect_pins,'inputSHA':sha(a.project),'checks':[],'screens':{},'downloads':{},'errors':[]}
 def persist():(a.out/'report.json').write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n')
 def ck(n,v):r['checks'].append({'name':n,'pass':bool(v)});persist();assert v,n
 class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*_):pass
 srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(H,directory=str(a.root/'dist')));threading.Thread(target=srv.serve_forever,daemon=True).start();url='http://127.0.0.1:'+str(srv.server_address[1])
 try:
  with sync_playwright() as pw:
   args=['--no-sandbox','--disable-dev-shm-usage']+(['--disable-gpu','--disable-webgl']if a.ui_only else ['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
   br=pw.chromium.launch(executable_path=str(a.chromium),headless=True,args=args);ctx=br.new_context(viewport={'width':a.width,'height':900 if a.width==1440 else 844 if a.width==390 else 800},device_scale_factor=1,has_touch=a.width<800,accept_downloads=True)
   ctx.route('**/*',lambda rt:rt.continue_()if rt.request.url.startswith((url+'/','blob:','data:'))else rt.abort())
   pg=ctx.new_page();pg.set_default_timeout(18000);pg.clock.set_fixed_time('2026-12-26T04:35:00.000Z');pg.on('pageerror',lambda e:r['errors'].append(str(e)))
   r['engine']={'name':'Chromium','version':br.version,'launchArgs':args}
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
   def download(target,filename,isglb=False):
    with pg.expect_download(timeout=120000 if isglb else 65000)as ev:target.click()
    path=a.out/filename;ev.value.save_as(str(path));assert path.stat().st_size>0
    r['downloads'][filename]={'sha256':sha(path),'bytes':path.stat().st_size,'suggested':ev.value.suggested_filename};persist()
    if isglb:ck(filename+' GLB2 binary',path.read_bytes()[:8]==b'glTF\x02\x00\x00\x00')
    return path
   def dl(key,prefix):
    q=right('出力').locator('[data-role="standard-plan-exports"]')
    label='GLB 3Dモデル' if key=='glb' else NORMAL[key]
    target=q.get_by_role('button',name=re.compile('^'+re.escape(label)));expect(target).to_have_count(1)
    path=download(target,prefix+'.'+key,key=='glb')
    if key=='glb':ck(prefix+' ordinary filename','_CG_'not in r['downloads'][path.name]['suggested'] and r['downloads'][path.name]['suggested'].endswith('.glb'))
    close();return path
   def six(prefix):return {k:dl(k,prefix)for k in NORMAL}
   def compare_six(a0,b0,n):
    for k in NORMAL:ck(n+' '+k+' raw byte exact',sha(a0[k])==sha(b0[k]))
   def disclosure(policy):
    q=right('出力').locator('[data-role="cg-glb-disclosure"]');expect(q).to_have_count(1)
    summary=q.locator(':scope > summary')
    if q.get_attribute('open')is None:summary.click()
    expect(q).to_have_attribute('open','');sel=q.get_by_role('combobox',name='CG用GLBの天井方針',exact=True);out=q.get_by_role('button',name='CG用GLBを書き出す',exact=True)
    sel.select_option(policy);expect(sel).to_have_value(policy)
    for name,el in [('summary',summary),('select',sel),('button',out)]:
     el.scroll_into_view_if_needed();box=el.bounding_box();ck('CG '+name+' 44px '+policy,box is not None and box['height']>=44)
    ck('CG document no horizontal overflow',pg.evaluate('document.documentElement.scrollWidth <= innerWidth'))
    ck('registered ceiling count/none text',('登録天井 1件'if a.case=='ceil1'else'天井未登録・補完なし')in q.inner_text())
    return out
   def cg(policy,tag):
    target=disclosure(policy);screen(tag+'-control')
    path=download(target,tag+'.glb',True)
    ck(tag+' CG exact filename suffix',r['downloads'][path.name]['suggested'].endswith('_CG_'+policy+'.glb'));close();return path
   def toggle_ceiling(wanted):
    q=right('表示').locator('.layer-list').get_by_role('checkbox',name='天井',exact=True);expect(q).to_have_count(1)
    q.set_checked(wanted);expect(q).to_be_checked()if wanted else expect(q).not_to_be_checked();close()
   try:
    pg.goto(url+'/',wait_until='domcontentloaded');pg.evaluate('document.fonts.ready')
    q=right('出力');q.locator('input[type=file][accept*="json"]').set_input_files(str(a.project));btn('読み込んで置き換える').click();close()
    pg.locator('button[data-group-value="plan"]').click();btn('図面全体を表示').click();screen('01-import-fit')
    baseline=dl('json','baseline');saved=json.loads(baseline.read_bytes());ck('import exact normalized document',norm(saved)==norm(source))
    q=right('出力');std=q.locator('[data-role="standard-plan-exports"]');ck('ordinary GLB single',std.get_by_role('button',name=re.compile('^GLB 3Dモデル')).count()==1)
    disc=q.locator('[data-role="cg-glb-disclosure"]');ck('CG opt-in presence A/B/A',disc.count()==(1 if is_b else 0))
    if is_b:
     ck('CG disclosure closed by default',disc.get_attribute('open')is None)
     ck('CG not standard export item',std.locator('[data-role="cg-glb-disclosure"]').count()==0)
     disc.locator(':scope > summary').scroll_into_view_if_needed();screen('02-cg-closed')
    close()
    if a.ui_only:
     if is_b:
      disclosure('include-registered');screen('03-include-control');disclosure('omit-cutaway');screen('04-omit-control');close()
     ck('UI-only saved document raw exact',sha(dl('json','after-ui'))==sha(baseline))
    else:
     before=six('before');ck('baseline fixed-clock raw exact',sha(before['json'])==sha(baseline))
     ordinary=dl('glb','ordinary-visible')
     if is_b:
      cg('include-registered','cg-visible-include')
      cg('omit-cutaway','cg-visible-omit')
      ck('ordinary GLB raw unchanged after CG',sha(dl('glb','ordinary-visible-after'))==sha(ordinary))
     after=six('after');compare_six(before,after,'ordinary after CG')
     if a.case=='ceil1':
      toggle_ceiling(False)
      hidden=dl('json','hidden-before');expected=copy.deepcopy(saved);expected['viewSettings']['layers']['ceilings']=False
      ck('only intentional editor ceiling layer changed',norm(json.loads(hidden.read_bytes()))==norm(expected))
      hidden_glb=dl('glb','ordinary-hidden')
      if is_b:
       cg('include-registered','cg-hidden-include')
       ck('hidden ordinary GLB unchanged after explicit include',sha(dl('glb','ordinary-hidden-after'))==sha(hidden_glb))
      ck('hidden design unchanged after export',sha(dl('json','hidden-after'))==sha(hidden))
      toggle_ceiling(True);ck('restoring editor layer restores exact ordinary source',sha(dl('json','restored'))==sha(baseline))
     screen('05-final')
    ck('source/data/build unchanged',pins()==expect_pins);ck('input SHA unchanged',sha(a.project)==PROJECTS[a.case]);ck('no uncaught browser errors',not r['errors'])
    r['terminal']='PASS_UI_ONLY_NO_ARTIFACT'if a.ui_only else 'PASS_PUBLIC_DOWNLOADS_RAW_COMPARE_PENDING'
   except Exception as exc:
    r['terminal']='HOLD';r['failure']=str(exc);r['traceback']=traceback.format_exc()
    try:screen('HOLD-actual-screen')
    except Exception:pass
   finally:persist();ctx.close();br.close()
 finally:srv.shutdown();srv.server_close()
 print(json.dumps({'terminal':r['terminal'],'checks':len(r['checks']),'out':str(a.out)},ensure_ascii=False));raise SystemExit(1 if r['terminal']=='HOLD'else 0)
if __name__=='__main__':main()
