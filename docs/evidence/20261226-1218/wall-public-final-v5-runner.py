"""Actual public selected-wall landlord reference SVG UI, synthetic QA, no WebGL."""
import argparse,copy,hashlib,json,re,traceback,threading,http.server,socketserver,functools
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('dist',type=Path);p.add_argument('--source-root',type=Path,required=True);p.add_argument('--expected-build-sha',required=True);p.add_argument('--mode',choices=['baseline','candidate'],required=True);p.add_argument('--baseline',type=Path);p.add_argument('--baseline-receipt-sha');p.add_argument('--out',type=Path,required=True);p.add_argument('--widths',type=int,nargs='+',choices=[1440,390,320],default=[1440,320]);p.add_argument('--chrome',default='/usr/bin/chromium');p.add_argument('--candidate-pin-manifest',type=Path);p.add_argument('--candidate-pin-sha');a=p.parse_args()
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
candidate=a.mode=='candidate'
assert sha(a.dist/'index.html')==a.expected_build_sha
assert bool(a.candidate_pin_manifest)==candidate==bool(a.candidate_pin_sha)
candidate_pin=None
if not candidate:assert a.expected_build_sha=='6710a536807361dae883df4619dbd17993fe3ee1d16affdfe7077a97e0285c12'
else:
 assert sha(a.candidate_pin_manifest)==a.candidate_pin_sha
 candidate_pin=json.loads(a.candidate_pin_manifest.read_text())
 assert set(candidate_pin)=={'baseBuildSha','previousBuildSha','buildSha','unionManifestSha','overrides'}
 assert candidate_pin['baseBuildSha']=='6710a536807361dae883df4619dbd17993fe3ee1d16affdfe7077a97e0285c12' and candidate_pin['previousBuildSha']=='d44409b097d84e05e458e8baea894eadeec85467e9fae7ca84c6436560262be5'
 assert candidate_pin['buildSha']==a.expected_build_sha and candidate_pin['buildSha']!=candidate_pin['previousBuildSha'] and re.fullmatch('[0-9a-f]{64}',candidate_pin['unionManifestSha'])
 assert set(candidate_pin['overrides'])=={'src/components/IntracNsvd2680CheckoutComparison.tsx','src/components/IntracNsvd2680CheckoutComparison.test.tsx'}
 for v in candidate_pin['overrides'].values():assert set(v)=={'previousSha','finalSha'} and re.fullmatch('[0-9a-f]{64}',v['finalSha'])
