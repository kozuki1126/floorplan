"""W900V4 VIEW plan-only priority, strict fresh plan triad + 1440 legacy mode UI scope with WebGL disabled. No render quality claim."""
import argparse,functools,hashlib,http.server,json,re,socketserver,sys,threading,traceback,time
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
BASE='fbe2fa9fc10b80ee57ab6a9ea09c17b750074f30'
SRC=(1180, 'ce6b989d29fe5e48a1903cbb75e81fa2c8e91fb574ef78505ede1209429bd7f3')
BSRC=(1181, 'd4b4a065390b1aae22ce3be5dfc3596a41d659b403037e2a44f75ce0898287a9')
DATA=(318,'7f054abdbcabb0e3f5ac7cb02081b0e17832f07088fea8a8676c894384c2b168')
DIST=(7, 'dcc95878df96c63375c3c0f2ecfd9cd6152f5ca784e6060f08e6d5c45ed7e4c6')
INDEX='0f68318f1513eeea4dc3a7f393f3a33255b0e23a4f877801912f2364bbc1edcf'
CHROME='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
INPUT='e95789f17a4b1c99762decba0dc460683cb89130fa88758569343e4a370fd2b7'
PATCH={'src/App.tsx':('7615628fb8d5b71a34972732cd7fa56e550721e35406bcc3495321bee3d467d7','02c6820064cc95d096de1a2e8ae515f441f6fbe27e15403604a9ca3e6cad6bf6'),'src/components/ViewPanel.tsx':('93c8392e4b50b37fefc6e19253372ff7f9e6ea581d13d95ce81459fed631d681','364dd9ff05692d2e7a9e1cea1bec58b53f1acbfeb4141dcc61c784e28c1d8a74'),'src/components/ViewPanelViewingTemplatePriority.test.tsx':(None,'4261b427245f0b633928fa0252ae3c675f99e60c86d69e7dc21e3f422d97d8c8')}
NORMAL={'json':'JSON プロジェクト保存','svg':'SVG図面','dxf':'DXF','fixtures.csv':'什器表CSV','zones.csv':'面積表CSV','specifications.csv':'仕様根拠CSV'}
LABELS=['作業','調整','プレゼン','歩行']
FULL='閲覧モード中です。表示・カメラ設定だけを変更でき、階・開口・アセットなどの設計データは保護されます。'
MEASURE="""()=>{const p=document.querySelector('.right-panel'),body=p?.querySelector('.tab-body'),view=p?.querySelector('.view-panel');if(!p||!body||!view)throw Error('view panel missing');const section=[...view.querySelectorAll(':scope > section')].find(e=>e.querySelector('h2')?.textContent.trim()==='表示テンプレート');if(!section)throw Error('template section missing');const rect=e=>{let r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height,r.right,r.bottom]};const box=e=>{const r=e.getBoundingClientRect(),c=[0,0,innerWidth,innerHeight];for(let q=e.parentElement;q;q=q.parentElement){const s=getComputedStyle(q),b=q.getBoundingClientRect();if(/auto|scroll|hidden|clip/.test(s.overflowX)){c[0]=Math.max(c[0],b.left+q.clientLeft);c[2]=Math.min(c[2],b.left+q.clientLeft+q.clientWidth)}if(/auto|scroll|hidden|clip/.test(s.overflowY)){c[1]=Math.max(c[1],b.top+q.clientTop);c[3]=Math.min(c[3],b.top+q.clientTop+q.clientHeight)}}const h=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {r:rect(e),clip:c,full:r.width>0&&r.height>0&&r.left>=c[0]-.5&&r.top>=c[1]-.5&&r.right<=c[2]+.5&&r.bottom<=c[3]+.5,hit:!!h&&(h===e||e.contains(h))}};const buttons={};for(const b of section.querySelectorAll('button'))buttons[b.textContent.trim()]={...box(b),pressed:b.getAttribute('aria-pressed'),disabled:b.disabled};const notice=view.querySelector('.mode-readonly-notice');const sections=[...view.querySelectorAll(':scope > section')].map(e=>e.querySelector('h2')?.textContent.trim()??e.getAttribute('aria-label')??null);return {buttons,visibleCount:Object.values(buttons).filter(x=>x.full&&x.hit).length,body:rect(body),panel:rect(p),scroll:{top:body.scrollTop,left:body.scrollLeft,width:body.scrollWidth,clientWidth:body.clientWidth,height:body.scrollHeight,clientHeight:body.clientHeight},document:{width:document.documentElement.scrollWidth,viewport:innerWidth},section:rect(section),notice:notice?{text:notice.innerText,rect:rect(notice),visibleText:notice.querySelector('[aria-hidden=true]')?.textContent??notice.innerText,full:box(notice).full}:null,sections};}"""
SEM="""()=>{const v=document.querySelector('.view-panel'),s=[...v.querySelectorAll(':scope > section')].find(e=>e.querySelector('h2')?.textContent.trim()==='表示テンプレート');return {template:s.innerHTML,designSections:[...v.querySelectorAll(':scope > section')].filter(e=>e!==s).map(e=>({head:e.querySelector('h2')?.textContent.trim()??null,html:e.innerHTML})),controlValues:[...s.querySelectorAll('button,input,select')].map(e=>({tag:e.tagName,type:e.type,value:e.value,checked:e.checked??null,disabled:e.disabled,pressed:e.getAttribute('aria-pressed'),label:e.getAttribute('aria-label')??e.closest('label')?.textContent??e.textContent}))}}"""
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def inv(root,g):return {str(p.relative_to(root)):sha(p)for x in g.split('/')for p in(root/x).rglob('*')if p.is_file()}
def dig(m):return hashlib.sha256(json.dumps(m,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def stamp(m):return len(m),dig(m)
def saved(p,d):p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
def norm(d,*extra):return {k:v for k,v in d.items()if k not in ('updatedAt',*extra)}
def main():
 p=argparse.ArgumentParser();p.add_argument('--a-root',type=Path,required=True);p.add_argument('--b-root',type=Path);p.add_argument('--chromium',type=Path,required=True);p.add_argument('--project',type=Path,required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--width',type=int,choices=[320,390,1440],required=True);p.add_argument('--view',choices=['plan','three'],default='plan');p.add_argument('--phase',choices=['a0','triad'],required=True);p.add_argument('--baseline-proof',type=Path);p.add_argument('--b-dist');p.add_argument('--b-index');a=p.parse_args()
 assert a.out.resolve().is_relative_to(Path('/tmp'))and not a.out.exists()
 assert a.phase=='triad' and a.view=='plan'  # scope is deliberately plan only
 assert sha(a.project)==INPUT and sha(a.chromium)==CHROME
 ai=inv(a.a_root,'src');data=inv(a.a_root,'assets/public/scripts');assert stamp(ai)==SRC and stamp(data)==DATA and stamp(inv(a.a_root,'dist'))==DIST and sha(a.a_root/'dist/index.html')==INDEX
 if a.phase=='a0':assert a.width==390 and a.view=='plan' and not a.b_root
 else:
  assert a.b_root and a.baseline_proof and a.b_dist and a.b_index
  parent=json.loads(a.baseline_proof.read_bytes());assert parent['terminal']=='A0_ACCESS_DEFICIT_ADMIT'and parent['base']==BASE and parent['sourceA']==list(SRC)and parent['width']==390 and parent['view']=='plan'and parent['arms']['A0']['first']['visibleCount']<4 and parent['arms']['A0']['wheelCount']>0
  bi=inv(a.b_root,'src');assert stamp(bi)==BSRC and {k:(ai.get(k),bi.get(k))for k in set(ai)|set(bi)if ai.get(k)!=bi.get(k)}==PATCH
  assert data==inv(a.b_root,'assets/public/scripts')and stamp(inv(a.b_root,'dist'))==(7,a.b_dist)and sha(a.b_root/'dist/index.html')==a.b_index
 a.out.mkdir();r={'schema':'W900V4-viewing-template-priority-plan-only-v2-stable-key','priorPlanOnlyLegacyHOLD':'d0e698eff9e7ae18503c63b4a6be0b094e9ad19d','priorAllModesHold':'642b1c4dcb58236bd3dab5859109d48b23031cda','threeScopeLegacyUIOnly':a.width==1440,'base':BASE,'sourceA':SRC,'sourceB':BSRC if a.phase=='triad'else None,'phase':a.phase,'view':a.view,'width':a.width,'projectSHA':INPUT,'terminal':'HOLD','arms':{},'cross':[],'noPhysicalOrGPUCertification':True}
 def ck(n,v):r['cross'].append({'name':n,'pass':bool(v)});assert v,n
 def persist():saved(a.out/'report.json',r)
 class H(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*args):pass
 def arm(pw,name,root):
  d=a.out/name;d.mkdir();z={'checks':[],'errors':[],'screens':{},'ordinary':{},'wheelCount':0};r['arms'][name]=z;persist()
  def check(n,v):z['checks'].append({'name':n,'pass':bool(v)});assert v,n
  def log():saved(d/'arm.json',z);persist()
  server=socketserver.TCPServer(('127.0.0.1',0),functools.partial(H,directory=str(root/'dist')));threading.Thread(target=server.serve_forever,daemon=True).start();origin='http://127.0.0.1:'+str(server.server_address[1])
  args=['--no-sandbox','--disable-dev-shm-usage']+(['--use-angle=swiftshader','--enable-unsafe-swiftshader']if a.view=='three'else['--disable-gpu','--disable-webgl'])
  br=pw.chromium.launch(executable_path=str(a.chromium),args=args);mobile=a.width<800;ctx=br.new_context(viewport={'width':a.width,'height':900 if not mobile else 844 if a.width==390 else 800},device_scale_factor=1,has_touch=mobile,accept_downloads=True)
  ctx.route('**/*',lambda rt:rt.continue_()if rt.request.url.startswith((origin+'/','blob:','data:'))else rt.abort());pg=ctx.new_page();pg.set_default_timeout(15000);pg.clock.set_fixed_time('2026-12-26T04:35:00.000Z');pg.on('pageerror',lambda e:z['errors'].append(str(e)));cdp=ctx.new_cdp_session(pg)
  def btn(n):return pg.get_by_role('button',name=n,exact=True)
  def close():
   for cls,label in [('.sidebar','条件パネルを閉じる'),('.right-panel','編集パネルを閉じる')]:
    q=pg.locator(cls+'[role="dialog"]')
    if q.count()and q.is_visible():q.get_by_role('button',name=label,exact=True).click();expect(q).to_be_hidden();pg.locator('.panel-scrim').wait_for(state='hidden')
  def right(tab):
   q=pg.locator('.right-panel')
   if not q.is_visible():close();btn('編集パネルを開く').click();expect(q).to_be_visible()
   q.get_by_role('tab',name=tab,exact=True).click();return q
  def group(value):pg.locator('button[data-group-value="'+value+'"]').click();expect(pg.locator('button[data-group-value="'+value+'"]')).to_have_attribute('aria-pressed','true')
  def screen(n):p=d/(n+'.png');pg.screenshot(path=str(p),timeout=15000);z['screens'][n]={'sha256':sha(p),'bytes':p.stat().st_size};log()
  def imp():
   right('出力');pg.locator('input[type=file][accept*="json"]').set_input_files(str(a.project));btn('読み込んで置き換える').click();close();group('plan');btn('図面全体を表示').click()
  def dl(k,label,prefix):
   q=right('出力').locator('[data-role="standard-plan-exports"]').get_by_role('button',name=re.compile('^'+re.escape(label)))
   with pg.expect_download(timeout=65000)as ev:q.click()
   path=d/(prefix+'.'+k);ev.value.save_as(str(path));close();return path
  def bundle(prefix):
   files={k:dl(k,v,prefix)for k,v in NORMAL.items()};z['ordinary'][prefix]={k:sha(p)for k,p in files.items()};log();return files
  def ready():pg.wait_for_timeout(500);pg.evaluate('async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))}')
  def open_view():
   close();group('viewing');expect(pg.locator('#interaction-mode-status strong')).to_have_text('編集保護');pg.locator('.app-main[inert]').wait_for(state='detached')
   if a.view=='three':
    group('three');pg.locator('.three-panel[aria-label="3D店舗プレビュー"]').wait_for(timeout=25000)
    ready()
   right('表示');ready()
  def measure():return pg.evaluate(MEASURE)
  def seek():
   m=measure();count=0
   while m['visibleCount']<4 and count<8:
    body=m['body'];pg.mouse.move(body[0]+body[2]/2,body[1]+body[3]/2)
    # Natural wheel input only, directed by visible bounding geometry. No DOM scroll setter.
    if m['section'][1]<m['body'][1]:delta=-min(260,max(100,m['body'][1]-m['section'][1]+20))
    else:delta=min(300,max(100,m['section'][1]-m['body'][1]-40))
    pg.mouse.wheel(0,delta);count+=1;pg.wait_for_timeout(250);m=measure()
   return m,count
  def semantic():return pg.evaluate(SEM)
  try:
   pg.goto(origin+'/',wait_until='domcontentloaded');imp();initial=dl('json',NORMAL['json'],'initial-import');loaded=json.loads(initial.read_bytes());source=json.loads(a.project.read_bytes());check('imported project and authored fixture geometry exact',loaded['project']['name']==source['project']['name']and [{k:f.get(k)for k in ['id','x','y','width','depth','height','rotation','assetPresetId']}for f in loaded['fixtures']]==[{k:f.get(k)for k in ['id','x','y','width','depth','height','rotation','assetPresetId']}for f in source['fixtures']]);open_view()
   z['first']=measure();screen('01-first-viewing-template-no-forced-scroll')
   check('all four existing buttons present and no horizontal overflow',set(z['first']['buttons'])==set(LABELS)and z['first']['document']['width']<=a.width and z['first']['scroll']['width']<=z['first']['scroll']['clientWidth'])
   check('viewing notice visible',z['first']['notice'] is not None and z['first']['notice']['full'])
   ax=cdp.send('Accessibility.getFullAXTree');z['ax']=ax;check('original full protection notice retained in AX',any(FULL in str(n.get('name',{}).get('value',''))for n in ax['nodes']))
   check('protected design controls disabled',btn('階を追加').is_disabled()and pg.locator('.view-panel input[type=file][accept*=".glb"]').is_disabled())
   if a.view=='three':
    z['renderer']=pg.evaluate("""()=>{const c=document.querySelector('canvas[aria-label="店舗3Dプレビュー"]');const p=document.querySelector('.three-panel');return {dataset:c?{...c.dataset}:{},busy:p?.getAttribute('aria-busy'),fallback:[...document.querySelectorAll('[data-quality-fallback-notice],[data-quality-retained-notice]')].map(x=>x.innerText)}}""")
   if name=='B':
    check('candidate short visible protection text',z['first']['notice']['visibleText']=='閲覧・編集保護｜表示・カメラ設定のみ')
    if mobile:check('all four fully visible 44px before any wheel',z['first']['visibleCount']==4 and all(x['r'][2]>=44 and x['r'][3]>=44 for x in z['first']['buttons'].values()))
   reached,count=seek();z['reached']=reached;z['wheelCount']=count;check('actual all four reachable by natural wheel',reached['visibleCount']==4);screen('02-template-reached')
   if a.phase=='a0':
    state=dl('json',NORMAL['json'],'navigation-only');check('navigation-only original project unchanged',sha(state)==sha(initial));check('no browser errors',not z['errors']);z['terminal']='PASS';return
   z['semantic']=semantic()
   before=bundle('before');doc=json.loads(before['json'].read_bytes());check('navigation-only original project unchanged',sha(before['json'])==sha(initial))
   open_view();m,_=seek()
   # Explicit user template action, only viewSettings is allowed to differ.
   q=pg.locator('.view-panel').get_by_role('button',name='プレゼン',exact=True);q.click();expect(q).to_have_attribute('aria-pressed','true')
   if a.view=='three':pg.wait_for_timeout(600)
   z['templateAX']=cdp.send('Accessibility.getFullAXTree');screen('03-explicit-presentation')
   changed=dl('json',NORMAL['json'],'presentation');after=json.loads(changed.read_bytes());check('presentation template only changes saved viewSettings',norm(after,'viewSettings')==norm(doc,'viewSettings')and after['viewSettings']['template']=='presentation')
   open_view();seek();work=pg.locator('.view-panel').get_by_role('button',name='作業',exact=True);work.press('Space');expect(work).to_have_attribute('aria-pressed','true');q=pg.locator('.view-panel').get_by_role('button',name='プレゼン',exact=True);q.press('Enter');expect(q).to_have_attribute('aria-pressed','true')
   close();group('editing');imp();right('表示');ready();z['editing']=measure();z['editingSemantic']=semantic();screen('04-restored-editing-order')
   finals=bundle('restored');check('all six restored raw exact',z['ordinary']['before']==z['ordinary']['restored']);check('no browser errors in plan workflow',not z['errors'])
   if a.width==1440:
    # Separate legacy mode UI-only check. WebGL is deliberately disabled by
    # plan runner launch, and no 3D screenshot/native render claim is made.
    open_view();seek();q=pg.locator('.view-panel').get_by_role('button',name='プレゼン',exact=True);q.click();expect(q).to_have_attribute('aria-pressed','true')
    z['legacyScope']={}
    for mode in ['three','split']:
     close();group(mode);right('表示');ready();m=measure()
     z['legacyScope'][mode]={'notice':m['notice']['text'] if m['notice']else None,'sections':m['sections'],'semantic':semantic(),'sidecar':pg.locator('[data-role="walkthrough-sidecar-panel"]').count()}
     check('legacy '+mode+' exact full notice and late original template order',z['legacyScope'][mode]['notice']==FULL and m['sections'].index('表示テンプレート')>m['sections'].index('階・基準高さ'))
     check('W3 committed scope '+mode,z['legacyScope'][mode]['sidecar']==(1 if mode=='three'else 0))
    z['legacyScopeErrors']=list(z['errors']);close();group('editing');imp()
    terminal=dl('json',NORMAL['json'],'legacy-restored');check('legacy mode UI-only navigation exact native restore',sha(terminal)==sha(initial))
   z['terminal']='PASS'
  except Exception as e:
   z['terminal']='HOLD';z['failure']=str(e);z['traceback']=traceback.format_exc()
   try:screen('HOLD-screen')
   except Exception:pass
   raise
  finally:log();ctx.close();br.close();server.shutdown()
 try:
  with sync_playwright()as pw:
   arm(pw,'A0',a.a_root)
   if a.phase=='a0':
    u=r['arms']['A0'];r['terminal']='A0_ACCESS_DEFICIT_ADMIT'if u['first']['visibleCount']<4 and u['wheelCount']>0 else 'A0_ALREADY_ACCESSIBLE_NO_B'
   else:
    arm(pw,'B',a.b_root);arm(pw,'A1',a.a_root)
    u,v,w=[r['arms'][k]for k in ['A0','B','A1']]
    ck('A0/A1 first-screen and wheel count reproducible',u['first']['visibleCount']==w['first']['visibleCount']and u['wheelCount']==w['wheelCount'])
    if a.width==390:ck('390 all four and actual reach improvement',v['first']['visibleCount']==4 and v['wheelCount']==0 and v['first']['visibleCount']>u['first']['visibleCount'] and u['wheelCount']>0)
    elif a.width==320:ck('320 all four and no reach regression',v['first']['visibleCount']==4 and v['wheelCount']==0 and v['first']['visibleCount']>=u['first']['visibleCount'])
    else:ck('desktop no regression',v['first']['visibleCount']>=u['first']['visibleCount']and v['wheelCount']<=u['wheelCount'])
    ck('all original template/design semantics unchanged',u['semantic']==v['semantic']==w['semantic'])
    ck('editing ordering and semantic controls unchanged',u['editing']['sections']==v['editing']['sections']==w['editing']['sections']and u['editingSemantic']==v['editingSemantic']==w['editingSemantic'])
    ck('ordinary six cross-arm restored exact',u['ordinary']==v['ordinary']==w['ordinary'])
    if a.width==1440:
     ck('legacy 3D/split UI-only original markup/order/semantics and W3 scope exact',u['legacyScope']==v['legacyScope']==w['legacyScope'])
     ck('legacy UI-only WebGL-disabled pageerror evidence identical',u['legacyScopeErrors']==v['legacyScopeErrors']==w['legacyScopeErrors'])
    ck('source/data/build unchanged',ai==inv(a.a_root,'src')and bi==inv(a.b_root,'src')and data==inv(a.a_root,'assets/public/scripts')==inv(a.b_root,'assets/public/scripts')and stamp(inv(a.a_root,'dist'))==DIST and stamp(inv(a.b_root,'dist'))==(7,a.b_dist))
    r['terminal']='VIEWING_TEMPLATE_PRIORITY_SCOPED_PASS'
 except Exception as e:r['failure']=str(e);r['traceback']=traceback.format_exc()
 finally:persist()
 print(json.dumps({'terminal':r['terminal'],'arms':{k:{'first':v.get('first',{}).get('visibleCount'),'wheel':v.get('wheelCount'),'checks':v.get('checks')}for k,v in r['arms'].items()},'cross':r['cross'],'out':str(a.out)},ensure_ascii=False));sys.exit(0 if r['terminal']in('A0_ACCESS_DEFICIT_ADMIT','VIEWING_TEMPLATE_PRIORITY_SCOPED_PASS')else 1)
if __name__=='__main__':main()
