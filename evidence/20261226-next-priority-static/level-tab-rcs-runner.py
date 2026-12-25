"""Independent real public level-tab containment test. Baseline defect observed, not accepted.
No disclosure changes, no HTML hit injection, no WebGL, no tolerance relaxation."""
import argparse,copy,hashlib,json,re,threading,http.server,socketserver,functools,traceback
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
p=argparse.ArgumentParser();p.add_argument('dist',type=Path);p.add_argument('--expected-build',required=True);p.add_argument('--source-root',type=Path,required=True);p.add_argument('--input',type=Path,required=True);p.add_argument('--lane',choices=['A0','B','A1'],required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--widths',nargs='+',choices=[1281,390,320],type=int,default=[1281,390,320]);a=p.parse_args()
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest();assert sha(a.dist/'index.html')==a.expected_build
if a.lane!='B':assert a.expected_build=='1059e3c6fd96538416b9ae045802fd086e82087f2cf87a30ee45ea62f6035b32'
pins={'src/components/ViewPanel.tsx':('4c7e22818c9c4e29c10af33e7a3a37001fed6ea5907d4686d8322f0e4fe73171','8046ad181cee7b502dc5c41d79850e09ba6ffa349fa46d73ea3659a6f74ae585'),'src/styles.css':('580664ab7d355e9be98c3af2b674288709f7f490e55018e8edf2e5a7a4a46a7c','347652927226b94887039af6341d9e712dad402e88e96fa73fd7b121c17f8ea2')}
assert all(sha(a.source_root/f)==v[1 if a.lane=='B' else 0]for f,v in pins.items())
assert sha(a.input)=='6a5a7ce881c4d5676a66b906470b9cfc1d820bb74470cea7c592f286975cfb9e'
def canon(path):j=json.loads(path.read_text());j.pop('updatedAt',None);return j
original=canon(a.input);levels=original['levels'];assert len(levels)==2 and levels[1]['name'].startswith('長い階名・LongLevelNameWithoutSpaces')
out=a.out.resolve();out.mkdir(parents=True,exist_ok=False);report={'scope':'public actual level-tab containment only; baseline diagnostic and repair proof independent of disclosure','clock':'2026-12-25T13:35:00.000Z','lane':a.lane,'build':a.expected_build,'inputSha':sha(a.input),'widths':a.widths,'runs':{}}
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.dist.resolve())));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright()as pw:
 browser=pw.chromium.launch(executable_path='/tmp/gk-chromium/chromium',headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage'])
 try:
  for w in a.widths:
   h={1281:900,390:844,320:720}[w];mobile=w<=480;sub=out/str(w);sub.mkdir();r={'checks':{},'errors':[],'metrics':{},'exports':{},'pointer':[]};report['runs'][str(w)]=r
   ctx=browser.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=mobile,has_touch=mobile,accept_downloads=True,reduced_motion='reduce');page=ctx.new_page();page.clock.set_fixed_time(report['clock']);page.set_default_timeout(25000);page.on('pageerror',lambda e:r['errors'].append(str(e)))
   body=page.locator('#right-tabpanel');view=body.locator('.view-panel');active=view.locator('#active-level-panel');tabs=view.get_by_role('tablist',name='編集する階',exact=True)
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
   def show_view():right('表示');active.wait_for(state='visible');tabs.scroll_into_view_if_needed();body.evaluate('e=>e.scrollLeft=0')
   def save(label,filename):
    right('出力')
    with page.expect_download(timeout=60000) as dl:page.get_by_role('button',name=re.compile('^'+re.escape(label))).click()
    f=sub/filename;dl.value.save_as(str(f));r['exports'][filename]={'sha':sha(f),'bytes':f.stat().st_size};return f
   def read(tag):return canon(save('JSON プロジェクト保存',tag+'.json'))
   def normal(tag):return {ext:save(label,tag+'.'+ext)for label,ext in [('JSON プロジェクト保存','json'),('SVG図面','svg'),('DXF','dxf'),('什器表CSV','csv'),('面積表CSV','zones.csv')]}
   def cap(tag):page.wait_for_timeout(150);page.screenshot(path=str(sub/(tag+'.png')))
   def selected():return tabs.get_by_role('tab').evaluate_all("(es)=>es.findIndex(e=>e.getAttribute('aria-selected')==='true')")
   def keyboard(key,index,tag):
    t=tabs.get_by_role('tab').nth(selected());t.focus();t.press(key);expect(tabs.get_by_role('tab').nth(index)).to_have_attribute('aria-selected','true')
    ck(tag+'-focus-active',tabs.get_by_role('tab').nth(index).evaluate("e=>document.activeElement===e&&e.tabIndex===0"))
   def metrics(tag):
    show_view()
    m=tabs.evaluate("""e=>{const rect=q=>{const r=q.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom}};
      const list=[...e.querySelectorAll('[role=tab]')].map(t=>{const b=t.getBoundingClientRect(),style=getComputedStyle(t),name=t.querySelector('.level-edit-tab-name'),fl=t.querySelector('.level-edit-tab-fl'),rng=document.createRange();rng.selectNodeContents(t);
      const points=[[b.x+b.width/2,b.y+b.height/2],[b.left+8,b.top+8],[b.right-8,b.top+8],[b.left+8,b.bottom-8],[b.right-8,b.bottom-8]];
      return {id:t.id,rect:rect(t),label:t.getAttribute('aria-label'),title:t.title,text:t.textContent,selected:t.getAttribute('aria-selected'),tabIndex:t.tabIndex,scrollWidth:t.scrollWidth,clientWidth:t.clientWidth,overflow:style.overflow,
      contentsRect:rect(rng),name:name?{rect:rect(name),clientWidth:name.clientWidth,scrollWidth:name.scrollWidth,overflow:getComputedStyle(name).overflow,textOverflow:getComputedStyle(name).textOverflow}:null,fl:fl?{rect:rect(fl),text:fl.textContent}:null,
      hits:points.map(([x,y])=>({x,y,id:document.elementFromPoint(x,y)?.closest('[role=tab]')?.id??null}))}});
      const b=document.querySelector('#right-tabpanel');return {tablist:rect(e),list,body:{scrollWidth:b.scrollWidth,clientWidth:b.clientWidth,scrollLeft:b.scrollLeft}}}""")
    r['metrics'][tag]=m
    if a.lane=='B':
     for i,t in enumerate(m['list']):
      ck(tag+f'-{i}-hit-region',t['rect']['height']>=43.5 and t['rect']['width']>=43.5 and all(q['id']==t['id']for q in t['hits']),t['hits'])
      ck(tag+f'-{i}-contained',t['scrollWidth']<=t['clientWidth']+1 and t['overflow']=='hidden' and t['name']['overflow']=='hidden' and t['name']['textOverflow']=='ellipsis')
      for z in ('name','fl'):
       b=t['rect'];inner=t[z]['rect'];ck(tag+f'-{i}-{z}-inside',inner['x']>=b['x']-.5 and inner['right']<=b['right']+.5 and inner['y']>=b['y']-.5 and inner['bottom']<=b['bottom']+.5)
      level=levels[i];label=f'{level["name"]} · FL {level["elevation"]:.2f}m';ck(tag+f'-{i}-accessible',t['label']==t['title']==label and t['fl']['text']==f'FL {level["elevation"]:.2f}m')
    return m
   def pointer(index,tag):
    show_view();t=tabs.get_by_role('tab').nth(index);b=t.bounding_box();assert b
    tabs.evaluate("""e=>{const trace=[];const capture=v=>trace.push({type:v.type,id:v.target.closest('[role=tab]')?.id??null,trusted:v.isTrusted,pointerType:v.pointerType??null});e.addEventListener('pointerdown',capture,true);e.addEventListener('click',capture,true);window.__levelTabPointer={finish:()=>{e.removeEventListener('pointerdown',capture,true);e.removeEventListener('click',capture,true);return trace}}}""")
    x=b['x']+b['width']/2;y=b['y']+b['height']/2
    if mobile:page.touchscreen.tap(x,y)
    else:page.mouse.click(x,y)
    try:expect(t).to_have_attribute("aria-selected","true",timeout=5000)
    except AssertionError:pass # preserve failed public pointer before diagnostic recovery
    trace=page.evaluate("()=>window.__levelTabPointer.finish()");actual=selected()
    r['pointer'].append({'tag':tag,'requestedIndex':index,'actualIndex':actual,'trace':trace,'point':[x,y]})
    success=actual==index and [v['type']for v in trace]==['pointerdown','click'] and all(v['trusted'] and v['id']==f'level-tab-{index}'for v in trace)
    if a.lane=='B':ck(tag+'-trusted-pointer-exact',success,trace)
    return success
   try:
    page.goto('http://127.0.0.1:'+str(srv.server_address[1]));close_right();page.locator('button[data-group-value=plan]').click();right('出力');page.locator('input[type=file][accept*="json"]').set_input_files(str(a.input));btn('読み込んで置き換える').click()
    ck('load-exact',read('loaded')==original);show_view();ck('initial-ground',selected()==0);before=normal('before')
    # Public pointer to upper before the edit; baseline may need explicit keyboard recovery, never passes as pointer proof.
    ok=pointer(1,'upper-initial')
    if not ok and a.lane!='B':keyboard('End',1,'baseline-recovery-upper');r['metrics']['baselineUpperRecoveredByKeyboard']=True
    ck('upper-selected',selected()==1);metrics('upper-long-before-edit');cap('long-before-edit')
    field=active.locator('label.field').filter(has=page.get_by_text('名称',exact=True)).locator('input');field.fill('QA 2階名称編集');field.press('Tab');page.wait_for_timeout(140)
    edited=copy.deepcopy(original);edited['levels'][1]['name']='QA 2階名称編集';ck('only-name-edit',read('name-edited')==edited)
    close_right();btn('元に戻す').click();page.wait_for_timeout(140);ck('one-undo-exact',read('undo')==original);show_view();ck('upper-after-undo',selected()==1)
    metrics('long-after-undo');cap('long-after-undo')
    ok=pointer(0,'ground-after-undo');r['baselinePointerObserved']=ok if a.lane!='B' else None;cap('ground-attempt')
    if not ok and a.lane!='B':keyboard('Home',0,'baseline-recovery-ground');r['metrics']['baselineGroundRecoveredByKeyboard']=True
    ck('ground-final-after-pointer',selected()==0)
    # Keyboard preserved on both lanes; candidate requires all real pointer switches.
    keyboard('End',1,'end-upper');keyboard('ArrowLeft',0,'left-ground');keyboard('ArrowRight',1,'right-upper');keyboard('Home',0,'home-ground')
    if a.lane=='B':
     ck('repeat-upper-pointer',pointer(1,'repeat-upper'));metrics('upper-long-repeat');ck('repeat-ground-pointer',pointer(0,'repeat-ground'))
    cap('ground-final');after=normal('after')
    for ext in before:ck('raw-output-exact-'+ext,before[ext].read_bytes()==after[ext].read_bytes())
    ck('no-webgl',page.locator('canvas[aria-label="店舗3Dプレビュー"]').count()==0);ck('no-page-errors',not r['errors'])
   except Exception as e:r['errors'].append(str(e));r['traceback']=traceback.format_exc();cap('HOLD')
   finally:ctx.close();(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
 finally:browser.close();srv.shutdown();srv.server_close()
report['outcome']='REPAIR_SCOPE_PASS' if a.lane=='B' and all(not r['errors']and all(r['checks'].values())for r in report['runs'].values()) and len(report['runs'])==len(a.widths) else 'BASELINE_DIAGNOSTIC_COMPLETE_NOT_PASS_OF_OLD_POINTER_GATE' if a.lane!='B'and all(not r['errors']and all(r['checks'].values())for r in report['runs'].values()) and len(report['runs'])==len(a.widths) else 'HOLD'
(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));print(report['outcome'],{k:v['errors']for k,v in report['runs'].items()});raise SystemExit(1 if report['outcome']=='HOLD' else 0)
