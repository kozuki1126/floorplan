"""Independent public actual layer matrix QA; no 3D, no private event injection."""
import argparse,copy,hashlib,json,re,threading,http.server,socketserver,functools,traceback
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
p=argparse.ArgumentParser();p.add_argument('dist',type=Path);p.add_argument('--expected-build',required=True);p.add_argument('--source-root',type=Path,required=True);p.add_argument('--input',type=Path,required=True);p.add_argument('--lane',choices=['A0','B','A1'],required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--widths',nargs='+',choices=[1440,1281,390,320],type=int,default=[1440,1281,390,320]);a=p.parse_args()
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest();assert sha(a.dist/'index.html')==a.expected_build
if a.lane!='B':assert a.expected_build=='d1f522c72bb04a43b81a15df57c1dec2f167f5ca8e1a2c8aab77636748947e94'
input_sha=sha(a.input);sample_pins={'e5e58e0f5fb2c102c5056fc69f12846f1d1f44035853aa361e84e67166042ca7':(11,'business-sample-bakery-nkb120-display-trial'),'289e1cd911e34fa0ff3ce58de68bc370f91f83e5f14b976e502bcac2bfa7aaa2':(26,'business-sample-cafe-compact')};assert input_sha in sample_pins
assert sha(a.source_root/'src/components/ViewPanel.tsx')==('59ba1e6f24d0bc30cb486879bb113e7f7e0283d38c180807d1260eb1abe7470f'if a.lane=='B'else'945e232e00c29dccd3b749dac88c6d427cfe963794d77a82d50b8fbc580777e3')
if a.lane=='B':assert sha(a.source_root/'src/components/ViewPanelLayerMatrix.css')=='eff3c07a85ec8f051b6445c6d8668e0b5362c9d83a4660e8423f591dd06b5787'
def canon(f):d=json.loads(f.read_text());d.pop('updatedAt',None);return d
original=canon(a.input);assert (len(original['fixtures']),original['project']['id'])==sample_pins[input_sha] and len(original['levels'])==1
keys=['spaces','walls','openings','ceilings','fixtures','obstacles','annotations','underlays'];names=['空間・ゾーン','壁','扉・窓・開口','天井','什器・設備','柱・障害物','寸法・注記・グリッド','下図']
out=a.out.resolve();out.mkdir(parents=True,exist_ok=False);report={'scope':'view layer matrix ONLY, no changes to layer controls or data','lane':a.lane,'build':a.expected_build,'inputSha':input_sha,'sample':original['project']['id'],'clock':'2026-12-25T13:35:00.000Z','widths':a.widths,'runs':{}}
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.dist.resolve())));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright()as pw:
 browser=pw.chromium.launch(executable_path='/tmp/gk-chromium/chromium',headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage'])
 try:
  for w in a.widths:
   h={1440:900,1281:900,390:844,320:720}[w];mobile=w<=480;sub=out/str(w);sub.mkdir();r={'checks':{},'errors':[],'metrics':{},'exports':{}};report['runs'][str(w)]=r
   ctx=browser.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=mobile,has_touch=mobile,accept_downloads=True,reduced_motion='reduce');page=ctx.new_page();page.clock.set_fixed_time(report['clock']);page.set_default_timeout(25000);page.on('pageerror',lambda e:r['errors'].append(str(e)))
   body=page.locator('#right-tabpanel');view=body.locator('.view-panel');layers=view.locator('.layer-list');card=layers.locator('xpath=..');rows=layers.locator('.layer-row')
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
    if mobile:
     q=page.locator('.right-panel[role="dialog"]')
     if q.count()and q.is_visible():q.get_by_role('button',name='編集パネルを閉じる',exact=True).click();q.wait_for(state='hidden');page.locator('.panel-scrim').wait_for(state='hidden')
   def show_view():
    right('表示');layers.wait_for(state='visible')
   def scroll_to(target,anchor=False):
    # Ordinary trusted wheel events only, including emulated mobile viewports.
    # DOM reads provide target delta; never assign scrollTop/scrollLeft.
    trace=[]
    for _ in range(6):
     m=target.evaluate("""e=>{const p=document.querySelector('#right-tabpanel'),r=e.getBoundingClientRect(),b=p.getBoundingClientRect();return {top:r.top,bottom:r.bottom,pTop:b.top,pBottom:b.bottom,pX:b.x,pW:b.width,pH:b.height,scroll:p.scrollTop,max:p.scrollHeight-p.clientHeight,scrollLeft:p.scrollLeft}}""")
     delta=m['top']-m['pTop']-8 if anchor else (m['top']-m['pTop']-8 if m['top']<m['pTop']+4 else m['bottom']-m['pBottom']+8 if m['bottom']>m['pBottom']-4 else 0)
     if abs(delta)<=1:break
     desired=max(0,min(m['max'],m['scroll']+delta));delta=round(desired-m['scroll'])
     if delta==0:break
     body.evaluate("""e=>{const events=[];const record=v=>events.push({trusted:v.isTrusted,deltaY:v.deltaY});e.addEventListener('wheel',record,{capture:true,passive:true});window.__layerScrollObservation=()=>{e.removeEventListener('wheel',record,true);return events}}""")
     page.mouse.move(m['pX']+m['pW']/2,m['pTop']+min(100,m['pH']/2));page.mouse.wheel(0,delta);page.wait_for_timeout(180)
     events=page.evaluate("()=>window.__layerScrollObservation()");assert events and all(v['trusted']for v in events)
     trace.append({'sentWheelY':delta,'priorScroll':m['scroll'],'actualTrustedWheel':events})
    final=target.evaluate("""e=>{const p=document.querySelector('#right-tabpanel'),r=e.getBoundingClientRect(),b=p.getBoundingClientRect();return {top:r.top,bottom:r.bottom,pTop:b.top,pBottom:b.bottom,scroll:p.scrollTop,scrollLeft:p.scrollLeft}}""")
    assert abs(final['scrollLeft'])<=1 and (abs(final['top']-final['pTop']-8)<=1 if anchor else final['top']>=final['pTop']-.5 and final['bottom']<=final['pBottom']+.5),('natural-scroll anchor unavailable',final)
    r.setdefault('naturalScrollTrace',[]).append({'anchor':anchor,'events':trace,'final':final})
   def align():
    show_view();scroll_to(card,True)
   def save(label,filename):
    right('出力')
    with page.expect_download(timeout=60000)as dl:page.get_by_role('button',name=re.compile('^'+re.escape(label))).click()
    f=sub/filename;dl.value.save_as(str(f));r['exports'][filename]={'sha':sha(f),'bytes':f.stat().st_size};return f
   def read(tag):return canon(save('JSON プロジェクト保存',tag+'.json'))
   def normal(tag):return {ext:save(label,tag+'.'+ext)for label,ext in [('JSON プロジェクト保存','json'),('SVG図面','svg'),('DXF','dxf'),('什器表CSV','csv'),('面積表CSV','zones.csv')]}
   def cap(tag):page.wait_for_timeout(200);page.screenshot(path=str(sub/(tag+'.png')),caret='initial')
   def checkbox(i):return layers.get_by_role('checkbox',name=names[i],exact=True)
   def states():return [checkbox(i).is_checked()for i in range(8)]
   def measure(tag):
    align();m=layers.evaluate("""e=>{const rect=q=>{const r=q.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom}};
     const body=document.querySelector('#right-tabpanel'),card=e.parentElement,view=e.closest('.view-panel'),b=body.getBoundingClientRect(),clipped={left:Math.max(0,b.left),top:Math.max(0,b.top),right:Math.min(innerWidth,b.right),bottom:Math.min(innerHeight,b.bottom)};
     return {card:rect(card),list:rect(e),panel:rect(body),panelClip:clipped,grid:getComputedStyle(e).gridTemplateColumns,bodyScrollTop:body.scrollTop,bodyScrollWidth:body.scrollWidth,bodyClientWidth:body.clientWidth,
     nextHeader:rect(card.nextElementSibling.querySelector('h2')),otherSections:[...view.querySelectorAll(':scope > section')].filter(q=>q!==card).map(q=>q.outerHTML),rows:[...e.querySelectorAll('.layer-row')].map(q=>{const span=q.querySelector('span'),input=q.querySelector('input'),r=q.getBoundingClientRect(),tr=document.createRange();tr.selectNodeContents(span);const t=tr.getBoundingClientRect();const points=[[r.x+r.width/2,r.y+r.height/2],[r.x+5,r.y+5],[r.right-5,r.bottom-5]];return {label:span.textContent,checked:input.checked,rect:rect(q),span:rect(span),textRect:{x:t.x,y:t.y,right:t.right,bottom:t.bottom},spanScroll:[span.scrollWidth,span.clientWidth,span.scrollHeight,span.clientHeight],insidePanel:r.x>=clipped.left-.5&&r.right<=clipped.right+.5&&r.y>=clipped.top-.5&&r.bottom<=clipped.bottom+.5,hits:points.map(([x,y])=>document.elementFromPoint(x,y)?.closest('label.layer-row')===q)}})}}""")
    r['metrics'][tag]=m;ck(tag+'-8-native-row-order',[z['label']for z in m['rows']]==names)
    if a.lane=='B':
     ck(tag+'-2col',len(m['grid'].split())==2,m['grid'])
     ck(tag+'-all-visible-hit44',all(z['rect']['height']>=43.5 and z['rect']['width']>=43.5 and z['insidePanel']and all(z['hits'])for z in m['rows']))
     ck(tag+'-all-full-readable',all(z['spanScroll'][0]<=z['spanScroll'][1]+1 and z['spanScroll'][2]<=z['spanScroll'][3]+1 and z['textRect']['x']>=z['rect']['x']-.5 and z['textRect']['right']<=z['rect']['right']+.5 and z['textRect']['y']>=z['rect']['y']-.5 and z['textRect']['bottom']<=z['rect']['bottom']+.5 for z in m['rows']))
     ck(tag+'-no-horizontal-overflow',m['bodyScrollWidth']<=m['bodyClientWidth']+1)
    cap(tag);return m
   def undo():
    close_right();btn('元に戻す').click();page.wait_for_timeout(140)
   try:
    page.goto('http://127.0.0.1:'+str(srv.server_address[1]));close_right();page.locator('button[data-group-value=plan]').click()
    right('出力');page.locator('input[type=file][accept*="json"]').set_input_files(str(a.input));btn('読み込んで置き換える').click()
    # First natural View transition after authentic exact persisted document import:
    # observe before exporting anything, without resetting the real scroll position.
    show_view()
    r['metrics']['initialNaturalView']=body.evaluate("""p=>{const panel=p.querySelector('[data-role=planning-reservation-panel]'),layer=p.querySelector('.layer-list'),view=p.querySelector('.view-panel'),b=p.getBoundingClientRect();const intersects=e=>{if(!e)return false;const r=e.getBoundingClientRect();return r.bottom>b.top&&r.top<b.bottom&&r.right>b.left&&r.left<b.right};const mounted=e=>{if(!e)return false;const r=e.getBoundingClientRect(),style=getComputedStyle(e);return r.width>0&&r.height>0&&style.display!=='none'&&style.visibility!=='hidden'};
     return {scrollTop:p.scrollTop,topLevelSections:[...p.children].map(e=>e.getAttribute('data-role')||e.className||e.tagName),sections:[...view.querySelectorAll(':scope > section')].map(x=>x.querySelector('h2')?.textContent??''),layerInView:intersects(layer),reservationVisible:mounted(panel),reservationInViewport:intersects(panel),reservationPrecedesLayer:!!(panel&&layer&&(panel.compareDocumentPosition(layer)&Node.DOCUMENT_POSITION_FOLLOWING))}}""")
    cap('natural-view-before-scroll')
    if original['project']['id']=='business-sample-cafe-compact':ck('reservation-first-natural-view',r['metrics']['initialNaturalView']['reservationVisible'] and r['metrics']['initialNaturalView']['reservationPrecedesLayer'])
    # Original canonical source equality remains required; now export after first-view evidence.
    ck('load-exact',read('loaded')==original)
    before=normal('before');show_view();expected=[original['viewSettings']['layers'][k] for k in keys];ck('initial-state',states()==expected);measure('matrix-initial')
    # Verify 8 actual pointer toggles, state, and Undo semantics, each from original.
    for i,k in enumerate(keys):
     show_view();row=rows.nth(i);scroll_to(row);b=row.bounding_box();assert b
     if mobile:page.touchscreen.tap(b['x']+b['width']/2,b['y']+b['height']/2)
     else:page.mouse.click(b['x']+b['width']/2,b['y']+b['height']/2)
     toggled=expected.copy();toggled[i]=not toggled[i];ck(k+'-pointer-one-only',states()==toggled)
     changed=copy.deepcopy(original);changed['viewSettings']['layers'][k]=not expected[i];ck(k+'-JSON-layer-only',read(k+'-toggled')==changed)
     undo();ck(k+'-Undo-exact',read(k+'-undo')==original)
    # Native checkbox keyboard order and toggle/Undo unchanged in same layout.
    align();checkbox(0).focus();ck('Tab-first',checkbox(0).evaluate('e=>document.activeElement===e'))
    for i in range(1,8):
     page.keyboard.press('Tab');ck('Tab-'+str(i),checkbox(i).evaluate('e=>document.activeElement===e'))
    checkbox(7).press('Space');toggled=expected.copy();toggled[7]=not toggled[7];ck('Space-last',states()==toggled)
    changed=copy.deepcopy(original);changed['viewSettings']['layers'][keys[7]]=not expected[7];ck('Space-JSON-layer-only',read('keyboard-toggled')==changed)
    undo();ck('Space-Undo-exact',read('keyboard-undo')==original)
    show_view();ck('restored-state',states()==expected);measure('matrix-restored');after=normal('after')
    for ext in before:ck('raw-output-exact-'+ext,before[ext].read_bytes()==after[ext].read_bytes())
    ck('no-webgl',page.locator('canvas[aria-label="店舗3Dプレビュー"]').count()==0);ck('no-page-errors',not r['errors'])
   except Exception as e:r['errors'].append(str(e));r['traceback']=traceback.format_exc();cap('HOLD')
   finally:ctx.close();(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
 finally:browser.close();srv.shutdown();srv.server_close()
report['outcome']='STRICT_LAYER_MATRIX_PASS' if len(report['runs'])==len(a.widths)and all(not r['errors']and all(r['checks'].values())for r in report['runs'].values())else'HOLD'
(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));print(report['outcome'],{k:v['errors']for k,v in report['runs'].items()});raise SystemExit(1 if report['outcome']=='HOLD' else 0)
