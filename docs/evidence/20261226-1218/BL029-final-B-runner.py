"""Actual public App, four exact mini-super NSVD drawing comparisons; old cafe/bakery/apparel controls. 2D only."""
import argparse,hashlib,json,re,functools,http.server,socketserver,threading,sys,csv,io,struct,traceback
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
P=argparse.ArgumentParser();P.add_argument('--source-root',type=Path,required=True);P.add_argument('--lane',choices=['A0','B'],required=True);P.add_argument('--baseline',type=Path);P.add_argument('--baseline-receipt-sha');P.add_argument('--dist',type=Path,required=True);P.add_argument('--expected-build-sha',required=True);P.add_argument('--width',type=int,choices=[320,390,1281,1440],required=True)
CASES={
 'base':('mini-super',60,9,5,8,'manifest-v1-fnv32-fd562651-16065','checkout','コンベヤーレジ',[500,14000,2800,800]),
 'mpr':('mini-super-mpr3-receiving-trial',61,9,5,8,'manifest-v1-fnv32-dc4acaab-17037','checkout','コンベヤーレジ',[500,14000,2800,800]),
 'rcs':('mini-super-rcs612n-bagging-trial',63,9,5,8,'manifest-v1-fnv32-20d2fe7c-18169','checkout','コンベヤーレジ',[500,14000,2800,800]),
 'sar':('mini-super-sar-es90fu-island-trial',65,9,5,8,'manifest-v1-fnv32-990182d5-19351','checkout','コンベヤーレジ',[500,14000,2800,800]),
 'smalltop':('apparel-smalltop-checkout',17,4,2,6,'manifest-v1-fnv32-17ffd8cb-5887','cash','会計カウンター残余／BL007別要件',[5400,500,600,600]),
 'mixer':('bakery-mixer-line',14,7,3,4,'manifest-v1-fnv32-742880af-5929','counter','販売カウンター残余幅1000mm・隙間100mm',[2850,5200,1000,650]),
 'cafe':('cafe-compact',26,6,2,4,'manifest-v1-fnv32-1b53ee6e-7531','counter','提供・会計カウンター',[300,2600,3600,650])
}
PRIMARY=['base','mpr','rcs','sar'];CONTROLS=['smalltop','mixer','cafe']
NEW_ROLE='[data-role="intrac-nsvd2680-checkout-comparison"]'
P.add_argument('--case',choices=['all','controls','suite',*CASES],default='all');P.add_argument('--out',type=Path,required=True);P.add_argument('--chrome',default='/workspace/scratch/ccdb7c42ce26/restore-browser/chromium/chromium');a=P.parse_args()
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
D=a.source_root.resolve();dist=a.dist.resolve();O=a.out.resolve();candidate=a.lane=='B'
baselineBuild='6710a536807361dae883df4619dbd17993fe3ee1d16affdfe7077a97e0285c12';candidateBuild='34130f70bd1c21cc09fde7dae9a81c44bd6df760f40c0129722902b5128cbed7'
baselineSource='c33b9817c54ee91dd7e6b1361cd5f16075441b845b155b90de7d758e24644fb1';candidateSource='795fb58f3683029b3f9b319e3b56047bee002a393747b18cd631640caad42691'
sourceInventory=candidateSource if candidate else baselineSource
assert candidate and a.baseline is not None and a.baseline_receipt_sha is not None
assert dist.parent==D and sha(dist/'index.html')==a.expected_build_sha==(candidateBuild if candidate else baselineBuild)
def source_inventory():
 d={f.relative_to(D).as_posix():sha(f)for f in (D/'src').rglob('*')if f.is_file()}
 assert len(d)==963
 return hashlib.sha256(json.dumps(d,sort_keys=True,separators=(',',':')).encode()).hexdigest()