pins={
 "src/App.tsx": [
  "de302073ae66617edbd54a9ffeaf4a032d1bd1bca339d59cccd3bb5d6407e33d",
  "460c34575a373a48b4982e914e61fccdcfb086c6c2bf445b50adf58dd2470876"
 ],
 "src/components/DimensionReferenceWorkspace.tsx": [
  "40677fd7f7e0144f341ddb2941a6ae53bbe793b84177e4b0056d75b6c41648c3",
  "8b555c068038a23ceaf5c7c2d45c177dfbc9afba2d037c50da37a4deb65ef674"
 ],
 "src/components/Inspector.tsx": [
  "c08808c971e7cde40cd103931bfe067c3f79a9cd2c79376b179182479d44c833",
  "c26961e99d26bf714906670bb668788bccc1ca34dbfe030999e5e6ec3b76b3f6"
 ],
 "src/components/TenantFrontageConceptPreview.tsx": [
  "a517577af1375d0cab424c982c65f8498441281707654eb605271128719ad0df",
  "3dc2d2257c59c468592a319af10aaf623a1807cd48f836bda712b12b421a88a6"
 ],
 "src/components/TenantFrontageReference.tsx": [
  "d7b4554e4cf0621aaf988a4ffb0c99ae3eab3227f4bf4f2df5d1981050b48e41",
  "9d09a296fc077d0b3f112355f553e43b2b8de440e05007540b911ec0be4177e9"
 ],
 "src/components/TenantWallWorkReferenceDownload.test.tsx": [
  None,
  "d580a81a53f1a59b7661d36d0f118be49a9ae49113d74c538f106d7cc502427e"
 ],
 "src/components/TenantWallWorkReferenceDownload.tsx": [
  None,
  "2aee834653f71db4977b8b29d750d3e8b87ec7d4f353da01060f2b249f0fc03b"
 ],
 "src/lib/tenantConstraintAuditV1.ts": [
  "d85b3947a2d3f954a367cbfcf8099ae385575ad66df2dfba443ef1e5c0ccf2a8",
  "2176810c0a901373a201c7438592a52d139a98fe8f661f2a665e2908217b83c1"
 ],
 "src/lib/tenantWallWorkAuditV1.test.ts": [
  None,
  "c56815e8a704a89bb55e23526c87023d58bd2978462f470f2d74df37dd8c1e87"
 ],
 "src/lib/tenantWallWorkFixedReferenceSvg.test.ts": [
  None,
  "83e5f8ef670e766de65174ada3c6fa1a6296f023bca5f8827b87b6c2fc63faae"
 ],
 "src/lib/tenantWallWorkFixedReferenceSvg.ts": [
  None,
  "fb921a1ca9f49c5ecf6a4d9c991f1615e0a9c859dc126f1715f0194f1cc0df13"
 ],
 "src/lib/tenantWallWorkReferenceDimensions.test.ts": [
  None,
  "5c6f8fb4485b6dd01d45f0d4eac35ee24692903004dc3f99bbc55ea16ae4d408"
 ],
 "src/lib/tenantWallWorkReferenceDimensions.ts": [
  None,
  "a3ede77d58646e7237a0de1eaa317dee2fbe183df37177f9c19958a216697daf"
 ],
 "src/components/CheckoutLongRunComparisonPanel.test.tsx": [
  None,
  "75a63a584563066e4c26127ad39b096b32d66445529bd810b21280631fa10594"
 ],
 "src/components/CheckoutLongRunComparisonPanel.tsx": [
  None,
  "abeadd6399d51a6437920c956a1fe08adcb661d13b05ed601849d5a2624fcbd4"
 ],
 "src/components/IntracNsvd2680CheckoutComparison.test.tsx": [
  None,
  "1b212cee1b50b2a36e11edbc6a20db4f589e3cf1e99132463710f75a7dc71ae5"
 ],
 "src/components/IntracNsvd2680CheckoutComparison.tsx": [
  None,
  "e0e1443e170e0633227ac6ebe50ae3732806ab182328caf5a5b3da624a67ed55"
 ],
 "src/components/PlanningReservationReference.tsx": [
  "22c0ee6286d4e06fa0a9c258abbe0d553edfe47f1051e81453ee3a8857f11e78",
  "bfe666735dbc16c321680ad36d540f969bc4eb350c0c5522300026abf2aa8373"
 ],
 "src/lib/checkoutLongRunComparison.test.ts": [
  None,
  "7f7d53c49f6309d79033f79526cad24a537220353d34c39552fd693308cd362a"
 ],
 "src/lib/checkoutLongRunComparison.ts": [
  None,
  "5503b05363cfcb37a50c18c6933fe5feae2319ad0614ddfd91d52aa38da6c48e"
 ],
 "src/lib/intracNsvd2680CheckoutComparison.ts": [
  None,
  "c454d3cded48ad5cc3be10c34b7f75ab87c2f1b33f9528e330d872d9964c677b"
 ],
 "src/components/TenantConstraintAuditPanel.tsx": [
  "93973a5ad63fc2d98c60b3a57a6525d935c3191a89680e1a4d48d9ade6daed78",
  "93973a5ad63fc2d98c60b3a57a6525d935c3191a89680e1a4d48d9ade6daed78"
 ],
 "src/components/TenantConstraintAuditPanel.css": [
  "b059556ff088f4f5c402cced4721c2e372526bd5ff70a71fc6e66064508a05e8",
  "b059556ff088f4f5c402cced4721c2e372526bd5ff70a71fc6e66064508a05e8"
 ],
 "src/components/TenantConstraintAuditPanel.test.tsx": [
  "985b9da880db16a5c2f6906931bca9ffd8422b3e174b5d1832782e6b1108c2e6",
  "985b9da880db16a5c2f6906931bca9ffd8422b3e174b5d1832782e6b1108c2e6"
 ],
 "src/styles.css": [
  "6428962dee6894f16be7b94461d5101927888e9b0b023c88e19ece75e898ec90",
  "6428962dee6894f16be7b94461d5101927888e9b0b023c88e19ece75e898ec90"
 ]
}
common={'src/components/Editor2D.tsx':'40f6b0dbc2574f95a3bd36555ca6e73f59d2a4d028e9d141e2a3bdf09866bf40','src/lib/tenantContextV1.ts':'cd43ac1ae727a9eaab76003d813ec5a235d5516c47fde2611adb37fc74550814','src/lib/exporters.ts':'978c877e9091dafc04a691d700b2c08560d843d931fc8cb676a21aba7a15d40f','src/components/TenantServiceReferencePanel.tsx':'a20ce9047f34d6b3f89886fd7d5d45c36739603ce46d77b9a7b9d3f3512c5b1e','src/types.ts':'81b69ce49447b4eff271b165d3803d729aff373d2e4959cdf98f8b8466725551'}
if candidate:
 # Exactly the two authorized BL029 display source/test revisions; no
 # change to wall/utility/title hygiene/App/Inspector or other comparison paths.
 exact={'src/components/IntracNsvd2680CheckoutComparison.tsx':('e0e1443e170e0633227ac6ebe50ae3732806ab182328caf5a5b3da624a67ed55','2dcbe491afb6894c3aaf0ca6308be1b7344df3226b4178884f443029383c0de2'),
        'src/components/IntracNsvd2680CheckoutComparison.test.tsx':('1b212cee1b50b2a36e11edbc6a20db4f589e3cf1e99132463710f75a7dc71ae5','c2c473b4700071a40cd454f63639b8485227a3f32b1657fb63ef73534c171fb9')}
 for k,(pre,post) in exact.items():
  override=candidate_pin['overrides'][k]
  assert pins[k][1]==pre==override['previousSha'] and post==override['finalSha'] and pre!=post
  pins[k][1]=post
