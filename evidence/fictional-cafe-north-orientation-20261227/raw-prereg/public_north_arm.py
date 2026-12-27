"""Fictional-industry public UI evidence, independent public detailed GLB phase. No site/legal/native GPU certification."""
import argparse,copy,functools,hashlib,http.server,json,re,socketserver,sys,threading,time,traceback
from pathlib import Path
from urllib.parse import quote,urlsplit
from decimal import Decimal
from PIL import Image,ImageChops
from playwright.sync_api import sync_playwright,expect
BASE='4c73086d36602ebc6e5a1f222e114c721c979557'
PINS={'src':(1163,'b2e0c386c0e58869438dec10c1e69314abec7b4dc452214a27aa7ab7d1a7b545'),'assets/public/scripts':(318,'7f054abdbcabb0e3f5ac7cb02081b0e17832f07088fea8a8676c894384c2b168'),'dist':(7,'2274a17b86bd84995ec20aa0a709fc6b3aac04bc196dc0f271d2a2bd3fa2ca55')}
INDEX='5453847ca9eaddec4d1bf05d3a5700bae6b7049048a3308acb192d7b66795bdc'
CHROME='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
NORMAL={'json':'JSON プロジェクト保存','svg':'SVG図面','dxf':'DXF','fixtures.csv':'什器表CSV','zones.csv':'面積表CSV','specifications.csv':'仕様根拠CSV'}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def inventory(root):
 out={}
 for group in PINS:
  items={str(p.relative_to(root)):sha(p) for g in group.split('/') for p in(root/g).rglob('*')if p.is_file()}
  out[group]=(len(items),hashlib.sha256(json.dumps(items,sort_keys=True,separators=(',',':')).encode()).hexdigest())
 return out