assert source_inventory()==sourceInventory
assert sha(D/'src/components/PlanningReservationReference.tsx')=='bfe666735dbc16c321680ad36d540f969bc4eb350c0c5522300026abf2aa8373'
assert sha(D/'src/components/IntracNsvd2680CheckoutComparison.tsx')=='2dcbe491afb6894c3aaf0ca6308be1b7344df3226b4178884f443029383c0de2'
assert sha(D/'src/components/IntracNsvd2680CheckoutComparison.test.tsx')=='c2c473b4700071a40cd454f63639b8485227a3f32b1657fb63ef73534c171fb9'
assetPins={"assets/samples/apparel-cutaway-checkout.json":"e48025c6805d1660712685e26a1334e0f66bf512faa904890c2f9098999c1d16","assets/samples/apparel-smalltop-checkout.json":"5b9bb3ca1160f51414646b2ba811c156b2cec8f7bf7426a00ab4e20b2dad5af9","assets/samples/bakery-equipment-line.json":"975d1f3fc5a4d40fdf2a069175104327ec464bc45a27fb249c7503a102716ad4","assets/samples/bakery-mbk4-stand-trial.json":"d03c24aa4817901d81628bf4292aa880eff11207a9f4a77ebd03290aaccce26f","assets/samples/bakery-mixer-line.json":"14ba2b9a652e126b7b54cb3486fbebb57ee830a2ada9fdde63b7e2000e327871","assets/samples/bakery-nkb120-display-trial.json":"a563d11608beab1014868fd20e0e4426bb3851146f29c9ce3f4569289d44ec2b","assets/samples/bakery-tre-nb-width-trial.json":"5946b4bf0d32a7b909760b4e9057f0a3a1619ab920f70aa17bf28fd0b9b7816c","assets/samples/bakery-workline-width-variants.json":"8339055906a3c5d183a9b6918c76276e314613d0b9685c64c87cdf13b46c16c2","assets/samples/business-samples-linked.json":"f02cc25d04545c9cd7658cc85e218a54cafd0b057c008221e79a7c17e6c3ce15","assets/samples/cafe-espresso-extension.json":"972ac346ab3e784bdab7feac6cfbbe5d5d9d092fc168961fd5927c36d7519f47","assets/samples/convenience-board-gondola-trial.json":"ed330ea305667fdc95e9059fc49e746bb877ea0fc5bf53e9d68cd915bca951f8","assets/samples/convenience-mrs060-closed-freezer-trial.json":"be1d94e3789073aa79e39459c2af8a7a4143e8653d75b4ffa9cea961297eca44","assets/samples/convenience-open-chilled-trial.json":"e8f5be90476483cce44b9d3be847641edbed3abda8cd0fa307fa11f478308b3a","assets/samples/mini-super-mpr3-receiving-trial.json":"bcef20ef18c0bc385049d137e475de727c5dc70aad1c73312556c1e6563b144d","assets/samples/mini-super-rcs612n-bagging-trial.json":"519904ec2ef9f7aa805003a9470f38462d9dea9a234b25e90161aba16bf69e59","assets/samples/mini-super-sar-es90fu-island-trial.json":"5c26d257661924e07dbd88eaf610b5b7fe0ced8e9c84ced62388946ee993f64a","assets/samples/ramen-bs096-width-trial.json":"5e709f996033a1399940d5b1e963b6f42584ba9d86cdf5202cb6157ad4fe0c44","assets/samples/ramen-fryer-extension.json":"e9d07b2aa0a6d23de359ab67a8bca2e8844828ccf38f8e41b0742f7335020c74","assets/samples/ramen-hr120bt-cold-access-trial.json":"50babc7971c3399dac3c78ce9c612c45aea0a0bdb519187e8614d96c832ab552","assets/samples/ramen-mihl10-reference-trial.json":"d46538b9dbc1096f0a43d951ffb99d2293d84004e6ca63ceb7f3354eed5b0207","assets/samples/ramen-mrycl06-fixed-trial.json":"d4839228140dd3e3535e35037ba7ad128728ca826e8cdcf0edd85e5daf569562","assets/samples/ramen-vtb20-estimated-ticket-trial.json":"be7a66b74c9c3d643e42af173a5da4ee0c03b6975187f084b800985f9c95adbb"}
configPins={'package.json':'33b31a6c080d951a017c884a384c7fb3aa26b8d8868bfeca867697dcb4599882','package-lock.json':'2fa1935afbdf4d32802e55b05903a842f7284c5221ff5027ba5d80be0291ef5d','vite.config.ts':'d2d1dd00bb77530bd35d9ed685e8b1c46a10ba1f7ebe575f79dc64124eac4e98'}
def pins_exact():return source_inventory()==sourceInventory and all(sha(D/f)==v for f,v in (assetPins|configPins).items())
assert pins_exact()
distPins={f.relative_to(D).as_posix():sha(f)for f in dist.rglob('*')if f.is_file()}
assert distPins=={'dist/index.html':a.expected_build_sha,'dist/tenant-pdf-fonts/v1.floorplan-pdf-fontpack.json':'8d2aafb3c19fec0eb707d0445e3a8f6ce0e458ffa94757b3af170e8b22ee1396'}
def stream_sha(p):
 h=hashlib.sha256()
 with open(p,'rb')as f:
  for b in iter(lambda:f.read(1024*1024),b''):h.update(b)
 return h.hexdigest()