expected={k:v[int(candidate)]for k,v in pins.items()}|common
for k,v in expected.items():
 f=a.source_root/k;assert (not f.exists()and not f.is_symlink())if v is None else(f.is_file()and sha(f)==v),k
if candidate:
 union=a.source_root/'source-union-manifest.json';assert sha(union)==candidate_pin['unionManifestSha']
 u=json.loads(union.read_text());assert u['baseCount']==949 and u['candidateCount']==963 and u['disjoint'] and set(u['wallTitleDelta']+u['comparisonDelta'])=={k for k,(x,y)in pins.items()if x!=y}
W=Path('/workspace/scratch/ccdb7c42ce26');pure=W/'restore-wall-detail/overlay-proof'
assert sha(pure/'receipt.json')=='f1c75fa256bcbb7e69109f9c0d603ef5afef18e2b684c5cee2a5ea4cc44d1d44'
assert sha(pure/'independent-dimension-overlay-audit.json')=='bc824e94f5e31f094ef410e14e1c40d85b123ccce8d2f8142763acf57e437352'
proof=json.loads((pure/'receipt.json').read_text());audit=json.loads((pure/'independent-dimension-overlay-audit.json').read_text());assert proof['pass']and audit['pass']
for tag,r in proof['records'].items():
 assert sha(pure/(tag+'.json'))==r['sourceSha']
 if r['state']=='generated':assert sha(pure/(tag+'.svg'))==r['svgSha']
