"""Public ordinary Near GLB baseline for new full-height synthetic owner source, not candidate geometry.
One normal browser; no injected setters/renderer overrides/query flags. PREPARED NOT RUN.
"""
import argparse,functools,hashlib,http.server,json,re,socketserver,threading,traceback,struct
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
p=argparse.ArgumentParser();p.add_argument('--runtime',type=Path,required=True);p.add_argument('--chrome',type=Path,required=True);p.add_argument('--sources',type=Path,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args()
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
runtime=a.runtime.resolve();dist=runtime/'dist'
BUILD='4773f08637393edd6326835d91bec556515688dadfc1048af27b39bfe66168ab'
SRC='d6e4b2e3f43a6b97e6932efe086d186974992624c41b9e6d36a50a2ec8334ce2'
inventory={str(x.relative_to(runtime)):H(x)for x in (runtime/'src').rglob('*')if x.is_file()}
assert len(inventory)==1059 and hashlib.sha256(json.dumps(inventory,sort_keys=True,separators=(',',':')).encode()).hexdigest()==SRC
assert inventory['src/components/ThreePreview.tsx']=='91ed886edbf4b4ae8a5762d57fa23d7cf9a2ebb93d668254cde5a41bbc321ba7'
assert {str(x.relative_to(dist)):H(x)for x in dist.rglob('*')if x.is_file()}=={'index.html':BUILD,'tenant-pdf-fonts/v1.floorplan-pdf-fontpack.json':'8d2aafb3c19fec0eb707d0445e3a8f6ce0e458ffa94757b3af170e8b22ee1396','equipment-title-pdf-fonts/v1.floorplan-equipment-title-fontpack.json':'5676a9e0b95126270e397c9c7f44448716eef4109f20a0c2f5182be986023d83'}
assert H(a.chrome)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
pins={
 't120':{'native.json':'d77c926168ced4538d97d1d907be41b3f7355e50b4bc14bf703e27ba026ec482','role-proof.json':'4aafd145ded8d1a89d2060a826d7d54f94c55ec5e8c5dff10e53b976e2fcc249','source.json':'9933bb033c73f49badf55ded8e48cf280a6578917d26a9b4be59a4730175350d'},
 't300':{'native.json':'521ee4089967d591d42b83d17430ccd2e15715c641e4c1b781a1bacd7693b24e','role-proof.json':'acc9e7755cde6d0d74132e9acafb58dfaef558b438fdf22340280b07701f1295','source.json':'d9212b6c6fb09507a17fd34aeaa46577313f7e5a05f9fd70b2db547cd57df657'}}
for tag,files in pins.items():
 for suffix,sha in files.items():assert H(a.sources/(tag+'.'+suffix))==sha,(tag,suffix)
a.out.mkdir(exist_ok=False,parents=True)
for tag,files in pins.items():
 for suffix in files:
  dest=a.out/(tag+'.'+suffix);dest.write_bytes((a.sources/(tag+'.'+suffix)).read_bytes())
report={'status':'HOLD','scope':'PUBLIC_ORDINARY_LEGACY_NEAR_ONLY_NOT_CANDIDATE','sourceCount':len(inventory),'sourceInventorySha':SRC,'buildSha':BUILD,'runtime':str(runtime),'sourcePins':pins,'chromeSha':H(a.chrome),'runs':{}}
def persist(): (a.out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
s=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(dist)));threading.Thread(target=s.serve_forever,daemon=True).start()
def stable_doc(x):return {k:v for k,v in x.items()if k!='updatedAt'}
try:
 with sync_playwright()as pw:
  browser=pw.chromium.launch(executable_path=str(a.chrome),headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
  try:
   for tag in ('t120','t300'):
    d=a.out/tag;d.mkdir();r=report['runs'][tag]={'checks':{},'errors':[],'hashes':{}}
    ctx=browser.new_context(viewport={'width':1440,'height':900},accept_downloads=True);page=ctx.new_page();page.set_default_timeout(30000);page.clock.set_fixed_time('2026-12-26T00:00:00Z');page.on('pageerror',lambda e:r['errors'].append(str(e)))
    def ck(k,v):r['checks'][k]=bool(v);assert v,k
    def btn(s):return page.get_by_role('button',name=s,exact=True)
    def close_native_dialog(name,label):
     dialog=page.get_by_role('dialog',name=name,exact=True);assert dialog.count()<=1
     if dialog.count()==1 and dialog.is_visible():
      q=dialog.get_by_role('button',name=label,exact=True);assert q.count()==1 and q.is_visible();q.click();return True
     return False
    def drawer(opened):
     dialog=page.get_by_role('dialog',name='編集と検証',exact=True);assert dialog.count()<=1
     if opened and dialog.count()==1 and dialog.is_visible():return
     if not opened and close_native_dialog('編集と検証','編集パネルを閉じる'):return
     q=btn('編集パネルを開く' if opened else '編集パネルを閉じる')
     assert q.count()<=1
     if q.count() and q.is_visible():q.click()
    def tab(label):
     if not close_native_dialog('プロジェクト条件とゾーン','条件パネルを閉じる'):
      q=btn('条件パネルを閉じる');assert q.count()<=1
      if q.count() and q.is_visible():q.click()
     drawer(True);page.get_by_role('tab',name=label,exact=True).click()
    def save(label,name,pattern):
     tab('出力');grid=page.locator('[data-role=standard-plan-exports]');expect(grid).to_have_count(1);q=grid.get_by_role('button',name=re.compile(pattern));expect(q).to_have_count(1);expect(q).to_be_enabled();q.scroll_into_view_if_needed()
     r['exportButton_'+name]=q.inner_text()
     if label=='GLB':ck('ordinary Near text','近景原本'in q.inner_text());page.screenshot(path=str(d/'ordinary-export-button.png'))
     with page.expect_download(timeout=90000)as event:q.click()
     f=d/name;event.value.save_as(str(f));ck('download '+name,event.value.failure() is None and f.stat().st_size>0);r['hashes'][name]=H(f)
     status=page.locator('.export-message');expect(status).to_have_count(1);expect(status).to_be_visible();ck('status '+name,'書き出しました'in status.inner_text() and '失敗'not in status.inner_text())
     return f
    try:
     srcfile=a.out/(tag+'.native.json');src=json.loads(srcfile.read_bytes())
     ck('distinct synthetic source',src['project']['id']=='new-owner-full-bay-h3500-trial-'+tag and src['project']['tenantContext']['evidence']['state']=='reference' and src['walls'][0]['height']==3.5 and src['openings'][0]['kind']=='passage' and src['openings'][0]['operation']=='none' and src['openings'][0]['height']==3.3)
     page.goto('http://127.0.0.1:'+str(s.server_address[1]));tab('出力');file=page.locator('input[type=file][accept*="json"]');expect(file).to_have_count(1);file.set_input_files(str(srcfile));btn('読み込んで置き換える').click()
     before=save('JSON','before.json',r'^JSON プロジェクト保存')
     loaded=json.loads(before.read_bytes());ck('native source exact excluding updatedAt only',stable_doc(loaded)==stable_doc(src))
     tab('編集');drawer(False);plan=page.locator('button[data-group-value="plan"]');expect(plan).to_have_count(1);plan.click();expect(plan).to_have_attribute('aria-pressed','true')
     page.screenshot(path=str(d/'native-plan-actual.png'))
     glb=save('GLB','ordinary-near.glb',r'^GLB 3Dモデル')
     raw=glb.read_bytes();ck('real GLB header',len(raw)>28 and struct.unpack_from('<III',raw)==(0x46546c67,2,len(raw)))
     jsize,kind=struct.unpack_from('<II',raw,12);ck('GLB JSON chunk',kind==0x4e4f534a);g=json.loads(raw[20:20+jsize]);root=g['nodes'][g['scenes'][g.get('scene',0)]['nodes'][0]]
     ck('normal detailed viewport independent',root['name']=='Floorplan_DetailedExportModel' and root['extras']['exportQuality']=='detailed' and root['extras']['viewportIndependent'] is True and root['extras']['units']=='meters')
     ck('not isolated synthetic/reference GLB',root['extras']['projectName']==src['project']['name'] and root['extras']['importedFixtureCount']==0)
     page.screenshot(path=str(d/'ordinary-export-success.png'))
     after=save('JSON','after.json',r'^JSON プロジェクト保存')
     ck('ordinary source after export exact',after.read_bytes()==before.read_bytes());ck('no page errors',not r['errors'])
     r['outcome']='PASS_PUBLIC_ORDINARY_LEGACY_EXPORT_ONLY_RAW_AUDIT_PENDING'
    except Exception:
     r['failure']=traceback.format_exc();r['outcome']='HOLD';page.screenshot(path=str(d/'HOLD.png'));raise
    finally:ctx.close();persist()
   report['status']='PASS_PUBLIC_ORDINARY_LEGACY_EXPORT_ONLY_RAW_AUDIT_PENDING'
  finally:browser.close()
finally:s.shutdown();persist()
