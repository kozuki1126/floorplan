"""Left project-generation disclosure actual A/B (CPU 2D, no WebGL).
Run sequentially --mode baseline then --mode candidate with exactly the same --input;
for candidate supply --baseline-receipt. Test fixtures are local disposable contexts."""
import argparse, hashlib, json, re, traceback, threading, http.server, socketserver, functools
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
a=argparse.ArgumentParser()
a.add_argument('dist',type=Path);a.add_argument('--expected-build-sha',required=True)
a.add_argument('--mode',choices=['baseline','candidate'],required=True)
a.add_argument('--input',type=Path,default=Path('/tmp/nkb120-drawing-candidate/actual-2d-p3i-v3/loaded.json'))
a.add_argument('--out',type=Path,required=True);a.add_argument('--baseline-receipt',type=Path)
args=a.parse_args();out=args.out;out.mkdir(parents=True,exist_ok=True)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(args.dist/'index.html')==args.expected_build_sha
doc=json.loads(args.input.read_text());assert len(doc['fixtures'])==11 and len(doc['zones'])==4
empty=json.loads(json.dumps(doc));empty['project']['id']='qa-left-disclosure-empty';empty['project']['name']='QA 空プラン'
empty['project'].pop('planningReference',None)
for k in ['zones','fixtures','walls','openings','ceilings','obstacles','assets','fixtureTypes','underlays','verticalConnections']:empty[k]=[]
emptyfile=out/'synthetic-empty.json';emptyfile.write_text(json.dumps(empty,ensure_ascii=False))
locked=json.loads(json.dumps(doc));locked['project']['id']='qa-left-disclosure-locked';locked['levels'][0]['locked']=True
lockedfile=out/'synthetic-locked.json';lockedfile.write_text(json.dumps(locked,ensure_ascii=False))
base=json.loads(args.baseline_receipt.read_text()) if args.baseline_receipt else None
if args.mode=='candidate':assert base and base['pass'] and base['inputSha256']==sha(args.input)
r={'mode':args.mode,'buildSha256':args.expected_build_sha,'inputSha256':sha(args.input),'checks':{},'details':{},'errors':[],'widths':{}}
def check(k,v,d=None):
 r['checks'][k]=bool(v)
 if d is not None:r['details'][k]=d
 assert v,k+': '+str(d)
