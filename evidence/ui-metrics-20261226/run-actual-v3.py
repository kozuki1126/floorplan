"""Actual 2D metrics disclosure A/B; exact estimates/manufacturer references/normal outputs.
Two recorded real app sample plans plus an explicitly synthetic two-level QA scope."""
import argparse,hashlib,json,re,threading,http.server,socketserver,functools,traceback
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
a=argparse.ArgumentParser();a.add_argument('dist',type=Path);a.add_argument('--expected-build',required=True);a.add_argument('--lane',choices=['A0','B'],required=True);a.add_argument('--baseline-receipt',type=Path);a.add_argument('--out',type=Path,required=True);a.add_argument('--widths',nargs='+',type=int,choices=[1440,390,320],default=[1440,390,320]);args=a.parse_args()
out=args.out.resolve();out.mkdir(parents=True,exist_ok=False)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(args.dist/'index.html')==args.expected_build
assert args.expected_build==('c805fc0dfbdddccc1d0e2829dccf08a2966958a354109c9075e2f4bbd9cc1ac2' if args.lane=='A0' else 'faea60ad888ffd661d94c67be58e69d0768023b634af38ae6f545528cd8c7863')
nkb=Path('/tmp/nkb120-drawing-candidate/actual-2d-p3i-v3/loaded.json');apparel=Path('/tmp/bl007-next/actual/price-b1440-v2/1440/before-plan.json')
assert sha(nkb)=='e5e58e0f5fb2c102c5056fc69f12846f1d1f44035853aa361e84e67166042ca7'
assert sha(apparel)=='53b3685882451da7b95f69101746bc0cf5fff5ee1ce0fae4542d8100d6a9034b'
def canon(p):d=json.loads(p.read_text());d.pop('updatedAt',None);return d
nd=canon(nkb);ad=canon(apparel);assert len(nd['fixtures'])==11 and len(ad['fixtures'])==17
# Synthetic QA scope only, not a new design or a claim about any real store.
two=json.loads(nkb.read_text());two['project']['id']='qa-estimate-scope-two-level';two['project']['name']='QA 二階建て概算比較';two['project'].pop('planningReference',None)
assert len(two['levels'])==1 and not two['verticalConnections']
upper={**two['levels'][0],'id':'qa_upper','name':'QA 2階','elevation':two['levels'][0]['height']};two['levels'].append(upper)
move=next(f for f in two['fixtures']if f['id']=='fixture-bakery-nkb120-display-trial-cart1');assert move['placementMode']=='floor' and not move.get('supportFixtureId') and not move.get('hostWallId');move['levelId']='qa_upper'
twofile=out/'synthetic-two-level.json';twofile.write_text(json.dumps(two,ensure_ascii=False,sort_keys=True))
empty_input=Path('/workspace/scratch/ccdb7c42ce26/sidebar-identity-proof/qa-inputs/default-empty.json');assert sha(empty_input)=='cd23272ba1583fec505d20a439aae2bfd3b2e3a9767ca7db02bf968fb3f74468'
inputs={'nkb':nkb,'apparel':apparel,'two-level':twofile,'empty':empty_input}
report={'scope':'Actual Chromium 2D estimate disclosure; no GPU/Windows/real mobile or construction certification','lane':args.lane,'build':args.expected_build,'widths':args.widths,'inputSha':{k:sha(v)for k,v in inputs.items()},'clock':'2026-12-25T13:35:00.000Z','runs':{},'pass':False}
base=json.loads(args.baseline_receipt.read_text())if args.baseline_receipt else None
if args.lane=='B':assert base and base['pass'] and base['lane']=='A0' and base['build']=='c805fc0dfbdddccc1d0e2829dccf08a2966958a354109c9075e2f4bbd9cc1ac2' and all(base[k]==report[k]for k in ('widths','inputSha','clock'))
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(args.dist.resolve())));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright()as pw:
 b=pw.chromium.launch(executable_path='/tmp/gk-chromium/chromium',headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage'])
 try:
  for w in args.widths:
   h={1440:900,390:844,320:720}[w];sub=out/str(w);sub.mkdir();r={'checks':{},'errors':[],'metrics':{},'exports':{},'cases':{}};report['runs'][str(w)]=r
   ctx=b.new_context(viewport={'width':w,'height':h},accept_downloads=True,reduced_motion='reduce');page=ctx.new_page();page.clock.set_fixed_time(report['clock']);page.set_default_timeout(25000);page.on('pageerror',lambda e:r['errors'].append(str(e)))
   body=page.locator('#right-tabpanel');panel=body.locator('.metrics');table=panel.locator('[data-role="fixture-estimate-cost-table"]');details=panel.locator('[data-role="fixture-estimate-disclosure"]');summary=details.locator('summary');manufacturer=panel.locator('[data-role="manufacturer-reference-budget"]');scope=panel.get_by_role('group',name='指標の集計範囲を選択')
   def ck(k,v,d=None):
    r['checks'][k]=bool(v)
    if d is not None:r['metrics'][k]=d
    assert v,(k,d)
   def btn(s):return page.get_by_role('button',name=s,exact=True)
   def right(tab):
    q=page.get_by_role('dialog',name='プロジェクト条件とゾーン',exact=True)
    if q.count()and q.is_visible():q.get_by_role('button',name='条件パネルを閉じる',exact=True).click()
    q=btn('編集パネルを開く')
    if q.count()and q.is_visible():q.click()
    page.get_by_role('tab',name=tab,exact=True).click()
   def close_right():
    if w<1280:
     d=page.locator('.right-panel[role="dialog"]')
     if d.count()and d.is_visible():d.get_by_role('button',name='編集パネルを閉じる',exact=True).click();d.wait_for(state='hidden');page.locator('.panel-scrim').wait_for(state='hidden')
   def save(label,filename):
    right('出力')
    with page.expect_download(timeout=60000)as dl:page.get_by_role('button',name=re.compile('^'+re.escape(label))).click()
    p=sub/filename;dl.value.save_as(str(p));r['exports'][filename]={'sha':sha(p),'bytes':p.stat().st_size};return p
   def normal(tag):return {ext:save(label,tag+'.'+ext)for label,ext in [('JSON プロジェクト保存','json'),('SVG図面','svg'),('DXF','dxf'),('什器表CSV','csv'),('面積表CSV','zones.csv')]}
   def cap(tag):page.wait_for_timeout(100);page.screenshot(path=str(sub/(tag+'.png')))
   # App analysis settles 200 ms after the scope label changes. Preserve strict
   # numerical oracle, and sample the actual post-settle DOM, not a prior scope.
   expected_totals={'nkb-building':('11','144万円'),'nkb-active':('11','144万円'),'apparel-building':('17','95万円'),'apparel-active':('17','95万円'),'two-level-building':('11','144万円'),'two-level-active':('10','139万円')}
   def wait_totals(tag):
    expected=expected_totals[tag]
    expect(table.locator('tfoot [data-cost-label="数"]')).to_have_text(expected[0],timeout=15000)
    expect(table.locator('tfoot [data-cost-label="金額"]')).to_have_text(expected[1],timeout=15000)
    ck(tag+'-settled-exact-totals',table.locator('tfoot [data-cost-label="数"]').text_content().strip()==expected[0] and table.locator('tfoot [data-cost-label="金額"]').text_content().strip()==expected[1],expected)
   def change_scope(label):
    q=scope.get_by_role('button',name=label,exact=True);q.click();expect(q).to_have_attribute('aria-pressed','true');page.wait_for_timeout(250)
   def read_data():
    return panel.evaluate("""p=>{
     const t=p.querySelector('[data-role=fixture-estimate-cost-table]'),m=p.querySelector('[data-role=manufacturer-reference-budget]');
     const rows=[...t.querySelectorAll('tbody tr,tfoot tr')].map(r=>[...r.querySelectorAll('td')].map(c=>({text:c.textContent,aria:c.getAttribute('aria-label'),label:c.dataset.costLabel||null,role:c.dataset.role||null})));
     const mt=m.querySelector('table');return {tableHtml:t.outerHTML,rows,quantity:t.querySelector('tfoot [data-cost-label="数"]').textContent.trim(),amount:t.querySelector('tfoot [data-cost-label="金額"]').textContent.trim(),maker:m.textContent,makerSubtotal:m.querySelector('[data-role=manufacturer-reference-subtotal]').textContent,makerTable:mt?.outerHTML||null,meta:p.querySelector('.meta-row')?.textContent,stats:[...p.querySelectorAll('.stat-tile')].map(e=>e.textContent),equipment:[...p.querySelectorAll('.analysis-summary')].filter(e=>!e.hasAttribute('data-role')).map(e=>e.textContent),note:[...p.querySelectorAll('p.hint')].filter(e=>e.textContent.includes('撤去費')).map(e=>e.textContent)};
    }""")
   def position(e):
    return e.evaluate("""e=>{const t=e.getBoundingClientRect(),body=document.querySelector('#right-tabpanel'),r=body.getBoundingClientRect();return {offset:t.top-r.top+body.scrollTop,scroll:body.scrollTop,visible:t.top>=r.top-1&&t.top<r.bottom,width:t.width,height:t.height,scrollWidth:body.scrollWidth,clientWidth:body.clientWidth}}""")
   def metrics_case(tag,scope_label,compare_scroll):
    change_scope(scope_label);table.wait_for(state='attached');wait_totals(tag)
    if args.lane=='B':
     ck(tag+'-closed-default',details.count()==1 and details.get_attribute('open')is None and not table.is_visible())
    else:ck(tag+'-old-table-visible',table.is_visible())
    data=read_data();ck(tag+'-real-rows',len(data['rows'])>=2 and data['quantity'] and data['amount'])
    ck(tag+'-manufacturer-uncertainty',data['makerSubtotal'] and '未確認' in data['maker'] and '参照条件外' in data['maker'])
    ck(tag+'-cost-warning-and-equipment',bool(data['note']) and any('設備要求' in s for s in data['equipment']))
    if args.lane=='B':
     ck(tag+'-summary-total',summary.get_attribute('aria-label')=='新設什器の登録概算内訳：合計数量 '+data['quantity']+'、概算合計 '+data['amount'])
     ck(tag+'-summary44',summary.bounding_box()['height']>=43.5 and summary.bounding_box()['width']>=43.5)
    body.evaluate('e=>e.scrollTop=0');page.wait_for_timeout(80);pos=position(manufacturer)
    manufacturer.locator('strong').first.scroll_into_view_if_needed();actual=position(manufacturer);cap(tag+'-manufacturer')
    ck(tag+'-manufacturer-reachable',manufacturer.is_visible()and actual['visible'] and actual['scrollWidth']<=actual['clientWidth']+1)
    if base:
     prior=base['runs'][str(w)]['cases'][tag];ck(tag+'-all-price-data-identical',data==prior['data'])
     if compare_scroll:
      reduction=prior['position']['offset']-pos['offset'];actual_reduction=prior['actual']['scroll']-actual['scroll'];ck(tag+'-manufacturer-offset-reduction',reduction>=250,reduction);ck(tag+'-manufacturer-scroll-reduction',actual_reduction>=150,actual_reduction)
    # Exact open table layout with full row values; no price numerals wrapping.
    if args.lane=='B':
     summary.focus();summary.press('Enter');expect(details).to_have_attribute('open','');expect(table).to_be_visible()
    table.locator('tbody tr').first.scroll_into_view_if_needed()
    geo=table.evaluate("""t=>{const r=t.getBoundingClientRect();const cell=[...t.querySelectorAll('[data-role=fixture-cost-unit-exact] .fixture-cost-value,[data-role=fixture-cost-subtotal-exact] .fixture-cost-value')].map(e=>{const range=document.createRange();range.selectNodeContents(e);return {lines:range.getClientRects().length,scrollWidth:e.scrollWidth,clientWidth:e.clientWidth,text:e.textContent}});return {width:r.width,scrollWidth:t.scrollWidth,clientWidth:t.clientWidth,cell}}""")
    ck(tag+'-table-no-overflow',geo['scrollWidth']<=geo['clientWidth']+1 and all(c['lines']==1 for c in geo['cell']),geo)
    if base:ck(tag+'-opened-table-width-parity',abs(geo['width']-prior['tableGeo']['width'])<=1)
    cap(tag+'-exact-rows')
    if args.lane=='B':
     summary.focus();summary.press('Space');expect(details).not_to_have_attribute('open','');ck(tag+'-space-closes-focus',summary.evaluate('e=>document.activeElement===e') and not table.is_visible())
     next_sku=manufacturer.locator('details > summary')
     if next_sku.count():
      page.keyboard.press('Tab');ck(tag+'-tab-from-closed-to-maker-source',next_sku.evaluate('e=>document.activeElement===e'));page.keyboard.press('Shift+Tab');ck(tag+'-shift-tab-summary',summary.evaluate('e=>document.activeElement===e'))
     # Reopen by click to test explicit scope switch closes an already opened table.
     summary.click();expect(details).to_have_attribute('open','')
    sku=manufacturer.locator('details > summary')
    if sku.count():
     sku.click();cap(tag+'-maker-source');sku.click()
    r['cases'][tag]={'data':data,'position':pos,'actual':actual,'tableGeo':geo}
    return data
   try:
    page.goto('http://127.0.0.1:'+str(srv.server_address[1]));close_right();page.locator('button[data-group-value=plan]').click()
    for case,path in inputs.items():
     right('出力');page.locator('input[type=file][accept*="json"]').set_input_files(str(path));btn('読み込んで置き換える').click()
     before=normal(case+'-before');ck(case+'-input-exact',canon(before['json'])==canon(path))
     right('指標')
     if case=='empty':
      for label in ['全館','現在階']:
       change_scope(label);expect(table).to_have_count(0,timeout=15000);expect(manufacturer).to_contain_text('この範囲の新設配置 0件',timeout=15000);ck('empty-no-disclosure-'+label,details.count()==0 and table.count()==0 and panel.get_by_text('新設什器の概算対象がありません。',exact=False).is_visible());ck('empty-manufacturer-uncertainty-'+label,'未確認' in manufacturer.inner_text());cap('empty-'+label)
      building=None;active=None
     else:
      building=metrics_case(case+'-building','全館',case!='two-level');active=metrics_case(case+'-active','現在階',False)
     if case=='two-level':
      ck('two-level-real-scope-difference',(building['quantity'],building['amount'],active['quantity'],active['amount'])==('11','144万円','10','139万円'))
     # The user-visible summary restores to closed on the next scope selection.
     if case!='empty':
      change_scope('全館');wait_totals(case+'-building')
      if args.lane=='B':ck(case+'-scope-reset-closed',details.get_attribute('open')is None)
      ck(case+'-scope-roundtrip-exact',read_data()==building)
     after=normal(case+'-after')
     for ext in before:ck(case+'-normal-noop-'+ext,before[ext].read_bytes()==after[ext].read_bytes())
     if base:
      old=base['runs'][str(w)]['exports']
      for tag in ['before','after']:
       for ext in before:fn=case+'-'+tag+'.'+ext;ck(case+'-cross-normal-'+tag+'-'+ext,r['exports'][fn]==old[fn])
    ck('no-page-errors',not r['errors'])
   except Exception as e:r['errors'].append(str(e));r['traceback']=traceback.format_exc();cap('HOLD')
   finally:ctx.close();(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
 finally:b.close();srv.shutdown();srv.server_close()
report['pass']=len(report['runs'])==len(args.widths)and all(not r['errors']and all(r['checks'].values())for r in report['runs'].values())
(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));print(json.dumps({'pass':report['pass'],'checks':sum(len(r['checks'])for r in report['runs'].values()),'errors':{k:r['errors']for k,r in report['runs'].items()if r['errors']}},ensure_ascii=False));raise SystemExit(0 if report['pass']else 1)
