"""Basic placement actual Chromium 2D; no real-device/IME/GPU certification."""
import argparse,hashlib,json,re,threading,http.server,socketserver,functools,traceback
from pathlib import Path
from playwright.sync_api import sync_playwright
a=argparse.ArgumentParser();a.add_argument('dist',type=Path);a.add_argument('--expected-build',required=True);a.add_argument('--lane',choices=['A0','B'],required=True);a.add_argument('--baseline-receipt',type=Path);a.add_argument('--out',type=Path,required=True);a.add_argument('--widths',nargs='+',type=int,choices=[1440,390,320],default=[1440,390,320]);args=a.parse_args()
out=args.out.resolve();out.mkdir(parents=True,exist_ok=False)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(args.dist/'index.html')==args.expected_build
if args.lane=='A0':assert args.expected_build=='d8650950e84709a93f5da917b731c1b6dd51d63c4839dd6a3788f4d1bc414b17'
source=Path('/tmp/nkb120-drawing-candidate/actual-2d-p3i-v3/loaded.json');assert sha(source)=='e5e58e0f5fb2c102c5056fc69f12846f1d1f44035853aa361e84e67166042ca7';doc=json.loads(source.read_text());assert doc['project']['id']=='business-sample-bakery-nkb120-display-trial' and len(doc['fixtures'])==11 and len(doc['zones'])==4

