"""Combined left density + single outer scroll A/B. Local disposable Chromium 2D.
Baseline and candidate must use exactly the same input and width scope; no WebGL."""
import argparse, hashlib, json, re, traceback, threading, http.server, socketserver, functools
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from PIL import Image, ImageChops
a=argparse.ArgumentParser()
a.add_argument('dist',type=Path);a.add_argument('--expected-build-sha',required=True)
a.add_argument('--mode',choices=['baseline','candidate'],required=True)
a.add_argument('--input',type=Path,default=Path('/tmp/nkb120-drawing-candidate/actual-2d-p3i-v3/loaded.json'))
a.add_argument('--out',type=Path,required=True);a.add_argument('--baseline-receipt',type=Path)
a.add_argument('--widths',nargs='+',type=int,choices=[1440,1281,1280,390,320],default=[1440,390,320])
a.add_argument('--scopes',nargs='+',choices=['density','scroll'],default=['density','scroll'])
args=a.parse_args();out=args.out.resolve();out.mkdir(parents=True,exist_ok=True)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(args.dist/'index.html')==args.expected_build_sha
doc=json.loads(args.input.read_text());assert len(doc['fixtures'])==11 and len(doc['zones'])==4
assert [z['kind']for z in doc['zones']]==['kitchen','checkout','sales','entrance']
kinds=['厨房','レジ','売場','出入口']
template='客席・厨房・レジ動線を軸にした基本構成'
stress=json.loads(json.dumps(doc));stress['project']['id']='qa-left-compact-stress';stress['project']['name']='QA 左条件 正負対照'
stress['project']['facade'].update(style='industrial',materialPreset='brushed-metal',targetGlazingRatio=.92)
for i,n in enumerate([kinds[0],kinds[1]+' z2','LongZoneName_'+('ABCDEFGHIJKLMN'*8),'独自名称・'+('長い日本語ゾーン名'*5)]):stress['zones'][i]['name']=n
stress['zones'][0]['required']=True;stress['zones'][0]['locked']=True
stressfile=out/'synthetic-stress.json';stressfile.write_text(json.dumps(stress,ensure_ascii=False))
locked=json.loads(json.dumps(doc));locked['project']['id']='qa-left-density-locked';locked['levels'][0]['locked']=True
lockedfile=out/'synthetic-locked.json';lockedfile.write_text(json.dumps(locked,ensure_ascii=False))
base=json.loads(args.baseline_receipt.read_text())if args.baseline_receipt else None
if args.mode=='candidate':assert base and base['pass']and base['inputSha256']==sha(args.input)and base['scopeWidths']==args.widths and base['scopes']==args.scopes
r={'mode':args.mode,'scopeWidths':args.widths,'scopes':args.scopes,'buildSha256':args.expected_build_sha,'inputSha256':sha(args.input),'checks':{},'details':{},'errors':[],'widths':{}}
def check(k,v,d=None):
 r['checks'][k]=bool(v)
 if d is not None:r['details'][k]=d
 assert v,k+': '+str(d)
