"""Fixture CSV representation A0/B/A1 public direct outputs only. No CAD/real-world precision claim."""
import argparse,functools,hashlib,http.server,json,re,socketserver,sys,threading,traceback,csv,io
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
BASE='W3_V2_ADOPTION_PENDING_ROOT_VERIFIED'
SRC=(1173,'dcb2aead3215f63d6fcc3ab697f4677154a56362d73b0f46c681256476e3e8b7')
BSRC=(1175,'3554ca29717716b8cca5c07746bba813a623848e6813c659f6f96192c29c39e8')
DATA=(318,'7f054abdbcabb0e3f5ac7cb02081b0e17832f07088fea8a8676c894384c2b168')
DIST=(7,'0cf70f1ebc000a644a5a95529110e6bb61e5a9e1e44f8f56ca0598a3f78b60b6')
INDEX='b0e16d972e1cb8e1036fafad7ffe154a095e0d155eeacb506181e29622d9635f'
CHROME='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
PATCH={'src/lib/exporters.ts':('5f9efa7458fa35b7f0b7244f9f98b43e42f932751789e4fefe167241ac2b578d','e4f0add33aadb472d8b1ed37d47b2ccc9c0c6949b87fe2339f6513086aca0a2b'),'src/lib/exporters.test.ts':('6c4188cf099eb43f58c1df21597646a8cb904d78da2b7240ec523ffbfd9e7c8c','6357fb95dfce557f70cc2b08a607ef62463ea8a6089b591c7431644afc2d65ac'),'src/lib/fixtureCsvPrecisionReference.ts':(None,'bddcd1762ebd85b68c9d1431b9ef5b1c42e2a64615d7f6bb8e047f8d2ec9ab1e'),'src/lib/fixtureCsvPrecisionReference.test.ts':(None,'d8f3ada80900741c5f38d90d4d069bc4abd3ced6ab9a64422bf4dec3d9783766')}
DOC='docs/11_出力仕様書.md';DOCPIN=('f4170c332a01b034ab8a497dc97ffbb3c61670e0525a5e23d6ab03a5cdccd730','5fc5b431f9230739d5d022cb21ead1730b321c8d833f98e1913bbe19f54a6196')
CASES={'foodretail':'1b7fec7027a4beaf35c559b470f0f95e8a6090404cdaffeedb02930ed58a7ddd','bakery':'4817aac8ebdeb3add9cfdbe627c9c5989e481426449cdad2589774adf5c223b6'}
MRS='fixture-fictional-mini-super-hibiki-20261227-freezer-shop'
NORMAL={'json':'JSON プロジェクト保存','svg':'SVG図面','dxf':'DXF','fixtures.csv':'什器表CSV','zones.csv':'面積表CSV','specifications.csv':'仕様根拠CSV'}
EXPECTED={('X(m)','11.721','11.72075'),('Y(m)','6.229','6.22925'),('平面投影X幅(mm)','744','743.5')}
ALLOWED={'X(m)','Y(m)','平面投影Xmin(mm)','平面投影Ymin(mm)','平面投影X幅(mm)','平面投影Y幅(mm)'}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def inv(root,groups):return {str(p.relative_to(root)):sha(p)for g in groups.split('/')for p in(root/g).rglob('*')if p.is_file()}
def dig(m):return hashlib.sha256(json.dumps(m,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def stamp(m):return len(m),dig(m)
def saved(p,d):p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
def csvread(path):
 b=path.read_bytes();assert b.startswith(b'\xef\xbb\xbf') and not b.endswith(b'\r\n')
 text=b.decode('utf-8-sig');rows=list(csv.reader(io.StringIO(text,newline='')));assert len(rows[0])==28
 assert '\r\n' in text and len(text.split('\r\n'))==len(rows) and all(len(x)==28 for x in rows)
 ids=[x[1]for x in rows[1:]];assert len(ids)==len(set(ids))
 return b,rows[0],{x[1]:dict(zip(rows[0],x))for x in rows[1:]},dict(zip(ids,b[3:].split(b'\r\n')[1:]))
def main():
 p=argparse.ArgumentParser()
 for key in ['a-root','b-root','chromium','project','out']:p.add_argument('--'+key,type=Path,required=True)
 p.add_argument('--base-commit',required=True);p.add_argument('--base-tree',required=True);p.add_argument('--b-dist',required=True);p.add_argument('--b-index',required=True);p.add_argument('--case',choices=CASES,required=True);p.add_argument('--width',type=int,choices=[390,1440],default=1440);a=p.parse_args()
 assert all(len(x)==40 and all(c in '0123456789abcdef'for c in x)for x in [a.base_commit,a.base_tree]);assert a.out.resolve().is_relative_to(Path('/tmp'))and not a.out.exists()
 assert sha(a.project)==CASES[a.case]and sha(a.chromium)==CHROME
 ai=inv(a.a_root,'src');bi=inv(a.b_root,'src');assert stamp(ai)==SRC and stamp(bi)==BSRC
 assert {k:(ai.get(k),bi.get(k))for k in set(ai)|set(bi)if ai.get(k)!=bi.get(k)}==PATCH
 assert (sha(a.a_root/DOC),sha(a.b_root/DOC))==DOCPIN
 data=inv(a.a_root,'assets/public/scripts');assert stamp(data)==DATA and data==inv(a.b_root,'assets/public/scripts')
 assert stamp(inv(a.a_root,'dist'))==DIST and stamp(inv(a.b_root,'dist'))==(7,a.b_dist)
 assert sha(a.a_root/'dist/index.html')==INDEX and sha(a.b_root/'dist/index.html')==a.b_index
 a.out.mkdir();r={'schema':'fixture-csv-public-actual-v1','base':a.base_commit,'baseTree':a.base_tree,'case':a.case,'projectSHA':CASES[a.case],'width':a.width,'sourceA':SRC,'sourceB':BSRC,'distA':DIST,'distB':a.b_dist,'indexB':a.b_index,'terminal':'HOLD','arms':{},'cross':[],'notClaimed':['physical measurement precision','CAD precision change','JIS/installation certification']}
 def ck(n,v):r['cross'].append({'name':n,'pass':bool(v)});assert v,n
 def persist():saved(a.out/'report.json',r)
 class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*args):pass
 def arm(pw,name,root):
  d=a.out/name;d.mkdir();z={'checks':[],'errors':[],'downloads':{},'screens':{}};r['arms'][name]=z;persist()
  def check(n,v):z['checks'].append({'name':n,'pass':bool(v)});assert v,n
  def log():saved(d/'arm.json',z);persist()
  server=socketserver.TCPServer(('127.0.0.1',0),functools.partial(H,directory=str(root/'dist')));threading.Thread(target=server.serve_forever,daemon=True).start();origin='http://127.0.0.1:'+str(server.server_address[1])
  br=pw.chromium.launch(executable_path=str(a.chromium),args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage']);mobile=a.width==390;ctx=br.new_context(viewport={'width':a.width,'height':844 if mobile else 900},device_scale_factor=1,has_touch=mobile,accept_downloads=True)
  ctx.route('**/*',lambda rt:rt.continue_()if rt.request.url.startswith((origin+'/','blob:','data:'))else rt.abort())
  pg=ctx.new_page();pg.set_default_timeout(15000);pg.clock.set_fixed_time('2026-12-26T04:35:00.000Z');pg.on('pageerror',lambda e:z['errors'].append(str(e)))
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
   pg.wait_for_timeout(200);p=d/(n+'.png');pg.screenshot(path=str(p),timeout=15000);z['screens'][n]={'sha256':sha(p),'bytes':p.stat().st_size};log()
  def dl(k,label,prefix):
   q=right('出力').locator('[data-role="standard-plan-exports"]').get_by_role('button',name=re.compile('^'+re.escape(label)))
   with pg.expect_download(timeout=65000)as e:q.click()
   path=d/(prefix+'.'+k);e.value.save_as(str(path));z['downloads'][path.name]={'sha256':sha(path),'bytes':path.stat().st_size,'label':label};log();return path
  try:
   pg.goto(origin+'/',wait_until='domcontentloaded');right('出力');pg.locator('input[type=file][accept*="json"]').set_input_files(str(a.project));btn('読み込んで置き換える').click();close();pg.locator('button[data-group-value=plan]').click();btn('図面全体を表示').click();screen('01-actual-plan')
   paths={k:dl(k,v,'direct')for k,v in NORMAL.items()};screen('02-actual-output-panel')
   again=dl('fixtures.csv',NORMAL['fixtures.csv'],'repeat');check('repeat fixture CSV byte exact',sha(again)==sha(paths['fixtures.csv']))
   doc=json.loads(paths['json'].read_bytes());inp=json.loads(a.project.read_bytes())
   check('actual imported project and authored fixture geometry exact',doc['project']['name']==inp['project']['name']and [{k:f.get(k)for k in ['id','x','y','width','depth','height','rotation','assetPresetId']}for f in doc['fixtures']]==[{k:f.get(k)for k in ['id','x','y','width','depth','height','rotation','assetPresetId']}for f in inp['fixtures']])
   b,header,rows,raw=csvread(paths['fixtures.csv']);check('CSV BOM CRLF schema row identities',set(rows)=={f['id']for f in doc['fixtures']})
   if a.case=='foodretail':
    f=next(f for f in doc['fixtures']if f['id']==MRS);check('actual exact quarter/half-mm MRS source', [f[k]for k in ['x','y','width','depth','height','rotation']]==[11.72075,6.22925,.602,.7435,1.5,90])
    z['mrsRow']=rows[MRS]
    check('registered WDH/rotation unchanged', [rows[MRS][k]for k in ['幅(mm)','奥行(mm)','高さ(mm)','回転(度)']]==['602','743.5','1500','90'])
    if name=='B':check('intended exact MRS representation',all(rows[MRS][k]==v for k,o,v in EXPECTED))
    else:check('actual baseline rounding reproduced',all(rows[MRS][k]==o for k,o,v in EXPECTED))
   after=dl('json',NORMAL['json'],'after');check('export did not mutate raw JSON',sha(after)==sha(paths['json']));check('no browser errors',not z['errors'])
   z['terminal']='PASS'
  except Exception as e:
   z['terminal']='HOLD';z['failure']=str(e);z['traceback']=traceback.format_exc()
   try:screen('HOLD-screen')
   except Exception:pass
   log();raise
  finally:log();ctx.close();br.close();server.shutdown()
 try:
  with sync_playwright()as pw:arm(pw,'A0',a.a_root);arm(pw,'B',a.b_root);arm(pw,'A1',a.a_root)
  paths=lambda k,ext:a.out/k/('direct.'+ext)
  ck('A0/A1 six raw exports exact',all(sha(paths('A0',k))==sha(paths('A1',k))for k in NORMAL))
  ck('B all five non-target raw exports exact',all(sha(paths('A0',k))==sha(paths('B',k))for k in NORMAL if k!='fixtures.csv'))
  ba,ha,ra,rawa=csvread(paths('A0','fixtures.csv'));bb,hb,rb,rawb=csvread(paths('B','fixtures.csv'))
  ck('CSV header/row order exact',ha==hb and list(ra)==list(rb))
  diffs=[{'fixture':fid,'field':k,'before':ra[fid][k],'after':rb[fid][k]}for fid in ra for k in ha if ra[fid][k]!=rb[fid][k]]
  r['cellDiffs']=diffs;ck('only six intended coordinate column allowlist',all(x['field']in ALLOWED for x in diffs))
  if a.case=='foodretail':
   ck('exact three known MRS cells only',len(diffs)==3 and all(x['fixture']==MRS for x in diffs)and {(x['field'],x['before'],x['after'])for x in diffs}==EXPECTED)
   ck('all non-target raw CSV records byte exact',all(rawa[fid]==rawb[fid]for fid in rawa if fid!=MRS))
  else:ck('legacy integral-mm bakery full CSV raw identical',not diffs and ba==bb)
  ck('source/data/build/docs and supplied project unchanged',ai==inv(a.a_root,'src')and bi==inv(a.b_root,'src')and data==inv(a.a_root,'assets/public/scripts')==inv(a.b_root,'assets/public/scripts')and stamp(inv(a.a_root,'dist'))==DIST and stamp(inv(a.b_root,'dist'))==(7,a.b_dist)and (sha(a.a_root/DOC),sha(a.b_root/DOC))==DOCPIN and sha(a.project)==CASES[a.case])
  r['terminal']='FIXTURE_CSV_REPRESENTATION_SCOPED_PASS'
 except Exception as e:r['failure']=str(e);r['traceback']=traceback.format_exc()
 finally:persist()
 print(json.dumps({'terminal':r['terminal'],'case':a.case,'cellDiffs':r.get('cellDiffs'),'cross':r['cross'],'out':str(a.out)},ensure_ascii=False));sys.exit(0 if r['terminal'].endswith('PASS')else 1)
if __name__=='__main__':main()
