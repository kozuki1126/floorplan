"""Selection marker A/B, desktop + mobile viewport emulation (NOT device/IME/Windows certification).
Read-only browser checks on disposable native JSON imports; no WebGL, no plan mutation."""
import argparse, hashlib, json, re, traceback, threading, http.server, socketserver, functools
from urllib.parse import quote
from pathlib import Path
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright, expect
a=argparse.ArgumentParser();a.add_argument('dist',type=Path);a.add_argument('--expected-build-sha',required=True)
a.add_argument('--mode',choices=['baseline','candidate'],required=True)
a.add_argument('--input',type=Path,default=Path('/tmp/nkb120-drawing-candidate/actual-2d-p3i-v3/loaded.json'))
a.add_argument('--out',type=Path,required=True);a.add_argument('--baseline-receipt',type=Path)
a.add_argument('--widths',nargs='+',type=int,choices=[1440,390,320],default=[1440,390,320])
args=a.parse_args();out=args.out.resolve();out.mkdir(parents=True,exist_ok=True)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(args.dist/'index.html')==args.expected_build_sha
doc=json.loads(args.input.read_text());assert len(doc['fixtures'])==11 and len(doc['zones'])==4
stress=json.loads(json.dumps(doc));stress['project']['id']='qa-zone-selection-deep';stress['project']['name']='QA ゾーン選択 同名別ID'
stress['zones'][0]['name']='LongZoneName_'+('ABCDEFGHIJKLMN'*8)
stress['zones'][1]['name']='独自名称・'+('長い日本語ゾーン名'*5)
stress['zones'][2]['name']=stress['zones'][3]['name']='同名ゾーン'
assert stress['zones'][2]['id']!=stress['zones'][3]['id'] and stress['zones'][2]['kind']!=stress['zones'][3]['kind']
assert [stress['zones'][2][k]for k in ['x','y','width','depth']]!=[stress['zones'][3][k]for k in ['x','y','width','depth']]
pstress=out/'synthetic-stress.json';pstress.write_text(json.dumps(stress,ensure_ascii=False))
locked=json.loads(json.dumps(stress));locked['project']['id']='qa-zone-selection-locked';locked['levels'][0]['locked']=True
plocked=out/'synthetic-locked.json';plocked.write_text(json.dumps(locked,ensure_ascii=False))
base=json.loads(args.baseline_receipt.read_text()) if args.baseline_receipt else None
if args.mode=='candidate':assert base and base['pass']and base['inputSha256']==sha(args.input)and base['stressSha256']==sha(pstress)and base['scopeWidths']==args.widths
r={'mode':args.mode,'scopeWidths':args.widths,'buildSha256':args.expected_build_sha,'inputSha256':sha(args.input),'stressSha256':sha(pstress),'checks':{},'details':{},'errors':[],'widths':{},'proofScope':'Chromium viewport emulation, no actual mobile device, IME/soft keyboard, Windows, native GPU certification.'}
def check(k,v,d=None):
 r['checks'][k]=bool(v)
 if d is not None:r['details'][k]=d
 assert v,k+': '+str(d)
