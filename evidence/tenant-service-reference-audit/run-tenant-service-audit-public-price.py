"""Public 2D facility reference CSV proof. Synthetic QA only; no WebGL."""
import argparse,copy,csv,functools,hashlib,http.server,io,json,re,socketserver,threading,traceback
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('dist',type=Path);p.add_argument('--source-root',type=Path,required=True);p.add_argument('--expected-build-sha',required=True);p.add_argument('--mode',choices=['baseline','candidate'],required=True);p.add_argument('--baseline',type=Path);p.add_argument('--baseline-receipt-sha');p.add_argument('--out',type=Path,required=True);p.add_argument('--widths',type=int,nargs='+',default=[1440,320],choices=[1440,390,320]);p.add_argument('--chrome',default='/tmp/gk-chromium/chromium');a=p.parse_args()
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
assert sha(a.dist/'index.html')==a.expected_build_sha
candidate=a.mode=='candidate'
if not candidate:assert a.expected_build_sha=='d057305060da1b655f6637faaa8b5599a373aab891ad13dcce2884d61d3552d4'
panel='src/components/TenantServiceReferencePanel.tsx';test='src/components/TenantServiceReferencePanel.test.tsx'
pins={panel:('6b1315e4a48b5e4152a7bd3a6a977a7d9c98505d75a7d264845b9f826e8341f7','a20ce9047f34d6b3f89886fd7d5d45c36739603ce46d77b9a7b9d3f3512c5b1e'),test:('a6f236224dfdfb2c9314cdde533efa11d263e23b23d94beb290b37345da95918','82a1ecda136ecb168647ff564162fa1c42da23da9806f3900a5a5e300d386b64')}
common={'src/App.tsx':'de302073ae66617edbd54a9ffeaf4a032d1bd1bca339d59cccd3bb5d6407e33d','src/components/TenantServiceReferencePanel.css':'06f1c61f7a5a6cc0ba09bcb706a1cdfff902836ee6b15c400e2d30dc001735ac','src/lib/tenantServiceReferenceCoordinationV1.ts':'5e8b75530fea047c9dfc3b917e968effdd0df5c0edfd4f4e206df471d9cd039b','src/lib/tenantServiceReferenceMetadataV1.ts':'491488b9ce86d4c81490c5846f3b0656404c6a5d252a5b88d9083fa126458d43'}
common|={'src/components/ViewPanel.tsx':'0e0868c44e66808e2cebae956c79c3ab8794b95a6cc79919dcdff01afffa8d07','src/components/ViewSectionBoxControls.tsx':'6df6229b3c60fbd22b249ba50de93800dd361cb1da7dda770cdd8ff2d1f9481c','src/components/ViewSectionBoxControls.css':'b97830ed8807fdd177ffe2434e8eb6989fc3443b1cf3755d7bc727dbbee5d627','src/components/TenantEntranceRevealDetailDownload.tsx':'7747836915c86acca2da394100acd2b295cd0b719f2ae55882d53b5f5c6d1a25','src/lib/tenantEntranceRevealDetailSvg.ts':'da9c14b7f801dc0444583cacdc58c7d8e70732c3bbfdf15a0b67c37765908f9e','src/components/BakeryNarrowCheckoutComparison.tsx':'27a338fee6ca20c39459305aec262c1f107c553952c346b6033eb4351889003d','src/components/ApparelLg90CheckoutComparison.tsx':'25f9271732ef6c530f63bafcb4430eb4fc3cfa1a52da4c9634b71c066c653016'}
common|={"src/components/ManufacturerReferenceBudgetSummary.tsx":"381edea974d9aaf8c2022c72354192a1b3e2c75e8267cbe5202603e3980dd957","src/components/ManufacturerReferenceBudgetSummary.test.tsx":"a999a5a2404b001194cb66b4e1e46ab0cf506cb33d45173d44bab834cadf19d3","src/components/ManufacturerReferenceBudgetSummary.css":"a08b09ec0506dd3cfea1684a46624a8fbb88ad4abbe210f605e292313253c22b","src/lib/manufacturerReferenceBudget.ts":"bc94e6cfc474cb8bfda09408daa4bca17c476164d9ff792e4b7b508b44b4816c","src/lib/manufacturerReferenceBudget.test.tsx":"426b039a2b5df375f7638922c8392f1b3c73069cc8319ff9e78137454ec50351"}
expected={k:v[int(candidate)]for k,v in pins.items()}|common
if candidate:expected|={'src/lib/tenantServiceReferenceAuditCsv.ts':'2cfb85f28c21cf77c88f7f485126068b1247877269ee13de4c8e187e30e310eb','src/lib/tenantServiceReferenceAuditCsv.test.ts':'8fa713833393d0dcd7c8b625087c6524db5af76ad5985a0841de17bbec431d82'}
for k,h in expected.items():assert sha(a.source_root/k)==h,k
assert bool(a.baseline)==candidate==bool(a.baseline_receipt_sha)
W=Path('/workspace/scratch/ccdb7c42ce26');pure=W/'tenant-service-audit-pure-proof-1014'
template=W/'m24-concept-proof/inline.json';assert sha(template)=='8967b9668dd128ede486a1a3b1c422ffb695173c233d3421cb85d682504b3401'
sourcepins={
 'current':('1c86b7af03e2496d82d3f21623d06ff2782c24b52f4cf33813adb20a70803481','959fdc0888548ff93b48a666b155f2406fb834056ff1dc7d3c27b5634f297ace'),
 'stale':('093f33159fbca02ee69d39b762bf821a6ed02b40f4cb3f266ab4ef2cdd9e2afd','3a102a655694af05a7382fa9179ecea9d0ee919f1d235af5d9cecebd480644ce'),
 'retained-without-context':('82f347ce82fec1293fddfc2f593bb198013ffb6c60368c1373e6d1c1255d4dd6','cb4a209675b63c69e3b6ac2b2e62353d1b86269cdc66862a7b0043cecbd42178'),
 'all-pages':('4986f98a2df1858295b6cb05aa29f4e06ae3c9e8b0bce38c36944ab38ee7aeef','1b99fa4c4bf77ee23731acb33a56cc54dc5b113fb5223b1b64d72e185a194295'),
 'empty':('73966197ec4d6c88c46e0661791a186d0658314cf08daaadfdc10933347fafc9','8c2d98de4232998ebb7d7b74772ffbf217541437d536870b6b602b1e390b6473')}
