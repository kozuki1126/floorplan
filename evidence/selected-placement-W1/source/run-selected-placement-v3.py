"""Fresh A0/B/A1 selected fixture first-screen access. No old HOLD reclassification."""
import argparse,functools,hashlib,http.server,json,re,socketserver,sys,threading,traceback
from pathlib import Path
from urllib.parse import quote
from PIL import Image
from playwright.sync_api import sync_playwright,expect
PATCH={
 'src/components/Inspector.tsx':('ea54122493f8dcb6441cd8ba29ab2bb23f3e356e6a4813ed1cbda139515e5fff','a871d5018341f003e98ad096fdfdd8b33ccca748f24cb55bde23e52f613cc7c5'),
 'src/components/Inspector.test.tsx':('7b9675c0a2b8450d499ec8952c30902ecba1c4a8e8b8b39e79bad0289c146a7a','37c735f8f39248ad01b4b312c6bf9a60f4abc9066d3a19f03450df88563be185'),
 'src/components/SelectedFixturePlacement.css':(None,'1001a1ac0a6282668e8a97ca031de1f9d5801e15e116fcc3759ae77d0d80600e'),
 'src/components/InspectorBasicPlacementOrder.test.tsx':('010c14a9efa9ab1832f332e04fe15198c5785f8aace2b24a721dfd75c5a9d377','bb13aacb6c6c42286ecaeb6fb88a3f787f18902babf201a63c37f4dc20047663'),
 'src/App.tsx':('2b29626c36291b3bcd4271f72cbaea10f3afdbf8516d7ca04be5aa36f50fe225','f31da4a4f42237f8d6474e13f28f8c773ae19ff2e873452d1637c7a4557ae804'),
 'src/App.test.ts':('02badead6bf9d4688a82a39b026bf44a6eb7ba4d851231cb622ad488124fef0e','a9b354f235088bace155ec7d2523fccce66ba145bd5def1dfd0987fc77026455')}
