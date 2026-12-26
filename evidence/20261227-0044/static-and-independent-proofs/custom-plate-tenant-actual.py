#!/usr/bin/env python3
"""Strict independent width-specific A0/B/A1 public UI actual, no browser unless root executes."""
import argparse,hashlib,json,re,functools,http.server,socketserver,threading,sys,csv,io,subprocess,urllib.parse
from datetime import datetime,timezone,timedelta
from pathlib import Path
import xml.etree.ElementTree as ET
from playwright.sync_api import sync_playwright,expect
p=argparse.ArgumentParser()
p.add_argument('--phase',choices=['A0','B','A1'],required=True);p.add_argument('--stage',type=Path,required=True);p.add_argument('--width',type=int,choices=[1440,390,320],required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--chrome',type=Path,required=True);p.add_argument('--pin',type=Path,required=True);p.add_argument('--baseline-receipt',type=Path)
a=p.parse_args();sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
D=a.stage.resolve();O=a.out.resolve();dist=D/'dist';pin=json.loads(a.pin.read_text());Bscope=a.phase=='B';k='candidate'if Bscope else'baseline'
def inv(root,dirs):return {str(p.relative_to(root)):sha(p) for d in dirs for p in (root/d).rglob('*')if p.is_file()}
files=inv(D,['src','assets','scripts','public']);di=inv(D,['dist']);build=sha(dist/'index.html')
assert str(D)==pin['candidate'if Bscope else'base'] and files==pin[k+'Files'] and di==pin[k+'Dist'] and build==pin['candidateBuild'if Bscope else'baseBuild']
assert pin['baseBuild']=='2b1022adb2990a9bd338fec7e1f4bc43a29667671a6f44860aa87338011321d8' and pin['candidateBuild']=='b1231e117a4759123d52912a73bea64f535754476b7e6d97a1dc1fc6dcbfe245'
chrome=a.chrome.resolve();assert sha(chrome)==pin['browserSHA']=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
version=subprocess.run([str(chrome),'--version'],capture_output=True,text=True,check=True,timeout=15).stdout.strip();assert re.search(r'(?<![\d.])158\.0\.8127\.0(?![\d.])',version)
sourcePath=D/'assets/samples/business-samples-linked.json';assert sha(sourcePath)=='f02cc25d04545c9cd7658cc85e218a54cafd0b057c008221e79a7c17e6c3ce15'
source=next(x for x in json.loads(sourcePath.read_text())['scenes']if x['id']=='bakery')
assert [len(source[x])for x in ('fixtures','gaps','zones','routes')]==[8,8,4,2]
labels={'json':('JSON','プロジェクト保存・再読込用'),'svg':('SVG図面','A3・標準尺度・mm寸法'),'dxf':('DXF','R12・1単位=1m／取込時にm指定・自動倍率非保証'),'fixtures.csv':('什器表CSV','階ID・階名付き什器一覧'),'zones.csv':('面積表CSV','階ID・階名付きゾーン一覧'),'specifications.csv':('仕様根拠CSV','現在階・登録寸法差／価格出典（参考）')}
menuExpected=['cafe-compact','ramen-quick','bakery','convenience','apparel','mini-super','cafe-espresso','bakery-workline-width-variants','bakery-equipment-line','bakery-mixer-line','ramen-fryer-extension','apparel-smalltop-checkout','ramen-bs096-width-trial','convenience-open-chilled-trial','convenience-board-gondola-trial','bakery-tre-nb-width-trial','ramen-hr120bt-cold-access-trial','ramen-mrycl06-fixed-trial','bakery-mbk4-stand-trial','ramen-mihl10-reference-trial','convenience-mrs060-closed-freezer-trial','mini-super-mpr3-receiving-trial','ramen-vtb20-estimated-ticket-trial','bakery-nkb120-display-trial','apparel-cutaway-checkout','mini-super-rcs612n-bagging-trial','mini-super-sar-es90fu-island-trial']
base=None;baselineDir=None
if a.phase!='A0':
 assert a.baseline_receipt and a.baseline_receipt.is_file()
 base=json.loads(a.baseline_receipt.read_text());baselineDir=a.baseline_receipt.parent
 assert base['pass'] and base['phase']=='A0' and base['width']==a.width and base['buildSHA256']==pin['baseBuild'] and base['pinSHA256']==sha(a.pin)
 assert all(sha(baselineDir/('before.'+ext))==base['downloads']['before.'+ext]['sha256']for ext in labels)
else:assert a.baseline_receipt is None
assert not O.exists();O.mkdir(parents=True)
receipt={'phase':a.phase,'width':a.width,'sourceId':'bakery','sourceManifestSHA256':sha(sourcePath),'sourceVersion':'manifest-v1-fnv32-28bd9cd3-3935','scope':'independent non-stock custom plate reference only','buildSHA256':build,'pinSHA256':sha(a.pin),'browserSHA256':sha(chrome),'browserVersion':version,'runnerSHA256':sha(Path(__file__)),'checks':{},'screens':{},'downloads':{},'errors':[],'layout':{}}
def ck(name,v):
 assert name not in receipt['checks'],name
 receipt['checks'][name]=bool(v);assert v,name
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(dist)));threading.Thread(target=srv.serve_forever,daemon=True).start();origin=f'http://127.0.0.1:{srv.server_address[1]}'
fixed=datetime(2026,12,27,0,14,0,tzinfo=timezone.utc)
def audit_svg(path,joint,width,x):
 raw=path.read_bytes();tree=ET.fromstring(raw);ns='{http://www.w3.org/2000/svg}'
 assert tree.attrib['data-normal-export']=='false'and tree.attrib['data-conformity']=='not-certified'
 recipe=json.loads(tree.find(ns+'metadata').text)
 assert recipe['purpose']=='non-stock-custom-plate-reference-only'and recipe['coordinateUnit']=='0.1mm'
 s=recipe['source'];d=recipe['designer'];g=recipe['reference']
 assert (s['sampleId'],s['sourceVersion'],s['gapKey'],s['levelId'])==('bakery','manifest-v1-fnv32-28bd9cd3-3935','counter','level_ground')
 assert s['sourceFrame10']==[3500,52000,35000,6500]and s['sourceJointEach10']==100 and s['sourceResidual10']==1800 and s['nominalRunWidth10']==33000
 assert [(q['key'],q['sku'],q['nominal10'],q['staffFl10'],q['modelEnvelopeTop10'])for q in s['stock']]==[('A','61-830-18-1',[12000,6000,11000],9000,11000),('B','61-838-6-1',[12000,6000,9000],9000,9100),('C','61-838-5-1',[9000,6000,9000],9000,9000)]
 assert d=={'seamScenario':'source-assumption'if joint==10 else'designer-explicit','designIntent':'both','jointEach10':joint*10,'width10':width*10,'depth10':6000,'finishedTopFl10':9000,'thickness10':300,'leftMargin10':0,'rightMargin10':0,'end':'right','depthAlignment':'center'}
 assert g['plateRect10']==[x*10,52250,width*10,6000]and g['localDimensions10']==[width*10,6000,300]and g['bottomFl10']==8700 and g['topFl10']==9000 and g['maximumResidual10']==width*10 and g['unusedResidual10']==0 and g['bEnvelopeTopDifference10']==-100 and g['notFixturePlacement']is True
 assert [q['difference10']for q in g['staffPlaneDifferences10']]==[0,0,0]
 assert all(v is False or v is None for v in recipe['restrictions'].values())
 def elem(role):
  found=[q for q in tree.iter()if q.get('data-role')==role];assert len(found)==1,role;return found[0]
 def num(el,k):return float(el.get(k))
 den=float(tree.get('data-plan-scale-denominator'));ed=float(tree.get('data-elevation-scale-denominator'));frame=elem('custom-plate-source-frame');plate=elem('custom-plate-plan');e=elem('custom-plate-elevation');fl=elem('custom-plate-fl-zero')
 eq=lambda a,b:abs(a-b)<.0001
 assert len([q for q in tree.iter()if q.get('data-role')=='custom-plate-stock-nominal-outline'])==3
 assert eq(num(plate,'width')*den,width)and eq(num(plate,'height')*den,600)and eq((num(plate,'x')-num(frame,'x'))*den+350,x)and eq((num(plate,'y')-num(frame,'y'))*den+5200,5225)
 assert eq(num(e,'width')*ed,width)and eq(num(e,'height')*ed,30)and eq((num(fl,'y1')-num(e,'y'))*ed,900)and eq((num(fl,'y1')-num(e,'y')-num(e,'height'))*ed,870)
 alltext=''.join(tree.itertext());assert all(q in alltext for q in ['特寸天板・設計参考（非商品・通常図面外）','設計目的：残幅・天板高さの参考比較','登録外形差 −10','特寸価格未確認・見積外','支持・接続・施工・実適合未確認'])
 return recipe