for k,(j,c)in sourcepins.items():assert sha(pure/(k+'.json'))==j and sha(pure/(k+'.csv'))==c,k
out=a.out.resolve();out.mkdir(parents=True,exist_ok=False)
base=json.loads((a.baseline/'receipt.json').read_text())if candidate else None
if base:assert sha(a.baseline/'receipt.json')==a.baseline_receipt_sha and base['pass'] and base['widths']==a.widths and base['fixturePins']=={k:list(v)for k,v in sourcepins.items()} and base['mode']=='baseline'
cases={}
def derived_doc(raw):
 s=raw['scene'];d=json.loads(template.read_text());pr=d['project']
 for k in ('tenantContext','tenantFrontageLayouts','ventilationMountReferencesV1','tenantAirReturnHandoffReferencesV1','tenantServiceReferenceLinksV1'):pr.pop(k,None)
 pr['id']=s['projectId'];pr['name']='施設設備参考・合成QA';pr['ceilingHeight']=s['levels'][0]['height']
 for k in ('levels','walls','openings','ceilings'):d[k]=s[k]
 for k in ('fixtures','zones','obstacles','underlays','verticalConnections'):d[k]=[]
 for k,sk in [('tenantContext','context'),('ventilationMountReferencesV1','ventilationMountReferences'),('tenantAirReturnHandoffReferencesV1','airReturnHandoffs')]:
  if sk in s:pr[k]=s[sk]
 if 'links'in raw:pr['tenantServiceReferenceLinksV1']=raw['links']
 return d
for tag in sourcepins:
 raw=json.loads((pure/(tag+'.json')).read_text());cases[tag]=(raw,(pure/(tag+'.csv')).read_bytes())