CASES={'cafe':('e95789f17a4b1c99762decba0dc460683cb89130fa88758569343e4a370fd2b7','fixture-fictional-cafe-morning-light-fridge'),'atelier':('ab0ebd126b8a934324a744fe73468aad8f6a770be768ec2bca74b33cc91245f0','fx-atelier-stock')}
CHROME='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
NORMAL={'json':'JSON プロジェクト保存','svg':'SVG図面','dxf':'DXF','fixtures.csv':'什器表CSV','zones.csv':'面積表CSV','specifications.csv':'仕様根拠CSV'}
FIELDS=['X','Y','幅','奥行','高さ']
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def inv(root,groups):return {str(p.relative_to(root)):sha(p)for g in groups.split('/')for p in(root/g).rglob('*')if p.is_file()}
def digest(m):return hashlib.sha256(json.dumps(m,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def saved(p,x):p.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n')
def norm(d):return {k:v for k,v in d.items()if k!='updatedAt'}
MEASURE="""()=>{const p=document.querySelector('.right-panel'),s=p?.querySelector('.tab-body'),b=p?.querySelector('fieldset[aria-label="基本配置"]'),sel=b?.closest('.selected-properties');if(!p||!s||!b||!sel)throw Error('selected placement missing');const box=e=>{if(!e)return null;const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height,r.right,r.bottom]};const clip=(e,a)=>{let c=[0,0,innerWidth,innerHeight];for(let q=e.parentElement;q;q=q.parentElement){const x=getComputedStyle(q),r=q.getBoundingClientRect();if(/auto|scroll|hidden|clip/.test(x.overflowX)){c[0]=Math.max(c[0],r.left+q.clientLeft);c[2]=Math.min(c[2],r.left+q.clientLeft+q.clientWidth)}if(/auto|scroll|hidden|clip/.test(x.overflowY)){c[1]=Math.max(c[1],r.top+q.clientTop);c[3]=Math.min(c[3],r.top+q.clientTop+q.clientHeight)}}const r=e.getBoundingClientRect(),h=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {rect:box(e),clip:c,full:r.width>0&&r.height>0&&r.left>=c[0]-.5&&r.top>=c[1]-.5&&r.right<=c[2]+.5&&r.bottom<=c[3]+.5,hit:a?!!h&&(h===e||e.contains(h)):null}};const fields={};for(const l of b.querySelectorAll('label.field')){const name=l.querySelector(':scope > span')?.textContent;if(!['X','Y','幅','奥行','高さ'].includes(name))continue;const inp=l.querySelector('input');fields[name]={label:clip(l,false),input:clip(inp,true),value:inp.value,disabled:inp.disabled,type:inp.type,inputMode:inp.inputMode};}const q=sel.querySelector('[data-role=selected-fixture-quick-scope]');const warnings=q?[...q.querySelectorAll('strong')].map(x=>({text:x.textContent,view:clip(x,false)})):[];const detail=sel.querySelector('[data-role=selected-fixture-precision-duplicate]');return {fields,visibleCount:Object.values(fields).filter(f=>f.label.full&&f.input.full&&f.input.hit).length,panel:box(p),body:box(s),scroll:{top:s.scrollTop,left:s.scrollLeft,width:s.scrollWidth,clientWidth:s.clientWidth,height:s.scrollHeight,clientHeight:s.clientHeight},document:{width:document.documentElement.scrollWidth,viewport:innerWidth},quick:q?{text:q.innerText,view:clip(q,false),warnings}:null,duplicate:detail?{open:detail.open,summary:clip(detail.querySelector('summary'),true)}:null,active:document.activeElement?.outerHTML?.slice(0,200)};}"""
GEOM="""()=>{const s=document.querySelector('svg.editor2d-svg'),g=s.querySelector(':scope > g[transform]'),m=g.getScreenCTM();return {ctm:[m.a,m.b,m.c,m.d,m.e,m.f],entities:[...s.querySelectorAll('[data-editor-entity]')].map(e=>[e.id,e.getAttribute('aria-label'),e.getAttribute('aria-pressed')])}}"""
SEM="""()=>{const e=document.querySelector('fieldset[aria-label="基本配置"]'),sel=e.closest('.selected-properties');const b=[...e.querySelectorAll('input,select,button')].map(x=>({label:x.getAttribute('aria-label')??x.closest('label')?.querySelector('span')?.textContent??null,type:x.type,value:x.value,checked:x.checked??null,disabled:x.disabled,ariaDisabled:x.getAttribute('aria-disabled'),inputMode:x.inputMode??null}));const sort=a=>a.sort((x,y)=>JSON.stringify(x).localeCompare(JSON.stringify(y)));return {basic:sort(b),sourceCard:sel.querySelector('.model-reference-card[aria-label="実寸モデル参照情報"]')?.innerHTML??null,specification:sel.querySelector('.business-specification-card')?.innerHTML??null,envelope:sel.querySelector('[data-role=fixture-envelope-readout]')?.innerHTML??null,duplicate:[...sel.querySelectorAll('[aria-label^="床置き精密複製"]')].map(x=>({tag:x.tagName,label:x.getAttribute('aria-label'),value:x.value??null,text:x.textContent,disabled:x.disabled??null})),warnings:[...sel.querySelectorAll('.model-reference-warning')].filter(x=>!x.closest('[data-role=selected-fixture-quick-scope]')).map(x=>x.textContent)};}"""
def main():
 p=argparse.ArgumentParser()
 for key in ['a-root','b-root','chromium','project','out']:p.add_argument('--'+key,type=Path,required=True)
 for key in ['a-source','a-data','a-dist','a-index','b-dist','b-index']:p.add_argument('--'+key,required=True)
 p.add_argument('--a-count',type=int,required=True);p.add_argument('--case',choices=CASES,required=True);p.add_argument('--width',type=int,choices=[320,390,1440],required=True);a=p.parse_args()
 assert a.out.resolve().is_relative_to(Path('/tmp'))and not a.out.exists()
 caseSHA,fid=CASES[a.case];assert sha(a.project)==caseSHA and sha(a.chromium)==CHROME
 ai=inv(a.a_root,'src');bi=inv(a.b_root,'src');assert len(ai)==a.a_count and digest(ai)==a.a_source and len(bi)==len(ai)+1
 assert {k:(ai.get(k),bi.get(k))for k in set(ai)|set(bi)if ai.get(k)!=bi.get(k)}==PATCH
 data=inv(a.a_root,'assets/public/scripts');assert digest(data)==a.a_data and data==inv(a.b_root,'assets/public/scripts')
 assert digest(inv(a.a_root,'dist'))==a.a_dist and digest(inv(a.b_root,'dist'))==a.b_dist
 assert sha(a.a_root/'dist/index.html')==a.a_index and sha(a.b_root/'dist/index.html')==a.b_index
 a.out.mkdir();r={'case':a.case,'fixture':fid,'projectSHA':caseSHA,'width':a.width,'sourceA':a.a_source,'sourceB':digest(bi),'patch':PATCH,'data':a.a_data,'distA':a.a_dist,'distB':a.b_dist,'terminal':'HOLD','arms':{},'cross':[]}
 def ck(name,v):r['cross'].append({'name':name,'pass':bool(v)});assert v,name
 def persist():saved(a.out/'report.json',r)
 class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*args):pass
 def arm(pw,name,root):
  d=a.out/name;d.mkdir();z={'checks':[],'errors':[],'screens':{},'ordinary':{}};r['arms'][name]=z;persist()
  def check(name,v):z['checks'].append({'name':name,'pass':bool(v)});assert v,name
  def log():saved(d/'arm.json',z);persist()
  server=socketserver.TCPServer(('127.0.0.1',0),functools.partial(H,directory=str(root/'dist')));threading.Thread(target=server.serve_forever,daemon=True).start();origin='http://127.0.0.1:'+str(server.server_address[1])
  br=pw.chromium.launch(executable_path=str(a.chromium),args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage']);mobile=a.width<800;ctx=br.new_context(viewport={'width':a.width,'height':900 if not mobile else 844 if a.width==390 else 800},device_scale_factor=1,has_touch=mobile,accept_downloads=True)
  ctx.route('**/*',lambda rt:rt.continue_()if rt.request.url.startswith((origin+'/','blob:','data:'))else rt.abort())
  pg=ctx.new_page();pg.set_default_timeout(15000);pg.clock.set_fixed_time('2026-12-26T04:35:00.000Z');pg.on('pageerror',lambda e:z['errors'].append(str(e)));cdp=ctx.new_cdp_session(pg)
  def btn(n):return pg.get_by_role('button',name=n,exact=True)
  def screen(tag):
   p=d/(tag+'.png');pg.screenshot(path=str(p),timeout=15000);z['screens'][tag]={'sha256':sha(p),'bytes':p.stat().st_size};log()
  def close():
   for cls,label in [('.sidebar','条件パネルを閉じる'),('.right-panel','編集パネルを閉じる')]:
    q=pg.locator(cls+'[role="dialog"]')
    if q.count()and q.is_visible():q.get_by_role('button',name=label,exact=True).click();expect(q).to_be_hidden();pg.locator('.panel-scrim').wait_for(state='hidden')
  def right(tab):
   q=pg.locator('.right-panel')
   if not q.is_visible():close();btn('編集パネルを開く').click();expect(q).to_be_visible()
   q.get_by_role('tab',name=tab,exact=True).click();return q
  def dl(k,label,prefix):
   q=right('出力').locator('[data-role="standard-plan-exports"]').get_by_role('button',name=re.compile('^'+re.escape(label)))
   with pg.expect_download(timeout=65000)as ev:q.click()
   path=d/(prefix+'.'+k);ev.value.save_as(str(path));close();return path
  def bundle(prefix):
   out={k:dl(k,v,prefix)for k,v in NORMAL.items()};z['ordinary'][prefix]={k:sha(p)for k,p in out.items()};log();return out
  def fit():close();btn('図面全体を表示').click();pg.wait_for_timeout(500)
  def select_first(record=True):
   fit();f=pg.locator('[id='+json.dumps('floorplan-editor-fixture-'+quote(fid,safe="-_.!~*'()"))+']')
   point=f.evaluate("""e=>{const r=e.getBoundingClientRect();for(const [u,v]of [[.5,.5],[.25,.25],[.75,.25],[.25,.75],[.75,.75]]){const x=r.x+r.width*u,y=r.y+r.height*v,h=document.elementFromPoint(x,y);if(h&&(h===e||e.contains(h)))return [x,y]}return null}""")
   check('fixture is hit from actual visible plan',point is not None)
   if mobile:pg.touchscreen.tap(*point)
   else:pg.mouse.click(*point)
   expect(f).to_have_attribute('aria-pressed','true')
   if record:z['geometry']=pg.evaluate(GEOM)
   # Native existing selection may open the drawer; only public tab/door click, no measurement field focus.
   right('編集');pg.wait_for_timeout(700);pg.evaluate('async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))}')
   if not record:return
   z['first']=pg.evaluate(MEASURE);z['firstRoute']={'actualFixturePoint':point,'noWheelOrProgrammaticScroll':True,'existingAppAutoScrollUnchanged':True};screen('01-first-selected-no-forced-scroll')
   check('five existing fields and no horizontal overflow',set(z['first']['fields'])==set(FIELDS)and z['first']['document']['width']<=a.width and z['first']['scroll']['width']<=z['first']['scroll']['clientWidth'])
   if name=='B':
    q=z['first']['quick'];check('visible quick safety',q is not None and any(x['text']=='施工・安全未確認'and x['view']['full']for x in q['warnings']))
   z['firstAX']=cdp.send('Accessibility.getFullAXTree')
   if a.width==320 and name=='B' and z['first']['visibleCount']<5:
    bx=z['first']['body'];pg.mouse.move(bx[0]+bx[2]/2,bx[1]+bx[3]/2);pg.mouse.wheel(0,300);pg.wait_for_timeout(250);z['naturalScroll']=pg.evaluate(MEASURE);check('all five reachable by natural scroll',all(any(obs['fields'][k]['label']['full']and obs['fields'][k]['input']['full']and obs['fields'][k]['input']['hit']for obs in [z['first'],z['naturalScroll']])for k in FIELDS));screen('01b-natural-wheel-reach')
  try:
   pg.goto(origin+'/',wait_until='domcontentloaded');right('出力');pg.locator('input[type=file][accept*="json"]').set_input_files(str(a.project));btn('読み込んで置き換える').click();close();pg.locator('button[data-group-value=plan]').click();fit()
   select_first()
   originals=bundle('before');base=json.loads(originals['json'].read_bytes());check('actual private project identity',base['project']['name']==json.loads(a.project.read_bytes())['project']['name']and fid in [x['id']for x in base['fixtures']])
   right('編集')
   if name=='B':
    detail=pg.locator('[data-role="selected-fixture-precision-duplicate"]');summary=detail.locator(':scope > summary');check('advanced disclosure initially closed',detail.get_attribute('open')is None)
    # Native input/summary actions after initial first-screen evidence, not counted as first access.
    summary.click();expect(detail).to_have_attribute('open','');check('44px summary touch target',summary.bounding_box()['height']>=44)
    expect(detail.get_by_role('combobox',name='床置き精密複製方向')).to_be_visible()
    z['duplicateOpenAX']=cdp.send('Accessibility.getFullAXTree');screen('02-advanced-open')
    summary.press('Escape');expect(detail).not_to_have_attribute('open','');expect(summary).to_be_focused();check('open summary Escape keeps parent drawer visible',pg.locator('.right-panel').is_visible())
    summary.press('Space');expect(detail).to_have_attribute('open','');summary.press('Enter');expect(detail).not_to_have_attribute('open','')
    summary.press('Enter');expect(detail).to_have_attribute('open','')
   z['semantic']=pg.evaluate(SEM)
   if name=='B' and mobile:
    # Closed summary and duplicate input remain owned by the parent mobile drawer.
    summary.press('Enter');expect(detail).not_to_have_attribute('open','')
    summary.press('Escape');expect(pg.locator('.right-panel[role="dialog"]')).to_be_hidden();pg.locator('.panel-scrim').wait_for(state='hidden')
    check('closed summary Escape closes parent drawer',not pg.locator('.right-panel[role="dialog"]').is_visible())
    right('編集');detail=pg.locator('[data-role="selected-fixture-precision-duplicate"]');summary=detail.locator(':scope > summary');expect(detail).not_to_have_attribute('open','')
    summary.click();expect(detail).to_have_attribute('open','');detail.get_by_role('textbox',name='床置き精密複製間隔').press('Escape')
    expect(pg.locator('.right-panel[role="dialog"]')).to_be_hidden();pg.locator('.panel-scrim').wait_for(state='hidden')
    check('duplicate input Escape retains parent drawer behavior',not pg.locator('.right-panel[role="dialog"]').is_visible())
    right('編集')
   # Actual expected legacy controls and keyboard radio behavior.
   fset=pg.locator('fieldset[aria-label="基本配置"]');radio=fset.get_by_role('radio',name='mm（ミリメートル）');radio.check()
   expect(radio).to_be_checked();radio.press('ArrowLeft');expect(fset.get_by_role('radio',name='m（メートル）')).to_be_checked();fset.get_by_role('radio',name='m（メートル）').press('ArrowRight');expect(radio).to_be_checked()
   check('radio and disclosure navigation no project mutation',sha(dl('json',NORMAL['json'],'navigation'))==sha(originals['json']))
   right('編集')
   fset=pg.locator('fieldset[aria-label="基本配置"]');fset.get_by_role('radio',name='mm（ミリメートル）').check();fset.get_by_role('radio',name='回転前左上（既定）').check()
   x=fset.locator('label.field').filter(has=pg.get_by_text('X',exact=True)).locator('input');orig=next(f for f in base['fixtures']if f['id']==fid);expected=__import__('copy').deepcopy(base);target=round(orig['x']*10000)+100
   x.fill(str(target/10));x.press('Enter');close();edited=dl('json',NORMAL['json'],'edited');next(f for f in expected['fixtures']if f['id']==fid)['x']=target/10000
   check('canonical X+10mm only',norm(json.loads(edited.read_bytes()))==norm(expected));btn('元に戻す').click();check('Undo exact original JSON',sha(dl('json',NORMAL['json'],'undo'))==sha(originals['json']));btn('やり直す').click();check('Redo exact edited JSON',sha(dl('json',NORMAL['json'],'redo'))==sha(edited));btn('元に戻す').click()
   right('編集');btn('什器をロック').click();check('locked basic fieldset disabled',fset.get_attribute('disabled')is not None);close();btn('元に戻す').click()
   pg.locator('button[data-group-value=viewing]').click();right('情報');check('viewer basic fieldset disabled',fset.get_attribute('disabled')is not None);close();pg.locator('button[data-group-value=editing]').click()
   finals=bundle('after');check('ordinary six raw exact same arm',z['ordinary']['before']==z['ordinary']['after']);check('no browser errors',not z['errors'])
   # Preserve post-interaction observations separately; first measurement never overwritten.
   z['terminal']='PASS'
  except Exception as e:
   z['terminal']='HOLD';z['failure']=str(e);z['traceback']=traceback.format_exc()
   try:screen('HOLD-screen')
   except Exception:pass
   log();raise
  finally:log();ctx.close();br.close();server.shutdown()
 try:
  with sync_playwright()as pw:
   arm(pw,'A0',a.a_root);arm(pw,'B',a.b_root);arm(pw,'A1',a.a_root)
  u,v,w=[r['arms'][k]for k in ['A0','B','A1']]
  ac,bc,cc=[x['first']['visibleCount']for x in [u,v,w]];ck('A0/A1 reproducible first-screen visibility',ac==cc)
  if a.width==390:ck('390 all five visible and actual benefit',bc==5 and bc>ac)
  elif a.width==320:ck('320 at least four and no regression',bc>=4 and bc>=ac)
  else:ck('desktop no regression',bc>=ac)
  ck('all original field value/roles/disabled semantics identical',u['semantic']==v['semantic']==w['semantic'])
  ck('field target size not reduced',all(v['first']['fields'][k]['input']['rect'][3]>=u['first']['fields'][k]['input']['rect'][3]for k in FIELDS))
  ck('ordinary six cross-arm exact',u['ordinary']==v['ordinary']==w['ordinary'])
  ck('non-target plan geometry exact',u['geometry']==v['geometry']==w['geometry'])
  ck('source/data/build unchanged',ai==inv(a.a_root,'src') and bi==inv(a.b_root,'src')and data==inv(a.a_root,'assets/public/scripts')==inv(a.b_root,'assets/public/scripts')and digest(inv(a.a_root,'dist'))==a.a_dist and digest(inv(a.b_root,'dist'))==a.b_dist)
  r['terminal']='SELECTED_PLACEMENT_FIRST_SCREEN_SCOPED_PASS'
 except Exception as e:r['failure']=str(e);r['traceback']=traceback.format_exc()
 finally:persist()
 print(json.dumps({'terminal':r['terminal'],'cross':r['cross'],'out':str(a.out)},ensure_ascii=False));sys.exit(0 if r['terminal'].endswith('PASS')else 1)
if __name__=='__main__':main()
