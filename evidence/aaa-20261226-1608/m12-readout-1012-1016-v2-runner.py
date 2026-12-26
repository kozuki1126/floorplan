"""M12 A/B public UI and export readout-only gate. PREPARED NOT RUN; no relaxed renderer thresholds."""
import argparse,functools,hashlib,http.server,json,operator,re,socketserver,threading,traceback,zipfile
from pathlib import Path
from playwright.sync_api import sync_playwright
P=argparse.ArgumentParser();P.add_argument('--baseline',type=Path,required=True);P.add_argument('--candidate',type=Path,required=True);P.add_argument('--baseline-sha',required=True);P.add_argument('--candidate-sha',required=True);P.add_argument('--chrome',type=Path,required=True);P.add_argument('--source-archive',type=Path,required=True);P.add_argument('--out',type=Path,required=True);P.add_argument('--widths',nargs='+',type=int,default=[1440,390,320]);a=P.parse_args()
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert H(a.baseline/'index.html')==a.baseline_sha;assert H(a.candidate/'index.html')==a.candidate_sha
assert a.baseline_sha=='f46f79653d78c5db82662c51cca61c9a92e9203ef5857ba0d3504b471601d1c3' and a.candidate_sha=='f09fcf2200addca0303dbb15dae3498c09e253e3c179f2eab9b6d553d48b6de8'
base=a.baseline.resolve().parent;candidate=a.candidate.resolve().parent
assert base.name=='m12-a3-repeat-cache-repair1010-current1012' and candidate.name=='m12-readout-cache-current1016'
def source_inventory(root):return {str(f.relative_to(root)):H(f) for f in (root/'src').rglob('*') if f.is_file()}
A,B=map(source_inventory,(base,candidate));assert len(A)==1012 and len(B)==1016
pins=json.loads("{\"src/App.tsx\":{\"m12Base\":\"460c34575a373a48b4982e914e61fccdcfb086c6c2bf445b50adf58dd2470876\",\"m12Post\":\"703a50d154301d2b13e922ed66cb27f8cfb8ce6d0b545d980eb8736d04077c45\",\"unionBase\":\"460c34575a373a48b4982e914e61fccdcfb086c6c2bf445b50adf58dd2470876\",\"mergedPost\":\"703a50d154301d2b13e922ed66cb27f8cfb8ce6d0b545d980eb8736d04077c45\"},\"src/components/Inspector.tsx\":{\"m12Base\":\"c26961e99d26bf714906670bb668788bccc1ca34dbfe030999e5e6ec3b76b3f6\",\"m12Post\":\"fbb5e0a64cb2c1c9cc374df9ec2201452706df60a5b3f4c7a02d8c428d9426ca\",\"unionBase\":\"ee95050f45b088564d212d3ef8849e8abcefccba0fe66130f9a7f30006b92160\",\"mergedPost\":\"d2f549937d85243daf7b5f7b1693e6936ba8ee4c5cc41759ef0c2a5e572d74d0\"},\"src/components/TenantShellDimensionReadout.tsx\":{\"m12Base\":null,\"m12Post\":\"6e280c5c7ac667c0926225be5399862a8ba339dd73660660414ae6834cdbea26\",\"unionBase\":null,\"mergedPost\":\"6e280c5c7ac667c0926225be5399862a8ba339dd73660660414ae6834cdbea26\"},\"src/components/ThreePreview.tsx\":{\"m12Base\":\"66d7f05fd4ef0db2ecaebfb0a818697bea9ffe3bd79953621e99cd2652d2afd2\",\"m12Post\":\"91ed886edbf4b4ae8a5762d57fa23d7cf9a2ebb93d668254cde5a41bbc321ba7\",\"unionBase\":\"66d7f05fd4ef0db2ecaebfb0a818697bea9ffe3bd79953621e99cd2652d2afd2\",\"mergedPost\":\"91ed886edbf4b4ae8a5762d57fa23d7cf9a2ebb93d668254cde5a41bbc321ba7\"},\"src/lib/exteriorShellOwnership.ts\":{\"m12Base\":null,\"m12Post\":\"807ffd8f1b824920f8f8c41ad8a717b40549241e0de0dd933db1c3756b62261f\",\"unionBase\":null,\"mergedPost\":\"807ffd8f1b824920f8f8c41ad8a717b40549241e0de0dd933db1c3756b62261f\"},\"src/lib/tenantShellDimensionReadout.test.ts\":{\"m12Base\":null,\"m12Post\":\"0c01fc61019aa3624e54a4fdc8a024e005e61108e66e03dc91c918e62841d3b3\",\"unionBase\":null,\"mergedPost\":\"0c01fc61019aa3624e54a4fdc8a024e005e61108e66e03dc91c918e62841d3b3\"},\"src/lib/tenantShellDimensionReadout.ts\":{\"m12Base\":null,\"m12Post\":\"17d01b0ad551f7ee9ba314665eddace5253cc6460d869fe11afba268c895b7ec\",\"unionBase\":null,\"mergedPost\":\"17d01b0ad551f7ee9ba314665eddace5253cc6460d869fe11afba268c895b7ec\"}}")
assert {k for k in A.keys()|B.keys() if A.get(k)!=B.get(k)}==set(pins)
for k,v in pins.items():assert A.get(k)==v['unionBase'] and B.get(k)==v['mergedPost'],k
assert H(a.source_archive)=='212696f2e0d80d1a8de1836562db9fe408f2bba5af7e154626b8c858a33fd831'
assert H(a.chrome)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
a.out.mkdir(exist_ok=False,parents=True)
z=zipfile.ZipFile(a.source_archive)
for tag,sha in [('A-t120-2160','347232a39a343e1e0feeab950f7d9f220791842031def90ac97c6fbe6b385ecc'),('B-t300-2160','460422920e35b429bdb538c7524774405d407833d6c32fb13afc39b46df6ec03')]:
 f=a.out/(tag+'.json');f.write_bytes(z.read(tag+'/before.json'));assert H(f)==sha
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
servers={}
for arm,d in [('A0',a.baseline),('B',a.candidate),('A1',a.baseline)]:
 s=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(d.resolve())));threading.Thread(target=s.serve_forever,daemon=True).start();servers[arm]=s
