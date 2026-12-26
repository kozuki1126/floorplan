"""Public 2D-only tenant constraint audit row compact A0/B.
Exact archived registered sample geometry, synthetic tenant reference metadata only.
No model mutation, private state writes, forced clicks, WebGL, or real lease approval claims.
"""
import argparse,copy,hashlib,json,re,zipfile,threading,http.server,socketserver,functools,traceback,unicodedata
from pathlib import Path
from collections import Counter
from playwright.sync_api import sync_playwright,expect
p=argparse.ArgumentParser();p.add_argument('dist',type=Path);p.add_argument('--source-root',type=Path,required=True);p.add_argument('--repo-root',type=Path,required=True);p.add_argument('--input-plan',type=Path,required=True);p.add_argument('--expected-build',required=True);p.add_argument('--lane',choices=['A0','B'],required=True);p.add_argument('--baseline',type=Path);p.add_argument('--baseline-receipt-sha');p.add_argument('--out',type=Path,required=True);p.add_argument('--widths',nargs='+',type=int,choices=[1440,1281,390,320],default=[1440,1281,390,320]);p.add_argument('--chrome',type=Path,default=Path('/workspace/scratch/ccdb7c42ce26/restore-browser/chromium/chromium'));a=p.parse_args()
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
def streamed_sha(f):
 h=hashlib.sha256()
 with f.open('rb')as z:
  for chunk in iter(lambda:z.read(1024*1024),b''):h.update(chunk)
 return h.hexdigest()
browserSha=streamed_sha(a.chrome);assert browserSha=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
assert a.dist.resolve()==(a.source_root/'dist').resolve() and sha(a.dist/'index.html')==a.expected_build
candidate=a.lane=='B'
assert (a.baseline is not None)==candidate==(a.baseline_receipt_sha is not None)
assert sha(a.input_plan)=='d32efcc60d06f07761e5ce760a9cc3817e64515c5dadd1fccd449d4e2b16ee54'
plan=json.loads(a.input_plan.read_text())
pairs={
 'src/components/TenantConstraintAuditPanel.tsx':('207001a6b1f462707cb912b709234a89da6124e90166c109a24586785fcf3c6c','6a2c9b422b335aafd1fead5dbbba9ff7058b06d5da56959ef1700a43ea6bf988'),
 'src/components/TenantConstraintAuditPanel.css':('c513651a67db29a5f88d72b38fba653d548d555d741dc8e0a30169f357ddcf74','28c41c18025dc793ffaf598cc462a9e37f4dea72083c19818d3533478b8d918f'),
 'src/components/TenantConstraintAuditPanel.test.tsx':('4d32dfe9b4fe118a23c102db2c80d1dd6dc099c1e383521b74f8cbb2a8bf973d','e04f350307baa649aca1bcb47450f4f4b045a4099ea03973e3da3f1c61e2effd'),
}
common={'src/App.tsx':'de302073ae66617edbd54a9ffeaf4a032d1bd1bca339d59cccd3bb5d6407e33d','src/lib/tenantConstraintAuditV1.ts':'d85b3947a2d3f954a367cbfcf8099ae385575ad66df2dfba443ef1e5c0ccf2a8','src/lib/tenantContextV1.ts':'cd43ac1ae727a9eaab76003d813ec5a235d5516c47fde2611adb37fc74550814','src/types.ts':'81b69ce49447b4eff271b165d3803d729aff373d2e4959cdf98f8b8466725551','src/styles.css':'6428962dee6894f16be7b94461d5101927888e9b0b023c88e19ece75e898ec90'}
pins={k:v[int(candidate)]for k,v in pairs.items()}|common
for k,v in pins.items():assert sha(a.source_root/k)==v,k
# Final combined B-only pin. Original A0 receipt source oracle below is not changed.
assert candidate and a.expected_build=='f54ec7f1903280ab9e052ed49dfb919ae78e550922161921c572170fad04147d'
assert a.baseline_receipt_sha=={(1440,):'7b68d6e129f4b2582c72931db36c0ca46198480ab2f0c91a39a8e9ced3205251',(1281,390,320):'fb5b37dec5fae2699251b08500a87ea8510725d825c3f155dcd870bd058f9f09'}.get(tuple(a.widths))
finalSrc={f.relative_to(a.source_root).as_posix():sha(f)for f in (a.source_root/'src').rglob('*')if f.is_file()}
assert len(finalSrc)==949 and hashlib.sha256(json.dumps(finalSrc,sort_keys=True,separators=(',',':')).encode()).hexdigest()=='aac734a6cbf03e3c8693b26c4c44780819d33e2cbf987c3ae278b0b77aae6fe6'
for f,h in {'package.json':'33b31a6c080d951a017c884a384c7fb3aa26b8d8868bfeca867697dcb4599882','package-lock.json':'2fa1935afbdf4d32802e55b05903a842f7284c5221ff5027ba5d80be0291ef5d','vite.config.ts':'d2d1dd00bb77530bd35d9ed685e8b1c46a10ba1f7ebe575f79dc64124eac4e98'}.items():assert sha(a.source_root/f)==h
finalDist={f.relative_to(a.source_root).as_posix():sha(f)for f in a.dist.rglob('*')if f.is_file()}
assert finalDist=={'dist/index.html':'f54ec7f1903280ab9e052ed49dfb919ae78e550922161921c572170fad04147d','dist/tenant-pdf-fonts/v1.floorplan-pdf-fontpack.json':'8d2aafb3c19fec0eb707d0445e3a8f6ce0e458ffa94757b3af170e8b22ee1396'}
base=None
if candidate:
 assert sha(a.baseline/'receipt.json')==a.baseline_receipt_sha
 base=json.loads((a.baseline/'receipt.json').read_text());assert base['outcome']=='PASS' and base['lane']=='A0' and base['widths']==a.widths and base['sourcePins']==({k:v[0]for k,v in pairs.items()}|common)and base['inputPlanSha']==sha(a.input_plan) and base['browserSha']==browserSha and base['browserVersion']=='158.0.8127.0'