def canonical(p):return {k:v for k,v in json.loads(p.read_text()).items() if k!='updatedAt'}
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(args.dist.resolve())))
threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/tmp/gk-chromium/chromium',headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage'])
 try:
  for w,h in [(1440,900),(390,844),(320,720)]:
   c=b.new_context(viewport={'width':w,'height':h},accept_downloads=True);page=c.new_page();page.set_default_timeout(25000)
   page.on('pageerror',lambda e:r['errors'].append(str(e)))
   prefix=str(w)+':';sub=out/str(w);sub.mkdir(exist_ok=True)
   def ck(k,v,d=None):check(prefix+k,v,d)
   def btn(name):return page.get_by_role('button',name=name,exact=True)
   def close_left():
    d=page.get_by_role('dialog',name='プロジェクト条件とゾーン',exact=True)
    if d.count() and d.is_visible():d.get_by_role('button',name='条件パネルを閉じる',exact=True).click()
   def close_right():
    d=page.get_by_role('dialog',name='編集と検証',exact=True)
    if d.count() and d.is_visible():d.get_by_role('button',name='編集パネルを閉じる',exact=True).click()
    elif w==1440:
     q=btn('編集パネルを閉じる')
     if q.count() and q.is_visible():q.click()
   def left():
    close_right()
    q=btn('条件パネルを開く')
    if q.count() and q.is_visible():q.click()
    page.locator('.sidebar').wait_for(state='visible')
   def output():
    close_left()
    q=btn('編集パネルを開く')
    if q.count() and q.is_visible():q.click()
    page.get_by_role('tab',name='出力',exact=True).click()
   def download(label,name):
    output()
    with page.expect_download(timeout=60000) as d:page.get_by_role('button',name=re.compile('^'+re.escape(label))).click()
    p=sub/name;d.value.save_as(str(p));return p
   def pack(tag):
    return {label:download(label,tag+'-'+ext)for label,ext in [('JSON プロジェクト保存','plan.json'),('SVG図面','plan.svg'),('DXF','plan.dxf'),('什器表CSV','fixtures.csv'),('面積表CSV','zones.csv')]}
   def import_doc(p):
    output()
    with page.expect_file_chooser() as f:btn('JSONを読み込む').click()
    f.value.set_files(str(p))
    btn('読み込んで置き換える').click()
    expect(page.get_by_text('「'+p.name+'」を読み込みました',exact=True)).to_be_visible()
    close_right()
   def cap(name):
    page.wait_for_timeout(160);page.screenshot(path=str(sub/(name+'.png')))
   def disclosure():return page.locator('[data-role=project-generation-disclosure]')
   def summary():return disclosure().locator('summary')
   def opened():return disclosure().get_attribute('open') is not None
   names=['初期レイアウト生成','什器自動配置','間仕切・建具を補完']
   def action(name):return page.locator('.project-generation-actions').get_by_role('button',name=name,exact=True)
   def measure():
    return page.locator('.sidebar').evaluate("""s=>{
      s.scrollTop=0;const card=s.querySelector('fieldset.panel-block'),list=s.querySelector('.zone-list');list.scrollTop=0;
      const sb=s.getBoundingClientRect(),lb=list.getBoundingClientRect(),cb=card.getBoundingClientRect();
      const r=e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height,bottom:b.bottom,right:b.right}};
      const rows=[...list.querySelectorAll('.zone-item')].map(e=>{const b=r(e);return {...b,full:b.y>=Math.max(sb.top,lb.top,0)-1&&b.bottom<=Math.min(sb.bottom,lb.bottom,innerHeight)+1}});
      return {cardHeight:cb.height,sidebar:r(s),zoneList:r(list),rows,visibleRows:rows.filter(x=>x.full).length,sidebarScrollHeight:s.scrollHeight,sidebarClientHeight:s.clientHeight,scrollWidth:s.scrollWidth,clientWidth:s.clientWidth,viewportWidth:innerWidth};
    }""")
   page.goto('http://127.0.0.1:'+str(srv.server_address[1]))
   page.locator('button[data-group-value=plan]').click()
   import_doc(args.input);before=pack('before');ck('import11zones4',len(canonical(before['JSON プロジェクト保存'])['fixtures'])==11 and len(canonical(before['JSON プロジェクト保存'])['zones'])==4)
   close_right();left();page.get_by_role('button',name='図面全体を表示').click() if w==1440 else None
   page.wait_for_timeout(100);m=measure();r['widths'][str(w)]={'default':m}
   ck('bounded',m['scrollWidth']<=m['clientWidth']+1 and m['sidebar']['right']<=w+1,m)
   cap('default')
   if args.mode=='candidate':
    ck('initialCollapsed',not opened())
    ck('actionsHidden',all(action(x).count()==0 for x in names))
    box=summary().bounding_box();ck('summary44',box['height']>=44 and box['width']>=44,box)
    ck('summaryName',page.get_by_role('button',name='レイアウト生成・自動配置',exact=True).count()==1 or summary().get_attribute('aria-label')=='レイアウト生成・自動配置')
    old=base['widths'][str(w)]['default'];delta=old['cardHeight']-m['cardHeight'];r['widths'][str(w)]['cardReductionPx']=delta
    ck('cardReduction70',delta>=70,delta)
    if w==1440:ck('all4ZonesVisible',m['visibleRows']==4,m)
    summary().focus();summary().press('Enter');expect(disclosure()).to_have_attribute('open','')
    page.keyboard.press('Tab')
    ck('keyboardFirstAction',action(names[0]).evaluate('e=>document.activeElement===e'))
    page.keyboard.press('Shift+Tab');ck('keyboardBackSummary',summary().evaluate('e=>document.activeElement===e'))
    cap('expanded')
    if w!=1440:
     for n in names:
      q=action(n).bounding_box();ck('action44-'+n,q['height']>=44 and q['width']>=44,q)
    summary().press('Space');ck('keyboardClosed',not opened())
    summary().click();ck('clickOpen',opened())
   else:
    ck('baselineActionsVisible',all(action(x).is_visible()for x in names))
   for name,title in [(names[0],'現在階をテンプレートで置き換えますか？'),(names[1],'什器を自動配置で置き換えますか？')]:
    action(name).click();dlg=page.get_by_role('dialog',name=title,exact=True);expect(dlg).to_be_visible();cap('cancel-'+str(names.index(name)));dlg.get_by_role('button',name='キャンセル',exact=True).click();expect(dlg).not_to_be_visible()
   if args.mode=='candidate':summary().click();ck('manualClose',not opened())
   zone=page.locator('.zone-item').first;zone.click();ck('zoneSelected','active'in(zone.get_attribute('class')or'').split())
   after=pack('after')
   for label in before:ck('uiOnlyExact-'+label,before[label].read_bytes()==after[label].read_bytes(),[sha(before[label]),sha(after[label])])
   close_right();left()
   if args.mode=='candidate' and not opened():summary().click()
   action(names[1]).click();btn('自動配置する').click()
   generated=download('JSON プロジェクト保存','generated.json')
   ck('generationActuallyChanged',canonical(generated)['fixtures']!=canonical(before['JSON プロジェクト保存'])['fixtures'])
   close_right();close_left();btn('元に戻す').click()
   undo=download('JSON プロジェクト保存','undo.json');ck('undoExact',canonical(undo)==canonical(before['JSON プロジェクト保存']))
   close_right();close_left();btn('やり直す').click()
   redo=download('JSON プロジェクト保存','redo.json');ck('redoExact',canonical(redo)==canonical(generated))
   # Current view may be different; manual disclosure does not persist. New ID resets.
   import_doc(emptyfile);left()
   if args.mode=='candidate':ck('emptyOpened',opened())
   ck('emptyActionsVisible',all(action(n).is_visible() for n in names));cap('empty')
   action(names[0]).click()
   expect(page.locator('.zone-item').first).to_be_visible(timeout=30000)
   if args.mode=='candidate':ck('sameProjectGenerationRetainsOpen',opened())
   cap('empty-after-generate')
   import_doc(args.input);left()
   if args.mode=='candidate':ck('differentExistingProjectResetsClosed',not opened())
   # Viewing mode protects data but zone selection works. Mode switch requires drawer close.
   close_left();page.locator('button[data-group-value=viewing]').click();left()
   if args.mode=='candidate' and not opened():summary().click()
   ck('viewingActionsDisabled',all(action(n).is_disabled()for n in names))
   page.locator('.zone-item').first.click();ck('viewingZoneSelection','active'in(page.locator('.zone-item').first.get_attribute('class')or'').split())
   cap('viewing')
   close_left();page.locator('button[data-group-value=editing]').click()
   import_doc(lockedfile);left()
   if args.mode=='candidate' and not opened():summary().click()
   ck('lockedActionsDisabled',all(action(n).is_disabled()for n in names));cap('locked')
   ck('noWebGL',page.locator('canvas[aria-label="店舗3Dプレビュー"]').count()==0)
   c.close()
  check('noErrors',not r['errors'],r['errors']);r['pass']=True
 except Exception as e:
  r['pass']=False;r['failure']=str(e);r['traceback']=traceback.format_exc()
  try:cap('HOLD')
  except:pass
 finally:b.close();srv.shutdown();srv.server_close()
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2))
print(json.dumps({'pass':r['pass'],'failure':r.get('failure'),'checks':len(r['checks']),'widths':r['widths']},ensure_ascii=False))
raise SystemExit(0 if r['pass']else 2)