def canonical(p):return {k:v for k,v in json.loads(p.read_text()).items()if k!='updatedAt'}
def pixdiff(a,b,gray=False):
 ia=Image.open(a).convert('L'if gray else 'RGB');ib=Image.open(b).convert('L'if gray else 'RGB')
 assert ia.size==ib.size,(ia.size,ib.size)
 d=ImageChops.difference(ia,ib);return d
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(args.dist.resolve())))
threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright()as pw:
 b=pw.chromium.launch(executable_path='/tmp/gk-chromium/chromium',headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage'])
 try:
  for w,h in [(1440,900),(390,844),(320,720)]:
   if w not in args.widths:continue
   mobile=w<1280;c=b.new_context(viewport={'width':w,'height':h},accept_downloads=True)
   page=c.new_page();page.set_default_timeout(30000);page.on('pageerror',lambda e:r['errors'].append(str(e)))
   prefix=str(w)+':';sub=out/str(w);sub.mkdir(exist_ok=True);metrics={};r['widths'][str(w)]=metrics
   def ck(k,v,d=None):check(prefix+k,v,d)
   def btn(n):return page.get_by_role('button',name=n,exact=True)
   def side():return page.locator('.sidebar')
   def rows():return side().locator('.zone-item')
   def row(i):return rows().nth(i)
   def left_dialog():return page.get_by_role('dialog',name='プロジェクト条件とゾーン',exact=True)
   def close_left():
    q=left_dialog()
    if q.count()and q.is_visible():q.get_by_role('button',name='条件パネルを閉じる',exact=True).click()
   def close_right():
    q=page.get_by_role('dialog',name='編集と検証',exact=True)
    if q.count()and q.is_visible():q.get_by_role('button',name='編集パネルを閉じる',exact=True).click()
    elif not mobile:
     q=btn('編集パネルを閉じる')
     if q.count()and q.is_visible():q.click()
   def left():
    close_right();q=btn('条件パネルを開く')
    if q.count()and q.is_visible():q.click()
    side().wait_for(state='visible')
   def right(tab):
    close_left();q=btn('編集パネルを開く')
    if q.count()and q.is_visible():q.click()
    page.get_by_role('tab',name=tab,exact=True).click()
   def download(label,name):
    right('出力')
    with page.expect_download(timeout=60000)as d:page.get_by_role('button',name=re.compile('^'+re.escape(label))).click()
    p=sub/name;d.value.save_as(str(p));return p
   def pack(tag):
    return {label:download(label,tag+'-'+ext)for label,ext in [('JSON プロジェクト保存','plan.json'),('SVG図面','plan.svg'),('DXF','plan.dxf'),('什器表CSV','fixtures.csv'),('面積表CSV','zones.csv')]}
   def import_doc(p,tag):
    expected=json.loads(p.read_text());right('出力')
    with page.expect_file_chooser()as f:btn('JSONを読み込む').click()
    f.value.set_files(str(p));btn('読み込んで置き換える').click();expect(page.get_by_text('「'+p.name+'」を読み込みました',exact=True)).to_be_visible()
    actual=canonical(download('JSON プロジェクト保存',tag+'-import.json'))
    ck(tag+'-importIdentity',actual['project']['id']==expected['project']['id']and len(actual['fixtures'])==11 and len(actual['zones'])==4 and [z['id']for z in actual['zones']]==[z['id']for z in expected['zones']])
    close_right();left();expect(rows()).to_have_count(4);return actual
   def cap(n):
    page.wait_for_timeout(140);page.screenshot(path=str(sub/(n+'.png')))
   def zone_el(z):return page.locator('[id="floorplan-editor-zone-'+quote(z['id'],safe="~!*'()-_.")+'"]')
   def zero_scroll():side().evaluate("s=>{s.scrollTop=0;s.querySelector('.zone-list').scrollTop=0}")
   def row_state():
    return rows().evaluate_all("""rr=>rr.map(e=>{
      const b=e.getBoundingClientRect(),s=e.closest('.sidebar'),sb=s.getBoundingClientRect(),l=e.closest('.zone-list'),lb=l.getBoundingClientRect(),h=s.querySelector('.drawer-dialog-header'),head=h?h.getBoundingClientRect().bottom:sb.top;
      const p=getComputedStyle(e,'::before'),q=getComputedStyle(e),x=b.x+b.width/2,y=b.y+b.height/2,clip=getComputedStyle(l).overflowY!=='visible';
      return {id:e.dataset.zoneId||null,current:e.getAttribute('aria-current'),active:e.classList.contains('active'),focus:document.activeElement===e,focusVisible:e.matches(':focus-visible'),outline:q.outlineStyle,outlineWidth:q.outlineWidth,marker:{content:p.content,width:p.width,height:p.height,left:p.insetInlineStart,position:p.position,pointer:p.pointerEvents,color:p.backgroundColor},box:{w:b.width,h:b.height,x:b.x,y:b.y},full:b.top>=Math.max(sb.top,head,clip?lb.top:0)-1&&b.bottom<=Math.min(sb.bottom,innerHeight,clip?lb.bottom:innerHeight)+1,centerHit:e.contains(document.elementFromPoint(x,y)),text:e.innerText};
    })""")
   def state(tag,expected,active_index,focus_index=None):
    rr=row_state();metrics[tag]=rr
    ck(tag+'-activeExactly',[i for i,x in enumerate(rr)if x['active']]==([]if active_index is None else [active_index]))
    if args.mode=='candidate':
     ck(tag+'-rowIds',[x['id']for x in rr]==[z['id']for z in expected])
     ck(tag+'-currentExactly',[i for i,x in enumerate(rr)if x['current']=='true']==([]if active_index is None else [active_index]))
     ck(tag+'-noFalseOrStaleCurrent',all(x['current']is None for i,x in enumerate(rr)if i!=active_index))
     ck(tag+'-markerExactly',[i for i,x in enumerate(rr)if x['marker']['content']=='""']==([]if active_index is None else [active_index]),rr)
     if active_index is not None:
      p=rr[active_index]['marker']
      ck(tag+'-markerGeometry',p['width']=='3px'and p['height']=='20px'and p['left']=='2px'and p['position']=='absolute'and p['pointer']=='none',p)
     if mobile:ck(tag+'-44px',all(x['box']['h']>=44 and x['box']['w']>=44 for x in rr))
    for i,z in enumerate(expected):
     q=zone_el(z);ck(tag+'-planId'+str(i),q.count()==1 and q.get_attribute('data-editor-entity')=='zone'and q.get_attribute('aria-pressed')==('true'if active_index==i else 'false'))
    if focus_index is not None:
     x=rr[focus_index];ck(tag+'-focusOnlyIndex',x['focus']and x['focusVisible']and x['outline']!='none'and float(x['outlineWidth'].replace('px',''))>=2,x)
     ck(tag+'-focusVisibleNoClip',x['full']and x['centerHit'],x)
    if args.mode=='candidate':
     old=base['widths'][str(w)][tag]
     ck(tag+'-rowBoxesExact',all(abs(x['box']['w']-y['box']['w'])<=.01 and abs(x['box']['h']-y['box']['h'])<=.01 and x['text']==y['text']for x,y in zip(rr,old)))
   def rowpic(tag,i,selected):
    file=sub/(tag+'.png');row(i).screenshot(path=str(file))
    if args.mode=='candidate':
     ref=Path(args.baseline_receipt).resolve().parent/str(w)/(tag+'.png')
     d=pixdiff(file,ref);bbox=d.getbbox()
     if not selected:ck(tag+'-unselectedPixelExact',bbox is None,bbox)
     else:
      gray=pixdiff(file,ref,True);box=gray.getbbox();peak=gray.getextrema()[1];n=sum(x>15 for x in gray.getdata())
      metrics[tag+'-pixelDelta']={'bboxRGB':bbox,'bboxGray':box,'grayPeak':peak,'grayChangedPixelsOver15':n,'sourceSize':gray.size}
      ck(tag+'-notchOnly',bbox is not None and bbox[0]>=1 and bbox[2]<=8 and abs((bbox[1]+bbox[3])/2-gray.height/2)<=2 and bbox[3]-bbox[1]<=24,bbox)
      ck(tag+'-grayMarkerVisible',box is not None and peak>=30 and n>=30,metrics[tag+'-pixelDelta'])
      Image.open(file).convert('L').save(sub/(tag+'-grayscale.png'))
   def inspector(tag,z):
    right('編集');p=page.locator('.right-panel .selected-properties').filter(has=page.get_by_role('heading',name='ゾーン編集',exact=True))
    expect(p).to_be_visible()
    name=p.get_by_role('textbox',name='名称',exact=True);expect(name).to_have_value(z['name'])
    kind=p.get_by_role('combobox',name='用途',exact=True);expect(kind).to_have_value(z['kind'])
    values=p.locator('.property-fields .field-grid .field').evaluate_all("""a=>Object.fromEntries(a.map(e=>[e.querySelector('span')?.textContent,e.querySelector('input')?.value]))""")
    exact={key:float(values[label]) for label,key in [('X','x'),('Y','y'),('間口','width'),('奥行','depth')]}
    ck(tag+'-inspectorCoordinates',all(abs(exact[k]-z[k])<1e-9 for k in exact),[exact,{k:z[k]for k in exact}])
    ck(tag+'-inspectorPlanIdentity',zone_el(z).get_attribute('aria-pressed')=='true')
    p.scroll_into_view_if_needed();cap(tag+'-inspector');close_right();left()
   page.goto('http://127.0.0.1:'+str(srv.server_address[1]));page.locator('button[data-group-value=plan]').click()
   q=import_doc(args.input,'nkb');zero_scroll();state('nkb-inactive',q['zones'],None)
   rowpic('nkb-inactive-row0',0,False);cap('nkb-inactive')
   row(0).click();state('nkb-selected-row0',q['zones'],0);rowpic('nkb-selected-row0',0,True)
   inspector('nkb-row0',q['zones'][0]);state('nkb-restored-row0',q['zones'],0)
   normal=download('JSON プロジェクト保存','nkb-after.json');ck('nkbNoJsonMutation',canonical(normal)==canonical(sub/'nkb-import.json'))
   q=import_doc(pstress,'stress');before=pack('before');close_right();left();zero_scroll()
   state('stress-inactive',q['zones'],None);cap('stress-inactive')
   # Native wheel on outer left drawer, not the list; desktop has its bounded list scroll.
   geom=side().bounding_box();page.mouse.move(geom['x']+geom['width']/2,geom['y']+geom['height']-40)
   if mobile:
    start=side().evaluate('e=>e.scrollTop');page.mouse.wheel(0,550);page.wait_for_timeout(230);end=side().evaluate('e=>e.scrollTop')
    ck('deepOuterScroll',end>start and side().locator('.zone-list').evaluate('e=>e.scrollTop')==0,[start,end])
   row(2).scroll_into_view_if_needed();row(2).click();state('stress-selected-2',q['zones'],2);rowpic('stress-selected-2',2,True);cap('stress-selected-2')
   page.keyboard.press('Tab');expect(row(3)).to_be_focused();state('stress-tab-focus3-current2',q['zones'],2,3);cap('stress-tab-focus3-current2')
   page.keyboard.press('Enter');state('stress-enter-current3',q['zones'],3,3);rowpic('stress-enter-current3',3,True);cap('stress-enter-current3')
   inspector('stress-row3',q['zones'][3]);state('stress-restored-current3',q['zones'],3)
   # Mouse focus is restored deliberately on the selected row; it must not change selection.
   row(3).focus();page.keyboard.press('Shift+Tab');expect(row(2)).to_be_focused();state('stress-shifttab-focus2-current3',q['zones'],3,2);cap('stress-shifttab-focus2-current3')
   page.keyboard.press('Space');state('stress-space-current2',q['zones'],2,2);rowpic('stress-space-current2',2,True)
   inspector('stress-row2',q['zones'][2]);state('stress-restored-current2',q['zones'],2)
   close_left();f=q['fixtures'][0];fq=page.locator('[id="floorplan-editor-fixture-'+quote(f['id'],safe="~!*'()-_.")+'"]');fq.focus();fq.press('Enter');expect(fq).to_have_attribute('aria-pressed','true');left();state('fixture-clears-zone-current',q['zones'],None)
   after=pack('after')
   for label in before:ck('uiOnlyExact-'+label,before[label].read_bytes()==after[label].read_bytes(),[sha(before[label]),sha(after[label])])
   close_right();close_left();ck('noUndoOrRedo',btn('元に戻す').is_disabled()and btn('やり直す').is_disabled())
   page.locator('button[data-group-value=viewing]').click();left();row(3).click();state('viewing-current3',q['zones'],3)
   close_left();page.locator('button[data-group-value=editing]').click()
   q=import_doc(plocked,'locked');row(2).click();state('locked-current2',q['zones'],2)
   ck('lockedWarning',side().get_by_role('status').filter(has_text='ロック中').is_visible())
   close_left();ck('noWebGL',page.locator('canvas[aria-label="店舗3Dプレビュー"]').count()==0)
   c.close()
  check('noErrors',not r['errors'],r['errors']);r['pass']=True
 except Exception as e:
  r['pass']=False;r['failure']=str(e);r['traceback']=traceback.format_exc()
  try:cap('HOLD')
  except:pass
 finally:b.close();srv.shutdown();srv.server_close()
(out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2))
print(json.dumps({'pass':r['pass'],'failure':r.get('failure'),'checks':len(r['checks']),'widths':list(r['widths'])},ensure_ascii=False))
raise SystemExit(0 if r['pass']else 2)