preset='maruzen-mbrc620'
report={'scope':'Actual Chromium 2D selected fixture reorder; temporary MBRC-620 placement and edits only','lane':args.lane,'build':args.expected_build,'widths':args.widths,'sourceSha':sha(source),'clock':'2026-12-25T13:35:00.000Z','runs':{},'pass':False}
base=json.loads(args.baseline_receipt.read_text())if args.baseline_receipt else None
if args.lane=='B':assert base and base['pass'] and all(base[k]==report[k]for k in ('widths','sourceSha','clock'))
def canon(p):d=json.loads(p.read_text());d.pop('updatedAt',None);return d
def norm(x,mp):
 if isinstance(x,str):return mp.get(x,x)
 if isinstance(x,list):return [norm(v,mp)for v in x]
 if isinstance(x,dict):return {mp.get(k,k):norm(v,mp)for k,v in x.items()}
 return x
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(args.dist.resolve())));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright()as pw:
 b=pw.chromium.launch(executable_path='/tmp/gk-chromium/chromium',headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage'])
 try:
  for w in args.widths:
   h={1440:900,390:844,320:720}[w];sub=out/str(w);sub.mkdir();r={'checks':{},'queries':{},'errors':[],'exports':{},'metrics':{}};report['runs'][str(w)]=r
   ctx=b.new_context(viewport={'width':w,'height':h},accept_downloads=True,reduced_motion='reduce');page=ctx.new_page();page.clock.set_fixed_time(report['clock']);page.set_default_timeout(20000);page.on('pageerror',lambda e:r['errors'].append(str(e)))
   body=page.locator('#right-tabpanel');library=page.locator('.asset-library-block');svg=page.locator('.editor2d-svg');search=page.get_by_role('searchbox',name='実寸プリセットを検索',exact=True);results=page.locator('#asset-preset-results')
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
     drawer=page.locator('.right-panel[role="dialog"]')
     if drawer.count()and drawer.is_visible():drawer.get_by_role('button',name='編集パネルを閉じる',exact=True).click()
     drawer.wait_for(state='hidden');page.locator('.panel-scrim').wait_for(state='hidden')
   def save(label,name):
    right('出力')
    with page.expect_download(timeout=45000)as e:page.get_by_role('button',name=re.compile('^'+re.escape(label))).click()
    p=sub/name;e.value.save_as(str(p));r['exports'][name]={'sha':sha(p),'bytes':p.stat().st_size};return p
   def normal(prefix):return {ext:save(label,prefix+'.'+ext)for label,ext in [('JSON プロジェクト保存','json'),('SVG図面','svg'),('DXF','dxf'),('什器表CSV','csv')]}
   def open_search(mode='編集'):
    right(mode);library.locator(':scope > details > summary').first.focus();page.keyboard.press('/');search.wait_for(state='visible');ck('slash-focus-'+str(len(r['checks'])),search.evaluate('e=>document.activeElement===e'))
   def query(q):search.fill(q);results.locator('[data-asset-preset]').first.wait_for(state='visible')
   def snap(name,loc=None):
    if loc:loc.scroll_into_view_if_needed()
    page.wait_for_timeout(120);page.screenshot(path=str(sub/(name+'.png')))
   def history(key):close_right();svg.focus();page.keyboard.press(key);page.wait_for_timeout(120)

   panel=page.locator('.selected-properties')
   fields=['名称','X','Y','幅','奥行','高さ','回転角度（30°刻み）']
   def field(label):
    if label=='回転角度（30°刻み）':return panel.locator('[data-role="basic-fixture-angle-input"]')
    return panel.locator('label.field').filter(has=page.get_by_text(label,exact=True)).locator('input')
   def edit():
    right('編集');panel.wait_for(state='visible')
   def reset():
    body.evaluate('e=>e.scrollTop=0');page.wait_for_timeout(100)
   def info(l):
    return l.evaluate("""e=>{const a=e.getBoundingClientRect(),b=document.querySelector('#right-tabpanel'),r=b.getBoundingClientRect();return {top:a.top,bottom:a.bottom,height:a.height,width:a.width,offset:a.top-r.top+b.scrollTop,scroll:b.scrollTop,visible:a.top>=r.top-1&&a.bottom<=r.bottom+1&&a.left>=r.left-1&&a.right<=r.right+1,active:e===document.activeElement,overflow:b.scrollWidth>b.clientWidth+1}}""")
   def metrics():
    edit();reset();m={}
    env=panel.get_by_role('status',name='回転後図面外形とFL',exact=True);dup=panel.get_by_label('床置き精密複製方向',exact=True)
    m['warning']=info(env);m['warningText']=env.inner_text();m['duplicate']=info(dup)
    m['unit']=info(panel.get_by_label('什器寸法の入力単位',exact=True));m['anchor']=info(panel.get_by_label('什器座標基準',exact=True))
    snap('01-selected-top')
    for label in fields:
     loc=field(label);ck('single-field:'+label,loc.count()==1)
     reset();before=info(loc);loc.focus();page.wait_for_timeout(100);after=info(loc)
     ck('focused-visible:'+label,after['active'] and after['visible'] and not after['overflow'],after)
     m[label]={'before':before,'focus':after,'value':loc.input_value(),'disabled':loc.is_disabled()}
     if label=='X':snap('02-X-focused')
    ck('basic-group-order',panel.get_by_role('group',name='基本配置',exact=True).count()==(1 if args.lane=='B' else 0))
    ck('warning-first',m['warning']['offset']<m['X']['before']['offset'])
    if args.lane=='B':
     ck('basic-before-duplicate',max(m[k]['before']['offset']for k in fields)<m['duplicate']['offset'])
     old=base['runs'][str(w)]['placementMetrics'];ck('warning-content-and-position',old['warningText']==m['warningText'] and abs(old['warning']['offset']-m['warning']['offset'])<=1)
     for label in fields:ck('same-input:'+label,m[label]['value']==old[label]['value'] and m[label]['disabled']==old[label]['disabled'])
     for label in ['X','Y','幅','奥行','高さ']:
      reduction=old[label]['focus']['scroll']-m[label]['focus']['scroll'];ck('focus-scroll-reduction:'+label,reduction>=(250 if w==1440 else 120),reduction)
    else:ck('baseline-duplicate-before-basic',m['duplicate']['offset']<m['X']['before']['offset'])
    r['placementMetrics']=m
    # Native sequential focus for the contiguous coordinate group; do not synthesize focus except the starting input.
    field('X').focus()
    for key in ['Y','幅','奥行','高さ']:
     page.keyboard.press('Tab');ck('coordinate-tab:'+key,info(field(key))['active'] and info(field(key))['visible'])
   try:
    page.goto('http://127.0.0.1:'+str(srv.server_address[1]));right('出力');page.locator('input[type=file][accept*="json"]').set_input_files(str(source));btn('読み込んで置き換える').click();right('編集');close_right();page.locator('button[data-group-value="plan"]').click();btn('図面全体を表示').click()
    before=normal('before');d0=canon(before['json']);ck('source-exact',d0=={k:v for k,v in doc.items()if k!='updatedAt'})
    open_search();query('MBRC-620');search.focus();page.keyboard.press('ArrowDown');ck('actual-preset-focus',page.evaluate("document.activeElement?.dataset.assetPreset")==preset);page.keyboard.press('Enter');page.wait_for_timeout(140)
    placed=canon(save('JSON プロジェクト保存','placed.json'));oldids={f['id']:f for f in d0['fixtures']};newids={f['id']:f for f in placed['fixtures']};delta=set(newids)-set(oldids);ck('one-placement',len(delta)==1 and all(newids[k]==v for k,v in oldids.items()))
    fid=next(iter(delta));f0=newids[fid];ck('exact-preset',f0['assetPresetId']==preset and f0['fixtureTypeId']=='type_'+fid and f0['placementMode']=='floor')
    mp={fid:'QA_NEW_FIXTURE',f0['fixtureTypeId']:'QA_NEW_TYPE'}
    r['states']={'placed':norm(placed,mp)}
    def fixture(d):return next(f for f in d['fixtures']if f['id']==fid)
    def read(name):
     d=canon(save('JSON プロジェクト保存',name+'.json'));ck(name+'-old-fixtures-exact',all(next(f for f in d['fixtures']if f['id']==k)==v for k,v in oldids.items()))
     r['states'][name]=norm(d,mp);return d
    metrics()
    current=placed
    edit();unit=panel.get_by_label('什器寸法の入力単位',exact=True);unit.select_option('mm');anchor=panel.get_by_label('什器座標基準',exact=True);anchor.select_option('corner')
    ck('unit-anchor-no-model',read('unit')==current)
    def commit(label,value,anchorMode='corner'):
     edit();panel.get_by_label('什器寸法の入力単位',exact=True).select_option('mm');panel.get_by_label('什器座標基準',exact=True).select_option(anchorMode);loc=field(label);loc.fill(value);loc.press('Enter');page.wait_for_timeout(120)
    def apply(name,label,value,key,expected):
     global current
     prev=current;commit(label,value,'center' if name.startswith('center') else 'corner');after=read(name);f=fixture(after)
     ck(name+'-new-value',abs(f[key]-expected)<1e-9,(f[key],expected))
     if key in ('width','depth') and name.startswith('center'):
      for a,b in [('x','width'),('y','depth')]:ck(name+'-center-fixed-'+a,abs((f[a]+f[b]/2)-(fixture(prev)[a]+fixture(prev)[b]/2))<1e-9)
     # Each actual edit is one undo step; redo restores exact document and identity.
     history('Control+z');ck(name+'-undo',read(name+'-undo')==prev)
     history('Control+y');ck(name+'-redo',read(name+'-redo')==after);current=after
     return f
    f=fixture(current);apply('x','X',format(f['x']*1000+.1,'.6f'),'x',f['x']+.0001)
    f=fixture(current);apply('y','Y',format(f['y']*1000-.1,'.6f'),'y',f['y']-.0001)
    edit();panel.get_by_label('什器座標基準',exact=True).select_option('center');ck('center-mode-no-model',read('anchor')==current)
    f=fixture(current);apply('center-width','幅',format(f['width']*1000+.2,'.6f'),'width',f['width']+.0002)
    f=fixture(current);apply('center-depth','奥行',format(f['depth']*1000+.2,'.6f'),'depth',f['depth']+.0002)
    f=fixture(current);apply('height','高さ',format(f['height']*1000+.1,'.6f'),'height',f['height']+.0001)
    for n,label,value in [('invalid-min','幅','0'),('invalid-blank','奥行',''),('invalid-angle','回転角度（30°刻み）','')]:
     edit();old=field(label).input_value();commit(label,value);ck(n+'-restored',field(label).input_value()==old and field(label).get_attribute('aria-invalid')=='true');ck(n+'-no-write',read(n)==current)
    f=fixture(current);angle=(f['rotation']+60)%360;apply('angle','回転角度（30°刻み）',str(angle),'rotation',angle)
    edit();snap('03-edited');btn('什器をロック').click();locked=read('locked');ck('lock-on',fixture(locked)['locked'] is True)
    edit();ck('lock-warning',panel.locator('#selected-element-lock-hint').is_visible())
    ck('locked-all-basic',all(field(k).is_disabled()for k in fields) and panel.get_by_label('什器座標基準',exact=True).is_disabled() and panel.get_by_label('什器寸法の入力単位',exact=True).is_disabled())
    snap('04-locked');btn('什器のロックを解除').click();ck('unlock-exact',read('unlocked')==current)
    # Read-only real mode; selected fixture may be in information tab even after switching.
    close_right();page.locator('button[data-group-value="viewing"]').click();right('情報');panel.wait_for(state='visible')
    ck('viewing-basic-disabled',all(field(k).is_disabled()for k in fields));snap('05-viewing')
    close_right();page.locator('button[data-group-value="editing"]').click();ck('viewing-no-write',read('viewing')==current)
    # Undo unlock+lock and six edits, then temporary placement. Actual full revert.
    for i in range(9):history('Control+z')
    restored=normal('restored')
    for ext in before:ck('restored-normal-byte:'+ext,before[ext].read_bytes()==restored[ext].read_bytes())
    if base:
     br=base['runs'][str(w)]
     ck('all-cross-edit-states-exact',br['states']==r['states'])
     for name in ['before','restored']:
      for ext in ['json','svg','dxf','csv']:ck('normal-baseline-byte:'+name+'.'+ext,r['exports'][name+'.'+ext]==br['exports'][name+'.'+ext])
    ck('no-page-errors',not r['errors'])
   except Exception as e:r['errors'].append(str(e));r['traceback']=traceback.format_exc();snap('HOLD')
   finally:ctx.close();(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
 finally:b.close();srv.shutdown();srv.server_close()
report['pass']=len(report['runs'])==len(args.widths)and all(not r['errors']and all(r['checks'].values())for r in report['runs'].values())
(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));print(json.dumps({'pass':report['pass'],'checks':sum(len(r['checks'])for r in report['runs'].values()),'errors':{k:r['errors']for k,r in report['runs'].items()if r['errors']}},ensure_ascii=False));raise SystemExit(0 if report['pass']else 1)
