"""Public 2D BL039 UDS-211W-10 A0/B/A1 on adopted TRE; caret=initial prevents test-side DOM writes.
No WebGL or normal registry, no placement/quantities/price/support/installation certification.
Root executes one browser per case after slot permission. 1440/390/320.
"""
import argparse,hashlib,json,re,functools,http.server,socketserver,threading,sys,csv,subprocess,math
from datetime import datetime,timezone,timedelta
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
P=argparse.ArgumentParser()
P.add_argument('--stage',type=Path,required=True);P.add_argument('--phase',choices=['A0','B','A1'],required=True)
P.add_argument('--width',type=int,choices=[320,390,1440],required=True);P.add_argument('--case',required=True)
P.add_argument('--out',type=Path,required=True);P.add_argument('--chrome',type=Path,required=True)
P.add_argument('--baseline',type=Path);P.add_argument('--exercise-stale',action='store_true')
a=P.parse_args();assert a.exercise_stale, 'This runner requires stale exercise'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
D=a.stage.resolve();dist=D/'dist';O=a.out.resolve()
pin={'A0':('floorplan-recovered-repo','2b1022adb2990a9bd338fec7e1f4bc43a29667671a6f44860aa87338011321d8',1101,'cc26b8a286706a88269e6b60ff66b23fd50d8a4c6c0403ac933759b113528eed'),
'B':('bl039-ui-notice-v2-tenant-adopted1105','9eb0ed264ff9405affde9a8164c2b10b30b8e4b6de19d0c39aee7fee3c468f23',1105,'75d691c5fdce73c526c2de4dac8f3228c3f1da13c1ed6158e87051ee5f415488')}
pin['A1']=pin['A0'];stageName,build,sourceCount,sourceDigest=pin[a.phase]
def inventory():
 return {str(p.relative_to(D)):sha(p)for p in (D/'src').rglob('*')if p.is_file()}
def inv_digest(i):return hashlib.sha256(json.dumps(i,sort_keys=True,separators=(',',':')).encode()).hexdigest()
source=inventory();assert D.name==stageName and sha(dist/'index.html')==build and len(source)==sourceCount and inv_digest(source)==sourceDigest
chrome=a.chrome.resolve();assert sha(chrome)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
version=subprocess.run([str(chrome),'--version'],capture_output=True,text=True,check=True,timeout=15).stdout.strip()
assert re.search(r'(?<![\d.])158\.0\.8127\.0(?![\d.])',version)
rows={'bakery': ('business-samples-linked', 'f02cc25d04545c9cd7658cc85e218a54cafd0b057c008221e79a7c17e6c3ce15', '28bd9cd3-3935', 8, 8, 4), 'bakery-workline-width-variants': ('bakery-workline-width-variants', '8339055906a3c5d183a9b6918c76276e314613d0b9685c64c87cdf13b46c16c2', '5ae6e35a-4709', 10, 8, 4), 'bakery-tre-nb-width-trial': ('bakery-tre-nb-width-trial', '5946b4bf0d32a7b909760b4e9057f0a3a1619ab920f70aa17bf28fd0b9b7816c', '374b4e90-4992', 9, 8, 4), 'bakery-nkb120-display-trial': ('bakery-nkb120-display-trial', 'a563d11608beab1014868fd20e0e4426bb3851146f29c9ce3f4569289d44ec2b', '08f85599-6026', 11, 8, 4), 'bakery-equipment-line': ('bakery-equipment-line', '975d1f3fc5a4d40fdf2a069175104327ec464bc45a27fb249c7503a102716ad4', 'fc568d88-5606', 13, 8, 4), 'bakery-mixer-line': ('bakery-mixer-line', '14ba2b9a652e126b7b54cb3486fbebb57ee830a2ada9fdde63b7e2000e327871', '742880af-5929', 14, 7, 4), 'bakery-mbk4-stand-trial': ('bakery-mbk4-stand-trial', 'd03c24aa4817901d81628bf4292aa880eff11207a9f4a77ebd03290aaccce26f', '7e559eb5-6608', 15, 7, 4)}
case=a.case;path,srcsha,srcversion,count,gap_count,zone_count=rows[case];srcversion='manifest-v1-fnv32-'+srcversion
src=D/'assets'/'samples'/(path+'.json');assert sha(src)==srcsha
content=json.loads(src.read_text());manifest=next(x for x in content['scenes']if x['id']==case)if 'scenes'in content else content
assert len(manifest['fixtures'])==count and len(manifest['zones'])==zone_count and len(manifest['gaps'])==gap_count
hostid='fixture-'+case+'-prep2';project_id='business-sample-'+case
labels={'json':('JSON','プロジェクト保存・再読込用'),'svg':('SVG図面','A3・標準尺度・mm寸法'),'dxf':('DXF','R12・1単位=1m／取込時にm指定・自動倍率非保証'),'fixtures.csv':('什器表CSV','階ID・階名付き什器一覧'),'zones.csv':('面積表CSV','階ID・階名付きゾーン一覧'),'specifications.csv':('仕様根拠CSV','現在階・登録寸法差／価格出典（参考）')}
if a.phase in ('B','A1'):
 assert a.baseline and a.baseline.is_dir()
 baseline=json.loads((a.baseline/'receipt.json').read_text())
 assert baseline['pass'] and baseline['phase']=='A0' and baseline['buildSHA256']==pin['A0'][1] and baseline['width']==a.width and baseline['case']==case and baseline['exerciseStale']==a.exercise_stale
 assert all(sha(a.baseline/('before.'+k))==baseline['downloads']['before.'+k]['sha256']for k in labels)