template=W/'tenant2-actual-1157/A0/apparel-archived-source.json';assert sha(template)=='2290fdb865a681f8087359e0b59e6e83943ddd067daa6f8ae573131ab173c01b'
out=a.out.resolve();out.mkdir(parents=True,exist_ok=False)
assert bool(a.baseline)==candidate==bool(a.baseline_receipt_sha)
base=None
if candidate:
 assert sha(a.baseline/'receipt.json')==a.baseline_receipt_sha
 base=json.loads((a.baseline/'receipt.json').read_text());assert base['pass']and base['mode']=='baseline'and base['widths']==a.widths and base['sourcePins']==({k:v[0]for k,v in pins.items()}|common)
clock='2026-12-26T00:00:00.000Z'
tags={'overview':'pillar-overlap','touch-only':'touch-only','standalone':'standalone'}
docs={};fixtureId=''
for tag,pureTag in tags.items():
 raw=json.loads((pure/(pureTag+'.json')).read_text());scene=raw['scene'];doc=json.loads(template.read_text());pr=doc['project']
 for k in ('planningReference','tenantContext','tenantFrontageLayouts','ventilationMountReferencesV1','tenantAirReturnHandoffReferencesV1','tenantServiceReferenceLinksV1'):pr.pop(k,None)
 pr['id']='wall-reference-synthetic-qa';pr['name']='合成テナント壁・貸主資料 QA';pr['ceilingHeight']=scene['levels'][0]['height']
 if 'context'in scene:pr['tenantContext']=scene['context']
 for k in ('levels','walls'):doc[k]=scene[k]
 for k in ('zones','obstacles','openings','ceilings','underlays','verticalConnections'):doc[k]=[]
 # Existing known shelf isolated far from wall targets, for real non-wall
 # selection and nonempty fixture/specification output control.
 shelf=doc['fixtures'][0];shelf['levelId']='l2';shelf['x']=1;shelf['y']=9;shelf['rotation']=0;fixtureId=shelf['id'];doc['fixtures']=[shelf]
 f=out/(tag+'-input.json');f.write_text(json.dumps(doc,ensure_ascii=False,indent=2));docs[tag]=f