report={'outcome':'HOLD','baselineSha':a.baseline_sha,'candidateSha':a.candidate_sha,'sourcePins':pins,'sourceCounts':[len(A),len(B)],'sourceArchiveSha':H(a.source_archive),'checks':{},'runs':{}}
def persist():(a.out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
def ck(report,key,v):
 report[key]=bool(v);assert v,key
try:
 with sync_playwright()as pw:
  browser=pw.chromium.launch(executable_path=str(a.chrome),headless=True,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
  try:
   for arm in ('A0','B','A1'):
    for tag,t in [('A-t120-2160',120),('B-t300-2160',300)]:
     for w in a.widths:
      key=f'{arm}/{tag}/{w}';d=a.out/key;d.mkdir(parents=True);r=report['runs'][key]={'checks':{},'errors':[],'hashes':{}}
      ctx=browser.new_context(viewport={'width':w,'height':900 if w==1440 else 740},accept_downloads=True);page=ctx.new_page();page.set_default_timeout(30000);page.clock.set_fixed_time('2026-12-26T00:00:00Z');page.on('pageerror',lambda e:r['errors'].append(str(e)))
      def check(s,v):ck(r['checks'],s,v)
      def btn(s):return page.get_by_role('button',name=s,exact=True)
      def close_native_dialog(name,label):
       dialog=page.get_by_role('dialog',name=name,exact=True)
       assert dialog.count()<=1
       if dialog.count()==1 and dialog.is_visible():
        b=dialog.get_by_role('button',name=label,exact=True);assert b.count()==1 and b.is_visible();b.click();return True
       return False
      def drawer(opened):
       dialog=page.get_by_role('dialog',name='編集と検証',exact=True);assert dialog.count()<=1
       if opened and dialog.count()==1 and dialog.is_visible():return
       if not opened and close_native_dialog('編集と検証','編集パネルを閉じる'):return
       b=btn('編集パネルを開く' if opened else '編集パネルを閉じる');assert b.count()<=1
       if b.count() and b.is_visible():b.click()
      def tab(s):
       if not close_native_dialog('プロジェクト条件とゾーン','条件パネルを閉じる'):
        q=btn('条件パネルを閉じる');assert q.count()<=1
        if q.count() and q.is_visible():q.click()
       drawer(True);page.get_by_role('tab',name=s,exact=True).click()
      def save(label,name):
       tab('出力')
       with page.expect_download(timeout=90000)as e:page.get_by_role('button',name=re.compile('^'+re.escape(label))).click()
       f=d/name;e.value.save_as(str(f));r['hashes'][name]=H(f);return f
      def normal(prefix,desktop):
       labels=[('JSON プロジェクト保存','json')]+([('SVG図面','svg'),('DXF','dxf'),('A3設計図PDF','pdf'),('什器表CSV','csv'),('仕様根拠CSV','spec.csv'),('GLB 3Dモデル','glb')]if desktop else [])
       return {n:save(label,prefix+'.'+n)for label,n in labels}
      try:
       page.goto('http://127.0.0.1:'+str(servers[arm].server_address[1]));tab('出力');page.locator('input[type=file][accept*="json"]').set_input_files(str(a.out/(tag+'.json')));btn('読み込んで置き換える').click()
       before=normal('before',w==1440)
       loaded=json.loads(before['json'].read_bytes());src=json.loads((a.out/(tag+'.json')).read_bytes())
       check('source exact',all(loaded[k]==src[k]for k in ('levels','walls','openings','zones','fixtures','ceilings','obstacles')) and loaded['project']['tenantContext']==src['project']['tenantContext'])
       tab('編集');drawer(False);page.locator('button[data-group-value="plan"]').click()
       q=page.locator('[data-role=tenant-shell-dimension-readout]')
       def select(name):
        drawer(False)
        # Public SVG semantic entity, Enter triggers actual existing keyboard selection handler.
        node=page.get_by_role('button',name=re.compile('^'+re.escape(name)))
        node.press('Enter');check('selected '+name,node.get_attribute('aria-pressed')=='true')
        drawer(True)
       select('壁 登録正面壁・合成設計')
       if arm!='B':check('baseline no readout',q.count()==0)
       else:
        q.scroll_into_view_if_needed();check('wall status',q.count()==1 and q.get_attribute('data-state')=='difference' and q.get_attribute('open') is None)
        summary=q.locator('summary');text=summary.inner_text();check('wall exact mm',f'厚{t}→160・高2600→3500 mm'in text);check('44px',summary.bounding_box()['height']>=44)
        page.screenshot(path=str(d/'wall-collapsed.png'));summary.press('Enter');check('expanded',q.get_attribute('open')is not None and '開口上部 500→1400 mm' in q.inner_text()and '1234.5 mm'in q.inner_text()and '施工・通過可否未確認'in q.inner_text());page.screenshot(path=str(d/'wall-detail.png'));summary.press('Enter');check('closed',q.get_attribute('open')is None)
       select('開口 登録正面通路・負形')
       if arm=='B':
        q.scroll_into_view_if_needed();check('opening visible upper exact',q.get_attribute('data-state')=='difference'and '開口上部500→1400 mm'in q.locator('summary').inner_text());page.screenshot(path=str(d/'opening-collapsed.png'))
       else:check('baseline opening none',q.count()==0)
       select('壁 設計内装壁');check('interior absent',q.count()==0)
       select('壁 登録正面壁・合成設計')
       if arm=='B':check('wall return no stale',q.count()==1 and q.get_attribute('open') is None and f'厚{t}→160'in q.locator('summary').inner_text())
       after=normal('after',w==1440)
       for ext,f in before.items():check('within build '+ext,f.read_bytes()==after[ext].read_bytes())
       check('no page errors',not r['errors'])
       if arm!='A0':
        for name,h in r['hashes'].items():check('crossbuild '+name,h==report['runs'][f'A0/{tag}/{w}']['hashes'][name])
      except Exception:
       r['failure']=traceback.format_exc();page.screenshot(path=str(d/'error.png'));raise
      finally:ctx.close();persist()
   report['outcome']='PASS_READOUT_AND_OUTPUTS_ONLY'
  finally:browser.close()
finally:
 for s in servers.values():s.shutdown()
 persist()
