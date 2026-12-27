"""Fictional-industry public UI evidence, independent plan and 3D phases. No site/legal/native GPU certification."""
import argparse,copy,functools,hashlib,http.server,json,re,socketserver,sys,threading,time,traceback
from pathlib import Path
from urllib.parse import quote,urlsplit
from decimal import Decimal
from PIL import Image,ImageChops
from playwright.sync_api import sync_playwright,expect
BASE='f8670119f6a3668be695e69186d0dd5fc892ed2f'
PINS={'src':(1163,'b2e0c386c0e58869438dec10c1e69314abec7b4dc452214a27aa7ab7d1a7b545'),'assets/public/scripts':(318,'7f054abdbcabb0e3f5ac7cb02081b0e17832f07088fea8a8676c894384c2b168'),'dist':(7,'2274a17b86bd84995ec20aa0a709fc6b3aac04bc196dc0f271d2a2bd3fa2ca55')}
INDEX='5453847ca9eaddec4d1bf05d3a5700bae6b7049048a3308acb192d7b66795bdc'
CHROME='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
NORMAL={'json':'JSON プロジェクト保存','svg':'SVG図面','dxf':'DXF','fixtures.csv':'什器表CSV','zones.csv':'面積表CSV','specifications.csv':'仕様根拠CSV'}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def inventory(root):
 out={}
 for group in PINS:
  items={str(p.relative_to(root)):sha(p) for g in group.split('/') for p in(root/g).rglob('*')if p.is_file()}
  out[group]=(len(items),hashlib.sha256(json.dumps(items,sort_keys=True,separators=(',',':')).encode()).hexdigest())
 return out
