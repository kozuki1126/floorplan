"""Public 2D-only M11 registered entrance detail SVG audit. Root executes once per build.
Frozen A/B/CDEF, exact source pins, no WebGL preparation/render.
"""
import argparse,hashlib,json,re,traceback,threading,http.server,socketserver,functools
from pathlib import Path
import fitz,numpy as np
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('dist',type=Path);p.add_argument('--source-root',type=Path,required=True);p.add_argument('--expected-build-sha',required=True);p.add_argument('--mode',choices=['baseline','candidate'],required=True);p.add_argument('--baseline',type=Path);p.add_argument('--baseline-receipt-sha');p.add_argument('--out',type=Path,required=True);p.add_argument('--widths',type=int,nargs='+',choices=[1440,320],default=[1440,320]);p.add_argument('--baseline-has-pure',action='store_true');p.add_argument('--chrome',default='/tmp/gk-chromium/chromium');a=p.parse_args()
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
assert sha(a.dist/'index.html')==a.expected_build_sha
candidate=a.mode=='candidate'
pins={'src/App.tsx':('25f535b9d02c351a20779f620fc304e534cdd9404d592ac81609154a461ff923','de302073ae66617edbd54a9ffeaf4a032d1bd1bca339d59cccd3bb5d6407e33d'),'src/components/TenantEntranceRevealDetailDownload.tsx':(None,'7747836915c86acca2da394100acd2b295cd0b719f2ae55882d53b5f5c6d1a25'),'src/components/TenantEntranceRevealDetailDownload.test.tsx':(None,'77ea1213436cc944858fddf65e3ae4201dac7a8b03737774f3ba210700fa4790'),'src/lib/tenantEntranceRevealDetailSvg.ts':('da9c14b7f801dc0444583cacdc58c7d8e70732c3bbfdf15a0b67c37765908f9e' if a.baseline_has_pure else None,'da9c14b7f801dc0444583cacdc58c7d8e70732c3bbfdf15a0b67c37765908f9e'),'src/lib/tenantEntranceRevealDetailSvg.test.ts':('7de381eaa40c291a6cf48f5e44bfd750390392fd92cd7216f0ff065047499ef4' if a.baseline_has_pure else None,'7de381eaa40c291a6cf48f5e44bfd750390392fd92cd7216f0ff065047499ef4')}
common={'src/lib/tenantDepthEntranceRevealAdmission.ts':'38f122ddaa1319c840ceda1a71fa12471012f9f6c277d6d5d7b5f05bca3c8baf','src/lib/tenantDepthConceptAdmission.ts':'2e7e80857e18e91689ad9b5a8e630ab6ea457d78ed9ed42feb508b7a270c7334','src/lib/tenantDepthAuthoredCeilingAdmission.ts':'670efefd3391f9e5ebbf5125e45c6bf4a92f709f3cfc6622d97fe8d580248f15','src/lib/tenantFrontageGeometry.ts':'0762037428f146323529a573e5675cc0c237efdaa6b6bce3107986afc38b9e0b','src/lib/tenantFrontageFrame.ts':'e7f05629f8ff848c77f159cc438df7d856dfb1072d70dee7e87c7e134d8da2c9','src/types.ts':'81b69ce49447b4eff271b165d3803d729aff373d2e4959cdf98f8b8466725551','src/components/TenantEntranceRevealControls.tsx':'98eac59175dc52cf33dbd8ae11e3c0985c2729362dce694b3ecb597d5db46483','src/components/TenantFrontageReference.tsx':'d7b4554e4cf0621aaf988a4ffb0c99ae3eab3227f4bf4f2df5d1981050b48e41'}
expected={k:v[int(candidate)]for k,v in pins.items()}|common
for k,v in expected.items():
 f=a.source_root/k;assert (not f.exists() and not f.is_symlink()) if v is None else (f.is_file() and sha(f)==v),k
assert (a.baseline is not None)==candidate==(a.baseline_receipt_sha is not None)
base=None
if candidate:
 assert sha(a.baseline/'receipt.json')==a.baseline_receipt_sha
 base=json.loads((a.baseline/'receipt.json').read_text());assert base['pass'] and base['mode']=='baseline' and base['widths']==a.widths and base['sourcePins']==({k:v[0]for k,v in pins.items()}|common)