browserSha=stream_sha(a.chrome);assert browserSha=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
# Actual sources from exact import graph (not all saved JSON): old KZ pilot unimported.
src=(D/'src/lib/businessSampleLibrary.ts').read_text()
source_paths=re.findall(r"from '../../(assets/samples/[^']+)\?raw'",src);manifest={}
for p in source_paths:
 v=json.loads((D/p).read_text())
 for s in v.get('scenes',[v]):assert s['id']not in manifest;manifest[s['id']]=s
EXPECTED_MENU=['cafe-compact', 'ramen-quick', 'bakery', 'convenience', 'apparel', 'mini-super', 'cafe-espresso', 'bakery-workline-width-variants', 'bakery-equipment-line', 'bakery-mixer-line', 'ramen-fryer-extension', 'apparel-smalltop-checkout', 'ramen-bs096-width-trial', 'convenience-open-chilled-trial', 'convenience-board-gondola-trial', 'bakery-tre-nb-width-trial', 'ramen-hr120bt-cold-access-trial', 'ramen-mrycl06-fixed-trial', 'bakery-mbk4-stand-trial', 'ramen-mihl10-reference-trial', 'convenience-mrs060-closed-freezer-trial', 'mini-super-mpr3-receiving-trial', 'ramen-vtb20-estimated-ticket-trial', 'bakery-nkb120-display-trial', 'apparel-cutaway-checkout', 'mini-super-rcs612n-bagging-trial', 'mini-super-sar-es90fu-island-trial']
assert set(manifest)==set(EXPECTED_MENU) and len(manifest)==27 and 'convenience-kz-pilot'not in manifest
assert len(manifest[EXPECTED_MENU[-1]]['fixtures'])==65 and len(manifest[EXPECTED_MENU[-1]]['gaps'])==9
for k,q in CASES.items():
 mid,n,gapn,routes,zones,ver,key,label,rect=q;s=manifest[mid];assert (len(s['fixtures']),len(s['gaps']),len(s['routes']),len(s['zones']))==(n,gapn,routes,zones)and next(x for x in s['gaps']if x['key']==key)['requiredRectMm']==rect
selection=PRIMARY if a.case=='all' else CONTROLS if a.case=='controls' else PRIMARY+CONTROLS if a.case=='suite' else[a.case]
assert not O.exists();O.mkdir(parents=True)
r={'scope':'ordinary 2D App source-only readout, NSVD nominal main D575 vs R drawing D1150, shortage350; no checkout/model/support/installation/quantity/physical/price/GLB fulfilment','buildSHA256':a.expected_build_sha,'protocol':'bl029-wall-checkout-tenant2-ab-v3','lane':a.lane,'sourceInventory':sourceInventory,'distPins':distPins,'browserSha':browserSha,'browserVersion':None,'clock':'2026-12-25T13:35:00.000Z','baselineReceiptSha':a.baseline_receipt_sha,'runnerSHA256':sha(Path(__file__)),'width':a.width,'cases':selection,'checks':{},'screens':{},'downloads':{},'errors':{},'sourceManifestRoutes':{c:CASES[c][3]for c in selection},'routeScope':'source route counts; saved planningReference does not materialize routes','ledgerScope':'source arithmetic only, no ledger or asset registration','captureProof':{},'semantics':{}}
base=None
if candidate:
 assert sha(a.baseline/'receipt.json')==a.baseline_receipt_sha
 base=json.loads((a.baseline/'receipt.json').read_text())
 assert base['protocol']==r['protocol'] and base['lane']=='A0' and base['sourceInventory']==baselineSource and base['buildSHA256']==baselineBuild and base['pass'] and base['sourcePinPreserved'] and base['browserClosed'] and base['browserSha']==browserSha and base['browserVersion']=='158.0.8127.0' and not base['errors'] and all(base['checks'].values()) and all(base[k]==r[k]for k in ('width','cases','clock'))