try:
 with sync_playwright()as pw:
  browser=pw.chromium.launch(executable_path=str(chrome),headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage'])
  try:
   ctx=browser.new_context(viewport={'width':a.width,'height':900 if a.width==1440 else 844 if a.width==390 else 680},device_scale_factor=1,accept_downloads=True,has_touch=a.width!=1440)
   ctx.route('**/*',lambda z:z.continue_()if z.request.url.startswith(origin+'/')or z.request.url.startswith(('blob:','data:'))else z.abort())
   pg=ctx.new_page();pg.set_default_timeout(18000);pg.on('pageerror',lambda e:receipt['errors'].append(str(e)));pg.clock.set_fixed_time(fixed)
   def btn(n,scope=None):return (scope if scope is not None else pg).get_by_role('button',name=n,exact=True)
   def close_drawer():
    scrim=pg.locator('.panel-scrim')
    if scrim.count()and scrim.is_visible():
     drawer=pg.locator('.right-panel[role="dialog"]')
     if drawer.count()and drawer.is_visible():btn('編集パネルを閉じる',drawer).click()
     else:pg.keyboard.press('Escape')
     scrim.wait_for(state='hidden');pg.wait_for_function("()=>!document.querySelector('.app-header')?.inert")
   def right():
    q=pg.locator('.right-panel')
    if q.count()and q.is_visible():return q
    if a.width!=1440:close_drawer()
    btn('編集パネルを開く').click();expect(q).to_be_visible();return q
   def tab(t):
    q=right();q.get_by_role('tab',name=t,exact=True).click();return q
   def dl(ext,prefix):
    q=tab('出力').locator('[data-role="standard-plan-exports"]');title,note=labels[ext]
    loc=q.get_by_role('button',name=re.compile('^'+re.escape(title)+r'\s*'+re.escape(note)+'$'));expect(loc).to_have_count(1)
    with pg.expect_download(timeout=60000)as ev:loc.click()
    f=O/f'{prefix}.{ext}';ev.value.save_as(str(f));receipt['downloads'][f.name]={'sha256':sha(f),'bytes':f.stat().st_size};return f
   def normal(prefix):return {ext:dl(ext,prefix)for ext in labels}
   def cost():
    q=tab('指標');budget=q.locator('[data-role="manufacturer-reference-budget"]');estimate=q.locator('[data-role="fixture-estimate-disclosure"] > summary');expect(budget).to_be_visible();expect(estimate).to_be_visible()
    return {'manufacturer':budget.inner_text(),'estimate':estimate.get_attribute('aria-label'),'subtotal':budget.locator('[data-role="manufacturer-reference-subtotal"]').inner_text()}
   def panel_select(gap=None,first=False):
    q=tab('表示').locator('[data-role="planning-reservation-panel"]');expect(q).to_be_visible();toggle=btn('未配置予約（8）',q)
    if toggle.get_attribute('aria-pressed')!='true':toggle.click()
    sel=q.locator('[data-role="planning-reservation-select"]');expect(sel).to_have_count(1)
    if first:ck('initial-no-selection',sel.input_value()=='')
    if gap is not None:sel.select_option(gap);expect(sel).to_have_value(gap)
    return q
   def history():
    return pg.evaluate("""()=>[...document.querySelectorAll('.app-header button[aria-label="元に戻す"],.app-header button[aria-label="やり直す"]')].map(x=>[x.getAttribute('aria-label'),x.disabled])""")
   def capture(name,loc=None):
    if loc is not None:expect(loc).to_be_visible();loc.scroll_into_view_if_needed()
    f=O/(name+'.png');pg.screenshot(path=str(f),full_page=False,caret='initial');receipt['screens'][f.name]=sha(f)
   def touch(loc,key):
    loc.scroll_into_view_if_needed();b=loc.bounding_box();ck('44px-'+key,b is not None and b['width']>=44 and b['height']>=44)
   def layout(dialog,key):
    v=dialog.evaluate("""e=>({width:e.clientWidth,scroll:e.scrollWidth,body:e.querySelector('.custom-plate-body').clientWidth,bodyScroll:e.querySelector('.custom-plate-body').scrollWidth,rect:e.getBoundingClientRect().toJSON(),viewport:[innerWidth,innerHeight]})""")
    receipt['layout'][key]=v;ck('no-overflow-'+key,v['scroll']<=v['width']+1 and v['bodyScroll']<=v['body']+1 and v['rect']['x']>=-1 and v['rect']['right']<=v['viewport'][0]+1)
   def opened_card(panel,prefix):
    card=panel.locator('[data-role="checkout-long-run-comparison"]');expect(card).to_have_attribute('data-state','source-arithmetic-only');detail=card.locator('details[data-role="checkout-long-run-details"]');summary=detail.locator(':scope > summary')
    ck(prefix+'-initial-closed',detail.get_attribute('open')is None)
    ck(prefix+'-entry-hidden',card.get_by_role('button',name='特寸天板を検討',exact=True).is_visible()==False)
    touch(summary,prefix+'-summary');capture(prefix+'-closed',summary)
    summary.focus();summary.press('Enter');expect(detail).to_have_attribute('open','')
    primary=card.locator('[data-role="long-checkout-primary-arithmetic"] [data-long-checkout-combination="ABC"]');expect(primary).to_be_visible()
    ck(prefix+'-source-10-and-180',all(v in primary.inner_text()for v in ['公称合計W 3300','仮の継ぎ目 10 mm × 2','計20 mm','想定W 3320','幅差 +180 mm','245,000 円']))
    return card,detail,primary
   def open_modal(card,prefix):
    entry=btn('特寸天板を検討',card);expect(entry).to_have_count(1);touch(entry,prefix+'-entry');entry.click()
    dialog=pg.locator('dialog.custom-plate-reference-dialog[open]');expect(dialog).to_be_visible();expect(dialog.get_by_role('heading',name='特寸天板・設計参考')).to_be_focused()
    ck(prefix+'-blank-fields',dialog.locator('input,select').evaluate_all('es=>es.every(x=>x.value==="")'))
    expect(btn('参考SVG保存',dialog)).to_be_disabled();ck(prefix+'-no-generated-preview',dialog.locator('img').count()==0)
    layout(dialog,prefix+'-blank');capture(prefix+'-blank')
    return entry,dialog
   def select(dialog,label,value):dialog.get_by_role('combobox',name=label,exact=True).select_option(value)
   def fill(dialog,label,value):dialog.get_by_role('textbox',name=label,exact=True).fill(value)
   try:
    pg.goto(origin+'/',wait_until='domcontentloaded')
    panel=tab('出力');menu=panel.get_by_role('combobox',name='業態別設計サンプル')
    ck('menu27-exact',menu.locator('option').evaluate_all('es=>es.map(e=>e.value)')==menuExpected)
    menu.select_option('bakery');btn('選択中の業態サンプルを読み込む',panel).click();btn('読み込んで置き換える').click();close_drawer();pg.locator('button[data-group-value="plan"]').click();btn('図面全体を表示').click()
    price0=cost();receipt['priceBefore']=price0
    before=normal('before');control=normal('control');ck('normal6-self-exact',all(before[x].read_bytes()==control[x].read_bytes()for x in labels))
    doc=json.loads(before['json'].read_text());pr=doc['project']['planningReference']
    ck('source-identity',doc['project']['id']=='business-sample-bakery'and pr['origin']['sampleId']=='bakery'and pr['origin']['sourceVersion']=='manifest-v1-fnv32-28bd9cd3-3935'and pr['origin']['sourceLevelId']=='level_ground'and len(doc['fixtures'])==8 and len(doc['zones'])==4 and len(pr['gaps'])==8)
    expected=[]
    for g in source['gaps']:
     y={k:g[k]for k in ('key','label','priority','reason')};y['backlogIds']=g.get('backlogIds',[]);y['state']='unplaced-reference'
     for k in ('sizeBasis','candidateReference'):
      if k in g:y[k]=g[k]
     if 'requiredRectMm'in g:y['rectMm']=g['requiredRectMm']
     expected.append(y)
    ck('entire-source-gaps-exact',pr['gaps']==expected and next(g for g in pr['gaps']if g['key']=='counter')['rectMm']==[350,5200,3500,650])
    ck('normal-qty-exact',all(len(list(csv.DictReader(io.StringIO(before[k].read_text(encoding='utf-8-sig')))))==8 for k in ('fixtures.csv','specifications.csv')))
    if base:ck('cross-A0-normal6-before-exact',all(before[k].read_bytes()==(baselineDir/('before.'+k)).read_bytes()for k in labels));ck('cross-A0-price-exact',price0==base['priceBefore'])
    panel=panel_select('counter',True);card,detail,primary=opened_card(panel,'source')
    receipt['oldPrimaryText']=primary.inner_text();receipt['closedStatus']=card.locator('[data-role="checkout-long-run-status"]').inner_text()
    if base:ck('old-primary-exact',receipt['oldPrimaryText']==base['oldPrimaryText'] and receipt['closedStatus']==base['closedStatus'])
    h0=history();ck('history-observed-before',len(h0)==2);ck('normal-no-webgl',pg.locator('canvas[aria-label="店舗3Dプレビュー"]').count()==0)
    if Bscope:
     entry,dialog=open_modal(card,'first')
     # Native focus traversal, no parent history or drawer shortcut.
     pg.keyboard.press('Tab');expect(dialog.get_by_role('combobox',name='設計目的',exact=True)).to_be_focused()
     for idx in range(14):
      pg.keyboard.press('Tab');ck('modal-native-tab-'+str(idx),dialog.evaluate('e=>e.contains(document.activeElement)'))
     dialog.get_by_role('heading').focus();pg.keyboard.press('Control+z');ck('modal-undo-isolated',history()==h0)
     for name in ('設計目的','継ぎ目の仮定','参考位置'):touch(dialog.get_by_role('combobox',name=name,exact=True),name)
     for name in ('特寸幅 W mm','奥行 D mm','天板上端 FL mm','厚さ T mm','左端余白 mm','右端余白 mm'):touch(dialog.get_by_role('textbox',name=name,exact=True),name)
     touch(btn('参考図を確認',dialog),'preview-action');touch(btn('閉じる',dialog),'close-action')
     btn('参考図を確認',dialog).click();expect(dialog.get_by_role('alert')).to_be_visible();expect(btn('参考SVG保存',dialog)).to_be_disabled()
     select(dialog,'継ぎ目の仮定','source-assumption');fill(dialog,'左端余白 mm','0');fill(dialog,'右端余白 mm','0')
     quote=dialog.locator('[data-role="custom-plate-residual-quote"]');ck('source-quote-180-no-autofill','残幅 +180 mm'in quote.inner_text()and dialog.get_by_role('textbox',name='特寸幅 W mm',exact=True).input_value()=='')
     for label,value in [('特寸幅 W mm','180'),('奥行 D mm','600'),('天板上端 FL mm','900'),('厚さ T mm','30')]:fill(dialog,label,value)
     select(dialog,'参考位置','right-center');btn('参考図を確認',dialog).click();ck('blank-reason-rejected','設計目的'in dialog.get_by_role('alert').inner_text()and dialog.locator('img').count()==0);expect(btn('参考SVG保存',dialog)).to_be_disabled()
     select(dialog,'設計目的','both');btn('参考図を確認',dialog).click()
     def verify_save(joint,width,x,n):
      preview=dialog.locator('[data-role="custom-plate-preview"]');expect(preview.locator('img')).to_be_visible();expect(btn('参考SVG保存',dialog)).to_be_enabled()
      ck(n+'-visible-dims',f'W {width} × D 600 × T 30 mm'in preview.inner_text()and '上端 FL 900／下端 FL 870 mm'in preview.inner_text())
      warning=preview.locator('[data-role="custom-plate-source-height-warning"]').inner_text();ck(n+'-height-900-910',all(s in warning for s in ['FL 900','H 910','資料差 0','登録外形差 −10 mm']))
      layout(dialog,n);capture(n+'-preview',preview);touch(btn('参考SVG保存',dialog),n+'-save')
      uri=preview.locator('img').get_attribute('src');assert uri.startswith('data:image/svg+xml;charset=utf-8,')
      with pg.expect_download(timeout=20000)as ev:btn('参考SVG保存',dialog).click()
      ck(n+'-filename',ev.value.suggested_filename=='custom-checkout-plate-reference.svg')
      file=O/(n+'.svg');ev.value.save_as(str(file));receipt['downloads'][file.name]={'sha256':sha(file),'bytes':file.stat().st_size}
      ck(n+'-actual-image-download-exact',urllib.parse.unquote_to_bytes(uri.split(',',1)[1])==file.read_bytes())
      recipe=audit_svg(file,joint,width,x);ck(n+'-independent-xml-recipe-geometry',True)
      (O/(n+'-recipe.json')).write_text(json.dumps(recipe,ensure_ascii=False,indent=2)+'\n')
     verify_save(10,180,3670,'source180')
     select(dialog,'継ぎ目の仮定','designer-explicit');expect(btn('参考SVG保存',dialog)).to_be_disabled();ck('input-change-clears-preview',dialog.locator('img').count()==0)
     fill(dialog,'別設計の継ぎ目 mm','20');ck('alternate-quote-160-retains-180','残幅 +160 mm'in quote.inner_text()and dialog.get_by_role('textbox',name='特寸幅 W mm',exact=True).input_value()=='180')
     btn('参考図を確認',dialog).click();expect(dialog.get_by_role('alert')).to_be_visible();expect(btn('参考SVG保存',dialog)).to_be_disabled()
     fill(dialog,'特寸幅 W mm','160');btn('参考図を確認',dialog).click();verify_save(20,160,3690,'designer160')
     fill(dialog,'天板上端 FL mm','920');expect(btn('参考SVG保存',dialog)).to_be_disabled();btn('参考図を確認',dialog).click()
     ck('height-shift-input-only','上端 FL 920／下端 FL 890 mm'in dialog.locator('[data-role="custom-plate-preview"]').inner_text()and '登録外形差 +10 mm'in dialog.locator('[data-role="custom-plate-source-height-warning"]').inner_text())
     fill(dialog,'別設計の継ぎ目 mm','100');ck('zero-residual-quote','参考板作成不可'in quote.inner_text());btn('参考図を確認',dialog).click();expect(dialog.get_by_role('alert')).to_be_visible();expect(btn('参考SVG保存',dialog)).to_be_disabled()
     fill(dialog,'別設計の継ぎ目 mm','100.1');btn('参考図を確認',dialog).click();expect(btn('参考SVG保存',dialog)).to_be_disabled();ck('negative-no-image',dialog.locator('img').count()==0);capture('invalid-negative',dialog.get_by_role('alert'))
     dialog.get_by_role('heading').focus();pg.keyboard.press('Escape');expect(dialog).to_have_count(0);expect(entry).to_be_focused()
     if a.width!=1440:ck('escape-retains-right-drawer',pg.locator('.right-panel[role="dialog"]').is_visible())
     ck('existing-source-row-unchanged',primary.inner_text()==receipt['oldPrimaryText']and history()==h0)
     entry2,d2=open_modal(card,'reopen');btn('閉じる',d2).click();expect(d2).to_have_count(0);expect(entry2).to_be_focused()
     panel_select('flour');ck('unrelated-gap-no-entry',pg.get_by_role('button',name='特寸天板を検討',exact=True).count()==0)
     panel=panel_select('counter');card,detail,primary=opened_card(panel,'return')
     entry3,d3=open_modal(card,'return');btn('閉じる',d3).click();expect(d3).to_have_count(0);expect(entry3).to_be_focused()
    else:ck('baseline-no-custom-entry',card.get_by_role('button',name='特寸天板を検討',exact=True).count()==0);capture('baseline-open-source',primary)
    ck('history-no-mutation',history()==h0)
    after=normal('after');ck('normal6-before-after-exact',all(before[k].read_bytes()==after[k].read_bytes()for k in labels));ck('price-before-after-exact',cost()==price0)
    # Actual geometry edit is deliberately separate; source HOLD must not offer custom entry. Undo restores original.
    F=next(f for f in doc['fixtures']if not f.get('locked')and f.get('phase')!='demolish'and f.get('placementMode','floor')=='floor')
    close_drawer();svg=pg.locator('.editor2d-svg');fixture=pg.locator('#floorplan-editor-fixture-'+F['id']);fixture.focus();fixture.press('Enter');svg.focus()
    pg.clock.set_fixed_time(fixed+timedelta(seconds=1));pg.keyboard.press('ArrowRight');edited=dl('json','edited');chg=json.loads(edited.read_text());new=next(f for f in chg['fixtures']if f['id']==F['id'])
    ck('actual-nudge-only-x',new['x']!=F['x']and {k:v for k,v in new.items()if k!='x'}=={k:v for k,v in F.items()if k!='x'})
    panel=panel_select('counter');hold=panel.locator('[data-role="checkout-long-run-comparison"]');expect(hold).to_have_attribute('data-state','hold');ck('edited-hold-no-custom',hold.get_by_role('button',name='特寸天板を検討',exact=True).count()==0);capture('edited-hold',hold)
    close_drawer();pg.clock.set_fixed_time(fixed+timedelta(seconds=2));svg.focus();pg.keyboard.press('Control+z');restored=dl('json','restored');rest=json.loads(restored.read_text())
    ck('actual-undo-payload-exact',{k:v for k,v in rest.items()if k!='updatedAt'}=={k:v for k,v in doc.items()if k!='updatedAt'})
    panel=panel_select('counter');card,detail,primary=opened_card(panel,'undo')
    if Bscope:
     en,d4=open_modal(card,'undo');btn('閉じる',d4).click();expect(d4).to_have_count(0)
    else:ck('baseline-undo-no-entry',card.get_by_role('button',name='特寸天板を検討',exact=True).count()==0)
   except Exception:
    try:pg.screenshot(path=str(O/'HOLD-observed.png'),full_page=False,caret='initial')
    except Exception:pass
    raise
   finally:ctx.close()
  finally:browser.close()
except Exception as e:receipt['errors'].append(str(e))
finally:srv.shutdown();srv.server_close()
receipt['sourceBuildUnchanged']=inv(D,['src','assets','scripts','public'])==files and inv(D,['dist'])==di
receipt['browserClosed']=True;receipt['pass']=not receipt['errors']and receipt['sourceBuildUnchanged']and bool(receipt['checks'])and all(receipt['checks'].values())
(O/'receipt.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n')
print('PASS'if receipt['pass']else'HOLD',len(receipt['checks']),receipt['errors']);sys.exit(0 if receipt['pass']else 1)
