"""Public 2D SWD15A v2 A0/B/A1 on adopted wall, optional L old layout measurement; caret=initial prevents test-side DOM writes.
No WebGL or normal registry, no placement/quantities/price/support/installation certification.
Root executes one browser per case after slot permission. 1440/390/320.
"""
import argparse,hashlib,json,re,functools,http.server,socketserver,threading,sys,csv,subprocess,math
from datetime import datetime,timezone,timedelta
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
P=argparse.ArgumentParser()
P.add_argument('--stage',type=Path,required=True);P.add_argument('--phase',choices=['A0','B','A1','L'],required=True)
P.add_argument('--width',type=int,choices=[320,390,1440],required=True);P.add_argument('--case',required=True)
P.add_argument('--out',type=Path,required=True);P.add_argument('--chrome',type=Path,required=True)
P.add_argument('--baseline',type=Path);P.add_argument('--layout-baseline',type=Path);P.add_argument('--exercise-stale',action='store_true')
a=P.parse_args()
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
D=a.stage.resolve();dist=D/'dist';O=a.out.resolve()
pin={'A0':('nkb120-placement-ui-current1033','4fe8c41ec9823e8f642831c4db4883765b447900e599637f2245a1a407d67c49',1033,'f9d82273f0276c42af84f79006ec9a41b6cdcff727a167bde324588ba324f882'),
'B':('swd15a-ui-current1038-v2','70ac6ab8af6367a4fc18d7942334fcf9df1be299e09c559e93402af318fc7aeb',1038,'dc75a343f60bf35b057ef909237fae0cd3a535f91ab6a76e0774866b331f1575'),
'L':('swd15a-ui-current1026','14053a3da4a0c04c5379c07c079a5b21148f767f73403bee21fa0061330e88c3',1025,'39830f45a6d8d6e1f18c61e295235ccb587eb605d9b574b7992f53381bddeec5')}
pin['A1']=pin['A0'];stageName,build,sourceCount,sourceDigest=pin[a.phase]
def inventory():
 return {str(p.relative_to(D)):sha(p)for p in (D/'src').rglob('*')if p.is_file()}
def inv_digest(i):return hashlib.sha256(json.dumps(i,sort_keys=True,separators=(',',':')).encode()).hexdigest()
source=inventory();assert D.name==stageName and sha(dist/'index.html')==build and len(source)==sourceCount and inv_digest(source)==sourceDigest
chrome=a.chrome.resolve();assert sha(chrome)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
version=subprocess.run([str(chrome),'--version'],capture_output=True,text=True,check=True,timeout=15).stdout.strip()
assert re.search(r'(?<![\d.])158\.0\.8127\.0(?![\d.])',version)
rows={
'ramen-quick':('business-samples-linked','f02cc25d04545c9cd7658cc85e218a54cafd0b057c008221e79a7c17e6c3ce15','e07a92d1-6258',21),
'ramen-bs096-width-trial':('ramen-bs096-width-trial','5e709f996033a1399940d5b1e963b6f42584ba9d86cdf5202cb6157ad4fe0c44','13877d85-7893',23),
'ramen-fryer-extension':('ramen-fryer-extension','e9d07b2aa0a6d23de359ab67a8bca2e8844828ccf8e41b0742f7335020c74','67a38de0-6947',22),
'ramen-hr120bt-cold-access-trial':('ramen-hr120bt-cold-access-trial','50babc7971c3399dac3c78ce9c612c45aea0a0bdb519187e8614d96c832ab552','c1fb556d-7864',22),
'ramen-mihl10-reference-trial':('ramen-mihl10-reference-trial','d46538b9dbc1096f0a43d951ffb99d2293d84004e6ca63ceb7f3354eed5b0207','f38ee6fe-9520',24),
'ramen-mrycl06-fixed-trial':('ramen-mrycl06-fixed-trial','d4839228140dd3e3535e35037ba7ad128728ca826e8cdcf0edd85e5daf569562','9cbbdac5-8532',23),
'ramen-vtb20-estimated-ticket-trial':('ramen-vtb20-estimated-ticket-trial','be7a66b74c9c3d643e42af173a5da4ee0c03b6975187f084b800985f9c95adbb','d92f4d38-10800',25)}
case=a.case;path,srcsha,srcversion,count=rows[case];srcversion='manifest-v1-fnv32-'+srcversion
src=D/'assets'/'samples'/(path+'.json');assert sha(src)==srcsha
content=json.loads(src.read_text());manifest=next(x for x in content['scenes']if x['id']==case)if 'scenes'in content else content
assert len(manifest['fixtures'])==count and len(manifest['zones'])==5 and len(manifest['gaps'])==5
hostid='fixture-'+case+'-prep';project_id='business-sample-'+case
labels={'json':('JSON','プロジェクト保存・再読込用'),'svg':('SVG図面','A3・標準尺度・mm寸法'),'dxf':('DXF','R12・1単位=1m／取込時にm指定・自動倍率非保証'),'fixtures.csv':('什器表CSV','階ID・階名付き什器一覧'),'zones.csv':('面積表CSV','階ID・階名付きゾーン一覧'),'specifications.csv':('仕様根拠CSV','現在階・登録寸法差／価格出典（参考）')}
if a.phase in ('B','A1'):
 assert a.baseline and a.baseline.is_dir()
 baseline=json.loads((a.baseline/'receipt.json').read_text())
 assert baseline['pass'] and baseline['phase']=='A0' and baseline['buildSHA256']==pin['A0'][1] and baseline['width']==a.width and baseline['case']==case and baseline['exerciseStale']==a.exercise_stale
 assert all(sha(a.baseline/('before.'+k))==baseline['downloads']['before.'+k]['sha256']for k in labels)
