"""Same adopted source fit race diagnostic. Public UI actions and read-only DOM observations.
No app code changes, no private React state, no monkeypatching scheduler. This diagnostic
records observable invocation/commit sequences, not the private fitRevisionRef."""
import argparse,hashlib,json,re,threading,http.server,socketserver,functools,traceback
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
a=argparse.ArgumentParser();a.add_argument('dist',type=Path);a.add_argument('--lane',choices=['A0','A1'],required=True);a.add_argument('--baseline-receipt',type=Path);a.add_argument('--out',type=Path,required=True);a.add_argument('--widths',nargs='+',type=int,choices=[1440,390,320],default=[1440,390,320]);args=a.parse_args()
out=args.out.resolve();out.mkdir(parents=True,exist_ok=False);sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
build='d0fa6ce7ad81dd6c974693311c26e2ee31b8e435b931a0d699a5610916595b47';assert sha(args.dist/'index.html')==build
source=Path('/tmp/nkb120-drawing-candidate/actual-2d-p3i-v3/loaded.json');assert sha(source)=='e5e58e0f5fb2c102c5056fc69f12846f1d1f44035853aa361e84e67166042ca7'
doc=json.loads(source.read_text());fixture=doc['fixtures'][-1];assert len(doc['fixtures'])==11 and len(doc['zones'])==4
report={'scope':'same adopted source, public 2D fit/authoring race diagnostic; observer timestamps/DOM only, no internal revision claims','lane':args.lane,'build':build,'widths':args.widths,'sourceSha':sha(source),'clock':'2026-12-25T13:35:00.000Z','runs':{},'pass':False}
base=json.loads(args.baseline_receipt.read_text())if args.baseline_receipt else None
if args.lane=='A1':assert base and base['lane']=='A0'and base['diagnosticComplete'] and base['nonMatrixPass'] and all(base[k]==report[k]for k in ('build','widths','sourceSha','clock'))
def canon(p):d=json.loads(p.read_text());d.pop('updatedAt',None);return d
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(args.dist.resolve())));threading.Thread(target=srv.serve_forever,daemon=True).start()
probe_js="""()=>{
 const svg=document.querySelector('.editor2d-svg');if(!svg)throw Error('no editor');
 let active=null,frame=0;
 const rect=r=>({left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height});
 const matrix=m=>m?{a:m.a,b:m.b,c:m.c,d:m.d,e:m.e,f:m.f}:null;
 const group=()=>svg.querySelector(':scope > g[transform]');
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const numbers=t=>{const m=/^translate\\(([^ ]+) ([^)]+)\\) scale\\(([^)]+)\\)$/.exec(t||'');return m?{x:Number(m[1]),y:Number(m[2]),scale:Number(m[3])}:null};
 const sample=(kind,full=false,event=null)=>{
  if(!active)return;const g=group(),t=g?.getAttribute('transform')??null,v=numbers(t),ctm=matrix(g?.getScreenCTM()),sr=svg.getBoundingClientRect();
  const rec={kind,frame,timeMs:performance.now()-active.started,transform:t,ctm,draft:svg.getAttribute('data-footprint-authoring-mode'),selected:svg.querySelector('[data-role=selected-fixture-dimension-label]')?.dataset.fixtureId??null,event};
  if(v&&ctm){rec.poseDelta={scaleX:ctm.a-v.scale,scaleY:ctm.d-v.scale,x:ctm.e-(sr.left+v.x),y:ctm.f-(sr.top+v.y),b:ctm.b,c:ctm.c};}
  if(full){
   const tr=document.querySelector('.editor2d-tools').getBoundingClientRect(),st=document.querySelector('.editor2d-status').getBoundingClientRect();
   const top=Math.max(sr.top+16,tr.bottom+16),pb=Math.min(sr.bottom-16,st.top-16),bot=pb-top>=96?pb:sr.bottom-16;
   const safe={left:16,right:sr.width-16,top:top-sr.top,bottom:bot-sr.top};
   const extents=[...svg.querySelectorAll('[data-fit-extent=true]')].map((e,i)=>{
    const q=e.getBoundingClientRect(),m=matrix(e.getScreenCTM?.());let local=null,projected=null;
    try{const l=e.getBBox();local={x:l.x,y:l.y,width:l.width,height:l.height};if(m){const ps=[[l.x,l.y],[l.x+l.width,l.y],[l.x+l.width,l.y+l.height],[l.x,l.y+l.height]].map(([x,y])=>({x:m.a*x+m.c*y+m.e,y:m.b*x+m.d*y+m.f}));projected={left:Math.min(...ps.map(p=>p.x)),right:Math.max(...ps.map(p=>p.x)),top:Math.min(...ps.map(p=>p.y)),bottom:Math.max(...ps.map(p=>p.y))};}}catch{}
    return {i,tag:e.tagName,role:e.getAttribute('data-role'),fixture:e.getAttribute('data-fixture-id'),class:e.getAttribute('class'),id:e.id||null,visibility:getComputedStyle(e).visibility,rect:rect(q),local,ctm:m,projected};
   }).filter(e=>e.rect.width>0&&e.rect.height>0&&[e.rect.left,e.rect.top,e.rect.right,e.rect.bottom].every(Number.isFinite));
   rec.svg=rect(sr);rec.tools=rect(tr);rec.status=rect(st);rec.safe=safe;rec.extents=extents;
   if(extents.length&&v){
    const u={left:Math.min(...extents.map(e=>e.rect.left))-sr.left,right:Math.max(...extents.map(e=>e.rect.right))-sr.left,top:Math.min(...extents.map(e=>e.rect.top))-sr.top,bottom:Math.max(...extents.map(e=>e.rect.bottom))-sr.top};
    const aw=Math.max(1,safe.right-safe.left),ah=Math.max(1,safe.bottom-safe.top),ew=Math.max(1,u.right-u.left),eh=Math.max(1,u.bottom-u.top),reduction=Math.min(1,aw/ew,ah/eh);
    const scale=clamp(v.scale*reduction,2,400),wx=((u.left+u.right)/2-v.x)/v.scale,wy=((u.top+u.bottom)/2-v.y)/v.scale;
    const x=(safe.left+safe.right)/2-wx*scale,y=(safe.top+safe.bottom)/2-wy*scale;
    rec.union=u;
    rec.unionOffenders={left:extents.filter(e=>e.rect.left-sr.left===u.left).map(e=>e.i),right:extents.filter(e=>e.rect.right-sr.left===u.right).map(e=>e.i),top:extents.filter(e=>e.rect.top-sr.top===u.top).map(e=>e.i),bottom:extents.filter(e=>e.rect.bottom-sr.top===u.bottom).map(e=>e.i)};
    rec.reduction=reduction;rec.predictedNext='translate('+x+' '+y+') scale('+scale+')';
   }
  }
  active.samples.push(rec);
 };
 const obs=new MutationObserver(records=>{if(!active)return;const changes=records.filter(r=>(r.target===group()&&r.attributeName==='transform')||(r.target===svg&&r.attributeName==='data-footprint-authoring-mode'));if(changes.length)sample('mutation',true,changes.map(r=>({attribute:r.attributeName,old:r.oldValue})));});
 obs.observe(svg,{subtree:true,attributes:true,attributeOldValue:true,attributeFilter:['transform','data-footprint-authoring-mode']});
 const click=e=>{if(!active)return;const button=e.target.closest('button');if(button?.getAttribute('aria-label')==='図面全体を表示')sample('public-fit-click',true,{trusted:e.isTrusted});};
 const key=e=>{if(active&&['f','F','o','O','h','H','b','B','Escape'].includes(e.key))sample('public-key',true,{key:e.key,trusted:e.isTrusted});};
 document.addEventListener('click',click,true);document.addEventListener('keydown',key,true);
 window.qaPublicFitProbe={
  start(tag){if(active)throw Error('probe still active');active={tag,started:performance.now(),samples:[]};frame=0;sample('before',true);
   const token=active;const tick=()=>{if(active!==token||frame>=60)return;frame++;sample('raf-observation');requestAnimationFrame(tick);};requestAnimationFrame(tick);},
  finish(){sample('after',true);const done=active;active=null;return done;},
  dispose(){active=null;obs.disconnect();document.removeEventListener('click',click,true);document.removeEventListener('keydown',key,true);}
 };
}"""
with sync_playwright()as pw:
 browser=pw.chromium.launch(executable_path='/tmp/gk-chromium/chromium',headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage'])
 try:
  for w in args.widths:
   h={1440:900,390:844,320:720}[w];mobile=w<=480;sub=out/str(w);sub.mkdir();r={'checks':{},'matrixChecks':{},'errors':[],'traces':{},'exports':{}};report['runs'][str(w)]=r
   ctx=browser.new_context(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=mobile,has_touch=mobile,accept_downloads=True,reduced_motion='reduce');page=ctx.new_page();page.clock.set_fixed_time(report['clock']);page.set_default_timeout(25000);page.on('pageerror',lambda e:r['errors'].append(str(e)))
   svg=page.locator('.editor2d-svg');tools=page.get_by_role('toolbar',name='2D表示・スナップ設定',exact=True);target=page.locator('#floorplan-editor-fixture-'+fixture['id']);label=svg.locator('[data-role="selected-fixture-dimension-label"],[data-role="selected-fixture-dimension-fit-proxy"]')
   def ck(k,v):r['checks'][k]=bool(v);assert v,k
   def matrix_ck(k,v):r['matrixChecks'][k]=bool(v) # diagnostic HOLD; collect complete evidence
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
     if q.count()and q.is_visible():q.get_by_role('button',name='編集パネルを閉じる',exact=True).click()
     q.wait_for(state='hidden');page.locator('.panel-scrim').wait_for(state='hidden')
   def save(l,n):
    right('出力')
    with page.expect_download(timeout=45000)as dl:page.get_by_role('button',name=re.compile('^'+re.escape(l))).click()
    p=sub/n;dl.value.save_as(str(p));r['exports'][n]={'sha':sha(p),'bytes':p.stat().st_size};return p
   def normal(tag):return {ext:save(l,tag+'.'+ext)for l,ext in [('JSON プロジェクト保存','json'),('SVG図面','svg'),('DXF','dxf'),('什器表CSV','csv')]}
   def transform():return svg.locator(':scope > g[transform]').first.get_attribute('transform')
   def settle():
    prev=transform();stable=0;history=[prev]
    for _ in range(18):
     page.wait_for_timeout(120);q=transform();history.append(q);stable=stable+1 if q==prev else 0;prev=q
     if stable>=4:break
    return prev,history,stable>=4
   def key(k):svg.focus();page.keyboard.press(k)
   def select_focus():
    target.focus();target.press('Enter');expect(target).to_have_attribute('aria-pressed','true');key('f');pose,_,ok=settle();ck('focus-settled-'+str(len(r['traces'])),ok);return pose
   def fit():btn('図面全体を表示').click()
   def trace(tag,action):
    page.evaluate('tag=>window.qaPublicFitProbe.start(tag)',tag);start=transform();action();end,hist,ok=settle()
    result=page.evaluate('window.qaPublicFitProbe.finish()');result['start']=start;result['end']=end;result['settleSamples']=hist;result['settled']=ok
    # Demonstrable prediction matches only (no tolerance; not private pass evidence).
    full=[e for e in result['samples']if e.get('predictedNext')]
    commits=[e for e in result['samples']if e['kind']=='mutation']
    result['exactObservedPredictionMatches']=[{'predictedAtMs':e['timeMs'],'observedAtMs':c['timeMs'],'transform':c['transform']}for e in full for c in commits if e['timeMs']<c['timeMs'] and e['predictedNext']==c['transform']]
    r['traces'][tag]={'start':start,'end':end,'settled':ok,'traceFile':tag+'.json','commitCount':len(commits)}
    (sub/(tag+'.json')).write_text(json.dumps(result,ensure_ascii=False,indent=2))
    matrix_ck(tag+'-settled',ok)
    final=result['samples'][-1];u=final.get('union');q=final.get('safe')
    matrix_ck(tag+'-final-extents-safe16',bool(u and q and u['left']>=q['left']-1 and u['right']<=q['right']+1 and u['top']>=q['top']-1 and u['bottom']<=q['bottom']+1))
    page.screenshot(path=str(sub/(tag+'.png')));return result
   try:
    page.goto('http://127.0.0.1:'+str(srv.server_address[1]));right('出力');page.locator('input[type=file][accept*="json"]').set_input_files(str(source));btn('読み込んで置き換える').click();right('編集');close_right();page.locator('button[data-group-value="plan"]').click()
    before=normal('before');ck('source-exact',canon(before['json'])==canon(source));right('編集');close_right();key('Escape');expect(label).to_have_count(0)
    page.evaluate(probe_js)
    plain1=trace('plain-fit-1',fit);plain2=trace('plain-fit-2',fit);matrix_ck('plain-repeat-final-exact',plain1['end']==plain2['end'])
    pre1=select_focus();selected1=trace('selected-fit-1',fit)
    pre2=select_focus();selected2=trace('selected-fit-2',fit)
    matrix_ck('selected-identical-pre-focus',pre1==pre2);matrix_ck('selected-repeat-final-exact',selected1['end']==selected2['end'])
    select_focus();immediate=trace('deselect-immediate-fit',lambda:(key('Escape'),fit()))
    select_focus();key('Escape');expect(label).to_have_count(0);settled=trace('deselect-confirmed-fit',fit)
    matrix_ck('deselect-immediate-vs-confirmed-final-exact',immediate['end']==settled['end'])
    for k in ['o','h','b']:
     # Public fit then authoring after fit settles; separately, rapid successive actions.
     steady=trace('pre-'+k+'-fit',fit);active=trace(k+'-after-settle',lambda:key(k));matrix_ck(k+'-settled-authoring-no-camera-change',steady['end']==active['end'])
     if k=='b':key('b')
     else:key('Escape');page.wait_for_function("!document.querySelector('.editor2d-svg')?.hasAttribute('data-footprint-authoring-mode')")
     rapid=trace(k+'-immediate-after-fit',lambda:(fit(),key(k)))
     if k=='b':ck('rapid-b-active',tools.locator('[data-shell-edit-toggle]').get_attribute('aria-pressed')=='true');key('b')
     else:ck('rapid-'+k+'-active',svg.get_attribute('data-footprint-authoring-mode')=={'o':'outer','h':'hole'}[k]);key('Escape');page.wait_for_function("!document.querySelector('.editor2d-svg')?.hasAttribute('data-footprint-authoring-mode')")
     matrix_ck(k+'-rapid-vs-settled-final-exact',rapid['end']==active['end'])
    page.evaluate('window.qaPublicFitProbe.dispose()')
    after=normal('after')
    for ext in before:ck('no-design-write-'+ext,before[ext].read_bytes()==after[ext].read_bytes())
    if base:
     br=base['runs'][str(w)]
     ck('trace-tags-exact',list(r['traces'])==list(br['traces']))
     for tag,x in r['traces'].items():matrix_ck('same-source-A0-A1-final-'+tag,x['end']==br['traces'][tag]['end'])
     for n,v in r['exports'].items():ck('cross-normal-'+n,v==br['exports'][n])
    ck('no-page-errors',not r['errors'])
   except Exception as e:r['errors'].append(str(e));r['traceback']=traceback.format_exc();page.screenshot(path=str(sub/'HOLD.png'))
   finally:ctx.close();(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
 finally:browser.close();srv.shutdown();srv.server_close()
report['diagnosticComplete']=len(report['runs'])==len(args.widths)and all(not r['errors']for r in report['runs'].values())
report['nonMatrixPass']=report['diagnosticComplete']and all(all(r['checks'].values())for r in report['runs'].values())
report['pass']=report['nonMatrixPass']and all(all(r['matrixChecks'].values())for r in report['runs'].values())
(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));print(json.dumps({'pass':report['pass'],'diagnosticComplete':report['diagnosticComplete'],'nonMatrixPass':report['nonMatrixPass'],'matrixDifferences':{w:[k for k,v in r['matrixChecks'].items()if not v]for w,r in report['runs'].items()},'errors':{w:r['errors']for w,r in report['runs'].items()}},ensure_ascii=False));raise SystemExit(0 if report['pass']else 2)