def canonical(p):return {k:v for k,v in json.loads(p.read_text()).items()if k!='updatedAt'}
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(args.dist.resolve())))
threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright()as pw:
 b=pw.chromium.launch(executable_path='/tmp/gk-chromium/chromium',headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage'])
 try:
  for w,h in [(1440,900),(1281,900),(1280,900),(390,844),(320,720)]:
   if w not in args.widths:continue
   modal=w<=1280;c=b.new_context(viewport={'width':w,'height':h},accept_downloads=True)
   page=c.new_page();page.set_default_timeout(30000);page.on('pageerror',lambda e:r['errors'].append(str(e)))
   prefix=str(w)+':';sub=out/str(w);sub.mkdir(exist_ok=True)
   metrics={};r['widths'][str(w)]=metrics
   def ck(k,v,d=None):check(prefix+k,v,d)
   def btn(n):return page.get_by_role('button',name=n,exact=True)
   def side():return page.locator('.sidebar')
   def zones():return side().locator('.zone-item')
   def left_dialog():return page.get_by_role('dialog',name='プロジェクト条件とゾーン',exact=True)
   def close_left():
    q=left_dialog()
    if q.count()and q.is_visible():q.get_by_role('button',name='条件パネルを閉じる',exact=True).click()
   def close_right():
    q=page.get_by_role('dialog',name='編集と検証',exact=True)
    if q.count()and q.is_visible():q.get_by_role('button',name='編集パネルを閉じる',exact=True).click()
    elif not modal:
     q=btn('編集パネルを閉じる')
     if q.count()and q.is_visible():q.click()
   def left():
    close_right();q=btn('条件パネルを開く')
    if q.count()and q.is_visible():q.click()
    side().wait_for(state='visible')
   def output():
    close_left();q=btn('編集パネルを開く')
    if q.count()and q.is_visible():q.click()
    page.get_by_role('tab',name='出力',exact=True).click()
   def download(label,name):
    output()
    with page.expect_download(timeout=60000)as d:page.get_by_role('button',name=re.compile('^'+re.escape(label))).click()
    p=sub/name;d.value.save_as(str(p));return p
   def pack(tag):
    return {label:download(label,tag+'-'+ext)for label,ext in [('JSON プロジェクト保存','plan.json'),('SVG図面','plan.svg'),('DXF','plan.dxf'),('什器表CSV','fixtures.csv'),('面積表CSV','zones.csv')]}
   def import_doc(p,tag):
    expected=json.loads(p.read_text());output()
    with page.expect_file_chooser()as f:btn('JSONを読み込む').click()
    f.value.set_files(str(p));btn('読み込んで置き換える').click()
    expect(page.get_by_text('「'+p.name+'」を読み込みました',exact=True)).to_be_visible()
    receipt=canonical(download('JSON プロジェクト保存',tag+'-import.json'))
    ck(tag+'-importIdentity',receipt['project']['id']==expected['project']['id']and receipt['project']['name']==expected['project']['name']and len(receipt['zones'])==len(expected['zones'])and len(receipt['fixtures'])==len(expected['fixtures']))
    close_right();left();expect(side().locator('[data-project-field=name]')).to_have_value(expected['project']['name']);expect(zones()).to_have_count(len(expected['zones']))
   def cap(n):
    page.wait_for_timeout(180);page.screenshot(path=str(sub/(n+'.png')))
   def generation():return side().locator('[data-role=project-generation-disclosure]')
   def facade():return side().locator('[data-role=facade-design-panel]')
   def set_closed(d):
    if d.get_attribute('open')is not None:d.locator('summary').click()
   def measure():
    return side().evaluate("""s=>{
      const b=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}};
      const list=s.querySelector('.zone-list'),card=s.querySelector('fieldset.panel-block'),head=s.querySelector('.drawer-dialog-header');
      const sb=b(s),lb=b(list),hb=head?b(head):null;const style=getComputedStyle(list);
      const top=Math.max(sb.y,hb?hb.bottom:sb.y,0,style.overflowY==='visible'?0:lb.y),bottom=Math.min(sb.bottom,innerHeight,style.overflowY==='visible'?innerHeight:lb.bottom);
      const rows=[...list.querySelectorAll('.zone-item')].map(e=>{const r=b(e),x=r.x+r.w/2,y=r.y+r.h/2;
        return {...r,full:r.y>=top-1&&r.bottom<=bottom+1,centerHit:e.contains(document.elementFromPoint(x,y)),focused:document.activeElement===e,text:e.innerText};
      });
      return {cardHeight:b(card).h,sidebar:sb,header:hb,zoneList:lb,rows,visibleRows:rows.filter(x=>x.full).length,listScrollHeight:list.scrollHeight,listClientHeight:list.clientHeight,listScrollTop:list.scrollTop,listOverflowY:style.overflowY,outerScrollHeight:s.scrollHeight,outerClientHeight:s.clientHeight,outerScrollTop:s.scrollTop,scrollWidth:s.scrollWidth,clientWidth:s.clientWidth,listScrollWidth:list.scrollWidth,listClientWidth:list.clientWidth,viewportWidth:innerWidth};
    }""")
   def zero_scroll():
    side().evaluate("s=>{s.scrollTop=0;s.querySelector('.zone-list').scrollTop=0;}")
    page.wait_for_timeout(100)
   def check_summary(tag,short,full,styleval,matval,percent):
    q=facade();s=q.locator('summary');value=q.locator('.disclosure-summary-value')
    met=value.evaluate("""e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e),range=document.createRange();range.selectNodeContents(e);
      return {text:e.textContent,scroll:e.scrollWidth,client:e.clientWidth,h:r.height,whiteSpace:s.whiteSpace,textOverflow:s.textOverflow,rects:[...range.getClientRects()].map(x=>({left:x.left,right:x.right})),left:r.left,right:r.right,title:e.title};}""")
    metrics[tag+'-facade']=met
    if args.mode=='candidate':
     ck(tag+'-shortExact',met['text']==short,met)
     ck(tag+'-fullTitleARIA',met['title']==full and s.get_attribute('aria-label')=='外観・ファサード：'+full)
     ck(tag+'-noTruncation',met['scroll']<=met['client']+1 and met['textOverflow']!='ellipsis'and all(x['left']>=met['left']-1 and x['right']<=met['right']+1 for x in met['rects']),met)
     s.focus();s.press('Space');expect(q).to_have_attribute('open','')
    else:
     ck(tag+'-baselineFullText',met['text']==full,met);s.click()
    # Browser accessibility snapshots identify these wrapping-label selects by role.
    # get_by_label can include descendant option text; exact role names remain stable.
    style=q.get_by_role('combobox',name='意匠スタイル',exact=True)
    material=q.get_by_role('combobox',name='外装材プリセット',exact=True)
    ratio=q.get_by_role('spinbutton',name='目標ガラス比 %',exact=True)
    for field in [style,material,ratio]:expect(field).to_be_visible()
    expect(style).to_have_value(styleval);expect(material).to_have_value(matval);expect(ratio).to_have_value(str(percent))
    ck(tag+'-fullSelectedLabels',style.locator('option:checked').inner_text() in full and material.locator('option:checked').inner_text() in full)
    cap(tag+'-facade-details')
    if args.mode=='candidate':
     s.focus();s.press('Space');expect(q).not_to_have_attribute('open','')
    else:s.click()
   def check_list(tag,stress_case=False):
    left();set_closed(generation());set_closed(facade());zero_scroll()
    m=measure();metrics[tag+'-list-initial']=m
    bounded=m['scrollWidth']<=m['clientWidth']+1 and m['listScrollWidth']<=m['listClientWidth']+1
    metrics[tag+'-bounded']=bounded
    if args.mode=='candidate' or not stress_case:ck(tag+'-bounds',bounded,m)
    # Baseline stress may overflow horizontally: retain this observed metric, do not hide it.
    if args.mode=='candidate'and modal:
     ck(tag+'-naturalNoNested',m['listOverflowY']=='visible'and abs(m['listScrollHeight']-m['listClientHeight'])<=1 and m['listScrollTop']==0 and m['zoneList']['h']>=sum(x['h']for x in m['rows'])+4*(len(m['rows'])-1)-1,m)
     # User wheel on the drawer exposes the list, then wheel over the list itself.
     # The inner list's scroll offset must stay zero and the outer drawer moves.
     sbox=side().bounding_box();page.mouse.move(sbox['x']+sbox['width']/2,sbox['y']+sbox['height']-35)
     for _ in range(8):
      pre=measure()
      y=max(pre['zoneList']['y']+8,pre['header']['bottom']+8)
      if y<min(pre['zoneList']['bottom']-8,pre['sidebar']['bottom']-8)and pre['outerScrollTop']<pre['outerScrollHeight']-pre['outerClientHeight']-4:break
      page.mouse.wheel(0,45);page.wait_for_timeout(120)
     pre=measure();y=max(pre['zoneList']['y']+8,pre['header']['bottom']+8)
     ck(tag+'-wheelPrecondition',y<min(pre['zoneList']['bottom']-8,pre['sidebar']['bottom']-8)and pre['outerScrollTop']<pre['outerScrollHeight']-pre['outerClientHeight']-4,pre)
     page.mouse.move(pre['zoneList']['x']+pre['zoneList']['w']/2,y);page.mouse.wheel(0,100);page.wait_for_timeout(250);post=measure()
     ck(tag+'-wheelOuterOnly',post['outerScrollTop']>pre['outerScrollTop']and post['listScrollTop']==0,[pre['outerScrollTop'],post['outerScrollTop']])
    keyboard=[]
    add=side().get_by_role('button',name='ゾーンを追加',exact=True);add.focus()
    for i in range(4):
     page.keyboard.press('Tab');expect(zones().nth(i)).to_be_focused()
     m=measure();keyboard.append(m['rows'][i])
     if args.mode=='candidate':
      ck(tag+'-focusForward'+str(i),m['rows'][i]['full']and m['rows'][i]['centerHit'],m['rows'][i])
      if modal:ck(tag+'-touch44-'+str(i),m['rows'][i]['h']>=44 and m['rows'][i]['w']>=44)
    for i in range(2,-1,-1):
     page.keyboard.press('Shift+Tab');expect(zones().nth(i)).to_be_focused()
     m=measure();keyboard.append(m['rows'][i])
     if args.mode=='candidate':ck(tag+'-focusReverse'+str(i),m['rows'][i]['full']and m['rows'][i]['centerHit'],m['rows'][i])
    metrics[tag+'-keyboard']=keyboard
    for i in range(4):
     q=zones().nth(i);q.scroll_into_view_if_needed();q.click();expect(q).to_have_class(re.compile(r'\bactive\b'))
     m=measure()
     if args.mode=='candidate':ck(tag+'-clickedRow'+str(i),m['rows'][i]['full']and m['rows'][i]['centerHit'],m['rows'][i])
     if modal and args.mode=='candidate':
      close=left_dialog().get_by_role('button',name='条件パネルを閉じる',exact=True)
      bb=close.bounding_box();ck(tag+'-stickyClose'+str(i),bb['width']>=44 and bb['height']>=44 and close.evaluate("e=>{const b=e.getBoundingClientRect();return e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))}"))
    cap(tag+'-selected-last')
    legend=side().locator('.legend');legend.scroll_into_view_if_needed()
    ck(tag+'-legendText',all(x in legend.inner_text()for x in kinds))
    if modal and args.mode=='candidate':
     met=legend.evaluate("""e=>{const r=e.getBoundingClientRect(),s=e.closest('.sidebar').getBoundingClientRect(),h=e.closest('.sidebar').querySelector('.drawer-dialog-header').getBoundingClientRect();return {full:r.top>=h.bottom-1&&r.bottom<=s.bottom+1,right:r.right<=s.right+1};}""")
     ck(tag+'-legendFullyReachable',met['full']and met['right'],met)
    cap(tag+'-legend')
   page.goto('http://127.0.0.1:'+str(srv.server_address[1]));page.locator('button[data-group-value=plan]').click()
   import_doc(args.input,'nkb');before=pack('before');close_right();close_left()
   btn('図面全体を表示').click();page.wait_for_timeout(180)
   work=sub/'workspace.png';page.locator('.workspace').screenshot(path=str(work));metrics['workspaceSha']=sha(work)
   metrics['workspaceBounds']=page.locator('.workspace').bounding_box()
   if args.mode=='candidate':
    ref=Path(args.baseline_receipt).resolve().parent/str(w)/'workspace.png'
    im=Image.open(work).convert('RGBA');oldim=Image.open(ref).convert('RGBA')
    # Entire work surface is expected unchanged; compare all RGBA channels.
    ck('workspacePixelsExact',im.size==oldim.size and all(x==(0,0)for x in ImageChops.difference(im,oldim).getextrema()),[im.size,oldim.size])
   left();zero_scroll();m=measure();metrics['default']=m;cap('default')
   if args.mode=='candidate':
    old=base['widths'][str(w)]['default'];delta=old['cardHeight']-m['cardHeight'];metrics['cardReductionPx']=delta
    if 'density'in args.scopes:ck('cardReduction15',delta>=15,delta)
    if not modal:ck('desktop4Full',m['visibleRows']==4,m)
   if 'density'in args.scopes:
    desc=side().get_by_text(template,exact=True);ck('oneTemplateExplanation',desc.count()==1)
    if args.mode=='candidate':
     ck('templateHiddenDefault',not desc.is_visible()and generation().locator('[data-role=store-template-description]').count()==1)
     generation().locator('summary').press('Enter');expect(desc).to_be_visible();cap('template-expanded');generation().locator('summary').press('Space');expect(desc).not_to_be_visible()
    else:expect(desc).to_be_visible()
    check_summary('nkb','ガラス62% · 現代 · 暖色石調','コンテンポラリー · ウォームストーン · ガラス 62%','contemporary','warm-stone',62)
    # NKB suffixes are not exact duplicates; preserve the full kind labels.
    for i,name in enumerate(kinds):ck('nkbKindRetained'+str(i),zones().nth(i).locator('small').inner_text().startswith(name+' ・ '))
   if 'scroll'in args.scopes:check_list('nkb')
   if modal:
    page.keyboard.press('Escape');expect(left_dialog()).not_to_be_visible()
   else:close_left()
   after=pack('after')
   for label in before:ck('uiOnlyExact-'+label,before[label].read_bytes()==after[label].read_bytes(),[sha(before[label]),sha(after[label])])
   close_right();close_left();ck('noUndoForUI',btn('元に戻す').is_disabled())
   left()
   if generation().get_attribute('open')is None:generation().locator('summary').click()
   action=generation().get_by_role('button',name='什器自動配置',exact=True)
   action.click();dlg=page.get_by_role('dialog',name='什器を自動配置で置き換えますか？',exact=True);expect(dlg).to_be_visible();dlg.get_by_role('button',name='キャンセル',exact=True).click()
   close_left();ck('cancelUndoInvariant',btn('元に戻す').is_disabled())
   left()
   if generation().get_attribute('open')is None:generation().locator('summary').click()
   action.click();btn('自動配置する').click()
   gen=download('JSON プロジェクト保存','generated.json');ck('generationChanged',canonical(gen)['fixtures']!=canonical(before['JSON プロジェクト保存'])['fixtures'])
   close_right();close_left();btn('元に戻す').click();undo=download('JSON プロジェクト保存','undo.json');ck('undoExact',canonical(undo)==canonical(before['JSON プロジェクト保存']))
   close_right();close_left();btn('やり直す').click();redo=download('JSON プロジェクト保存','redo.json');ck('redoExact',canonical(redo)==canonical(gen))
   import_doc(stressfile,'stress');set_closed(generation());zero_scroll();cap('stress-default')
   if 'density'in args.scopes:
    check_summary('stress','ガラス92% · 工業調 · ヘアライン金属','インダストリアル · ヘアライン金属 · ガラス 92%','industrial','brushed-metal',92)
    for i,k in enumerate(kinds):
     z=zones().nth(i);small=z.locator('small').inner_text()
     ck('stressKind'+str(i),(not small.startswith(k+' ・ '))if i==0 and args.mode=='candidate'else small.startswith(k+' ・ '),small)
     ck('stressName'+str(i),stress['zones'][i]['name']in z.inner_text()and '㎡'in small)
    ck('stressRequiredLocked',zones().first.locator('.badge-required').count()==1 and zones().first.locator('svg').count()>=1)
   if 'scroll'in args.scopes:check_list('stress',True)
   import_doc(lockedfile,'locked');left()
   if generation().get_attribute('open')is None:generation().locator('summary').click()
   ck('lockedGenerationDisabled',all(generation().get_by_role('button',name=n,exact=True).is_disabled()for n in ['初期レイアウト生成','什器自動配置','間仕切・建具を補完']))
   ck('lockedWarningVisible',side().get_by_role('status').filter(has_text='ロック中').is_visible());cap('locked')
   ck('noWebGL',page.locator('canvas[aria-label="店舗3Dプレビュー"]').count()==0);c.close()
  check('noErrors',not r['errors'],r['errors']);r['pass']=True
 except Exception as e:
  r['pass']=False;r['failure']=str(e);r['traceback']=traceback.format_exc()
  try:cap('HOLD')
  except:pass
 finally:b.close();srv.shutdown();srv.server_close()
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2))
print(json.dumps({'pass':r['pass'],'failure':r.get('failure'),'checks':len(r['checks']),'widths':list(r['widths'])},ensure_ascii=False))
raise SystemExit(0 if r['pass']else 2)