else:assert a.baseline is None
if a.phase=='B':
 assert a.layout_baseline and a.layout_baseline.is_dir()
 lb=json.loads((a.layout_baseline/'receipt.json').read_text());assert lb['pass'] and lb['phase']=='L' and lb['buildSHA256']==pin['L'][1] and lb['width']==a.width and lb['case']==case and 'taskMetrics' in lb
else:assert a.layout_baseline is None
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
    return page.evaluate("""()=>{const svg=document.querySelector('.editor2d-svg'),p=document.querySelector('.right-panel'),h=document.querySelector('.app-header'),sel=svg?.querySelector('[data-role="selected-fixture-dimension-label"]');return {sameSvg:window.__swdDOM?.editor===svg,samePanel:window.__swdDOM?.panel===p,view:document.querySelector('.workspace')?.className,svgWidth:svg?.getAttribute('width'),svgHeight:svg?.getAttribute('height'),viewBox:svg?.getAttribute('viewBox'),transforms:[...svg?.querySelectorAll('g[transform]')??[]].slice(0,3).map(e=>e.getAttribute('transform')),selected:sel?.getAttribute('data-fixture-id')??svg?.getAttribute('aria-activedescendant'),history:[...h.querySelectorAll('button[aria-label="元に戻す"],button[aria-label="やり直す"]')].map(e=>e.disabled),drawer:!!p?.matches('[role=dialog]'),headerInert:h?.inert,canvasCount:document.querySelectorAll('canvas[aria-label="店舗3Dプレビュー"]').length};}""")
   def open_dialog():
    panel=tab('出力');entry=btn('寸法参考候補（別作業）',panel);expect(entry).to_be_enabled();entry.click()
    dialog=page.locator('dialog.dimension-reference-app-dialog[open]');expect(dialog).to_be_visible()
    expect(btn('参照試験JSONを保存',dialog)).to_be_enabled()
    expect(dialog.locator('[data-reference-result]')).to_have_count(0)
    return dialog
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
    values=trial.locator('[data-swd-model-outline]').get_attribute('points')
    actual=[list(map(float,s.split(',')))for s in values.split(' ')]
    r.setdefault('polygons',{})[key]=actual
    check('polygon-'+key,len(actual)==4 and all(abs(v-w)<1e-6 for t,u in zip(actual,expected)for v,w in zip(t,u)))
   try:
    page.goto(origin+'/',wait_until='domcontentloaded');clock_at(0)
    panel=tab('出力');menu=panel.get_by_role('combobox',name='業態別設計サンプル')
    ids=menu.locator('option').evaluate_all('es=>es.map(e=>e.value)')
    check('ordinary-menu-no-added-sample',len(ids)==27 and case in ids and not any('swd' in v.lower()for v in ids))
    menu.select_option(case);btn('選択中の業態サンプルを読み込む',panel).click();btn('読み込んで置き換える').click()
    close_drawer();page.locator('button[data-group-value="plan"]').click();btn('図面全体を表示').click()
    host=page.locator('#floorplan-editor-fixture-'+hostid);host.focus();host.press('Enter')
    panel=tab('指標');budget=panel.locator('[data-role="manufacturer-reference-budget"]');expect(budget).to_be_visible();price0=budget.inner_text();r['priceBeforeSHA256']=hashlib.sha256(price0.encode()).hexdigest()
    before=normal('before');doc=json.loads(before['json'].read_text());pr=doc['project']['planningReference']
    check('source-exact',doc['project']['id']==project_id and pr['origin']['sampleId']==case and pr['origin']['sourceVersion']==srcversion and len(doc['fixtures'])==count and len(doc['zones'])==5 and len(pr['gaps'])==5)
    gap=next(x for x in pr['gaps']if x['key']=='soup');check('soup-stays-unplaced-no-rect',gap['state']=='unplaced-reference' and gap['backlogIds']==['BL-036'] and 'rectMm'not in gap and 'candidateReference'not in gap)
    h=next(x for x in doc['fixtures']if x['id']==hostid)
    check('host-identity',h['assetPresetId']=='tanico-tre-wt180nb' and h['model']=='TRE-WT-180NB' and h['placementMode']=='floor' and [h['x'],h['y'],h['width'],h['depth'],h['height'],h['rotation']]==[2.55,.25,1.8,.6,.85,0])
    check('no-swd-normal-fixture',not any('swd' in str(f.get('assetPresetId','')).lower()or f.get('model')=='SWD15A'for f in doc['fixtures']))
    spec=list(csv.DictReader(before['specifications.csv'].read_text(encoding='utf-8-sig').splitlines()))
    check('normal-bom-original-count',len(spec)==count and {row['什器ID']for row in spec}=={f['id']for f in doc['fixtures']}and not any(row['資料型番']=='SWD15A'for row in spec))
    control=normal('control');check('normal-control-six-byte-exact',all(before[k].read_bytes()==control[k].read_bytes()for k in before))
    if a.phase in ('B','A1'):check('a0-six-raw-byte-exact',all(before[k].read_bytes()==(a.baseline/('before.'+k)).read_bytes()for k in before));check('a0-price-exact',r['priceBeforeSHA256']==baseline['priceBeforeSHA256'])
    page.evaluate("()=>{window.__swdDOM={editor:document.querySelector('.editor2d-svg'),panel:document.querySelector('.right-panel')};}")
    n0=normal_ui();check('normal-no-webgl',n0['canvasCount']==0)
    dialog=open_dialog();layout(dialog,'initial');check('normal-ui-open-exact',normal_ui()==n0)
    trial=dialog.locator('[data-role="swd-tabletop-reference"]')
    old=old_snapshot(dialog,'initial');r['oldControlsSHA256']=hashlib.sha256(old[0].encode()).hexdigest()
    if a.phase in ('B','A1'):check('old-controls-cross-exact',r['oldControlsSHA256']==baseline['oldControlsSHA256'] and (O/'old-controls-initial.json').read_bytes()==(a.baseline/'old-controls-initial.json').read_bytes())
    opts=dialog.locator('.drw-controls fieldset > label').filter(has_text=re.compile(r'^候補（未採用）')).locator(':scope > select')
    check('ordinary-candidate-select-unchanged',opts.locator('option').evaluate_all('es=>es.map(e=>e.value)')==['','bw186n','to500-sa1208','hr120b3','mrs180fwtr2'] and opts.input_value()=='')
    side0=save_sidecar(dialog,'sidecar-before.json');sd=json.loads(side0.read_text());expect(btn('参照試験JSONを保存',dialog)).to_be_enabled()
    check('old-controls-after-sidecar-before-exact',old_snapshot(dialog,'sidecar-before')==old)
    check('sidecar-empty-original-base',sd['entries']==[] and sd['base']['rawSha256']==sha(before['json']) and sd['scope']=='dimension-reference-only')
    if a.phase in ('B','L'):
     expect(trial).to_have_count(1);summary=trial.locator(':scope > summary')
     check('collapsed-44',trial.get_attribute('open') is None and summary.bounding_box()['height']>=44)
     capture('trial-collapsed',summary)
     if a.width==1440:summary.focus();summary.press('Enter')
     else:summary.tap()
     expect(trial.locator('.swd-ref-content')).to_be_visible();layout(dialog,'expanded',trial)
     sel=trial.get_by_role('combobox',name='SWD15A 参考作業台',exact=True)
     u=trial.get_by_role('textbox',name='SWD15A 局所中心U mm',exact=True);v=trial.get_by_role('textbox',name='SWD15A 局所中心V mm',exact=True);angle=trial.get_by_role('textbox',name='SWD15A 回転 度',exact=True)
     ack=trial.get_by_role('checkbox',name='参考位置のみを確認（実支持・施工未承認）',exact=True)
     confirm=btn('画面内の参考位置を確定',trial);reset=btn('参考をリセット',trial);center=btn('中央例を入力',trial)
     check('blank-nothing-selected',sel.input_value()=='' and all(x.input_value()==''for x in [u,v,angle])and not ack.is_checked()and confirm.is_disabled()and center.is_disabled()and trial.locator('[data-swd-model-outline]').count()==0)
     check('host-choice-exact',sel.locator('option').evaluate_all('es=>es.map(e=>e.value)')==['',hostid])
     check('always-warning',all(x in trial.inner_text()for x in ['330×355×550','379×378×560','実支持・荷重・温度・給排水・施工未確認。元要件は未配置のまま。','この画面内だけの参考']))
     for n,loc in [('select',sel),('u',u),('v',v),('angle',angle),('center',center),('confirm',confirm),('reset',reset)]:
      bb=loc.bounding_box();check('touch-'+n,bb['height']>=44 and bb['width']>=44)
     acklabel=trial.locator('.swd-ref-ack');check('touch-ack-label',acklabel.bounding_box()['height']>=44)
     sel.select_option(hostid);check('requires-explicit-pose',all(x.input_value()==''for x in [u,v,angle])and confirm.is_disabled())
     center.click();expect(trial.locator('[data-swd-status="no-positive-overlap-in-authored-envelope"]')).to_be_visible()
     check('example-user-click-exact',[x.input_value()for x in [u,v,angle]]==['900','300','0']and confirm.is_disabled())
     assert_poly(trial,[[710.5,111],[1089.5,111],[1089.5,489],[710.5,489]],'center')
     check('center-margins-fl-exact',all(x in trial.inner_text()for x in ['710.5 / 710.5 mm','111 / 111 mm','850 / 1,410 mm','0 / 0 件','作業・保守離隔ではありません']))
     capture('trial-placement-preview',trial.locator('.swd-ref-diagram'));capture('trial-diagnostics',trial.locator('.swd-ref-result'))
     metrics=task_metrics(trial);r['taskMetrics']=metrics;check('reference-minfont',metrics['infoFont']>=12 and metrics['warningFont']>=12)
     if a.phase=='B':
      check('effective14-lever-visible','有効14L｜レバー式' in trial.inner_text())
      oldm=lb['taskMetrics'];r['comparisonLayoutMetrics']={'old':oldm,'new':metrics}
      if a.width==1440:
       check('desktop-task-grid-two-columns',metrics['editor'] is not None and metrics['preview'] is not None and abs(metrics['editor']['y']-metrics['preview']['y'])<1 and metrics['editor']['x']+metrics['editor']['w']<=metrics['preview']['x'])
       check('desktop-expanded-height-reduction',metrics['expandedHeight']<=oldm['expandedHeight']*.75 or oldm['expandedHeight']-metrics['expandedHeight']>=200)
       check('desktop-confirm-reach',metrics['confirmDistance']<=oldm['confirmDistance'] and metrics['confirmDistance']<=metrics['viewportHeight']-24 and metrics['diagramHeight']>=180)
      else:
       check('mobile-task-stack',metrics['editor'] is not None and metrics['preview'] is not None and metrics['editor']['b']<=metrics['preview']['y'])
       check('mobile-no-height-regression',metrics['expandedHeight']<=oldm['expandedHeight'] and metrics['confirmDistance']<=oldm['confirmDistance'])
     else:check('old-layout-is-measured',metrics['expandedHeight']>0 and metrics['editor'] is None and metrics['preview'] is None)
     ack.check();expect(confirm).to_be_enabled();confirm.click();expect(trial.locator('[data-swd-preview-confirmed="true"]')).to_be_visible();expect(confirm).to_be_disabled();capture('confirmed-reference',trial.locator('[data-swd-preview-confirmed]'))
     u.fill('189.4');v.fill('189');expect(trial.locator('[data-swd-status="outside-deck"]')).to_be_visible();check('negative-boundary-not-recordable',not ack.is_checked() and ack.is_disabled()and confirm.is_disabled()and '-0.1'in trial.locator('.swd-ref-result').inner_text()and trial.locator('[data-swd-preview-confirmed]').count()==0)
     capture('outside-hold',trial.locator('.swd-ref-result'))
     center.click();angle.fill('90');assert_poly(trial,[[1089,110.5],[1089,489.5],[711,489.5],[711,110.5]],'rot90')
     check('rot90-margins',all(x in trial.locator('.swd-ref-result').inner_text()for x in ['711 / 711 mm','110.5 / 110.5 mm']))
     angle.fill('30.1');rad=30.1*math.pi/180;rot=lambda x,y:[900+x*math.cos(rad)-y*math.sin(rad),300+x*math.sin(rad)+y*math.cos(rad)]
     assert_poly(trial,[rot(x,y)for x,y in [(-189.5,-189),(189.5,-189),(189.5,189),(-189.5,189)]],'oblique')
     angle.fill('30.01');expect(trial.locator('[data-swd-status="invalid-pose"]')).to_be_visible();check('fraction-not-rounded',confirm.is_disabled()and trial.locator('[data-swd-model-outline]').count()==0)
     center.click();ack.check();confirm.click();sel.select_option('');check('host-change-resets',not ack.is_checked()and confirm.is_disabled()and all(x.input_value()==''for x in [u,v,angle])and trial.locator('[data-swd-preview-confirmed]').count()==0)
     sel.select_option(hostid);center.click();ack.check();confirm.click()
     details=trial.locator('.swd-ref-source');summary2=details.locator(':scope > summary');check('source-initial-closed-44',details.get_attribute('open')is None and summary2.bounding_box()['height']>=44)
     summary2.focus();summary2.press('Enter');expect(details.locator('a').first).to_be_visible()
     check('source-exact-values',all(s in details.inner_text()for s in ['378.98×377.5×559','+49 / +23 / +10','型番一致の正式資料未確認','荷重・支持未確認']))
     check('source-links-exact',details.locator('a').evaluate_all('es=>es.map(e=>e.getAttribute("href"))')==['https://cd.n-sen.com/sanicook/SWD15A.pdf','https://www.n-sen.com/sanicook/SWD10A_15A']+(['https://cd.n-sen.com/catalog.pdf#page=17']if a.phase=='B'else[])+['https://www.tanico.co.jp/catalog/PDF/sougou/88.pdf'])
     layout(dialog,'source-open',trial);capture('source-detail',summary2)
     summary2.press('Space');check('source-native-space-close',details.get_attribute('open')is None)
     reset.click();check('reset-blank',sel.input_value()=='' and all(x.input_value()==''for x in [u,v,angle])and not ack.is_checked()and trial.locator('[data-swd-model-outline]').count()==0)
     sel.select_option(hostid);center.click();ack.check();confirm.click()
     check('old-ordinary-controls-exact',old_snapshot(dialog,'after-trial')==old);check('main-ui-reference-exact',normal_ui()==n0)
    else:
     check('baseline-no-swd-reference',trial.count()==0);capture('baseline-workspace',dialog.locator('.drw-head'))
    side1=save_sidecar(dialog,'sidecar-after.json');check('ordinary-reference-sidecar-raw-exact',side0.read_bytes()==side1.read_bytes());expect(btn('参照試験JSONを保存',dialog)).to_be_enabled();check('old-controls-after-sidecar-after-exact',old_snapshot(dialog,'sidecar-after')==old)
    close_dialog(dialog);check('normal-ui-after-close-exact',normal_ui()==n0)
    dialog=open_dialog()
    if a.phase in ('B','L'):
     expect(trial).to_have_count(1);check('reopen-collapsed-blank',trial.get_attribute('open')is None and trial.locator('[data-swd-model-outline]').count()==0 and trial.locator('[data-swd-preview-confirmed]').count()==0)
     reopenSummary=trial.locator(':scope > summary');expect(trial.get_by_role('combobox',name='SWD15A 参考作業台',exact=True)).to_have_count(0)
     if a.width==1440:reopenSummary.focus();reopenSummary.press('Enter')
     else:reopenSummary.tap()
     reopenSelect=trial.get_by_role('combobox',name='SWD15A 参考作業台',exact=True);expect(reopenSelect).to_be_visible()
     check('reopen-explicitly-opened-blank',reopenSelect.input_value()=='' and all(trial.get_by_role('textbox',name=n,exact=True).input_value()==''for n in ['SWD15A 局所中心U mm','SWD15A 局所中心V mm','SWD15A 回転 度']) and not trial.get_by_role('checkbox',name='参考位置のみを確認（実支持・施工未承認）',exact=True).is_checked() and btn('画面内の参考位置を確定',trial).is_disabled() and trial.locator('[data-swd-model-outline]').count()==0)
     if a.width==1440:reopenSummary.press('Space')
     else:reopenSummary.tap()
     check('reopen-summary-returns-collapsed',trial.get_attribute('open')is None)
    else:check('baseline-reopen-no-swd',trial.count()==0)
    close_dialog(dialog)
    after=normal('after')
    for k in labels:check('raw-before-after-'+k,before[k].read_bytes()==after[k].read_bytes())
    panel=tab('指標');check('normal-estimate-text-exact',panel.locator('[data-role="manufacturer-reference-budget"]').inner_text()==price0);tab('出力')
    if a.exercise_stale:
     close_drawer();clock_at(1);svg=page.locator('.editor2d-svg');svg.focus();page.keyboard.press('ArrowRight')
     changed=dl('json','normal-edited');chg=json.loads(changed.read_text());n=next(f for f in chg['fixtures']if f['id']==hostid)
     check('normal-nudge-real',n['x']!=h['x'] and {k:v for k,v in n.items()if k!='x'}=={k:v for k,v in h.items()if k!='x'})
     dialog=open_dialog();check('edited-source-omits-reference',trial.count()==0);close_dialog(dialog)
     close_drawer();clock_at(2);svg.focus();page.keyboard.press('Control+z');restored=dl('json','normal-restored');rest=json.loads(restored.read_text())
     check('normal-undo-payload-exact',{k:v for k,v in rest.items()if k!='updatedAt'}=={k:v for k,v in doc.items()if k!='updatedAt'})
     dialog=open_dialog()
     if a.phase in ('B','L'):expect(trial).to_have_count(1);check('undo-opens-fresh-blank',trial.get_attribute('open')is None and trial.locator('[data-swd-model-outline]').count()==0)
     else:check('baseline-restored-no-swd',trial.count()==0)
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
r['pass']=not r['errors'] and r['sourceFilesUnchanged']and bool(r['checks'])and all(r['checks'].values())
(O/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n')
print('PASS'if r['pass']else'HOLD',len(r['checks']));sys.exit(0 if r['pass']else 1)