W=Path('/workspace/scratch/ccdb7c42ce26')
source=W/'sar-fl-footer-m11-public-current/m11-source-fixtures'
pure=W/'m11-detail-svg-proof';proofPath=pure/'source-proof.json';assert sha(proofPath)=='e08ae42a61b8d1faafc2d2cb6399dd98d830e1a82371d316e0f4cfb07416fc97'
pureproof=json.loads(proofPath.read_text());assert pureproof['pass']
cases={'m11-A-t120':'beb714961632db71e4df04f8519f0727226c91bf67e6e6ba36b1b2ea9e030174','m11-B-t300':'3dfd7cc2e8d92839b4df95b5cfe8a51e72c8b6146edf5cefd1aa31c2846931c6','m11-C-old-glass':'4424f81000d34f5c1153eac0d54eb88edf5381b42f47be5024705e70a5738d5e','m11-D-sign-overlap':'5ba0c9b83b922cb4b3fee23066dd1cc38829be20b021f7bd2a4a52aa396ef83c','m11-E-offset-centerline':'af1126431d047ca92a00aa78b3c00d68bf16dd10d62facb1ff779e607d603350','m11-F-opening-mismatch':'1ee9c7adf5d4e67348de7ca54d74fe4bb69d0f98cc6ace9ff296eae9b3004aaf'}
for k,h in cases.items():assert sha(source/(k+'.json'))==h==pureproof['records'][k]['sourceSha']
out=a.out.resolve();out.mkdir(parents=True,exist_ok=False)
report={'mode':a.mode,'buildSha':a.expected_build_sha,'sourcePins':expected,'widths':a.widths,'cases':cases,'pureProofSha':sha(proofPath),'clock':'2026-12-26T00:00:00.000Z','scope':'actual public 2D SVG entrance reference download, no WebGL, no physical installation or JIS certification','runs':{},'pass':False}
if base:assert base['cases']==cases and base['clock']==report['clock']
def pdf_equal(a,b):
 with fitz.open(a)as A,fitz.open(b)as B:
  assert len(A)==len(B) and len(A)==1
  x,y=A[0],B[0];assert list(x.rect)==list(y.rect) and x.get_text('dict')==y.get_text('dict') and x.get_drawings()==y.get_drawings()
  pa=x.get_pixmap(matrix=fitz.Matrix(2,2),alpha=False);pb=y.get_pixmap(matrix=fitz.Matrix(2,2),alpha=False)
  assert pa.width==pb.width and pa.height==pb.height and pa.samples==pb.samples
 return a.read_bytes()==b.read_bytes()
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.dist.resolve())));threading.Thread(target=srv.serve_forever,daemon=True).start()
try:
 with sync_playwright()as pw:
  browser=pw.chromium.launch(executable_path=a.chrome,headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage'])
  try:
   for tag in cases:
    positive=pureproof['records'][tag]['state']=='generated'
    for w in a.widths:
     key=tag+'/'+str(w);sub=out/tag/str(w);sub.mkdir(parents=True);r={'checks':{},'exports':{},'errors':[]};report['runs'][key]=r
     context=browser.new_context(viewport={'width':w,'height':900 if w==1440 else 720},accept_downloads=True)
     page=context.new_page();page.clock.set_fixed_time(report['clock']);page.set_default_timeout(30000);page.on('pageerror',lambda e:r['errors'].append(str(e)))
     def ck(k,v):r['checks'][k]=bool(v);assert v,k
     def btn(s):return page.get_by_role('button',name=s,exact=True)
     def tab(t):
      q=page.get_by_role('dialog',name='プロジェクト条件とゾーン',exact=True)
      if q.count()and q.is_visible():q.get_by_role('button',name='条件パネルを閉じる',exact=True).click()
      q=btn('編集パネルを開く')
      if q.count()and q.is_visible():q.click()
      page.get_by_role('tab',name=t,exact=True).click()
     def save(label,name,t='出力'):
      tab(t);q=page.get_by_role('button',name=re.compile('^'+re.escape(label)))
      with page.expect_download(timeout=60000)as e:q.click()
      f=sub/name;e.value.save_as(str(f));r['exports'][name]=sha(f);return f
     def normal(prefix):
      labels=[('JSON プロジェクト保存','json'),('SVG図面','svg'),('DXF','dxf'),('什器表CSV','csv'),('仕様根拠CSV','spec.csv')]+([('A3設計図PDF','pdf')] if positive and w==1440 else [])
      return {ext:save(label,prefix+'.'+ext)for label,ext in labels}
     try:
      inp=source/(tag+'.json');d=json.loads(inp.read_text());page.goto('http://127.0.0.1:'+str(srv.server_address[1]))
      tab('出力');page.locator('input[type=file][accept*="json"]').set_input_files(str(inp));btn('読み込んで置き換える').click();tab('編集')
      q=page.get_by_role('dialog',name='編集と検証',exact=True)
      if q.count()and q.is_visible():q.get_by_role('button',name='編集パネルを閉じる',exact=True).click()
      page.locator('button[data-group-value="plan"]').click()
      bef=normal('before');loaded=json.loads(bef['json'].read_text())
      ck('registered sources exact',all(loaded[k]==d[k]for k in ('walls','openings','levels','materials','ceilings','fixtures','obstacles')) and loaded['project']['tenantContext']==d['project']['tenantContext'] and loaded['project']['tenantFrontageLayouts']==d['project']['tenantFrontageLayouts'])
      tab('表示');pnl=page.locator('[data-role=tenant-context-panel]');toggle=pnl.get_by_role('button',name='施設内テナント参照を表示',exact=True)
      if toggle.get_attribute('aria-pressed')=='false':toggle.click()
      pnl.get_by_role('button',name=re.compile('^境界辺 e2、')).click()
      disclosure=page.locator('[data-role=tenant-entrance-detail-disclosure]')
      if not candidate:ck('baseline has no new disclosure',disclosure.count()==0)
      else:
       ck('only one new collapsed disclosure',disclosure.count()==1 and disclosure.get_attribute('open') is None)
       summary=disclosure.locator(':scope > summary');summary.scroll_into_view_if_needed();ck('disclosure 44px',summary.bounding_box()['height']>=44)
       page.screenshot(path=str(sub/'detail-collapsed.png'));summary.click()
       sec=page.locator('[data-role=tenant-entrance-detail-download]');sec.wait_for();b=sec.get_by_role('button',name='登録入口壁 詳細図（SVG・参考）を保存',exact=True);status=sec.locator('[data-role=tenant-entrance-detail-status]')
       ck('no auto choice or output',b.is_disabled() and status.get_attribute('data-reason')=='detail-explicit-source-hold')
       choices=[('入口壁詳細 共用資料','common'),('入口壁詳細 正面負開口','entry'),('入口壁詳細 登録入口壁・通路','front-passage-authored'),('入口壁詳細 登録内壁・通路','passage'),('入口壁詳細 登録天井','authored-ceiling')]
       for name,val in choices:
        select=sec.get_by_role('combobox',name=name,exact=True);ck(name+' explicitly blank',select.input_value()=='');select.select_option(val);ck(name+' 44px',select.bounding_box()['height']>=44)
       ck('no visible camera inputs',sec.get_by_role('textbox').count()==0 and sec.get_by_text('源検査の固定条件：station 2800mm',exact=False).is_visible()==False)
       b.scroll_into_view_if_needed();ck('button 44px and inside viewport',b.bounding_box()['height']>=44 and b.bounding_box()['x']>=0 and b.bounding_box()['x']+b.bounding_box()['width']<=w)
       page.screenshot(path=str(sub/'detail-selected.png'))
       if positive:
        ck('ready exact source',b.is_enabled() and sec.get_attribute('data-output-state')=='ready')
        with page.expect_download(timeout=30000)as event:b.click()
        f=sub/'detail.svg';event.value.save_as(str(f));r['exports']['detail.svg']=sha(f);record=pureproof['records'][tag]
        expectedSvg=pure/record['svg'];ck('actual public SVG byte exact with independent pure proof',sha(expectedSvg)==record['svgSha'] and f.read_bytes()==expectedSvg.read_bytes())
        sec.get_by_role('combobox',name=choices[0][0],exact=True).select_option('');ck('clear source disables output',b.is_disabled())
        sec.get_by_role('combobox',name=choices[0][0],exact=True).select_option('common');ck('explicit restore ready',b.is_enabled())
        pnl.get_by_role('button',name=re.compile('^境界辺 e0、')).click();ck('edge change disables',b.is_disabled())
        pnl.get_by_role('button',name=re.compile('^境界辺 e2、')).click();ck('edge return never auto-restores',b.is_disabled())
        for name,val in choices:ck('edge return blank '+name,sec.get_by_role('combobox',name=name,exact=True).input_value()=='')
        ck('edge return explicit HOLD',status.get_attribute('data-reason')=='detail-explicit-source-hold')
        page.screenshot(path=str(sub/'detail-edge-return-reset.png'))
       else:
        ck('original source negative exact reason',b.is_disabled() and status.get_attribute('data-reason')==pureproof['records'][tag]['reason'])
        ck('negative no SVG file',not (sub/'detail.svg').exists())
      aft=normal('after')
      for ext in bef:
       if ext=='pdf':r['normalPdfBeforeAfterRawExact']=pdf_equal(bef[ext],aft[ext])
       else:ck('ordinary before-after exact '+ext,bef[ext].read_bytes()==aft[ext].read_bytes())
      if base:
       br=base['runs'][key];assert not br['errors'] and all(br['checks'].values());bp=a.baseline/tag/str(w)
       for name,h in br['exports'].items():
        ck('baseline artifact pinned '+name,sha(bp/name)==h)
        if name.endswith('.pdf'):r['normalPdfCrossBuildRawExact']=pdf_equal(bp/name,sub/name)
        else:ck('baseline bytes exact '+name,sha(sub/name)==h)
      ck('no WebGL canvas',page.locator('canvas[aria-label="店舗3Dプレビュー"]').count()==0);ck('no page errors',not r['errors'])
     except Exception as exc:r['errors'].append(str(exc));r['traceback']=traceback.format_exc();page.screenshot(path=str(sub/'HOLD.png'))
     finally:context.close();(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
  finally:browser.close()
finally:srv.shutdown();srv.server_close()
report['pass']=len(report['runs'])==len(cases)*len(a.widths) and all(not r['errors'] and all(r['checks'].values())for r in report['runs'].values())
(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print(json.dumps({'pass':report['pass'],'checks':sum(len(x['checks'])for x in report['runs'].values()),'errors':{k:v['errors']for k,v in report['runs'].items()if v['errors']}},ensure_ascii=False));raise SystemExit(0 if report['pass']else 1)