out=a.out.resolve();out.mkdir(parents=True,exist_ok=False)
def serialize(d):return (json.dumps(d,ensure_ascii=False,indent=2)+'\n').encode()
def canon(d):
 if isinstance(d,Path):d=json.loads(d.read_text())
 d=copy.deepcopy(d);d.pop('updatedAt',None);return d
inputs={}
for c in plan['cases']:
 archive=a.repo_root/c['source'];assert sha(archive)==c['archiveSha256']
 with zipfile.ZipFile(archive)as z:raw=z.read(c['entry'])
 assert hashlib.sha256(raw).hexdigest()==c['sourceSha256']
 source=json.loads(raw);assert 'tenantContext' not in source['project'] and len(source['fixtures'])==c['fixtures']
 derived=copy.deepcopy(source);derived['project']['tenantContext']=c['context']
 original=out/(c['tag']+'-archived-source.json');original.write_bytes(raw)
 inp=out/(c['tag']+'-tenant-qa.json');inp.write_bytes(serialize(derived));assert sha(inp)==c['inputSha256']
 verify=copy.deepcopy(derived);assert verify['project'].pop('tenantContext')==c['context'] and verify==source
 inputs[c['tag']]=(original,inp,canon(source),canon(derived))
 if c['tag']=='apparel':
  bad=copy.deepcopy(derived);bad['fixtures'][1]['id']=bad['fixtures'][0]['id'];invalid=out/'duplicate-id-invalid-qa.json';invalid.write_bytes(serialize(bad));assert sha(invalid)==plan['invalidDuplicate']['inputSha256']