def normalized(d,*extra):return {k:v for k,v in d.items()if k not in ('updatedAt',*extra)}
def mm(v):return Decimal(str(v))*1000
def main():
 p=argparse.ArgumentParser();p.add_argument('--root',type=Path,required=True);p.add_argument('--chromium',type=Path,required=True);p.add_argument('--project',type=Path,required=True);p.add_argument('--project-sha',required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--phase',choices=['glb'],required=True);p.add_argument('--width',type=int,choices=[390,1440],required=True);p.add_argument('--edit-fixture-id');p.add_argument('--delta-mm',type=int,default=10);p.add_argument('--pdf',action='store_true');p.add_argument('--pin-file',type=Path,required=True);p.add_argument('--arm',choices=['A0','B','A1'],required=True);a=p.parse_args()
 global PINS,INDEX
 frozen=json.loads(a.pin_file.read_text());assert frozen['baseCommit']==BASE and frozen['inputSHAByArm'][a.arm]==a.project_sha and frozen['chromiumSHA']==CHROME
 stage=frozen['stages']['B' if a.arm=='B' else 'A'];assert a.root.resolve()==Path(stage['path']).resolve()
 PINS={k:tuple(v) for k,v in stage['inventory'].items()};INDEX=stage['indexSHA']
 assert a.phase=='glb' and a.width==1440
 assert a.out.resolve().is_relative_to(Path('/tmp')) and not a.out.exists();assert inventory(a.root)==PINS and sha(a.root/'dist/index.html')==INDEX and sha(a.chromium)==CHROME and sha(a.project)==a.project_sha
 supplied=json.loads(a.project.read_bytes());assert supplied['app']=='floorplan' and supplied['version']==4 and supplied['fixtures']
 a.out.mkdir();r={'baseSourceReference':BASE,'pins':PINS,'index':INDEX,'inputSHA':a.project_sha,'phase':a.phase,'arm':a.arm,'frozenPinSHA':sha(a.pin_file),'width':a.width,'fictional':True,'notCertified':['real site','JIS conformity','installation','native GPU','physical operation'],'checks':[],'captures':[],'errors':[],'frames':[],'downloads':{},'terminal':'HOLD'}
 def check(name,value=True):r['checks'].append({'name':name,'pass':bool(value)});assert value,name
 def record(): (a.out/'report.json').write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n')
 class Handler(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*args):pass
 httpd=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(a.root/'dist')));threading.Thread(target=httpd.serve_forever,daemon=True).start();url='http://127.0.0.1:'+str(httpd.server_address[1])
 try:
  with sync_playwright() as pw:
   args=['--no-sandbox','--disable-dev-shm-usage']+(['--use-angle=swiftshader','--enable-unsafe-swiftshader']if a.phase=='glb'else['--disable-gpu','--disable-webgl'])
   br=pw.chromium.launch(executable_path=str(a.chromium),headless=True,args=args);ctx=br.new_context(viewport={'width':a.width,'height':900 if a.width==1440 else 844},device_scale_factor=1,has_touch=a.width==390,accept_downloads=True)
   ctx.route('**/*',lambda rt:rt.continue_()if rt.request.url.startswith((url+'/', 'blob:', 'data:'))else rt.abort())
   pg=ctx.new_page();pg.set_default_timeout(12000);pg.on('pageerror',lambda e:r['errors'].append(str(e)));pg.clock.set_fixed_time('2026-12-26T04:35:00.000Z');pg.goto(url+'/',wait_until='domcontentloaded');pg.evaluate('document.fonts.ready')
   r['engine']={'name':'Chromium','version':br.version,'launchArgs':args}
   def button(label):return pg.get_by_role('button',name=label,exact=True)
   def click(label):button(label).click()
   def visible(label):return button(label).count()==1 and button(label).is_visible()
   def close_drawer():
    for label in ['条件パネルを閉じる','編集パネルを閉じる']:
     if a.width==390 and visible(label):click(label)
   def right(label):
    if visible('条件パネルを閉じる'):click('条件パネルを閉じる')
    if visible('編集パネルを開く'):click('編集パネルを開く')
    pg.locator('.right-panel').get_by_role('tab',name=label,exact=True).click()
   def screenshot(name,canvas=False):
    path=a.out/(name+'.png')
    if canvas:pg.locator('canvas[aria-label="店舗3Dプレビュー"]').screenshot(path=str(path),timeout=12000)
    else:pg.screenshot(path=str(path),timeout=12000)
    with Image.open(path)as i:size=i.size
    r['captures'].append({'path':path.name,'sha256':sha(path),'bytes':path.stat().st_size,'pixels':size});record();return path
   def action_group(value):pg.locator('button[data-group-value="'+value+'"]').click()
   def imp(path):
    right('出力');pg.locator('input[type=file][accept*="json"]').set_input_files(str(path));click('読み込んで置き換える');close_drawer();action_group('plan')
   def dl(key,label,prefix):
    right('出力');region=pg.locator('[data-role="standard-plan-exports"]')
    target=region.get_by_role('button',name=re.compile('^'+re.escape(label)))
    if key=='pdf' and not target.count():target=pg.get_by_role('button',name=re.compile('^'+re.escape(label)))
    with pg.expect_download(timeout=120000 if key=='glb' else 65000)as event:target.click()
    path=a.out/(prefix+'.'+key);event.value.save_as(str(path));assert path.stat().st_size>0
    r['downloads'][path.name]={'sha256':sha(path),'bytes':path.stat().st_size,'suggested':event.value.suggested_filename};close_drawer();record();return path
   def save(prefix):return dl('json',NORMAL['json'],prefix)
   def six(prefix):return {k:dl(k,v,prefix)for k,v in NORMAL.items()}
   def geom():
    return pg.evaluate("""()=>{const s=document.querySelector('svg.editor2d-svg'),g=s.querySelector(':scope > g[transform]'),m=g.getScreenCTM(),r=e=>{const b=e.getBoundingClientRect();return [b.x,b.y,b.width,b.height,b.right,b.bottom]};return {ctm:[m.a,m.b,m.c,m.d,m.e,m.f],svg:r(s),entities:[...s.querySelectorAll('[data-editor-entity]')].map(e=>({id:e.id,label:e.getAttribute('aria-label'),selected:e.getAttribute('aria-pressed'),rect:r(e)})),extent:[...s.querySelectorAll('[data-fit-extent=true]')].map(e=>r(e)),documentScroll:[document.documentElement.scrollWidth,innerWidth],focus:document.activeElement?.id}}""")
   def fit():close_drawer();click('図面全体を表示');pg.wait_for_timeout(200)
   try:
    imp(a.project);fit();screenshot('01-import-fit');r['geometryBefore']=geom()
    original=save('baseline');base=json.loads(original.read_bytes());check('import project name/fixture ids and authored geometry preserved',base['project']['name']==supplied['project']['name'] and [{k:f.get(k)for k in('id','x','y','width','depth','height','rotation','assetPresetId')}for f in base['fixtures']]==[{k:f.get(k)for k in('id','x','y','width','depth','height','rotation','assetPresetId')}for f in supplied['fixtures']])
    r['inputNormalizationDifferences']=[k for k in supplied if supplied[k]!=base.get(k)]
    check('import exact supplied authored v4 normalized document',normalized(base)==normalized(supplied))
    check('source fixture layer enabled',base['viewSettings']['layers']['fixtures']==True)
    types={t['id']:t for t in base['fixtureTypes']}; assets={a['id']:a for a in base['assets']}
    assert all(types[f['fixtureTypeId']].get('assetModelId') in assets for f in base['fixtures'])
    check('all fixture ids have existing registered asset metadata before export',len(set(f['id'] for f in base['fixtures']))==len(base['fixtures']))
    r['expectedFixtures']=len(base['fixtures']);r['expectedUniqueAssets']=len(set(types[f['fixtureTypeId']]['assetModelId'] for f in base['fixtures']))
    right('出力');region=pg.locator('[data-role="standard-plan-exports"]');button_glb=region.get_by_role('button',name=re.compile('^GLB 3Dモデル'))
    check('public GLB output button uniquely present',button_glb.count()==1)
    button_glb.scroll_into_view_if_needed();screenshot('02-public-glb-control')
    glb=dl('glb','GLB 3Dモデル','exported')
    check('actual binary glTF2 download',glb.read_bytes()[:12][:8]==b'glTF\x02\x00\x00\x00')
    check('actual download suggested GLB file',r['downloads'][glb.name]['suggested'].lower().endswith('.glb'))
    post=save('after-glb');check('public GLB authored document unchanged after exact normalized save',normalized(json.loads(post.read_bytes()))==normalized(base));check('before/after fixed clock raw JSON exact',sha(post)==sha(original))
    screenshot('03-after-glb')
    r['terminal']='PUBLIC_DETAILED_GLB_DOWNLOAD_ONLY_RAW_VALIDATION_PENDING'
    check('no uncaught browser errors',not r['errors']);check('source/data/dist inventory unchanged',inventory(a.root)==PINS);check('supplied project unchanged',sha(a.project)==a.project_sha)
   except Exception as e:
    r['terminal']='HOLD';r['failure']=str(e);r['traceback']=traceback.format_exc()
    try:screenshot('HOLD-actual-screen')
    except Exception:pass
   finally:record();ctx.close();br.close()
 finally:httpd.shutdown()
 print(json.dumps({'terminal':r['terminal'],'checks':r['checks'],'frames':[{k:x[k]for k in('template','view','realFrame','confirmedFastNativeSubset','fullDetailedPresentation')}for x in r['frames']],'out':str(a.out)},ensure_ascii=False));sys.exit(0 if r['terminal']!='HOLD' else 1)
if __name__=='__main__':main()
