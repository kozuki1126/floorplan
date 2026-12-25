"""Actual 2D Inspector no-selection guide disclosure A0/B/A1.
Same lease-adopted baseline, normal app public UI only, no WebGL. Initial unselected NKB;
mode-specific exact original guide copy, real search/add/Undo/Redo and protection behavior.
No broad pixel comparison outside this visual scope."""
import argparse,hashlib,json,re,traceback,threading,http.server,socketserver,functools,copy
from pathlib import Path
from playwright.sync_api import sync_playwright
a=argparse.ArgumentParser();a.add_argument('dist',type=Path);a.add_argument('--expected-build',required=True);a.add_argument('--lane',choices=['A0','B','A1'],required=True);a.add_argument('--baseline-receipt',type=Path);a.add_argument('--out',type=Path,required=True);a.add_argument('--widths',nargs='+',type=int,choices=[1440,390,320],default=[1440,390,320]);args=a.parse_args()
out=args.out.resolve();out.mkdir(parents=True,exist_ok=False)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(args.dist/'index.html')==args.expected_build
assert args.expected_build==('620bda3205ce80149b6e6f18259cba29a3a7a998db9343ddea19e4fa6f0bff95' if args.lane=='B' else '38a166ee0d0de6e2582cdfc5d99fb3d38d0251af9269a80b387796a1d56fd272')
source=Path('/tmp/nkb120-drawing-candidate/actual-2d-p3i-v3/loaded.json');assert sha(source)=='e5e58e0f5fb2c102c5056fc69f12846f1d1f44035853aa361e84e67166042ca7'
doc=json.loads(source.read_text());assert doc['project']['id']=='business-sample-bakery-nkb120-display-trial' and len(doc['fixtures'])==11 and len(doc['zones'])==4 and len(doc['levels'])==1 and not doc['levels'][0]['locked']
# Genuine existing saved plan and one explicit locked-level test copy; no user plan writes.
locked=copy.deepcopy(doc);locked['levels'][0]['locked']=True
locked_path=out/'locked-input.json';locked_path.write_text(json.dumps(locked,ensure_ascii=False,sort_keys=True))
report={'lane':args.lane,'build':args.expected_build,'sourceSha':sha(source),'lockedInputSha':sha(locked_path),'widths':args.widths,'clock':'2026-12-25T13:35:00.000Z','scope':'Actual Chromium 2D only. Real fixture placement/Undo/Redo test copy; no production sample changes, Windows/physical device/IME/native GPU not certified. No legal/construction claim.','runs':{},'pass':False}
base=json.loads(args.baseline_receipt.read_text())if args.baseline_receipt else None
if args.lane!='A0':
 # A completed width is independent; preserve the original combined receipt
 # and its failed widths, never promote its overall pass. New mobile A0 runs
 # have their own scope; desktop can use the prior completed 1440 receipt.
 assert base and all(base[k]==report[k]for k in ['sourceSha','lockedInputSha','clock']) and set(args.widths)<=set(base['widths'])
 assert all(str(w)in base['runs'] and not base['runs'][str(w)]['errors'] and all(base['runs'][str(w)]['checks'].values()) and 'no-page-errors' in base['runs'][str(w)]['checks'] for w in args.widths)
 report['baselineReceiptSha']=sha(args.baseline_receipt);report['baselineScopedWidths']=args.widths;report['baselineOriginalOverallPass']=base['pass']