report={'mode':a.mode,'buildSha':a.expected_build_sha,'sourcePins':expected,'widths':a.widths,'fixturePins':{k:sha(v)for k,v in docs.items()},'pureReceiptSha':sha(pure/'receipt.json'),'pureAuditSha':sha(pure/'independent-dimension-overlay-audit.json'),'clock':clock,'candidatePinManifestSha':a.candidate_pin_sha,'scope':'public native wall selection and detached SVG; synthetic fixture/source, no actual lease, JIS or construction approval','runs':{},'pass':False}
if base:assert base['fixturePins']==report['fixturePins']and base['clock']==clock and base['pureReceiptSha']==report['pureReceiptSha']
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.dist.resolve())));threading.Thread(target=srv.serve_forever,daemon=True).start()
try:
 with sync_playwright()as pw:
  browser=pw.chromium.launch(executable_path=a.chrome,headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage'])
  for tag,pureTag in tags.items():
   for w in a.widths:
    key=tag+'/'+str(w);sub=out/tag/str(w);sub.mkdir(parents=True);r={'checks':{},'exports':{},'errors':[]};report['runs'][key]=r
    ctx=browser.new_context(viewport={'width':w,'height':900 if w==1440 else 720},accept_downloads=True)
    page=ctx.new_page();page.clock.set_fixed_time(clock);page.set_default_timeout(22000);page.on('pageerror',lambda e:r['errors'].append(str(e)));downloads=[];page.on('download',lambda x:downloads.append(x.suggested_filename))
    def ck(k,v):r['checks'][k]=bool(v);assert v,k
    def btn(s):return page.get_by_role('button',name=s,exact=True)
    def close_drawers():
     for name,label in [('プロジェクト条件とゾーン','条件パネルを閉じる'),('編集と検証','編集パネルを閉じる')]:
      dialog=page.get_by_role('dialog',name=name,exact=True)
      if dialog.count()==1 and dialog.is_visible():dialog.get_by_role('button',name=label,exact=True).click()
    def tab(t):
     q=page.get_by_role('dialog',name='プロジェクト条件とゾーン',exact=True)
     if q.count()==1 and q.is_visible():q.get_by_role('button',name='条件パネルを閉じる',exact=True).click()
     q=btn('編集パネルを開く')
     if q.count()==1 and q.is_visible():q.click()
     if t=='編集':
      editing=page.locator('button[data-group-value="editing"]');viewing=page.locator('button[data-group-value="viewing"]')
      mode=[editing.get_attribute('aria-pressed'),viewing.get_attribute('aria-pressed')]
      ck('actual interaction mode unique '+str(len(r.get('editTabs',[]))),mode in (['true','false'],['false','true']))
      label='情報'if mode[1]=='true'else'編集'
      declared=page.locator('#right-tab-edit');target=page.get_by_role('tab',name=label,exact=True)
      target.wait_for(state='visible')
      ck('mode-specific editor tab '+str(len(r.get('editTabs',[]))),declared.inner_text().strip()==label and target.get_attribute('id')=='right-tab-edit')
      r.setdefault('editTabs',[]).append({'mode':'viewing'if mode[1]=='true'else'editing','label':label,'viewingPressed':mode[1],'editingPressed':mode[0]})
      target.click()
     else:page.get_by_role('tab',name=t,exact=True).click()
    def save(label,name):
     tab('出力')
     with page.expect_download(timeout=60000)as e:page.get_by_role('button',name=re.compile('^'+re.escape(label))).click()
     f=sub/name;e.value.save_as(str(f));r['exports'][name]=sha(f);return f
    def normal(prefix):
     labels=[('JSON プロジェクト保存','json'),('SVG図面','svg'),('DXF','dxf'),('什器表CSV','csv'),('仕様根拠CSV','spec.csv'),('A3設計図PDF','pdf')]
     return {ext:save(label,prefix+'.'+ext)for label,ext in labels}
    disclosure=page.locator('[data-role=tenant-wall-work-reference-disclosure]');panel=page.locator('[data-role=tenant-wall-work-reference-download]');fixed=panel.get_by_label('貸主固定資料',exact=True);button=panel.get_by_role('button',name='SVGを保存',exact=True);status=panel.locator('[data-role=tenant-wall-work-reference-status]')
    def select_entity(type,id,multi=False):
     close_drawers();q=page.locator('#floorplan-editor-'+type+'-'+id)
     if type=='wall':
      # Horizontal/vertical transparent SVG stroke hit paths have a geometric
      # bbox with zero height/width. Playwright visibility is not the native
      # stroke hit region. Read transformed path midpoint and verify actual top
      # hit target, painted sibling and stroke before a real mouse click.
      q.wait_for(state='attached')
      hit=q.evaluate("""e=>{
       if(!(e instanceof SVGGeometryElement))return {ok:false,reason:'not SVG geometry'};
       const m=e.getScreenCTM(),length=e.getTotalLength(),p=e.getPointAtLength(length/2),c=m?new DOMPoint(p.x,p.y).matrixTransform(m):null,style=getComputedStyle(e);
       const walls=[...e.parentElement.querySelectorAll('[data-wall-solid]')].filter(x=>x.getAttribute('data-wall-solid').startsWith(e.id.slice('floorplan-editor-wall-'.length)+':'));
       const painted=walls.map(x=>{
        const s=getComputedStyle(x),m=x.getScreenCTM(),L=x.getTotalLength(),a=x.getPointAtLength(0),b=x.getPointAtLength(L);
        const A=m?new DOMPoint(a.x,a.y).matrixTransform(m):null,B=m?new DOMPoint(b.x,b.y).matrixTransform(m):null;
        const span=A&&B?Math.hypot(A.x-B.x,A.y-B.y):0;
        return {id:x.getAttribute('data-wall-solid'),display:s.display,visibility:s.visibility,stroke:s.stroke,strokeWidth:parseFloat(s.strokeWidth),opacity:parseFloat(s.opacity),strokeOpacity:parseFloat(s.strokeOpacity),span,visible:s.display!=='none'&&s.visibility==='visible'&&s.stroke!=='none'&&s.stroke!=='transparent'&&s.stroke!=='rgba(0, 0, 0, 0)'&&parseFloat(s.strokeWidth)>0&&parseFloat(s.opacity)>0&&parseFloat(s.strokeOpacity)>0&&span>1};
       });
       const viewport=c&&c.x>=1&&c.y>=1&&c.x<innerWidth-1&&c.y<innerHeight-1,top=viewport?document.elementFromPoint(c.x,c.y):null;
       const inStroke=typeof e.isPointInStroke==='function'&&e.isPointInStroke(new DOMPoint(p.x,p.y));
       const svg=e.ownerSVGElement?.getBoundingClientRect(),svgInside=!!(svg&&c&&c.x>=svg.left&&c.x<=svg.right&&c.y>=svg.top&&c.y<=svg.bottom);
       return {ok:!!(viewport&&svgInside&&top===e&&inStroke&&painted.some(x=>x.visible)&&style.display!=='none'&&style.visibility==='visible'&&style.pointerEvents!=='none'&&parseFloat(style.strokeWidth)>0&&length>0),id:e.id,point:c?{x:c.x,y:c.y}:null,local:{x:p.x,y:p.y},length,screenCTM:m?[m.a,m.b,m.c,m.d,m.e,m.f]:null,viewport,svgInside,inStroke,topId:top?.id??null,topTag:top?.tagName??null,painted,pointerEvents:style.pointerEvents,strokeWidth:style.strokeWidth,bbox:{width:e.getBBox().width,height:e.getBBox().height}};
      }""")
      r.setdefault('nativeWallHits',[]).append(hit)
      ck('native wall real stroke hit '+id+str(len(r['nativeWallHits'])),hit['ok']and hit['topId']=='floorplan-editor-wall-'+id)
      if multi:page.keyboard.down('Shift')
      try:page.mouse.click(hit['point']['x'],hit['point']['y'])
      finally:
       if multi:page.keyboard.up('Shift')
     else:
      q.wait_for(state='visible');q.click(modifiers=['Shift']if multi else [])
     ck('native selected '+id+(' multi'if multi else ''),q.get_attribute('aria-pressed')=='true');tab('編集')
    def open_ref(label,initial=True):
     ck(label+' one disclosure',disclosure.count()==1)
     summary=disclosure.locator(':scope > summary');summary.scroll_into_view_if_needed()
     if disclosure.get_attribute('open')is None:summary.click()
     panel.wait_for()
     if initial:ck(label+' explicit blank',fixed.input_value()=='' and button.is_disabled())
     box=fixed.bounding_box();button.scroll_into_view_if_needed();bb=button.bounding_box()
     ck(label+' accessible 44px and width',box['height']>=44 and bb['height']>=44 and bb['x']>=0 and bb['x']+bb['width']<=w+1)
    def choose_and_save(ref,tag2,name):
     fixed.select_option(ref);ck(name+' source ready',button.is_enabled()and status.get_attribute('data-reason')=='ready')
     button.scroll_into_view_if_needed()
     # Actual computed dark-surface contrast, including transparent secondary
     # button background composited over ancestors. No color inferred from CSS.
     visual=button.evaluate("""e=>{
      const parse=c=>{const m=c.match(/^rgba?\\(([^)]+)\\)$/);if(!m)return null;const v=m[1].replace(/[,/]/g,' ').trim().split(/\\s+/).map(Number);return v.length===3||v.length===4?[v[0]/255,v[1]/255,v[2]/255,v.length===4?v[3]:1]:null};
      const composite=(f,b)=>[f[0]*f[3]+b[0]*(1-f[3]),f[1]*f[3]+b[1]*(1-f[3]),f[2]*f[3]+b[2]*(1-f[3]),1];
      const lum=c=>c.slice(0,3).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((v,x,i)=>v+x*[.2126,.7152,.0722][i],0);
      const stack=[];for(let x=e;x;x=x.parentElement){const s=getComputedStyle(x);stack.push({tag:x.tagName,className:String(x.className),background:s.backgroundColor,bgImage:s.backgroundImage,opacity:s.opacity})}
      let bg=[1,1,1,1],valid=true,covered=false;
      for(const a of stack.slice().reverse()){const rgba=parse(a.background);if(!rgba){valid=false;continue;}if(rgba[3]===1)covered=true;bg=composite(rgba,bg);}
      // Only the layers between the button and nearest opaque ancestor matter
      // for effective background; unsupported images/opacity in that stack
      // fail rather than pretending a flat computed color is visible.
      let flat=true;for(const a of stack){const c=parse(a.background);if(!c||a.bgImage!=='none'||Number(a.opacity)!==1)flat=false;if(c&&c[3]===1)break;}
      const s=getComputedStyle(e),fg=parse(s.color),rect=e.getBoundingClientRect(),fgLum=fg?lum(composite(fg,bg)):null,bgLum=lum(bg),ratio=fgLum===null?null:(Math.max(fgLum,bgLum)+.05)/(Math.min(fgLum,bgLum)+.05);
      return {valid:valid&&covered&&flat&&!!fg,secondary:e.classList.contains('secondary'),disabled:e.disabled,foreground:s.color,effectiveBgRgb:bg.slice(0,3).map(x=>Math.round(x*255)),bgLum,fgLum,ratio,height:rect.height,x:rect.x,width:rect.width,stack};
     }""")
     r.setdefault('darkCta',{})[name]=visual
     ck(name+' dark secondary computed contrast and 44px',visual['valid'] and visual['secondary'] and not visual['disabled'] and visual['bgLum']<.25 and visual['ratio']>=4.5 and visual['height']>=44 and visual['x']>=0 and visual['x']+visual['width']<=w+1)
     page.screenshot(path=str(sub/(name+'-viewport.png')))
     with page.expect_download(timeout=30000)as e:button.click()
     f=sub/(name+'.svg');e.value.save_as(str(f));r['exports'][f.name]=sha(f)
     ck(name+' exact pure SVG',f.read_bytes()==(pure/(tag2+'.svg')).read_bytes()and sha(f)==proof['records'][tag2]['svgSha'])
    def choose_hold(ref,reason,name):
     before=len(downloads);fixed.select_option(ref);ck(name+' explicit HOLD',button.is_disabled() and status.get_attribute('data-reason')==reason);page.wait_for_timeout(150);ck(name+' no download',len(downloads)==before)
     button.scroll_into_view_if_needed();page.screenshot(path=str(sub/(name+'-HOLD.png')))
    try:
     page.goto('http://127.0.0.1:'+str(srv.server_address[1]));tab('出力');page.locator('input[type=file][accept*="json"]').set_input_files(str(docs[tag]));btn('読み込んで置き換える').click();tab('編集');close_drawers();page.locator('button[data-group-value="plan"]').click()
     tab('表示');lv=page.get_by_role('tab',name=re.compile('^2F · FL '));lv.click();ck('current floor explicit',lv.get_attribute('aria-selected')=='true')
     bef=normal('before');loaded=json.loads(bef['json'].read_text());doc=json.loads(docs[tag].read_text())
     ck('authored walls/levels/tenant hydrated exactly',loaded['walls']==doc['walls']and loaded['levels']==doc['levels']and loaded['project'].get('tenantContext')==doc['project'].get('tenantContext'))
     ck('one known fixture control',len(loaded['fixtures'])==1 and loaded['fixtures'][0]['id']==fixtureId)
     select_entity('wall','demolish-pillar')
     ck('actual wall inspector present',page.get_by_role('heading',name='壁プロパティ',exact=True).is_visible())
     ck('authored wall lock retained',btn('壁のロックを解除').get_attribute('aria-pressed')=='true')
     if not candidate or tag=='standalone':ck('no new disclosure baseline/standalone',disclosure.count()==0)
     else:
      open_ref('wall locked')
      if tag=='touch-only':choose_hold('pillar','plan-overlap-or-fl-hold','touch-only')
      else:
       choose_and_save('pillar','pillar-overlap','pillar')
       # Actual source change via selection, old chosen reference must not revive
       # even when returning to exactly the old wall id.
       select_entity('wall','new-beam');open_ref('beam changed');choose_and_save('beam','beam-0p1-overlap','beam')
       select_entity('wall','demolish-pillar');open_ref('return pillar');choose_and_save('pillar','pillar-overlap','return-pillar')
       summary=disclosure.locator(':scope > summary');summary.click();ck('closed removes chooser',panel.count()==0);open_ref('reopened');choose_and_save('pillar','pillar-overlap','reopen-pillar')
       select_entity('wall','new-shaft');open_ref('shaft');choose_hold('shaft','source-envelope-hold','shaft-unknown')
       select_entity('fixture',fixtureId);ck('fixture no wall disclosure',disclosure.count()==0)
       select_entity('wall','demolish-pillar');select_entity('wall','new-beam',True);ck('multi selection no disclosure',disclosure.count()==0)
       select_entity('wall','demolish-pillar');open_ref('single restored')
       close_drawers();page.locator('button[data-group-value="viewing"]').click();select_entity('wall','demolish-pillar');open_ref('viewing fresh')
       ck('viewing edits disabled but explicit reference chooser allowed',btn('壁のロックを解除').is_disabled()and fixed.is_enabled());choose_and_save('pillar','pillar-overlap','viewing-pillar')
       close_drawers();page.locator('button[data-group-value="editing"]').click()
       tab('表示');first=page.get_by_role('tab',name=re.compile('^1F · FL '));first.click();ck('other floor explicit',first.get_attribute('aria-selected')=='true');select_entity('wall','other-floor');ck('foreign floor no disclosure',disclosure.count()==0)
       tab('表示');page.get_by_role('tab',name=re.compile('^2F · FL ')).click();select_entity('wall','demolish-pillar');open_ref('floor returned');choose_and_save('pillar','pillar-overlap','floor-return-pillar')
     after=normal('after')
     for ext,f in bef.items():
      ck('same build normal '+ext,f.read_bytes()==after[ext].read_bytes())
      if candidate:
       old=a.baseline/tag/str(w)/('before.'+ext);ck('cross build normal '+ext,sha(old)==base['runs'][key]['exports']['before.'+ext]and f.read_bytes()==old.read_bytes())
     ck('no actual 3D canvas',page.locator('canvas[aria-label*="3D"]').count()==0);ck('no page error',not r['errors'])
    except Exception as e:
     r['errors'].append(str(e)or repr(e));r['traceback']=traceback.format_exc()
     try:page.screenshot(path=str(sub/'HOLD.png'))
     except Exception:pass
    finally:ctx.close()
    (out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
  browser.close()
 report['pass']=len(report['runs'])==len(tags)*len(a.widths) and all(not r['errors']and all(r['checks'].values())for r in report['runs'].values())
finally:
 srv.shutdown();(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
print(json.dumps({'pass':report['pass'],'runs':len(report['runs']),'checks':sum(sum(r['checks'].values())for r in report['runs'].values()),'errors':{k:v['errors']for k,v in report['runs'].items()if v['errors']}},ensure_ascii=False));raise SystemExit(0 if report['pass']else 1)