else:assert a.baseline is None
assert not O.exists();O.mkdir(parents=True)
fixed=datetime(2026,12,26,7,40,0,tzinfo=timezone.utc)
r={'scope':'Public 2D reference view only; no native GLB/normal placement/support/qty/price or physical approval','phase':a.phase,'width':a.width,'case':case,'sourceVersion':srcversion,'buildSHA256':build,'sourceInventorySHA256':sourceDigest,'sourceFixtureCount':count,'sourceManifestSHA256':srcsha,'runnerSHA256':sha(Path(__file__)),'browserSHA256':sha(chrome),'browserVersion':version,'exerciseStale':a.exercise_stale,'checks':{},'screens':{},'downloads':{},'errors':[],'layout':{}}
def check(k,v):
 assert k not in r['checks'],k
 r['checks'][k]=bool(v);assert v,k
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(dist)))
threading.Thread(target=srv.serve_forever,daemon=True).start();origin=f'http://127.0.0.1:{srv.server_address[1]}'
B=None
try:
 with sync_playwright()as pw:
  B=pw.chromium.launch(executable_path=str(chrome),headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage'])
  try:
   ctx=B.new_context(viewport={'width':a.width,'height':900 if a.width==1440 else 844 if a.width==390 else 680},device_scale_factor=1,accept_downloads=True,has_touch=a.width!=1440)
   ctx.route('**/*',lambda z:z.continue_()if z.request.url.startswith(origin+'/')or z.request.url.startswith(('blob:','data:'))else z.abort())
   page=ctx.new_page();page.set_default_timeout(18000);page.on('pageerror',lambda e:r['errors'].append(str(e)))
   assert hasattr(page.clock,'set_fixed_time');page.clock.set_fixed_time(fixed)
   def clock_at(n):
    when=fixed+timedelta(seconds=n);page.clock.set_fixed_time(when)
    check('clock-'+str(n),page.evaluate('()=>new Date().toISOString()')==when.isoformat(timespec='milliseconds').replace('+00:00','Z'))
   def btn(n,scope=None):return (scope if scope is not None else page).get_by_role('button',name=n,exact=True)
   def close_drawer():
    scrim=page.locator('.panel-scrim')
    if scrim.count()and scrim.is_visible():
     drawer=page.locator('.right-panel[role="dialog"]')
     if drawer.count()and drawer.is_visible():btn('編集パネルを閉じる',drawer).click()
     else:page.keyboard.press('Escape')
     scrim.wait_for(state='hidden');page.wait_for_function("()=>!document.querySelector('.app-header')?.inert")
   def right():
    panel=page.locator('.right-panel')
    if panel.count()and panel.is_visible():return panel
    if a.width!=1440:close_drawer()
    btn('編集パネルを開く').click();expect(panel).to_be_visible();return panel
   def tab(n):
    panel=right();panel.get_by_role('tab',name=n,exact=True).click();return panel
   def dl(ext,prefix):
    panel=tab('出力');title,note=labels[ext]
    loc=panel.locator('[data-role="standard-plan-exports"]').get_by_role('button',name=re.compile('^'+re.escape(title)+r'\s*'+re.escape(note)+'$'))
    expect(loc).to_have_count(1)
    with page.expect_download(timeout=60000)as v:loc.click()
    f=O/f'{prefix}.{ext}';v.value.save_as(str(f));r['downloads'][f.name]={'sha256':sha(f),'bytes':f.stat().st_size};return f
   def normal(prefix):return {k:dl(k,prefix)for k in labels}
   def capture(key,loc=None):
    if loc is not None:
     expect(loc).to_be_visible();loc.evaluate("e=>e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})")
    snapshot=lambda:page.evaluate("""()=>({vp:[innerWidth,innerHeight,devicePixelRatio],page:[scrollX,scrollY],modal:!!document.querySelector('dialog.dimension-reference-app-dialog[open]'),focus:document.activeElement?.outerHTML?.slice(0,2048),dialogScroll:document.querySelector('dialog.dimension-reference-app-dialog')?.scrollTop??null})""")
    before=snapshot();f=O/(key+'.png');page.screenshot(path=str(f),full_page=False,caret='initial');after=snapshot()
    check('capture-'+key,before==after and before['vp'][0]==a.width);r['screens'][f.name]=sha(f)
   def layout(dialog,key,trial=None):
    m=dialog.evaluate("e=>{const w=e.querySelector('.drw-workspace');return {dialog:e.clientWidth,scroll:e.scrollWidth,w:w.clientWidth,ws:w.scrollWidth};}")
    r['layout'][key]=m;check('overflow-'+key,m['scroll']<=m['dialog']+1 and m['ws']<=m['w']+1)
    if trial is not None:
     local=trial.evaluate("e=>({w:e.clientWidth,sw:e.scrollWidth})");check('trial-overflow-'+key,local['sw']<=local['w']+1)
   def normal_ui():
    return page.evaluate("""()=>{const svg=document.querySelector('.editor2d-svg'),p=document.querySelector('.right-panel'),h=document.querySelector('.app-header'),sel=svg?.querySelector('[data-role="selected-fixture-dimension-label"]');return {sameSvg:window.__udsDOM?.editor===svg,samePanel:window.__udsDOM?.panel===p,view:document.querySelector('.workspace')?.className,svgWidth:svg?.getAttribute('width'),svgHeight:svg?.getAttribute('height'),viewBox:svg?.getAttribute('viewBox'),svgCTM:svg?.getScreenCTM()?['a','b','c','d','e','f'].map(k=>svg.getScreenCTM()[k]):null,transforms:[...svg?.querySelectorAll('g[transform]')??[]].slice(0,3).map(e=>e.getAttribute('transform')),selected:sel?.getAttribute('data-fixture-id')??svg?.getAttribute('aria-activedescendant'),history:[...h.querySelectorAll('button[aria-label="元に戻す"],button[aria-label="やり直す"]')].map(e=>e.disabled),drawer:!!p?.matches('[role=dialog]'),headerInert:h?.inert,canvasCount:document.querySelectorAll('canvas[aria-label="店舗3Dプレビュー"]').length};}""")
   def open_dialog():
    panel=tab('出力');entry=btn('寸法参考候補（別作業）',panel);expect(entry).to_be_enabled();entry.click()
    dialog=page.locator('dialog.dimension-reference-app-dialog[open]');expect(dialog).to_be_visible()
    expect(btn('参照試験JSONを保存',dialog)).to_be_enabled()
    expect(dialog.locator('[data-reference-result]')).to_have_count(0)
    return dialog
   old_notice='候補は未登録・視覚HOLD。図上閉静止参考のみ（実占有・施工・機能・支持・AAA品質は未確認）。通常の見積・図面・要求充足とは別です。'
   uds_notice='未採用候補のみ未登録・視覚HOLD。既登録秤は参考位置のみ。図上閉静止参考のみ（実占有・施工・機能・支持・AAA品質は未確認）。通常の見積・図面・要求充足とは別です。'
   def notice(dialog,key,verified=True):
    loc=dialog.locator('.drw-notice');expect(loc).to_have_count(1)
    expected=uds_notice if a.phase=='B' and verified else old_notice
    actual=loc.inner_text();r.setdefault('notices',{})[key]=actual
    check('notice-exact-'+key,actual==expected)
   def close_dialog(dialog):
    dialog.locator('#dimension-reference-dialog-title').focus();page.keyboard.press('Escape');expect(dialog).to_have_count(0)
    expect(btn('寸法参考候補（別作業）',page.locator('.right-panel'))).to_be_focused()
   def save_sidecar(dialog,name):
    with page.expect_download(timeout=20000)as dlv:btn('参照試験JSONを保存',dialog).click()
    f=O/name;dlv.value.save_as(str(f));r['downloads'][name]={'sha256':sha(f),'bytes':f.stat().st_size};return f
   def task_metrics(trial):
    return trial.evaluate("""e=>{const b=x=>{const r=x.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,b:r.bottom}};const p=e.querySelector(':scope > summary'),c=[...e.querySelectorAll('button')].find(x=>x.textContent.trim()==='画面内の参考位置を確定'),d=e.querySelector('.swd-ref-diagram svg'),ed=e.querySelector('.swd-ref-editor'),pr=e.querySelector('.swd-ref-preview');const pt=b(p),ct=b(c),dt=b(d),et=ed?b(ed):null,rt=pr?b(pr):null;return {expandedHeight:b(e).h,confirmDistance:ct.b-pt.y,diagramHeight:dt.h,editor:et,preview:rt,viewportHeight:innerHeight,infoFont:parseFloat(getComputedStyle(e.querySelector('.swd-ref-numbers dt')).fontSize),warningFont:parseFloat(getComputedStyle(e.querySelector('.swd-ref-warning')).fontSize)}}""")
   def old_snapshot(dialog,step):
    node=dialog.locator('.drw-controls')
    expect(node.locator('fieldset')).to_be_enabled()
    html=node.evaluate('e=>e.outerHTML')
    values=node.evaluate("""e=>[...e.querySelectorAll('input,select,button,textarea,fieldset')].map(x=>({tag:x.tagName,type:x.getAttribute('type'),value:x.value??null,selectedIndex:x.selectedIndex??null,checked:x.checked??null,disabled:x.disabled??null,ariaLabel:x.getAttribute('aria-label')}))""")
    ax=node.aria_snapshot()
    (O/f'old-controls-{step}.html').write_text(html);(O/f'old-controls-{step}.json').write_text(json.dumps({'live':values,'ax':ax},ensure_ascii=False,indent=2))
    return (html,values,ax)
   def assert_poly(trial,expected,key):
    values=trial.locator('[data-uds-model-outline]').get_attribute('points')
    actual=[list(map(float,s.split(',')))for s in values.split(' ')]
    r.setdefault('polygons',{})[key]=actual
    check('polygon-'+key,len(actual)==4 and all(abs(v-w)<1e-6 for t,u in zip(actual,expected)for v,w in zip(t,u)))
   try:
    page.goto(origin+'/',wait_until='domcontentloaded');clock_at(0)
    panel=tab('出力');menu=panel.get_by_role('combobox',name='業態別設計サンプル')
    ids=menu.locator('option').evaluate_all('es=>es.map(e=>e.value)')
    check('ordinary-menu-no-added-sample',len(ids)==27 and case in ids and not any('uds' in v.lower()for v in ids))
    menu.select_option(case);btn('選択中の業態サンプルを読み込む',panel).click();btn('読み込んで置き換える').click()
    close_drawer();page.locator('button[data-group-value="plan"]').click();btn('図面全体を表示').click()
    host=page.locator('#floorplan-editor-fixture-'+hostid);host.focus();host.press('Enter')
    panel=tab('指標');budget=panel.locator('[data-role="manufacturer-reference-budget"]');expect(budget).to_be_visible();price0=budget.inner_text();r['priceBeforeSHA256']=hashlib.sha256(price0.encode()).hexdigest()
    before=normal('before');doc=json.loads(before['json'].read_text());pr=doc['project']['planningReference']
    check('source-exact',doc['project']['id']==project_id and pr['origin']['sampleId']==case and pr['origin']['sourceVersion']==srcversion and len(doc['fixtures'])==count and len(doc['zones'])==zone_count and len(pr['gaps'])==gap_count)
    gap=next(x for x in pr['gaps']if x['key']=='scale');check('scale-stays-unplaced-no-rect',gap['state']=='unplaced-reference' and gap['label']=='秤（載置条件未確認）' and gap['priority']=='P1' and gap['backlogIds']==['BL-039'] and 'rectMm'not in gap and 'candidateReference'not in gap)
    h=next(x for x in doc['fixtures']if x['id']==hostid)
    check('host-identity',h['assetPresetId']=='tanico-tre-wt180nb' and h['model']=='TRE-WT-180NB' and h['manufacturer']=='タニコー' and h['kind']=='counter' and h['shapeKey']=='worktable-open' and h['phase']=='new' and not any(k in h for k in ['adjustment','supportFixtureId','hostWallId','hostWallSide','wallMountBaseElevation']) and h['placementMode']=='floor' and [h['x'],h['y'],h['width'],h['depth'],h['height'],h['rotation']]==[5.9,6.5,1.8,.6,.85,0])
    check('no-uds-normal-fixture',not any(f.get('assetPresetId')=='yamato-uds211w10-min168'or f.get('model')=='UDS-211W-10'for f in doc['fixtures']))
    spec=list(csv.DictReader(before['specifications.csv'].read_text(encoding='utf-8-sig').splitlines()))
    check('normal-bom-original-count',len(spec)==count and {row['什器ID']for row in spec}=={f['id']for f in doc['fixtures']}and not any(row['資料型番']=='UDS-211W-10'for row in spec))
    control=normal('control');check('normal-control-six-byte-exact',all(before[k].read_bytes()==control[k].read_bytes()for k in before))
    if a.phase in ('B','A1'):check('a0-six-raw-byte-exact',all(before[k].read_bytes()==(a.baseline/('before.'+k)).read_bytes()for k in before));check('a0-price-exact',r['priceBeforeSHA256']==baseline['priceBeforeSHA256'])
    page.evaluate("()=>{window.__udsDOM={editor:document.querySelector('.editor2d-svg'),panel:document.querySelector('.right-panel')};}")
    n0=normal_ui();check('normal-no-webgl',n0['canvasCount']==0)
    dialog=open_dialog();notice(dialog,'initial');layout(dialog,'initial');check('normal-ui-open-exact',normal_ui()==n0)
    trial=dialog.locator('[data-role="uds-tabletop-reference"]')
    old=old_snapshot(dialog,'initial');r['oldControlsSHA256']=hashlib.sha256(old[0].encode()).hexdigest()
    if a.phase in ('B','A1'):check('old-controls-cross-exact',r['oldControlsSHA256']==baseline['oldControlsSHA256'] and (O/'old-controls-initial.json').read_bytes()==(a.baseline/'old-controls-initial.json').read_bytes())
    opts=dialog.locator('.drw-controls fieldset > label').filter(has_text=re.compile(r'^候補（未採用）')).locator(':scope > select')
    check('ordinary-candidate-select-unchanged',opts.locator('option').evaluate_all('es=>es.map(e=>e.value)')==['','bw186n','to500-sa1208','hr120b3','mrs180fwtr2'] and opts.input_value()=='')
    side0=save_sidecar(dialog,'sidecar-before.json');sd=json.loads(side0.read_text());expect(btn('参照試験JSONを保存',dialog)).to_be_enabled()
    check('old-controls-after-sidecar-before-exact',old_snapshot(dialog,'sidecar-before')==old)
    check('sidecar-empty-original-base',sd['entries']==[] and sd['base']['rawSha256']==sha(before['json']) and sd['scope']=='dimension-reference-only')
    if a.phase=='B':
     expect(trial).to_have_count(1);summary=trial.locator(':scope > summary')
     check('collapsed-44',trial.get_attribute('open') is None and summary.bounding_box()['height']>=44)
     capture('trial-collapsed',summary)
     if a.width==1440:summary.focus();summary.press('Enter')
     else:summary.tap()
     expect(trial.locator('.swd-ref-content')).to_be_visible();layout(dialog,'expanded',trial)
     sel=trial.get_by_role('combobox',name='UDS-211W-10 参考作業台',exact=True)
     u=trial.get_by_role('textbox',name='UDS-211W-10 局所中心U mm',exact=True);v=trial.get_by_role('textbox',name='UDS-211W-10 局所中心V mm',exact=True);angle=trial.get_by_role('textbox',name='UDS-211W-10 回転 度',exact=True)
     ack=trial.get_by_role('checkbox',name='参考位置のみを確認（実支持・施工未承認）',exact=True)
     confirm=btn('画面内の参考位置を確定',trial);reset=btn('参考をリセット',trial);center=btn('中央例を入力',trial)
     check('blank-nothing-selected',sel.input_value()=='' and all(x.input_value()==''for x in [u,v,angle])and not ack.is_checked()and confirm.is_disabled()and center.is_disabled()and trial.locator('[data-uds-model-outline]').count()==0)
     check('host-choice-exact',sel.locator('option').evaluate_all('es=>es.map(e=>e.value)')==['',hostid])
     check('always-warning',all(x in trial.inner_text()for x in ['248×270×168 mm','168～175 mm','支持・荷重・計量・衛生・施工未認証。元の秤要求は未配置。','画面内だけの参考']))
     for n,loc in [('select',sel),('u',u),('v',v),('angle',angle),('center',center),('confirm',confirm),('reset',reset)]:
      bb=loc.bounding_box();check('touch-'+n,bb['height']>=44 and bb['width']>=44)
     acklabel=trial.locator('.swd-ref-ack');check('touch-ack-label',acklabel.bounding_box()['height']>=44)
     sel.select_option(hostid);check('requires-explicit-pose',all(x.input_value()==''for x in [u,v,angle])and confirm.is_disabled())
     center.click();expect(trial.locator('[data-uds-status="no-positive-overlap-in-authored-envelope"]')).to_be_visible()
     check('example-user-click-exact',[x.input_value()for x in [u,v,angle]]==['900','300','0']and confirm.is_disabled())
     assert_poly(trial,[[776,165],[1024,165],[1024,435],[776,435]],'center')
     check('center-margins-fl-exact',all(x in trial.inner_text()for x in ['776 / 776 mm','165 / 165 mm','850 / 1,018 mm','1,025 mm','0 / 0 / 0 件','作業・保守離隔ではありません']))
     capture('trial-placement-preview',trial.locator('.swd-ref-diagram'));capture('trial-diagnostics',trial.locator('.swd-ref-result'))
     metrics=task_metrics(trial);r['taskMetrics']=metrics;check('reference-minfont',metrics['infoFont']>=12 and metrics['warningFont']>=12)
     check('source-height-distinct',trial.locator('[data-uds-source-upper-fl]').inner_text()=='1,025 mm')
     if a.width==1440:check('desktop-task-grid-two-columns',metrics['editor'] is not None and metrics['preview'] is not None and abs(metrics['editor']['y']-metrics['preview']['y'])<1 and metrics['editor']['x']+metrics['editor']['w']<=metrics['preview']['x'])
     else:check('mobile-task-stack',metrics['editor'] is not None and metrics['preview'] is not None and metrics['editor']['b']<=metrics['preview']['y'])
     ack.check();expect(confirm).to_be_enabled();confirm.click();expect(trial.locator('[data-uds-preview-confirmed="true"]')).to_be_visible();expect(confirm).to_be_disabled();capture('confirmed-reference',trial.locator('[data-uds-preview-confirmed]'))
     u.fill('123.9');v.fill('135');expect(trial.locator('[data-uds-status="outside-deck"]')).to_be_visible();check('negative-boundary-not-recordable',not ack.is_checked() and ack.is_disabled()and confirm.is_disabled()and '-0.1'in trial.locator('.swd-ref-result').inner_text()and trial.locator('[data-uds-preview-confirmed]').count()==0)
     capture('outside-hold',trial.locator('.swd-ref-result'))
     u.fill('124');expect(trial.locator('[data-uds-status="no-positive-overlap-in-authored-envelope"]')).to_be_visible();check('exact-touch-zero-not-clamped',all(x in trial.inner_text()for x in ['0 / 1,552 mm','0 / 330 mm']) and not ack.is_checked() and confirm.is_disabled())
     center.click();angle.fill('90');assert_poly(trial,[[1035,176],[1035,424],[765,424],[765,176]],'rot90')
     check('rot90-margins',all(x in trial.locator('.swd-ref-result').inner_text()for x in ['765 / 765 mm','176 / 176 mm']))
     angle.fill('37.1');rad=37.1*math.pi/180;rot=lambda x,y:[900+x*math.cos(rad)-y*math.sin(rad),300+x*math.sin(rad)+y*math.cos(rad)]
     assert_poly(trial,[rot(x,y)for x,y in [(-124,-135),(124,-135),(124,135),(-124,135)]],'oblique')
     angle.fill('30.01');expect(trial.locator('[data-uds-status="invalid-pose"]')).to_be_visible();check('fraction-not-rounded',confirm.is_disabled()and trial.locator('[data-uds-model-outline]').count()==0)
     center.click();ack.check();confirm.click();sel.select_option('');check('host-change-resets',not ack.is_checked()and confirm.is_disabled()and all(x.input_value()==''for x in [u,v,angle])and trial.locator('[data-uds-preview-confirmed]').count()==0)
     sel.select_option(hostid);center.click();ack.check();confirm.click()
     details=trial.locator('.swd-ref-source');summary2=details.locator(':scope > summary');check('source-initial-closed-44',details.get_attribute('open')is None and summary2.bounding_box()['height']>=44)
     summary2.focus();summary2.press('Enter');expect(details.locator('a').first).to_be_visible()
     check('source-exact-values',all(s in details.inner_text()for s in ['230×230 mm','10 g / 約3.9 kg','調整高さの差7 mm・可動未実装','未確認']))
     check('source-links-exact',details.locator('a').evaluate_all('es=>es.map(e=>e.getAttribute("href"))')==['https://www.yamato-scale.co.jp/products/50064/','https://www.tanico.co.jp/catalog/PDF/sougou/88.pdf'])
     layout(dialog,'source-open',trial);capture('source-detail',summary2)
     summary2.press('Space');check('source-native-space-close',details.get_attribute('open')is None)
     reset.click();check('reset-blank',sel.input_value()=='' and all(x.input_value()==''for x in [u,v,angle])and not ack.is_checked()and trial.locator('[data-uds-model-outline]').count()==0)
     sel.select_option(hostid);center.click();ack.check();confirm.click()
     summary.focus();summary.press('Space');page.wait_for_function("()=>!document.querySelector('[data-role=uds-tabletop-reference]')?.open")
     expect(trial.get_by_role('combobox',name='UDS-211W-10 参考作業台',exact=True)).to_have_count(0)
     summary.press('Enter');expect(sel).to_be_visible()
     expect(sel).to_have_value('');check('close-native-disclosure-clears-reference',all(x.input_value()=='' for x in [u,v,angle]) and not ack.is_checked() and confirm.is_disabled() and trial.locator('[data-uds-preview-confirmed]').count()==0)
     sel.select_option(hostid);center.click();ack.check();confirm.click();expect(trial.locator('[data-uds-preview-confirmed]')).to_be_visible()
     check('old-ordinary-controls-exact',old_snapshot(dialog,'after-trial')==old);check('main-ui-reference-exact',normal_ui()==n0)
    else:
     check('baseline-no-uds-reference',trial.count()==0);capture('baseline-workspace',dialog.locator('.drw-head'))
    side1=save_sidecar(dialog,'sidecar-after.json');check('ordinary-reference-sidecar-raw-exact',side0.read_bytes()==side1.read_bytes());expect(btn('参照試験JSONを保存',dialog)).to_be_enabled();check('old-controls-after-sidecar-after-exact',old_snapshot(dialog,'sidecar-after')==old)
    close_dialog(dialog);check('normal-ui-after-close-exact',normal_ui()==n0)
    dialog=open_dialog();notice(dialog,'reopened')
    if a.phase=='B':
     expect(trial).to_have_count(1);check('reopen-collapsed-blank',trial.get_attribute('open')is None and trial.locator('[data-uds-model-outline]').count()==0 and trial.locator('[data-uds-preview-confirmed]').count()==0)
     reopenSummary=trial.locator(':scope > summary');expect(trial.get_by_role('combobox',name='UDS-211W-10 参考作業台',exact=True)).to_have_count(0)
     if a.width==1440:reopenSummary.focus();reopenSummary.press('Enter')
     else:reopenSummary.tap()
     reopenSelect=trial.get_by_role('combobox',name='UDS-211W-10 参考作業台',exact=True);expect(reopenSelect).to_be_visible()
     check('reopen-explicitly-opened-blank',reopenSelect.input_value()=='' and all(trial.get_by_role('textbox',name=n,exact=True).input_value()==''for n in ['UDS-211W-10 局所中心U mm','UDS-211W-10 局所中心V mm','UDS-211W-10 回転 度']) and not trial.get_by_role('checkbox',name='参考位置のみを確認（実支持・施工未承認）',exact=True).is_checked() and btn('画面内の参考位置を確定',trial).is_disabled() and trial.locator('[data-uds-model-outline]').count()==0)
     if a.width==1440:reopenSummary.press('Space')
     else:reopenSummary.tap()
     check('reopen-summary-returns-collapsed',trial.get_attribute('open')is None)
    else:check('baseline-reopen-no-uds',trial.count()==0)
    close_dialog(dialog)
    after=normal('after')
    for k in labels:check('raw-before-after-'+k,before[k].read_bytes()==after[k].read_bytes())
    panel=tab('指標');check('normal-estimate-text-exact',panel.locator('[data-role="manufacturer-reference-budget"]').inner_text()==price0);tab('出力')
    if a.exercise_stale:
     close_drawer();clock_at(1);svg=page.locator('.editor2d-svg');svg.focus();page.keyboard.press('ArrowRight')
     changed=dl('json','normal-edited');chg=json.loads(changed.read_text());n=next(f for f in chg['fixtures']if f['id']==hostid)
     check('normal-nudge-real',n['x']!=h['x'] and {k:v for k,v in n.items()if k!='x'}=={k:v for k,v in h.items()if k!='x'})
     dialog=open_dialog();notice(dialog,'edited',False);check('edited-source-omits-reference',trial.count()==0);close_dialog(dialog)
     close_drawer();clock_at(2);svg.focus();page.keyboard.press('Control+z');restored=dl('json','normal-restored');rest=json.loads(restored.read_text())
     check('normal-undo-payload-exact',{k:v for k,v in rest.items()if k!='updatedAt'}=={k:v for k,v in doc.items()if k!='updatedAt'})
     dialog=open_dialog();notice(dialog,'restored')
     if a.phase=='B':expect(trial).to_have_count(1);check('undo-opens-fresh-blank',trial.get_attribute('open')is None and trial.locator('[data-uds-model-outline]').count()==0)
     else:check('baseline-restored-no-uds',trial.count()==0)
     close_dialog(dialog)
    if case=='bakery':
     panel=tab('出力');menu=panel.get_by_role('combobox',name='業態別設計サンプル')
     menu.select_option('ramen-quick');btn('選択中の業態サンプルを読み込む',panel).click();btn('読み込んで置き換える').click()
     close_drawer();page.locator('button[data-group-value="plan"]').click()
     wrong=dl('json','wrong-source-control');wrong_doc=json.loads(wrong.read_text())
     check('wrong-source-real-ramen',wrong_doc['project']['id']=='business-sample-ramen-quick' and wrong_doc['project']['planningReference']['origin']['sampleId']=='ramen-quick')
     dialog=open_dialog();notice(dialog,'other-source',False)
     check('wrong-source-no-uds-swd-retained',trial.count()==0 and dialog.locator('[data-role="swd-tabletop-reference"]').count()==1)
     close_dialog(dialog)
   except Exception:
    try:page.screenshot(path=str(O/'HOLD-observed.png'),full_page=False,caret='initial')
    except Exception:pass
    raise
   finally:ctx.close()
  finally:B.close();B=None
except Exception as e:r['errors'].append(str(e))
finally:srv.shutdown();srv.server_close()
r['sourceFilesUnchanged']=inventory()==source;r['browserClosed']=True
r['scopeLimitations']='Current 2b1022→9eb0 notice correction; prior 149 PASS and notice contradiction preserved remotely. Wrong-source explicit ramen control occurs after original output/Undo gates (bakery representative only). Unknown actual obstruction cannot be inserted into an exact original without invalidating source; changed-source HOLD tested publicly, unknown/upper-only independent pure and SSR only. Ordinary six only; no A3/performance claims.'
r['pass']=not r['errors'] and r['sourceFilesUnchanged']and bool(r['checks'])and all(r['checks'].values())
(O/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n')
print('PASS'if r['pass']else'HOLD',len(r['checks']));sys.exit(0 if r['pass']else 1)