def normalized(d,*extra):return {k:v for k,v in d.items()if k not in ('updatedAt',*extra)}
def mm(v):return Decimal(str(v))*1000
def main():
 p=argparse.ArgumentParser();p.add_argument('--root',type=Path,required=True);p.add_argument('--chromium',type=Path,required=True);p.add_argument('--project',type=Path,required=True);p.add_argument('--project-sha',required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--phase',choices=['plan','3d'],required=True);p.add_argument('--width',type=int,choices=[390,1440],required=True);p.add_argument('--edit-fixture-id');p.add_argument('--delta-mm',type=int,default=10);p.add_argument('--pdf',action='store_true');p.add_argument('--focus-id',action='append',required=True);a=p.parse_args()
 assert a.phase=='3d' and a.width==1440 and len(a.focus_id)==2 and len(set(a.focus_id))==2
 assert a.out.resolve().is_relative_to(Path('/tmp')) and not a.out.exists();assert inventory(a.root)==PINS and sha(a.root/'dist/index.html')==INDEX and sha(a.chromium)==CHROME and sha(a.project)==a.project_sha
 supplied=json.loads(a.project.read_bytes());assert supplied['app']=='floorplan' and supplied['version']==4 and supplied['fixtures']
 a.out.mkdir();r={'baseSourceReference':BASE,'pins':PINS,'index':INDEX,'inputSHA':a.project_sha,'phase':a.phase,'width':a.width,'fictional':True,'notCertified':['real site','JIS conformity','installation','native GPU','physical operation'],'checks':[],'captures':[],'errors':[],'frames':[],'downloads':{},'terminal':'HOLD'}
 def check(name,value=True):r['checks'].append({'name':name,'pass':bool(value)});assert value,name
 def record(): (a.out/'report.json').write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n')
 class Handler(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*args):pass
 httpd=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(a.root/'dist')));threading.Thread(target=httpd.serve_forever,daemon=True).start();url='http://127.0.0.1:'+str(httpd.server_address[1])
 try:
  with sync_playwright() as pw:
   args=['--no-sandbox','--disable-dev-shm-usage']+(['--use-angle=swiftshader','--enable-unsafe-swiftshader']if a.phase=='3d'else['--disable-gpu','--disable-webgl'])
   br=pw.chromium.launch(executable_path=str(a.chromium),headless=True,args=args);ctx=br.new_context(viewport={'width':a.width,'height':900 if a.width==1440 else 844},device_scale_factor=1,has_touch=a.width==390,accept_downloads=True)
   ctx.route('**/*',lambda rt:rt.continue_()if rt.request.url.startswith((url+'/', 'blob:', 'data:'))else rt.abort())
   pg=ctx.new_page();pg.set_default_timeout(12000);pg.on('pageerror',lambda e:r['errors'].append(str(e)));pg.clock.set_fixed_time('2026-12-26T04:35:00.000Z');pg.goto(url+'/',wait_until='domcontentloaded');pg.evaluate('document.fonts.ready')
   r['engine']={'name':'Chromium','version':br.version,'launchArgs':args}
   def button(label):return pg.get_by_role('button',name=label,exact=True)
   def click(label):button(label).click()
   def visible(label):return button(label).count()==1 and button(label).is_visible()
   def close_drawer():
    for label in ['条件パネルを閉じる','編集パネルを閉じる']:
     if a.width==390 and visible(label):click(label)
   def right(label):
    if visible('条件パネルを閉じる'):click('条件パネルを閉じる')
    if visible('編集パネルを開く'):click('編集パネルを開く')
    pg.locator('.right-panel').get_by_role('tab',name=label,exact=True).click()
   def screenshot(name,canvas=False):
    path=a.out/(name+'.png')
    if canvas:pg.locator('canvas[aria-label="店舗3Dプレビュー"]').screenshot(path=str(path),timeout=12000)
    else:pg.screenshot(path=str(path),timeout=12000)
    with Image.open(path)as i:size=i.size
    r['captures'].append({'path':path.name,'sha256':sha(path),'bytes':path.stat().st_size,'pixels':size});record();return path
   def action_group(value):pg.locator('button[data-group-value="'+value+'"]').click()
   def imp(path):
    right('出力');pg.locator('input[type=file][accept*="json"]').set_input_files(str(path));click('読み込んで置き換える');close_drawer();action_group('plan')
   def dl(key,label,prefix):
    right('出力');region=pg.locator('[data-role="standard-plan-exports"]')
    target=region.get_by_role('button',name=re.compile('^'+re.escape(label)))
    if key=='pdf' and not target.count():target=pg.get_by_role('button',name=re.compile('^'+re.escape(label)))
    with pg.expect_download(timeout=65000)as event:target.click()
    path=a.out/(prefix+'.'+key);event.value.save_as(str(path));assert path.stat().st_size>0
    r['downloads'][path.name]={'sha256':sha(path),'bytes':path.stat().st_size,'suggested':event.value.suggested_filename};close_drawer();record();return path
   def save(prefix):return dl('json',NORMAL['json'],prefix)
   def six(prefix):return {k:dl(k,v,prefix)for k,v in NORMAL.items()}
   def geom():
    return pg.evaluate("""()=>{const s=document.querySelector('svg.editor2d-svg'),g=s.querySelector(':scope > g[transform]'),m=g.getScreenCTM(),r=e=>{const b=e.getBoundingClientRect();return [b.x,b.y,b.width,b.height,b.right,b.bottom]};return {ctm:[m.a,m.b,m.c,m.d,m.e,m.f],svg:r(s),entities:[...s.querySelectorAll('[data-editor-entity]')].map(e=>({id:e.id,label:e.getAttribute('aria-label'),selected:e.getAttribute('aria-pressed'),rect:r(e)})),extent:[...s.querySelectorAll('[data-fit-extent=true]')].map(e=>r(e)),documentScroll:[document.documentElement.scrollWidth,innerWidth],focus:document.activeElement?.id}}""")
   def fit():close_drawer();click('図面全体を表示');pg.wait_for_timeout(200)
   try:
    imp(a.project);fit();screenshot('01-import-fit');r['geometryBefore']=geom()
    original=save('baseline');base=json.loads(original.read_bytes());check('import project name/fixture ids and authored geometry preserved',base['project']['name']==supplied['project']['name'] and [{k:f.get(k)for k in('id','x','y','width','depth','height','rotation','assetPresetId')}for f in base['fixtures']]==[{k:f.get(k)for k in('id','x','y','width','depth','height','rotation','assetPresetId')}for f in supplied['fixtures']])
    r['inputNormalizationDifferences']=[k for k in supplied if supplied[k]!=base.get(k)]
    if a.phase=='plan':
     before=six('original');entities=r['geometryBefore']['entities'];check('actual nonempty plan and no document horizontal overflow',len(entities)>0 and r['geometryBefore']['documentScroll'][0]<=a.width)
     f=next(x for x in base['fixtures']if x['id']==a.edit_fixture_id)
     check('edit fixture standalone unlocked floor no dependents',not f['locked'] and f.get('placementMode','floor')=='floor' and not f.get('supportFixtureId')and not f.get('hostWallId')and not any(x.get('supportFixtureId')==f['id']for x in base['fixtures']))
     fit();fixture=pg.locator('[id='+json.dumps('floorplan-editor-fixture-'+quote(f['id'],safe="-_.!~*'()"))+']');fixture.click();expect(fixture).to_have_attribute('aria-pressed','true');screenshot('02-selected-plan')
     right('編集');radio=pg.get_by_role('radio',name='mm（ミリメートル）',exact=True);radio.check();pg.get_by_role('radio',name='回転前左上（既定）',exact=True).check()
     fieldset=pg.locator('fieldset[aria-label="基本配置"]')
     def field(name):return fieldset.locator('label.field').filter(has=pg.get_by_text(name,exact=True)).locator('input')
     vals={n:field(n).input_value()for n in ['X','幅','奥行','高さ']if field(n).count()==1}
     r['dimensionsDisplayed']=vals
     for n,k in [('X','x'),('幅','width'),('奥行','depth'),('高さ','height')]:
      if f.get(k)is not None:check('display actual mm '+n,n in vals and Decimal(vals[n])==mm(f[k]))
     screenshot('03-selected-dimensions')
     target=mm(f['x'])+a.delta_mm;field('X').fill(str(target));field('X').press('Enter');close_drawer();screenshot('04-coordinate-edit')
     edited=save('edited');expected=copy.deepcopy(base);next(x for x in expected['fixtures']if x['id']==f['id'])['x']=float(target/1000)
     check('only authored X changes',normalized(json.loads(edited.read_bytes()))==normalized(expected))
     click('元に戻す');undo=save('undo');check('undo exact normalized document',normalized(json.loads(undo.read_bytes()))==normalized(base));click('やり直す');redo=save('redo');check('redo exact normalized document',normalized(json.loads(redo.read_bytes()))==normalized(expected));click('元に戻す')
     imp(original);fit();screenshot('05-reopened');after=six('reopened')
     check('saved/reopened six raw exports byte exact',all(sha(before[k])==sha(after[k])for k in NORMAL))
     if a.pdf:
      pdf=dl('pdf','A3設計図PDF','reopened')
      from pypdf import PdfReader
      pages=PdfReader(pdf).pages;sizes=[[float(x.mediabox.width)*25.4/72,float(x.mediabox.height)*25.4/72]for x in pages];r['pdfPageMm']=sizes
      check('actual A3 PDF page dimensions',bool(sizes) and all(abs(x-420)<=1 and abs(y-297)<=1 for x,y in sizes))
     r['terminal']='PLAN_WORKFLOW_PASS'
    else:
     def sample():
      return pg.evaluate("""()=>{const c=document.querySelector('canvas[aria-label="店舗3Dプレビュー"]'),p=document.querySelector('.three-panel[aria-label="3D店舗プレビュー"]');return {dataset:c?{...c.dataset}:{},busy:p?.getAttribute('aria-busy'),canvasBusy:c?.getAttribute('aria-busy'),qualityState:p?.dataset.qualityState,notice:[...document.querySelectorAll('[data-quality-fallback-notice],.model-asset-badge')].map(x=>x.innerText),size:c?[c.width,c.height]:null}}""")
     def frame(template,view,tag=None,set_camera=True):
      if set_camera:click(view)
      expect(button(view)).to_have_attribute('aria-pressed','true');pg.wait_for_timeout(400)
      timeline=[];start=time.monotonic();last=None
      while time.monotonic()-start<45:
       state=sample();d=state['dataset'];sig=(d.get('requestedQualityKey'),d.get('renderedQualityKey'),d.get('qualityBuildStage'),state['busy'],d.get('drawCalls'),d.get('renderedTriangles'))
       if sig!=last:timeline.append({'seconds':round(time.monotonic()-start,3),'state':sig});last=sig
       ready=state['busy']=='false' and d.get('qualityBuildStage')in('rendered','fallback-rendered') and d.get('requestedQualityKey') and d.get('requestedQualityKey')==d.get('renderedQualityKey') and int(d.get('drawCalls','0'))>0 and int(d.get('renderedTriangles','0'))>0 and d.get('qualityFallback')!='retained-previous-frame' and d.get('candidateProgramValidation')not in('fail','failed')
       if ready and (int(d.get('fastBuiltinRequestedCount','0'))==0 or int(d.get('fastBuiltinReadyCount','0'))+int(d.get('fastBuiltinFailedCount','0'))>=int(d.get('fastBuiltinRequestedCount','0'))):break
       pg.wait_for_timeout(150)
      else:ready=False
      path=screenshot(tag or template+'-'+view);canvas=screenshot((tag or template+'-'+view)+'-canvas',True)if state['size']else None
      varied=False
      if canvas:
       with Image.open(canvas)as im:
        rgb=im.convert('RGB');varied=ImageChops.difference(rgb,Image.new('RGB',rgb.size,rgb.getpixel((0,0)))).getbbox()is not None
      native=(d.get('fastBuiltinVariant')=='authenticated-native-lambert' and d.get('fastBuiltinProofWebglError')=='0' and d.get('fastBuiltinProofContextLost')=='false' and int(d.get('fastBuiltinReadyCount','0'))>0 and int(d.get('fastBuiltinTriangles','0'))>0 and int(d.get('fastBuiltinDraws','0'))>0)
      rec={'template':template,'view':view,'realFrame':bool(ready and varied),'state':state,'timeline':timeline,'canvasSHA':sha(canvas)if canvas else None,'confirmedFastNativeSubset':native,'allFixturesNative':False,'fullDetailedPresentation':bool(ready and template=='プレゼン'and not d.get('qualityFallback')and d.get('qualityStage')in('detailed-enhanced','detailed-final')and d.get('candidateProgramValidation')=='pass')}
      r['frames'].append(rec);record();return rec
     action_group('viewing');action_group('three');pg.locator('.three-panel[aria-label="3D店舗プレビュー"]').wait_for()
     right('表示');click('作業');expect(button('作業')).to_have_attribute('aria-pressed','true')
     target=button('正面壁のみ一時非表示')
     expect(target).to_have_attribute('aria-pressed','false')
     before3d=save('work-before-cutaway')
     # Saving opens Output but does not change canvas, camera, or authored project.
     A0=frame('作業','アイソメ表示','A0-auto-cutaway')
     check('A0 actual settled frame',A0['realFrame'])
     target.click();expect(target).to_have_attribute('aria-pressed','true');expect(target).to_have_attribute('data-front-wall-cutaway','active')
     B=frame('作業','アイソメ表示','B-explicit-front-only',False)
     target.click();expect(target).to_have_attribute('aria-pressed','false');expect(target).to_have_attribute('data-front-wall-cutaway','inactive')
     A1=frame('作業','アイソメ表示','A1-auto-cutaway-restored',False)
     cameraKeys=['cameraFramed','cameraFrameSafe','cameraFrameHorizontalMarginNdc','cameraFrameVerticalMarginNdc','cameraFrameReason','cameraUserAdjusted']
     nativeKeys=['fastBuiltinRequestedCount','fastBuiltinReadyCount','fastBuiltinBudgetSkippedCount','fastBuiltinFailedCount','fastBuiltinVariant','fastBuiltinTriangles','fastBuiltinDraws','fastBuiltinProofWebglError','fastBuiltinProofContextLost']
     def keys(f,ks):return {k:f['state']['dataset'].get(k)for k in ks}
     r['cutawayComparison']={'cameraObservationOnly':True,'cameraPoseExactNotExposed':True,'sourceBehavior':'auto normal fades camera-facing walls; explicit front hides marked front and restores other walls opacity1; no camera mutation in toggle','camera':{k:keys(v,cameraKeys)for k,v in [('A0',A0),('B',B),('A1',A1)]},'native':{k:keys(v,nativeKeys)for k,v in [('A0',A0),('B',B),('A1',A1)]},'baselineCanvasExact':A0['canvasSHA']==A1['canvasSHA'],'explicitCanvasChanged':A0['canvasSHA']!=B['canvasSHA']}
     check('all three actual settled frames',B['realFrame'] and A1['realFrame'])
     check('same camera framing telemetry and native subset counts',keys(A0,cameraKeys)==keys(B,cameraKeys)==keys(A1,cameraKeys)and keys(A0,nativeKeys)==keys(B,nativeKeys)==keys(A1,nativeKeys))
     check('exact baseline canvas restored',A0['canvasSHA']==A1['canvasSHA'])
     after3d=save('work-after-cutaway')
     check('cutaway toggle saved raw project byte exact',sha(before3d)==sha(after3d))
     # Separate camera-changing inspection of two named fixtures; not part of same-camera triad.
     r['focusInspections']=[]
     for fid in a.focus_id:
      f=next(x for x in base['fixtures']if x['id']==fid)
      action_group('plan');fit();locator=pg.locator('[id='+json.dumps('floorplan-editor-fixture-'+quote(fid,safe="-_.!~*'()"))+']');locator.click();expect(locator).to_have_attribute('aria-pressed','true')
      screenshot('focus-'+str(len(r['focusInspections']))+'-plan')
      action_group('three');click('アイソメ表示');pg.wait_for_timeout(1000);focus=button('選択什器の正面にフォーカス');expect(focus).to_be_enabled();focus.click();pg.wait_for_timeout(500)
      state=sample();d=state['dataset'];path=screenshot('focus-'+str(len(r['focusInspections']))+'-front')
      rec={'fixture':{k:f.get(k)for k in ['id','name','assetPresetId','manufacturer','model','width','depth','height','x','y','rotation']},'frontStatus':d.get('selectionFrontFocusStatus'),'frontFixtureId':d.get('selectionFrontFocusFixtureId'),'frontRaysClear':d.get('selectionFrontFocusClearRays'),'fitId':d.get('selectionFitFixtureId'),'state':state,'screenshot':path.name,'perFixtureNativeNotProven':True};r['focusInspections'].append(rec);record()
      check('focus public attempt telemetry tied to intended fixture '+fid,rec['frontFixtureId']==fid)
     action_group('plan');post=save('after-focus')
     check('camera inspection did not alter authored geometry',normalized(json.loads(post.read_bytes()),'viewSettings')==normalized(base,'viewSettings'))
     action_group('editing');expect(pg.locator('button[data-group-value="editing"]')).to_have_attribute('aria-pressed','true');imp(original);restored=save('restored')
     check('original restored through public UI',normalized(json.loads(restored.read_bytes()))==normalized(base))
     r['terminal']='CUTAWAY_REVERSIBLE_ACTUAL_DIAGNOSTIC' if r['cutawayComparison']['explicitCanvasChanged']else 'CUTAWAY_ACTUAL_NO_VISIBLE_DIFFERENCE'
    check('no uncaught browser errors',not r['errors']);check('source/data/dist inventory unchanged',inventory(a.root)==PINS);check('supplied project unchanged',sha(a.project)==a.project_sha)
   except Exception as e:
    r['terminal']='HOLD';r['failure']=str(e);r['traceback']=traceback.format_exc()
    try:screenshot('HOLD-actual-screen')
    except Exception:pass
   finally:record();ctx.close();br.close()
 finally:httpd.shutdown()
 print(json.dumps({'terminal':r['terminal'],'checks':r['checks'],'frames':[{k:x[k]for k in('template','view','realFrame','confirmedFastNativeSubset','fullDetailedPresentation')}for x in r['frames']],'out':str(a.out)},ensure_ascii=False));sys.exit(0 if r['terminal']!='HOLD' else 1)
if __name__=='__main__':main()