editing=['クリックで選択、ドラッグで移動','ゾーン角のハンドルで寸法変更','外/O・穴/H: 現在階へ外周/中庭を作図（Enter確定 / Backspace / Esc）','◇またはB: 建物外形編集（Shift直交 / Ctrl・Cmd平行 / 両方で15°）','矢印キー: 微移動（Shiftで5倍）','R: 什器を30°回転','Ctrl+D: 複製 / Delete: 削除','Ctrl+Z / Ctrl+Y: 元に戻す / やり直す','ホイール: ズーム / Alt+ドラッグ: パン']
viewing=['クリックで要素を選択し、プロパティを確認','プリセットは検索・カテゴリで絞り込み可能','ホイール: ズーム / Alt+ドラッグ: パン']
preset='maruzen-mbrc620'
def canon(p):d=json.loads(p.read_text());d.pop('updatedAt',None);return d
def added_normalized(before,after):
 old={x['id']:x for x in before['fixtures']};new={x['id']:x for x in after['fixtures']};ids=set(new)-set(old);assert len(ids)==1 and all(new[k]==v for k,v in old.items())
 foot=new[next(iter(ids))];assert foot.get('assetPresetId')==preset and foot['placementMode']=='floor'
 typ=foot['fixtureTypeId'];assert typ=='type_'+foot['id'] and typ not in {x['id']for x in before['fixtureTypes']}
 # Only explicit generated fixture/type identities canonicalized across independent
 # A0/B runs; every coordinate, dimension, attribute and other document field retained.
 mp={foot['id']:'QA_NEW_FIXTURE',typ:'QA_NEW_TYPE'}
 def norm(x):
  if isinstance(x,str):return mp.get(x,x)
  if isinstance(x,list):return [norm(z)for z in x]
  if isinstance(x,dict):return {k:norm(v)for k,v in x.items()}
  return x
 return norm(after),foot
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(args.dist.resolve())));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright()as pw:
 b=pw.chromium.launch(executable_path='/tmp/gk-chromium/chromium',headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage'])
 try:
  for w in args.widths:
   h={1440:900,390:844,320:720}[w];sub=out/str(w);sub.mkdir();r={'checks':{},'metrics':{},'errors':[],'exports':{}};report['runs'][str(w)]=r
   ctx=b.new_context(viewport={'width':w,'height':h},accept_downloads=True);page=ctx.new_page();page.clock.set_fixed_time(report['clock']);page.set_default_timeout(20000);page.on('pageerror',lambda e:r['errors'].append(str(e)))
   body=page.locator('#right-tabpanel');library=page.locator('.asset-library-block');svg=page.locator('.editor2d-svg')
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
     # Header and drawer can expose the same close name; target the actual modal
     # public close button only. Do not click through its scrim or force controls.
     drawer=page.locator('.right-panel[role="dialog"]')
     if drawer.count() and drawer.is_visible():drawer.get_by_role('button',name='編集パネルを閉じる',exact=True).click()
     drawer.wait_for(state='hidden');page.locator('.panel-scrim').wait_for(state='hidden')
   def load(p):
    right('出力');page.locator('input[type=file][accept*="json"]').set_input_files(str(p));btn('読み込んで置き換える').click()
    right('編集');close_right();page.locator('button[data-group-value="plan"]').click();btn('図面全体を表示').click()
   def save(label,name):
    right('出力')
    with page.expect_download(timeout=45000)as e:page.get_by_role('button',name=re.compile('^'+re.escape(label))).click()
    p=sub/name;e.value.save_as(str(p));r['exports'][name]={'sha':sha(p),'bytes':p.stat().st_size};return p
   def normal(prefix):return {ext:save(label,prefix+'.'+ext)for label,ext in [('JSON プロジェクト保存','json'),('SVG図面','svg'),('DXF','dxf'),('什器表CSV','csv')]}
   def guide(readonly=False):
    if args.lane=='B':return body.locator('[data-role=inspector-operation-guide]')
    return body.locator('section.panel-block').filter(has=page.get_by_role('heading',name='閲覧ガイド'if readonly else'操作ガイド',exact=True))
   def snap(name):page.wait_for_timeout(120);page.screenshot(path=str(sub/(name+'.png')))
   def view_transform():return svg.locator(':scope > g[transform]').first.get_attribute('transform')
   def deselect():
    close_right();svg.focus();page.keyboard.press('Escape');right('編集');body.evaluate('e=>e.scrollTop=0')
   def select_existing():
    close_right();f=page.locator('#floorplan-editor-fixture-'+doc['fixtures'][0]['id']);f.focus();f.press('Enter');right('編集')
   def geom(g):
    return g.evaluate("""g=>{
     const box=e=>{const b=e.getBoundingClientRect();return {left:b.left,top:b.top,right:b.right,bottom:b.bottom,width:b.width,height:b.height}};
     const p=document.querySelector('#right-tabpanel'),l=document.querySelector('.asset-library-block'),s=g.querySelector('summary'),rows=[...g.querySelectorAll('li')];
     const b=box(p),cats=[...l.querySelectorAll(':scope > details > summary')].map(x=>({name:x.innerText,...box(x)}));
     const heading=box(l.querySelector('h2'));
     return {guide:box(g),summary:s?box(s):null,library:box(l),heading,body:b,bodyClient:p.clientWidth,bodyScroll:p.scrollWidth,scrollTop:p.scrollTop,visibleRows:rows.filter(x=>x.getClientRects().length).length,categories:cats,visibleCategories:cats.filter(x=>x.top>=b.top-1&&x.bottom<=b.bottom+1).map(x=>x.name),pageWidth:document.documentElement.scrollWidth};
    }""")
   def bounds(k,g):
    m=geom(g);ck(k+'-bounds',m['bodyScroll']<=m['bodyClient']+1 and m['pageWidth']<=w+1 and m['guide']['left']>=m['body']['left']-1 and m['guide']['right']<=m['body']['right']+1,m);return m
   def guide_text(g,expected):
    ck(('viewing'if expected==viewing else 'editing')+'-copy-exact',g.locator('li').all_text_contents()==expected)
   def expandcheck(g,readonly=False):
    prefix='view'if readonly else'edit';expected=viewing if readonly else editing
    if args.lane=='B':
     s=g.locator('summary');ck(prefix+'-closed',g.get_attribute('open') is None and not g.locator('li').first.is_visible());ck(prefix+'-summary44',s.bounding_box()['height']>=43.5)
     pre=view_transform();s.focus();page.keyboard.press('Enter');ck(prefix+'-enter-opens',g.get_attribute('open')is not None);guide_text(g,expected);ck(prefix+'-visible-full',g.locator('li').count()==len(expected)and all(x.is_visible()for x in g.locator('li').all()));snap(prefix+'-expanded')
     s.focus();page.keyboard.press('Space');ck(prefix+'-space-closes',g.get_attribute('open')is None);ck(prefix+'-no-pan',pre==view_transform())
     # Native summary participates in Tab order; candidate has one extra tab
     # stop only, and focus proceeds to the library's first existing disclosure.
     s.focus();page.keyboard.press('Tab');ck(prefix+'-tab-to-library',page.evaluate("document.activeElement?.closest('.asset-library-block')!==null"))
     page.keyboard.press('Shift+Tab');ck(prefix+'-shift-tab-back',s.evaluate('e=>document.activeElement===e'))
    else:guide_text(g,expected);ck(prefix+'-old-visible-full',g.locator('li').count()==len(expected)and all(x.is_visible()for x in g.locator('li').all()))
   def search():
    focus=library.locator(':scope > details > summary').first;focus.focus();page.keyboard.press('/')
    s=page.get_by_role('searchbox',name='実寸プリセットを検索',exact=True);s.wait_for(state='visible');ck('slash-focus-'+str(len(r['checks'])),s.evaluate('e=>document.activeElement===e'));s.fill('MBRC-620')
    q=page.locator('[data-asset-preset="'+preset+'"]');q.wait_for(state='visible');return s,q
   def history(key):
    close_right();svg.focus();page.keyboard.press(key);page.wait_for_timeout(120)
   try:
    page.goto('http://127.0.0.1:'+str(srv.server_address[1]));load(source)
    before=normal('before');d0=canon(before['json']);ck('loaded-original-exact',d0=={k:v for k,v in doc.items()if k!='updatedAt'})
    right('編集');body.evaluate('e=>e.scrollTop=0');g=guide();g.wait_for(state='visible');ck('unselected-guide',g.count()==1);m=bounds('initial',g);r['initial']=m;snap('01-default')
    if args.lane=='B':
     bm=base['runs'][str(w)]['initial'];reduction=bm['guide']['height']-m['guide']['height'];gain=bm['library']['top']-m['library']['top'];r['density']={'guideReductionPx':reduction,'libraryGainPx':gain,'libraryVisibleCategories':m['visibleCategories']}
     ck('initial-height-reduction',reduction>=(200 if w==1440 else 120),r['density']);ck('initial-library-top-gain',gain>=(200 if w==1440 else 120),r['density'])
     if w==1440:ck('desktop-guide64',m['guide']['height']<=64)
     ck('library-first-viewport',m['heading']['top']>=m['body']['top']-1 and m['heading']['bottom']<=m['body']['bottom']+1 and len(m['visibleCategories'])>=1,m)
    expandcheck(g);select_existing();ck('guide-absent-selected',guide().count()==0);deselect();g=guide();ck('deselected-guide-return',g.count()==1)
    if args.lane=='B':ck('deselection-default-closed',g.get_attribute('open')is None)
    # Disclosure/selection cycles are no-op document changes.
    noop=normal('noop')
    for ext in before:ck('noop-byte:'+ext,before[ext].read_bytes()==noop[ext].read_bytes())
    right('編集');s,q=search();ck('catalog-preset-enabled',q.is_enabled());snap('02-search')
    # Use ordinary result keyboard path: ArrowDown from search, result Enter.
    s.focus();page.keyboard.press('ArrowDown');ck('catalog-result-focus',q.evaluate('e=>document.activeElement===e'));page.keyboard.press('Enter')
    page.wait_for_timeout(180);ck('placement-selected',body.locator('.selected-properties').count()==1);snap('03-placement')
    placed=save('JSON プロジェクト保存','placed.json');dp=canon(placed);norm,foot=added_normalized(d0,dp);r['placementNormalized']=norm;r['placedFixture']=foot
    ck('one-real-placement',len(dp['fixtures'])==12);ck('existing-fixtures-exact',all(next(x for x in dp['fixtures']if x['id']==f['id'])==f for f in d0['fixtures']))
    history('Control+z');undo=save('JSON プロジェクト保存','undo.json');ck('one-undo-exact',canon(undo)==d0)
    history('Control+y');redo=save('JSON プロジェクト保存','redo.json');ck('one-redo-exact',canon(redo)==dp)
    history('Control+z');restored=normal('restored')
    for ext in before:ck('restored-byte:'+ext,before[ext].read_bytes()==restored[ext].read_bytes())
    # Viewing mode keeps selection/search enabled and placement disabled.
    close_right();svg.focus();page.keyboard.press('Escape');page.locator('button[data-group-value="viewing"]').click();right('情報');body.evaluate('e=>e.scrollTop=0');g=guide(True);g.wait_for(state='visible');expandcheck(g,True)
    s,q=search();ck('viewing-add-disabled',q.is_disabled());snap('04-viewing-protected');s.press('Escape');close_right()
    page.locator('button[data-group-value="editing"]').click();right('編集')
    # Separate locked input; workspace readOnly, no writes from guide or search.
    load(locked_path);locked_before=save('JSON プロジェクト保存','locked-before.json');ck('actual-level-locked',canon(locked_before)['levels'][0]['locked'])
    right('編集');body.evaluate('e=>e.scrollTop=0');g=guide(True);g.wait_for(state='visible')
    if args.lane=='B':ck('locked-guide-default-closed',g.get_attribute('open') is None);g.locator('summary').click()
    ck('locked-guide-copy-exact',g.locator('li').all_text_contents()==viewing)
    s,q=search();ck('locked-add-disabled',q.is_disabled());locked_after=save('JSON プロジェクト保存','locked-after.json');ck('locked-no-write',locked_before.read_bytes()==locked_after.read_bytes())
    if base:
     br=base['runs'][str(w)];ck('cross-placement-exact-normalized',r['placementNormalized']==br['placementNormalized'])
     for name,v in r['exports'].items():
      if name in ('placed.json','redo.json'):continue # generated fixture/type IDs only, compared above
      ck('baseline-byte:'+name,v==br['exports'][name])
     if args.lane=='A1':ck('baseline-repeat-layout',m==br['initial'])
    ck('no-page-errors',not r['errors'])
   except Exception as e:r['errors'].append(str(e));r['traceback']=traceback.format_exc();snap('HOLD')
   finally:ctx.close();(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
 finally:b.close();srv.shutdown();srv.server_close()
report['pass']=len(report['runs'])==len(args.widths) and all(not r['errors'] and all(r['checks'].values())for r in report['runs'].values())
(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));print(json.dumps({'pass':report['pass'],'checks':sum(len(r['checks'])for r in report['runs'].values()),'errors':{k:r['errors']for k,r in report['runs'].items()if r['errors']}},ensure_ascii=False));raise SystemExit(0 if report['pass']else 1)