def ck(k,v):r['checks'][k]=bool(v);assert v,k
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(dist)));threading.Thread(target=srv.serve_forever,daemon=True).start();origin=f'http://127.0.0.1:{srv.server_address[1]}'
exports={'json':('JSON','プロジェクト保存・再読込用'),'svg':('SVG図面','A3・標準尺度・mm寸法'),'dxf':('DXF','R12・1単位=1m／取込時にm指定・自動倍率非保証'),'fixtures.csv':('什器表CSV','階ID・階名付き什器一覧'),'zones.csv':('面積表CSV','階ID・階名付きゾーン一覧'),'specifications.csv':('仕様根拠CSV','現在階・登録寸法差／価格出典（参考）')}
B=None
try:
 with sync_playwright()as pw:
  B=pw.chromium.launch(executable_path=a.chrome,headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage'])
  r['browserVersion']=B.version;assert B.version=='158.0.8127.0'
  try:
   for case in selection:
    sid,n,gapn,routes,zones,version,key,label,rect=CASES[case];C=B.new_context(viewport={'width':a.width,'height':900 if a.width>=1281 else 844 if a.width==390 else 680},device_scale_factor=1,accept_downloads=True,has_touch=a.width<=480);C.route('**/*',lambda z:z.continue_()if z.request.url.startswith(origin+'/')or z.request.url.startswith(('blob:','data:'))else z.abort());pg=C.new_page();pg.clock.set_fixed_time(r['clock']);pg.set_default_timeout(20000);pg.on('pageerror',lambda e:r['errors'].update({case+':pageerror':str(e)}))
    def c(k,v):ck(case+':'+k,v)
    def btn(t,scope=None):return(pg if scope is None else scope).get_by_role('button',name=t,exact=True)
    def capture_state():
     return pg.evaluate("""()=>{const box=e=>{if(!e)return null;const b=e.getBoundingClientRect();return {rect:[b.x,b.y,b.width,b.height],scrollTop:e.scrollTop,scrollLeft:e.scrollLeft}};const f=document.activeElement;return {viewport:[innerWidth,innerHeight],visual:visualViewport?[visualViewport.width,visualViewport.height,visualViewport.scale]:null,root:box(document.documentElement),right:box(document.querySelector('.right-panel')),body:box(document.querySelector('#right-tabpanel')),active:[f?.tagName??null,f?.id??null,f?.getAttribute('aria-label')??null]}}""")
    def cap(name,loc=None,diagnostic=False):
     f=O/f'{case}-{name}.png';anchor=None;w,h=pg.viewport_size['width'],pg.viewport_size['height']
     if loc is not None:
      expect(loc).to_be_visible();loc.scroll_into_view_if_needed();anchor=loc.bounding_box()
      c('capture-'+name+'-anchor-visible',anchor is not None and anchor['height']>0 and anchor['width']>0 and anchor['y']<h and anchor['y']+anchor['height']>0 and anchor['x']<w and anchor['x']+anchor['width']>0)
     pre=capture_state();pg.screenshot(path=str(f),full_page=False,caret='initial');post=capture_state();png=f.read_bytes();size=list(struct.unpack('>II',png[16:24])) if png[:8]==b'\x89PNG\r\n\x1a\n' else None
     r['screens'][f.name]=sha(f);r['captureProof'][f.name]={'before':pre,'after':post,'anchor':anchor,'size':size}
     if not diagnostic:c('capture-'+name+'-viewport-state-exact',size==[w,h]and pre==post)
    def close_drawer():
     scrim=pg.locator('.panel-scrim')
     if scrim.count()and scrim.is_visible():
      drawer=pg.locator('.right-panel[role="dialog"]')
      if drawer.count()and drawer.is_visible():btn('編集パネルを閉じる',drawer).click()
      else:pg.keyboard.press('Escape')
      scrim.wait_for(state='hidden');pg.wait_for_function("()=>!document.querySelector('.app-header')?.inert")
    def right():
     p=pg.locator('.right-panel')
     if p.count()and p.is_visible():return p
     if a.width<=480:close_drawer()
     btn('編集パネルを開く').click();expect(p).to_be_visible();return p
    def tab(t):
     p=right();p.get_by_role('tab',name=t,exact=True).click();return p
    def dl(kind,name):
     p=tab('出力').locator('[data-role="standard-plan-exports"]');title,note=exports[kind]
     loc=p.get_by_role('button',name=re.compile('^'+re.escape(title)+r'\s*'+re.escape(note)+'$'));expect(loc).to_have_count(1)
     with pg.expect_download(timeout=60000)as ev:loc.click()
     f=O/f'{case}-{name}';ev.value.save_as(str(f));r['downloads'][f.name]={'sha256':sha(f),'bytes':f.stat().st_size};return f
    def normal_files(stage):return {k:dl(k,stage+'.'+k)for k in exports}
    def select_sample():
     p=tab('出力');menu=p.get_by_role('combobox',name='業態別設計サンプル');ids=menu.locator('option').evaluate_all('es=>es.map(e=>e.value)')
     c('menu27-exact-old26-sequence-plus-SAR-tail',ids==EXPECTED_MENU and set(ids)==set(manifest) and 'convenience-kz-pilot'not in ids and len(manifest[ids[-1]]['fixtures'])==65 and len(manifest[ids[-1]]['gaps'])==9)
     menu.select_option(sid);btn('選択中の業態サンプルを読み込む',p).click();btn('読み込んで置き換える').click()
    def show_gap(glabel):
     p=tab('表示');panel=p.locator('[data-role="planning-reservation-panel"]');expect(panel).to_be_visible()
     toggle=btn(f'未配置予約（{gapn}）',panel)
     if toggle.get_attribute('aria-pressed')!='true':toggle.click()
     sel=panel.locator('select[data-role="planning-reservation-select"]');expect(sel).to_have_count(1);g=next(g for g in pr['gaps']if g['label']==glabel);sel.select_option(g['key']);expect(sel).to_have_value(g['key']);c('primary-select-44px',sel.bounding_box()['height']>=44);style=sel.evaluate("e=>{const s=getComputedStyle(e);return {scheme:s.colorScheme,bg:s.backgroundColor,text:s.color}}" );c('native-dark-select-preserved',style['scheme']=='dark' and style['bg'] not in ('rgb(255, 255, 255)','rgba(0, 0, 0, 0)')and style['text']!=style['bg'])
     return panel
    def readout(panel):
     q=panel.locator(NEW_ROLE if case in PRIMARY else '[data-role="checkout-reservation-comparison"]' if case=='cafe' else '[data-role="bakery-narrow-checkout-comparison"]' if case=='mixer' else '[data-role="apparel-lg90-checkout-comparison"]');expect(q).to_be_visible();return q
    def overflow():
     v=pg.evaluate("()=>({w:innerWidth,d:document.documentElement.scrollWidth,p:document.querySelector('.right-panel').clientWidth,ps:document.querySelector('.right-panel').scrollWidth})")
     return v['d']<=v['w']+1 and v['ps']<=v['p']+1
    def open_detail(q):
     detail=q.locator('details[data-role="intrac-nsvd2680-details"]' if case in PRIMARY else 'details[data-role="checkout-comparison-details"]'if case=='cafe'else'details[data-role="bakery-narrow-details"]'if case=='mixer'else'details[data-role="apparel-lg90-details"]');expect(detail).to_have_count(1);summary=detail.locator(':scope > summary');expect(summary).to_have_count(1);expect(summary).to_have_text('原寸・不足の根拠' if case in PRIMARY else '寸法・機能・価格の根拠' if case=='smalltop' else '寸法・価格の根拠／調整前の確認事項')
     c('details-collapsed-initially',detail.get_attribute('open')is None);c('disclosure-target-44px',summary.bounding_box()['height']>=44)
     if a.width>=1281:summary.focus();summary.press('Enter')
     else:summary.tap()
     expect(detail).to_have_attribute('open','');c('disclosure-no-horizontal-overflow',overflow());return detail,summary
    try:
     pg.goto(origin+'/',wait_until='domcontentloaded');select_sample();close_drawer();pg.locator('button[data-group-value="plan"]').click()
     before=normal_files('before');doc=json.loads(before['json'].read_text());pr=doc['project']['planningReference'];source=manifest[sid]
     c('actual-source-identity-counts-exact',doc['project']['id']=='business-sample-'+sid and len(doc['fixtures'])==n and len(pr['gaps'])==gapn and len(doc['zones'])==zones and pr['origin']['sourceVersion']==version and all(g['state']=='unplaced-reference'for g in pr['gaps']))
     gg=next(g for g in pr['gaps']if g['key']==key);sourceGap=next(g for g in source['gaps']if g['key']==key)
     # Smalltop derives its actual remaining frame from the original 1800x600 reservation; this is not a generic new hypothetical frame.
     expectedBasis='元仮予約1800×600の原寸配置後残余600×600（製品寸法ではない）' if case=='smalltop' else '設計仮予約寸法（製品寸法ではない）'
     c('exact-original-unplaced-frame',gg['rectMm']==rect==sourceGap['requiredRectMm'] and gg['state']=='unplaced-reference' and sourceGap['placementState']=='unplaced' and gg['priority']==sourceGap['priority']=='P0' and gg.get('sizeBasis')==sourceGap.get('sizeBasis')==expectedBasis and gg['reason']==sourceGap['reason'] and gg['label']==sourceGap['label']==label)
     c('source-routes-not-materialized',len(source['routes'])==routes and 'routes'not in pr)
     c('ordinary-CSV-counts',len(list(csv.DictReader(io.StringIO(before['fixtures.csv'].read_text(encoding='utf-8-sig')))))==n and len(list(csv.DictReader(io.StringIO(before['specifications.csv'].read_text(encoding='utf-8-sig')))))==n)
     if case in ('base','cafe'):
      controls=normal_files('before-control');c('pre-interaction-six-export-byte-control',all(controls[k].read_bytes()==before[k].read_bytes()for k in before))
     metrics=tab('指標').locator('[data-role="manufacturer-reference-budget"]');expect(metrics).to_be_visible();budget0=metrics.inner_text()
     panel=show_gap(label)
     if candidate or case in CONTROLS:q=readout(panel);expect(q).to_have_attribute('data-state','source-arithmetic-only')
     else:
      q=None;c('baseline-NSVD-absent',panel.locator(NEW_ROLE).count()==0)
     if case in PRIMARY:expected_ids=['BL-005','BL-029']
     elif case=='smalltop':expected_ids=['BL-007']
     else:expected_ids=['BL-005','BL-007']if case=='cutaway'else['BL-005','BL-006']
     c('source-backlog-IDs-exact',gg['backlogIds']==expected_ids)
     if case in PRIMARY:
      c('candidate-not-placed-or-registered',not any('NSVD' in str(f.get('model','')) or 'intrac-quadra' in str(f.get('assetPresetId','')) for f in doc['fixtures']) and 'intrac-quadra-nsvd2680-r-off-reference' not in before['specifications.csv'].read_text(encoding='utf-8-sig'))
      if candidate:c('main-and-full-drawing-shortage-HOLD-exact',all(t in q.inner_text()for t in ['QUADRA NSVD 2680 R','図面全体 W2680 D1150 H870','奥行350 mm不足（−350 mm）','主帯 D575／横棚 +575 mm','未配置・未充足／視覚HOLD・未登録','価格未確認、予算加算なし']))
      c('unrelated-old-comparators-absent',all(panel.locator(x).count()==0 for x in ['[data-role="checkout-reservation-comparison"]','[data-role="bakery-narrow-checkout-comparison"]','[data-role="apparel-lg90-checkout-comparison"]']))
     elif case=='cafe':
      c('old-cafe-readout-preserved',all(t in q.inner_text()for t in ['W1200 D600 H1100','W1200 D600 H900','¥93,000','¥80,000','余幅0／残奥行50 mm','20 mm不足','¥253,000']))
      c('new-card-absent-on-cafe',panel.locator('[data-role="apparel-lg90-checkout-comparison"]').count()==0)
     elif case=='mixer':
      c('bakery-black900-readout-preserved',all(t in q.inner_text()for t in ['61-838-5-1','W900 D600 H900','余幅100／残奥行50 mm','¥72,000','視覚HOLD']))
      c('new-card-absent-on-bakery',panel.locator('[data-role="apparel-lg90-checkout-comparison"]').count()==0)
     else:
      oldsku='storeexpress-61-830-18-1-white-smalltop-open-h1100'if case=='smalltop'else'storeexpress-61-830-2-1-white-cutaway-h900-reference'
      old=[f for f in doc['fixtures']if f.get('assetPresetId')==oldsku]
      c('old-existing-checkout-exact',len(old)==1 and (old[0]['x'],old[0]['y'],old[0]['width'],old[0]['depth'],old[0]['height'])==(4.2,.5,1.2,.6,1.1 if case=='smalltop'else .9))
      c('LG90-not-placed',not any(f.get('model')=='LG90-60RA'for f in doc['fixtures']))
      c('candidate-deck-edge-price-and-HOLD',all(t in q.inner_text()for t in ['LG90-60RA','W600 D600 H900','作業面 H750／上端 H900（作業面ではない）','余幅0／残奥行0 mm','¥125,800','未配置・未充足／視覚HOLD・未登録','予算加算なし']))
      c('other-readouts-absent',panel.locator('[data-role="checkout-reservation-comparison"]').count()==0 and panel.locator('[data-role="bakery-narrow-checkout-comparison"]').count()==0)
     if case in CONTROLS:c('NSVD-new-card-absent-in-legacy-control',panel.locator(NEW_ROLE).count()==0)
     c('SPF-card-absent-on-unrelated-selected-reservation',panel.locator('[data-role="spf120-planning-dossier"]').count()==0)
     c('noodle-card-absent-on-unrelated-reservation',panel.locator('[data-role="noodle-planning-comparison"]').count()==0)
     # All seven exact ids are outside the independently admitted long-run 11 origins.
     c('long-checkout-card-absent-on-nonmember-origin',panel.locator('[data-role="checkout-long-run-comparison"]').count()==0)
     r['semantics'][case]={'sourceVersion':version,'frame':gg,'budget':budget0,'legacy':q.inner_text() if case in CONTROLS else None}
     if candidate or case in CONTROLS:
      c('summary-no-horizontal-overflow',overflow());cap('compact-viewport');cap('compact-source-card',q)
      detail,summary=open_detail(q);txt=detail.inner_text()
      if case in PRIMARY:
       c('source-link-and-drawing-exact',detail.get_by_role('link',name='QUADRA NSVD 2680 R',exact=True).get_attribute('href')=='https://www.intrac.it/en/checkout-counters/quadra' and detail.get_by_role('link',name='メーカー図面',exact=True).get_attribute('href')=='https://www.intrac.it/hubfs/assets/documents_low/brochure/LIN_QUADRA_34905004EN.pdf#page=8')
       expectedLinks=[['QUADRA NSVD 2680 R','https://www.intrac.it/en/checkout-counters/quadra'],['メーカー図面','https://www.intrac.it/hubfs/assets/documents_low/brochure/LIN_QUADRA_34905004EN.pdf#page=8'],['部位資料','https://www.intrac.it/hubfs/assets/documents_low/brochure/LIN_QUADRA_34905004EN.pdf#page=3']]
       links=detail.locator('a').evaluate_all("""es=>es.map(e=>{
        const rgba=v=>{const m=v.match(/^rgba?\\(\\s*([\\d.]+)[,\\s]+([\\d.]+)[,\\s]+([\\d.]+)(?:\\s*[,/]\\s*([\\d.]+))?\\s*\\)$/);return m?[+m[1],+m[2],+m[3],m[4]===undefined?1:+m[4]]:null};
        const lum=v=>v.slice(0,3).map(n=>{const x=n/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0);
        const chain=[];let opaque=false,valid=true;
        for(let p=e;p;p=p.parentElement){const s=getComputedStyle(p),bg=rgba(s.backgroundColor);chain.push({tag:p.tagName,color:s.backgroundColor,image:s.backgroundImage,opacity:s.opacity});if(!bg||s.backgroundImage!=='none'||+s.opacity!==1){valid=false;break}if(bg[3]===1){opaque=true;break}}
        let rgb=null;if(valid&&opaque){rgb=[0,0,0];for(const v of chain.toReversed()){const q=rgba(v.color);rgb=rgb.map((x,j)=>q[j]*q[3]+x*(1-q[3]))}}
        const fg=rgba(getComputedStyle(e).color),contrast=rgb&&fg&&fg[3]===1?(Math.max(lum(rgb),lum(fg))+.05)/(Math.min(lum(rgb),lum(fg))+.05):null;
        const q=e.getBoundingClientRect(),d=e.closest('[data-role="intrac-nsvd2680-details"]').getBoundingClientRect();
        return {name:e.textContent,href:e.getAttribute('href'),target:e.target,rel:e.rel,tabIndex:e.tabIndex,color:getComputedStyle(e).color,chain,bg:rgb,contrast,w:q.width,h:q.height,x:q.left,right:q.right,detailLeft:d.left,detailRight:d.right,visible:e.checkVisibility()}
       })""")
       r.setdefault('linkProof',{})[case]=links
       c('all-three-source-link-identities-unchanged',[[x['name'],x['href']]for x in links]==expectedLinks and all(x['target']=='_blank'and x['rel']=='noreferrer'and x['tabIndex']==0 for x in links))
       c('source-links-actual-contrast-at-least-4.5',all(x['visible']and x['contrast']is not None and x['contrast']>=4.5 for x in links))
       c('source-links-44px-and-contained',all(x['w']>=44 and x['h']>=44 and x['x']>=x['detailLeft']-1 and x['right']<=x['detailRight']+1 for x in links)and overflow())
       c('source-details-main-positive-full-negative-not-fit',all(t in txt for t in ['元仮枠 W2800×D800','主帯 W2680×D575','余幅120・残奥行225 mm','残奥行 −350 mm','横棚を省いて適合とは判定しません','N1305・S350・V1025 mm','通常数量・概算・出力は変更しません']))
      elif case=='smalltop':
       c('source-link-and-drawing-exact',detail.get_by_role('link',name='LG90-60RA',exact=True).get_attribute('href')=='https://displayshowcase.net/kauntaa/tlg90counter/'and detail.get_by_role('link',name='メーカー寸法図',exact=True).get_attribute('href')=='https://displayshowcase.net/coun038.jpg')
       c('source-detail-not-functional-fit',all(t in txt for t in ['幅600 mm不足','零残寸は設置余裕','天板厚28','2026-12-26','通常の概算・数量・出力を変更しません']) and ('残るBL007切欠き要件を代替しません'in txt if case=='smalltop'else'上端は第二作業面ではなく'in txt))
      cap('opened-details',detail)
      if a.width>=1281:summary.press('Space')
      else:summary.tap()
      expect(detail).not_to_have_attribute('open','');c('disclosure-close',detail.get_attribute('open')is None)
     else:
      c('summary-no-horizontal-overflow',overflow());cap('compact-viewport');cap('baseline-reservation-control',panel.locator('select[data-role="planning-reservation-select"]'))
     other=next(g for g in pr['gaps']if g['key']=='bagging') if case in PRIMARY else next(g for g in pr['gaps']if g['key']!=key);otherpanel=show_gap(other['label']);c('unrelated-gap-hidden',otherpanel.locator(NEW_ROLE).count()==0 and otherpanel.locator('[data-role="apparel-lg90-checkout-comparison"]').count()==0 and otherpanel.locator('[data-role="bakery-narrow-checkout-comparison"]').count()==0 and otherpanel.locator('[data-role="checkout-reservation-comparison"]').count()==0)
     c('SPF-card-absent-on-unrelated-second-reservation',otherpanel.locator('[data-role="spf120-planning-dossier"]').count()==0)
     c('long-checkout-absent-on-nonmember-second-reservation',otherpanel.locator('[data-role="checkout-long-run-comparison"]').count()==0)
     # Selection, disclosure, control must not alter the document or ordinary outputs.
     after=normal_files('after');c('all-six-ordinary-export-byte-exact',all(before[k].read_bytes()==after[k].read_bytes()for k in before))
     metrics=tab('指標').locator('[data-role="manufacturer-reference-budget"]');expect(metrics).to_be_visible();c('ordinary-price-summary-byte-exact',metrics.inner_text()==budget0)
     # Real reversible edit on one actual origin per business family at every width.
     if case=='base':
      close_drawer();target=doc['fixtures'][0];loc=pg.locator('#floorplan-editor-fixture-'+target['id']);loc.focus();loc.press('Enter')
      svg=pg.locator('.editor2d-svg');svg.focus();pg.keyboard.press('ArrowRight')
      f=dl('json','ordinary-changed.json');changed=json.loads(f.read_text());c('actual-edit-changed-existing-placement',next(v for v in changed['fixtures']if v['id']==target['id'])['x']!=target['x'] and f.read_bytes()!=before['json'].read_bytes())
      edited=show_gap(label);c('long-checkout-absent-on-nonmember-edit',edited.locator('[data-role="checkout-long-run-comparison"]').count()==0)
      if candidate:
       q=readout(edited);expect(q).to_have_attribute('data-state','hold');c('edited-origin-HOLD-without-prices-or-arithmetic','原本照合HOLD'in q.inner_text()and not any(t in q.inner_text()for t in ['図面全体 W2680','奥行350 mm不足','主帯 D575']) and q.locator('details').count()==0);cap('edited-source-HOLD',q)
      else:c('edited-baseline-NSVD-absent',edited.locator(NEW_ROLE).count()==0)
      close_drawer();svg.focus();pg.keyboard.press('Control+z');rest=json.loads(dl('json','ordinary-restored.json').read_text())
      c('ordinary-undo-payload-exact-except-updatedAt',{k:v for k,v in rest.items()if k!='updatedAt'}=={k:v for k,v in doc.items()if k!='updatedAt'})
      restored=show_gap(label);c('long-checkout-absent-on-nonmember-restore',restored.locator('[data-role="checkout-long-run-comparison"]').count()==0)
      if candidate:
       q=readout(restored);expect(q).to_have_attribute('data-state','source-arithmetic-only');c('readout-restored','奥行350 mm不足（−350 mm）'in q.inner_text());cap('restored-source-card',q)
      else:c('restored-baseline-NSVD-absent',restored.locator(NEW_ROLE).count()==0)
     if candidate:
      c('A0-B-exact-existing-semantics',r['semantics'][case]==base['semantics'][case])
      for name,meta in base['downloads'].items():
       if name.startswith(case+'-'):c('cross-raw-export-exact-'+name,r['downloads'].get(name)==meta and sha(a.baseline/name)==meta['sha256'])
     c('2D-only-no-WebGL',pg.locator('canvas[aria-label="店舗3Dプレビュー"]').count()==0)
    except Exception as e:
     r['errors'][case]=str(e)
     try:cap('HOLD-observed',diagnostic=True)
     except Exception:pass
     raise
    finally:C.close()
  finally:B.close();B=None
except Exception as e:r['errors']['fatal']=str(e)
finally:srv.shutdown();srv.server_close()
r['browserClosed']=True;r['sourcePinPreserved']=pins_exact();r['pass']=not r['errors']and r['sourcePinPreserved']and bool(r['checks'])and all(r['checks'].values())
(O/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n');print('PASS'if r['pass']else'HOLD',len(r['checks']));sys.exit(0 if r['pass']else 1)