CLOCK='2026-12-25T13:35:00.000Z'
report={'scope':'local 2D tenant audit compact presentation/selection using exact registered app-exported sample geometry and separate synthetic tenant contexts; no legal/landlord/installation/native GPU/global viewport claim','finalCombinedPinSha':'d38060b699aec2f8fa11184d379b0b49a21d393237e630d60b903e76b04f667c','finalSrcInventorySha':'aac734a6cbf03e3c8693b26c4c44780819d33e2cbf987c3ae278b0b77aae6fe6','lane':a.lane,'build':a.expected_build,'inputPlanSha':sha(a.input_plan),'sourcePins':pins,'widths':a.widths,'fullFourWidths':set(a.widths)=={1440,1281,390,320},'clock':CLOCK,'browserSha':browserSha,'browserVersion':None,'runs':{},'outcome':'HOLD'}
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.dist.resolve())));threading.Thread(target=srv.serve_forever,daemon=True).start()
def norm(name):return re.sub(r'\s+',' ',unicodedata.normalize('NFKC',name).strip()).lower()
with sync_playwright()as pw:
 browser=pw.chromium.launch(executable_path=str(a.chrome),headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage']);report['browserVersion']=browser.version;assert browser.version=='158.0.8127.0'
 try:
  for w in a.widths:
   for tag,(original,inp,source,derived) in inputs.items():
    key=str(w)+'/'+tag;sub=out/str(w)/tag;sub.mkdir(parents=True);r={'checks':{},'metrics':{},'states':{},'details':{},'exports':{},'errors':[]};report['runs'][key]=r
    mobile=w<=480;h={1440:900,1281:900,390:844,320:720}[w]
    ctx=browser.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=mobile,has_touch=mobile,accept_downloads=True,reduced_motion='reduce')
    page=ctx.new_page();page.clock.set_fixed_time(CLOCK);page.set_default_timeout(25000);page.on('pageerror',lambda e:r['errors'].append(str(e)))
    expected=plan['expected'][tag];fixtureById={x['id']:x for x in derived['fixtures']};nameCounts=Counter(norm(x['name'])for x in derived['fixtures']);idCounts=Counter(x['id']for x in derived['fixtures'])
    ordered=[x['id']for x in derived['fixtures']if x['id']in expected['conflicts']]+[x['id']for x in derived['fixtures']if x['id']not in expected['conflicts']]
    expectedStates={i:'geometric-conflict' if i in expected['conflicts']else 'review-required' if tag=='apparel'else 'no-geometric-conflict-reference' for i in ordered}
    body=page.locator('#right-tabpanel');panel=body.locator('[data-role=tenant-constraint-audit]');listing=panel.locator('.tap-audit-list');rows=listing.locator(':scope > li[data-fixture-id]')
    def ck(k,v,meta=None):
     r['checks'][k]=bool(v)
     if meta is not None:r['metrics'][k]=meta
     assert v,(k,meta)
    def btn(s):return page.get_by_role('button',name=s,exact=True)
    def tap(q):
     # Native locator actionability; actual pointer/touch event. No force/DOM click.
     if mobile:q.tap()
     else:q.click()
    def tab(t):
     q=page.get_by_role('dialog',name='プロジェクト条件とゾーン',exact=True)
     if q.count()and q.is_visible():tap(q.get_by_role('button',name='条件パネルを閉じる',exact=True))
     q=btn('編集パネルを開く')
     if q.count()and q.is_visible():tap(q)
     tap(page.locator('#right-tab-'+t));expect(page.locator('#right-tab-'+t)).to_have_attribute('aria-selected','true')
    def close_right():
     q=page.locator('.right-panel[role=dialog]')
     if q.count()and q.is_visible():tap(q.get_by_role('button',name='編集パネルを閉じる',exact=True));q.wait_for(state='hidden');page.locator('.panel-scrim').wait_for(state='hidden')
    def load(file):
     tab('export');page.locator('input[type=file][accept*="json"]').set_input_files(str(file));tap(btn('読み込んで置き換える'))
     expect(page.locator('.export-message.success')).to_contain_text('読み込みました')
     close_right();tap(page.locator('button[data-group-value=plan]'));tab('check')
    def save(label,filename):
     tab('export')
     with page.expect_download(timeout=60000)as dl:tap(page.get_by_role('button',name=re.compile('^'+re.escape(label))))
     f=sub/filename;dl.value.save_as(str(f));r['exports'][filename]=sha(f);return f
    def normal(prefix):return {ext:save(label,prefix+'.'+ext)for label,ext in [('JSON プロジェクト保存','json'),('SVG図面','svg'),('DXF','dxf'),('什器表CSV','csv'),('仕様根拠CSV','spec.csv'),('面積表CSV','zones.csv')]}
    def cap(tag,q=None):
     if q is not None:q.scroll_into_view_if_needed()
     page.screenshot(path=str(sub/(tag+'.png')),caret='initial')
    def open_panel():
     tab('check');b=panel.get_by_role('button',name=re.compile('^テナント配置参考レビュー'));expect(b).to_have_attribute('aria-expanded','false')
     ck('closed panel no auto rows '+str(len(r['checks'])),rows.count()==0);tap(b);expect(b).to_have_attribute('aria-expanded','true')
     expect(panel.locator('.tap-audit-notice')).to_contain_text('必要離隔・避難・設備・施工・安全性は判定しません。')
     ck('reference safety caveat '+str(len(r['checks'])),'参考・法令／貸主承認なし' in panel.locator('.tap-audit-notice').inner_text())
    def filter_by(v):
     # Existing native select; use trusted keyboard options (no private selection state).
     q=panel.get_by_label('絞り込み',exact=True);opts=q.locator('option').evaluate_all('es=>es.map(e=>e.value)');assert v in opts
     q.focus();q.press('Home')
     for _ in range(opts.index(v)):q.press('ArrowDown')
     expect(q).to_have_value(v)
    def row(i):return listing.locator(':scope > li[data-fixture-id="'+i+'"]')
    def detail_button(i):return row(i).get_by_role('button',name=fixtureById[i]['name']+'（ID '+i+'）の参考詳細',exact=True)
    def select_button(i):return row(i).get_by_role('button',name=fixtureById[i]['name']+'（ID '+i+'）を図面で選択',exact=True)
    def bounds(tag):
     m=panel.evaluate("""e=>{const b=x=>{const r=x.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right}};const p=e.closest('#right-tabpanel');return {box:b(e),scrollWidth:e.scrollWidth,clientWidth:e.clientWidth,panelScroll:p.scrollWidth,panelClient:p.clientWidth,controls:[...e.querySelectorAll('button,select,summary')].filter(x=>x.checkVisibility()&&x.getBoundingClientRect().width>0).map(b)}}""")
     ck(tag+' horizontal overflow',m['box']['x']>=-1 and m['box']['right']<=w+1 and m['scrollWidth']<=m['clientWidth']+1 and m['panelScroll']<=m['panelClient']+1,m)
     ck(tag+' actual direct/native44',all(z['w']>=44 and z['h']>=44 and z['x']>=m['box']['x']-1 and z['right']<=m['box']['right']+1 for z in m['controls']))
    def measure(tag,ids,selected=None):
     expect(rows).to_have_count(len(ids));actual=rows.evaluate_all("""es=>es.map(e=>{const b=x=>{const r=x.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right}};const name=e.querySelector(':scope > strong');const nr=document.createRange();nr.selectNodeContents(name);const badge=e.querySelector(':scope > p.tap-audit-badge'),readout=e.querySelector(':scope > p:not(.tap-audit-badge)'),count=e.querySelector(':scope > small:not(.tap-audit-id)'),id=e.querySelector(':scope > small.tap-audit-id');return {id:e.getAttribute('data-fixture-id'),state:e.getAttribute('data-audit-state'),name:name.textContent,badge:badge.textContent,readout:readout.textContent,count:count.textContent,rawId:id?.textContent??null,rect:b(e),nameRect:b(name),nameRects:[...nr.getClientRects()].map(q=>({x:q.x,right:q.right})),actions:[...e.querySelectorAll(':scope > .tap-audit-actions > button')].map(a=>({label:a.getAttribute('aria-label'),visible:a.textContent,expanded:a.getAttribute('aria-expanded'),pressed:a.getAttribute('aria-pressed'),disabled:a.disabled,rect:b(a)}))}})""")
     ck(tag+' exact IDs/order',[q['id']for q in actual]==ids)
     semantic=[]
     for q in actual:
      i=q['id'];f=fixtureById[i];n=f['name'];state=expectedStates[i]
      ck(tag+' row identity state '+i,q['name']==n and q['state']==state)
      ck(tag+' human name fully within row '+i,all(t['x']>=q['rect']['x']-1 and t['right']<=q['rect']['right']+1 for t in q['nameRects']))
      show=state=='geometric-conflict' or not norm(n) or not i.strip() or nameCounts[norm(n)]!=1 or idCounts[i]!=1
      ck(tag+' raw ID visibility '+i,q['rawId']==('ID '+i if (not candidate or show)else None))
      assert len(q['actions'])==2
      d,b=q['actions'];ck(tag+' exact direct actions '+i,d['label']==n+'（ID '+i+'）の参考詳細' and b['label']==n+'（ID '+i+'）を図面で選択' and d['expanded']=='false' and b['pressed']==('true'if i==selected else 'false')and not d['disabled']and not b['disabled'])
      ck(tag+' visible labels '+i,d['visible']==('詳細'if candidate else '参考詳細') and b['visible']==('選択'if candidate else '図面で選択'))
      ck(tag+' no hidden warnings/dimensions '+i,bool(q['badge'] and '境界'in q['readout'] and 'FL'in q['readout']and '干渉'in q['count']and '未確認・要確認'in q['count']))
      semantic.append({k:q[k]for k in ['id','state','name','badge','readout','count']}|{'actions':[{k:z[k]for k in ('label','expanded','pressed','disabled')}for z in q['actions']]})
     r['states'][tag]={'rows':semantic,'summary':panel.locator('p[role=status]').inner_text(),'excluded':panel.locator('p.tap-audit-muted').first.inner_text(),'filter':panel.get_by_label('絞り込み',exact=True).input_value()}
     r['metrics'][tag]={'listHeight':listing.bounding_box()['height'] if ids else 0,'hiddenIds':sum(q['rawId']is None for q in actual),'rows':actual}
     bounds(tag)
     if candidate and base:
      old=base['runs'][key];ck(tag+' exact A0 semantics',r['states'][tag]==old['states'][tag])
      ah,bh=old['metrics'][tag]['listHeight'],r['metrics'][tag]['listHeight'];hidden=r['metrics'][tag]['hiddenIds']
      if tag=='all-p1'and tagcase=='bakery':ck('six unambiguous IDs compact >=80px',hidden==6 and ah-bh>=80,{'before':ah,'after':bh,'hidden':hidden})
      elif ids:ck(tag+' no list height growth',bh<=ah+1,{'before':ah,'after':bh,'hidden':hidden})
     return actual
    def actual_detail(i,tag,keyboard=False):
     b=detail_button(i)
     if keyboard:b.focus();b.press('Enter')
     else:tap(b)
     d=row(i).locator('[data-role=tenant-audit-detail]');expect(d).to_be_visible();expect(b).to_have_attribute('aria-expanded','true')
     assert d.count()==1
     if candidate:expect(d.locator('[data-role=tenant-audit-fixture-id]')).to_have_text(i)
     # Read exact previous detail semantics. The one explicitly added ID dt/dd is
     # independently asserted above; no other text/structure is excluded.
     sem=d.evaluate("""e=>{const dl=e.querySelector(':scope > dl');return {dl:[...dl.children].filter(q=>!(q.getAttribute('data-role')==='tenant-audit-fixture-id'||(q.tagName==='DT'&&q.textContent==='什器ID'&&q.nextElementSibling?.getAttribute('data-role')==='tenant-audit-fixture-id'))).map(q=>[q.tagName,q.textContent]),rest:[...e.children].filter(q=>q!==dl).map(q=>q.textContent)}}""")
     r['details'][tag]=sem
     if candidate and base:ck(tag+' exact old detail semantics',sem==base['runs'][key]['details'][tag])
     bounds(tag);cap(tag,d.locator('dl'))
     return d
    def close_detail(i):
     b=detail_button(i);b.focus();b.press('Space');expect(b).to_have_attribute('aria-expanded','false');expect(row(i).locator('[data-role=tenant-audit-detail]')).to_have_count(0)
    try:
     tagcase=tag;page.goto('http://127.0.0.1:'+str(srv.server_address[1]))
     load(original);ck('standalone audit absent',panel.count()==0);load(inp);ck('tenant audit mounted',panel.count()==1);cap('natural-before-open')
     prior=normal('before');ck('loaded source exact with tenant reference only',canon(prior['json'])==derived)
     open_panel();ck('no auto-selected fixture',panel.locator('button[aria-pressed=true]').count()==0 and page.locator('.editor2d-svg [data-editor-entity=fixture][aria-pressed=true]').count()==0)
     summary=panel.locator('p[role=status]').inner_text();ck('exact predicted fixture and conflict counts',all(x in summary for x in [f"現在階 {expected['rows']}什器",f"図上干渉あり {len(expected['conflicts'])}",f"要確認 {expected['review']}",f"図上干渉未検出（参考） {expected['reference']}"]))
     for j in range((len(ordered)+7)//8):
      measure('all-p'+str(j+1),ordered[j*8:(j+1)*8]);cap('all-p'+str(j+1),rows.first)
      if (j+1)*8<len(ordered):tap(panel.get_by_role('button',name='次へ',exact=True))
     for j in range((len(ordered)+7)//8-1):tap(panel.get_by_role('button',name='前へ',exact=True))
     measure('all-restored-p1',ordered[:8])
     if tag=='bakery':
      i=expected['uniqueId'];ax=row(i).aria_snapshot();(sub/'unique-id-AX.txt').write_text(ax);ck('unique row full accessible identity',fixtureById[i]['name'] in ax and i in ax);d=actual_detail(i,'unique-detail',True);ck('unique detail exact floor/constraint warning','必要離隔ではありません'in d.inner_text() and '上端 1950 mm'in d.inner_text());close_detail(i)
      dup=expected['duplicateNameIds'];ax=row(dup[0]).aria_snapshot();(sub/'duplicate-name-AX.txt').write_text(ax);ck('ambiguous row full accessible identity',fixtureById[dup[0]]['name'] in ax and dup[0] in ax);ck('same name separate visible IDs all page',all(row(i).locator('.tap-audit-id').inner_text()=='ID '+i for i in dup))
      d=actual_detail(dup[0],'duplicate-name-detail');actual_detail(dup[1],'duplicate-other-detail');expect(row(dup[0]).locator('[data-role=tenant-audit-detail]')).to_have_count(0);close_detail(dup[1])
      filter_by('geometric-conflict');measure('empty-conflict',[]);ck('zero conflict filter explicit empty','該当する行なし'in panel.inner_text());filter_by('all')
     else:
      filter_by('geometric-conflict');measure('conflict-only',expected['conflicts'])
      stock=expected['stockId'];d=actual_detail(stock,'stock-conflict-detail',True)
      for term in ['貸主固定物との立体重複','参考高さ上限超過','上端 2100 mm','未確認・要確認']:ck('stock exact '+term,term in d.inner_text())
      tap(d.locator('summary').filter(has_text='貸主固定物参照'));tap(d.locator('summary').filter(has_text='高さ制約参照'))
      ck('0.1mm overlap and shortfall preserved','重複高 0.1 mm'in d.inner_text()and '上限との差 -0.1 mm'in d.inner_text());bounds('stock-expanded');cap('stock-fixed-height',d.locator('[data-role=tenant-audit-conflicts]'))
      i=expected['showcaseId'];d=actual_detail(i,'showcase-crossing-detail');expect(row(stock).locator('[data-role=tenant-audit-detail]')).to_have_count(0)
      for term in ['区画外','共用エリアとの平面重複','賃貸境界外','共用エリア出典未確認','未確認・要確認']:ck('showcase exact '+term,term in d.inner_text())
      tap(d.locator('summary').filter(has_text='境界辺ごとの距離・所有'));tap(d.locator('summary').filter(has_text='共用エリア参照'));ck('unknown ownership visible','所有未確認'in d.inner_text());bounds('showcase-expanded');cap('crossing-unknown',d.locator('[data-role=tenant-audit-unknowns]'));close_detail(i)
      filter_by('review-required');review=[i for i in ordered if i not in expected['conflicts']];measure('review-p1',review[:8]);tap(panel.get_by_role('button',name='次へ',exact=True));measure('review-p2',review[8:]);filter_by('no-geometric-conflict-reference');measure('empty-reference',[]);ck('zero reference filter explicit empty','該当する行なし'in panel.inner_text());filter_by('geometric-conflict')
     i=expected['selectId'];q=select_button(i);expect(q).to_have_attribute('aria-pressed','false')
     if mobile:tap(q)
     else:q.focus();q.press('Enter')
     expect(page.locator('#right-tab-edit')).to_have_attribute('aria-selected','true')
     target=page.locator('[data-editor-entity=fixture][id="floorplan-editor-fixture-'+i+'"]');expect(target).to_have_attribute('aria-pressed','true')
     ck('manual selection exactly one fixture',page.locator('.editor2d-svg [data-editor-entity=fixture][aria-pressed=true]').count()==1);cap('manual-selected')
     open_panel()
     if tag=='apparel':filter_by('geometric-conflict')
     ids=expected['conflicts']if tag=='apparel'else ordered[:8];measure('manual-return',ids,selected=i);expect(select_button(i)).to_have_attribute('aria-pressed','true')
     if tag=='bakery':
      other=next(x for x in expected['duplicateNameIds']if x!=i);expect(select_button(other)).to_have_attribute('aria-pressed','false')
     cap('manual-return',row(i))
     if tag=='apparel':
      # A valid document cannot contain raw duplicate fixture IDs; test actual
      # public admission rejection, not a fabricated duplicate row.
      tab('export');page.locator('input[type=file][accept*="json"]').set_input_files(str(invalid));expect(page.locator('.export-message.error')).to_have_text('読み込みに失敗: 対応していない形式です');ck('invalid duplicate ID cannot reach confirmation',page.get_by_role('dialog',name='JSONでドキュメント全体を置き換えますか？',exact=True).count()==0);cap('duplicate-id-rejected')
     after=normal('after');ck('restored design source exact',canon(after['json'])==derived)
     for ext in prior:ck('raw normal export unchanged '+ext,prior[ext].read_bytes()==after[ext].read_bytes())
     if candidate:
      old=base['runs'][key];assert not old['errors']and all(old['checks'].values())
      ck('same local detail states',r['details']==old['details'])
      ck('same review states',r['states']==old['states'])
      for name,hsh in old['exports'].items():ck('cross exact export '+name,sha(a.baseline/str(w)/tag/name)==hsh and r['exports'].get(name)==hsh)
     ck('no WebGL canvas',page.locator('canvas[aria-label="店舗3Dプレビュー"]').count()==0);ck('no page errors',not r['errors'])
    except Exception as exc:r['errors'].append(str(exc));r['traceback']=traceback.format_exc();cap('HOLD')
    finally:ctx.close();(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
 finally:browser.close();srv.shutdown();srv.server_close()
report['outcome']='PASS'if len(report['runs'])==2*len(a.widths)and all(not r['errors']and all(r['checks'].values())for r in report['runs'].values())else'HOLD'
(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print(report['outcome'],sum(len(r['checks'])for r in report['runs'].values()),{k:r['errors']for k,r in report['runs'].items()if r['errors']});raise SystemExit(0 if report['outcome']=='PASS'else 1)