raw=copy.deepcopy(cases['current'][0]);raw.pop('links')
# Independent source-only expectation: retain all current source rows, saved-link
# counts 0 and no link rows. No other source cell changes.
rows=list(csv.reader(io.StringIO(cases['current'][1].decode('utf-8-sig'),newline='')))
h=rows[0];source_rows=[r for r in rows[1:]if r[0]=='source']
for r in source_rows:r[h.index('明示リンク記録数')]='0'
b=io.StringIO(newline='');cw=csv.writer(b,lineterminator='\r\n');cw.writerows([h,*source_rows]);cases['source-only']=(raw,b'\xef\xbb\xbf'+b.getvalue().removesuffix('\r\n').encode())
raw=copy.deepcopy(cases['empty'][0]);raw['scene'].pop('context');cases['standalone']=(raw,None)
docs={}
for tag,(raw,_)in cases.items():
 f=out/(tag+'-input.json');f.write_text(json.dumps(derived_doc(raw),ensure_ascii=False,indent=2));docs[tag]=f
report={'mode':a.mode,'buildSha':a.expected_build_sha,'sourcePins':expected,'fixturePins':sourcepins,'widths':a.widths,'inputHashes':{k:sha(v)for k,v in docs.items()},'clock':'2026-12-26T00:00:00.000Z','scope':'synthetic reference-only facilities handoffs CSV. No connection or construction certification. No WebGL.','runs':{},'pass':False}
if base:assert base['inputHashes']==report['inputHashes'] and base['clock']==report['clock']
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.dist.resolve())));threading.Thread(target=srv.serve_forever,daemon=True).start()
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=a.chrome,headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage'])
  for tag,(raw,expected_csv)in cases.items():
   for w in a.widths:
    key=tag+'/'+str(w);sub=out/tag/str(w);sub.mkdir(parents=True);r={'checks':{},'exports':{},'errors':[]};report['runs'][key]=r
    ctx=browser.new_context(viewport={'width':w,'height':900 if w==1440 else 720},accept_downloads=True);page=ctx.new_page();page.clock.set_fixed_time(report['clock']);page.set_default_timeout(30000);page.on('pageerror',lambda e:r['errors'].append(str(e)))
    def ck(k,v):r['checks'][k]=bool(v);assert v,k
    def btn(s):return page.get_by_role('button',name=s,exact=True)
    def tab(t):
     q=page.get_by_role('dialog',name='プロジェクト条件とゾーン',exact=True)
     if q.count()and q.is_visible():q.get_by_role('button',name='条件パネルを閉じる',exact=True).click()
     q=btn('編集パネルを開く')
     if q.count()and q.is_visible():q.click()
     page.get_by_role('tab',name=t,exact=True).click()
    def save(label,name):
     tab('出力')
     with page.expect_download(timeout=60000)as e:page.get_by_role('button',name=re.compile('^'+re.escape(label))).click()
     f=sub/name;e.value.save_as(str(f));r['exports'][name]=sha(f);return f
    def normal(prefix):
     labels=[('JSON プロジェクト保存','json'),('SVG図面','svg'),('DXF','dxf'),('什器表CSV','csv'),('仕様根拠CSV','spec.csv')]+([('A3設計図PDF','pdf')]if w==1440 and tag in ('current','stale')else [])
     return {ext:save(label,prefix+'.'+ext)for label,ext in labels}
    try:
     page.goto('http://127.0.0.1:'+str(srv.server_address[1]));tab('出力');page.locator('input[type=file][accept*="json"]').set_input_files(str(docs[tag]));btn('読み込んで置き換える').click();tab('編集')
     q=page.get_by_role('dialog',name='編集と検証',exact=True)
     if q.count()and q.is_visible():q.get_by_role('button',name='編集パネルを閉じる',exact=True).click()
     page.locator('button[data-group-value="plan"]').click();tab('表示')
     level=page.get_by_role('tab',name=re.compile('^2F · FL '));level.click();ck('inspection level explicit',level.get_attribute('aria-selected')=='true')
     bef=normal('before');d=json.loads(docs[tag].read_text());loaded=json.loads(bef['json'].read_text())
     ck('source exact hydrated',all(loaded[k]==d[k]for k in ('levels','walls','openings','ceilings','fixtures'))and all(loaded['project'].get(k)==d['project'].get(k)for k in ('id','tenantContext','ventilationMountReferencesV1','tenantServiceReferenceLinksV1','tenantAirReturnHandoffReferencesV1')))
     tab('表示');pnl=page.locator('[data-role=tenant-service-reference-panel]');action=page.locator('[data-role=tenant-service-audit-csv]')
     if tag=='standalone':ck('standalone absent',pnl.count()==0 and action.count()==0)
     else:
      fold=pnl.get_by_role('button',name=re.compile('^施設設備取り合い参考'));ck('closed no button',fold.get_attribute('aria-expanded')=='false' and action.count()==0);fold.click()
      ck('existing critical warning retained','接続、空調容量、配管、設備穴、施工、法令、貸主承認は未判定' in pnl.inner_text())
      if not candidate:ck('baseline no new action',action.count()==0)
      else:
       ck('one ready action',action.count()==1 and action.is_enabled()and action.get_attribute('data-admission')=='ready');action.scroll_into_view_if_needed()
       box=action.bounding_box();ck('44px and viewport bounds',box['height']>=44 and box['x']>=0 and box['x']+box['width']<=w+1)
       ck('panel horizontal overflow absent',pnl.evaluate('e=>e.scrollWidth<=e.clientWidth+2'))
       page.screenshot(path=str(sub/'audit-action.png'))
       def download_csv(name,keyboard=False):
        with page.expect_download(timeout=30000)as e:
         if keyboard:action.focus();page.keyboard.press('Enter')
         else:action.click()
        f=sub/name;e.value.save_as(str(f));r['exports'][name]=sha(f)
        ck(name+' exact independent expected CSV',e.value.suggested_filename=='tenant-service-reference-audit.csv' and f.read_bytes()==expected_csv)
       download_csv('audit.csv',True)
       if tag=='all-pages':
        pnl.get_by_role('button',name='次へ',exact=True).click();ck('page changed',pnl.get_by_text('2 / 3',exact=True).count()==1);download_csv('audit-page2.csv')
        pnl.get_by_label('参照の絞り込み',exact=True).select_option('review');download_csv('audit-filtered.csv')
       if tag=='current':
        # Viewing permits detached export but not new draft authoring.
        close=page.get_by_role('dialog',name='編集と検証',exact=True)
        if close.count()and close.is_visible():close.get_by_role('button',name='編集パネルを閉じる',exact=True).click()
        page.locator('button[data-group-value="viewing"]').click();tab('表示')
        if fold.get_attribute('aria-expanded')=='false':fold.click()
        ck('read-only action allowed',action.is_enabled() and pnl.get_by_role('button',name='新規参照の下書き',exact=True).is_disabled());download_csv('audit-readonly.csv')
        close=page.get_by_role('dialog',name='編集と検証',exact=True)
        if close.count()and close.is_visible():close.get_by_role('button',name='編集パネルを閉じる',exact=True).click()
        page.locator('button[data-group-value="editing"]').click()
     after=normal('after')
     for ext,f in bef.items():
      ck('same-build normal '+ext,f.read_bytes()==after[ext].read_bytes())
      if candidate:
       old=a.baseline/tag/str(w)/('before.'+ext)
       ck('cross-build normal '+ext,sha(old)==base['runs'][key]['exports']['before.'+ext] and f.read_bytes()==old.read_bytes())
     ck('no canvas WebGL',page.locator('canvas[aria-label*="3D"]').count()==0)
     ck('no page errors',not r['errors'])
    except Exception as e:
     r['errors'].append(str(e) or repr(e));r['traceback']=traceback.format_exc()
     try:page.screenshot(path=str(sub/'HOLD.png'))
     except Exception:pass
    finally:ctx.close()
   (out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
  browser.close()
 report['pass']=all(not r['errors']and all(r['checks'].values())for r in report['runs'].values())and len(report['runs'])==len(cases)*len(a.widths)
finally:
 srv.shutdown();(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
print(json.dumps({'pass':report['pass'],'runs':len(report['runs']),'checks':sum(sum(r['checks'].values())for r in report['runs'].values()),'errors':{k:v['errors']for k,v in report['runs'].items()if v['errors']}},ensure_ascii=False));raise SystemExit(0 if report['pass']else 1)
