"""Public 2D-only M11 registered entrance detail SVG audit. Root executes once per build.
Frozen A/B/CDEF, exact source pins, no WebGL preparation/render.
"""
import argparse,hashlib,json,re,traceback,threading,http.server,socketserver,functools
from pathlib import Path
import fitz,numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('dist',type=Path);p.add_argument('--source-root',type=Path,required=True);p.add_argument('--expected-build-sha',required=True);p.add_argument('--mode',choices=['baseline','candidate'],required=True);p.add_argument('--baseline',type=Path);p.add_argument('--baseline-receipt-sha');p.add_argument('--out',type=Path,required=True);p.add_argument('--widths',type=int,nargs='+',choices=[1440,1281,390,320],default=[1440,1281,390,320]);p.add_argument('--baseline-has-pure',action='store_true');p.add_argument('--chrome',default='/tmp/gk-chromium/chromium');a=p.parse_args()
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
assert sha(a.dist/'index.html')==a.expected_build_sha
candidate=a.mode=='candidate'
assert candidate or a.expected_build_sha=='e2669c14f23261bfb4c2908bf2e3bca6b08b2c71d600396ea8488aa48d9e1171'
pins={'src/components/ApparelLg90CheckoutComparison.test.tsx': ('664da51b169dd88e458f452cfd18211e1d841437cf8088b4cdec100d024cb0fa', '664da51b169dd88e458f452cfd18211e1d841437cf8088b4cdec100d024cb0fa'), 'src/components/ApparelLg90CheckoutComparison.tsx': ('25f9271732ef6c530f63bafcb4430eb4fc3cfa1a52da4c9634b71c066c653016', '25f9271732ef6c530f63bafcb4430eb4fc3cfa1a52da4c9634b71c066c653016'), 'src/components/BakeryNarrowCheckoutComparison.test.tsx': ('6a8736b8e30c06a36efa91492c9b3f38ab2dcd46668d1e00e38905f6d210236f', '6a8736b8e30c06a36efa91492c9b3f38ab2dcd46668d1e00e38905f6d210236f'), 'src/components/BakeryNarrowCheckoutComparison.tsx': ('27a338fee6ca20c39459305aec262c1f107c553952c346b6033eb4351889003d', '27a338fee6ca20c39459305aec262c1f107c553952c346b6033eb4351889003d'), 'src/components/PlanningReservationReference.tsx': ('38fbbaa3dc514ff44a521de90624d48a9f24cb46fdca7d4219ea665651180e20', '38fbbaa3dc514ff44a521de90624d48a9f24cb46fdca7d4219ea665651180e20'), 'src/lib/apparelLg90CheckoutComparison.ts': ('594d4929d67bb278bcde98bafc9836a3dfdca67a3c2e2cee9f4f2f022cf8b546', '594d4929d67bb278bcde98bafc9836a3dfdca67a3c2e2cee9f4f2f022cf8b546'), 'src/lib/bakeryNarrowCheckoutComparison.ts': ('0ce3929c2483ebeb364bd7bc0ba5854d87f754262e961ccdb5ab51fd7c4f0dcd', '0ce3929c2483ebeb364bd7bc0ba5854d87f754262e961ccdb5ab51fd7c4f0dcd'), 'src/components/ViewPanel.tsx': ('0e0868c44e66808e2cebae956c79c3ab8794b95a6cc79919dcdff01afffa8d07', '0e0868c44e66808e2cebae956c79c3ab8794b95a6cc79919dcdff01afffa8d07'), 'src/components/ViewSectionBoxControls.css': ('b97830ed8807fdd177ffe2434e8eb6989fc3443b1cf3755d7bc727dbbee5d627', 'b97830ed8807fdd177ffe2434e8eb6989fc3443b1cf3755d7bc727dbbee5d627'), 'src/components/ViewSectionBoxControls.test.tsx': ('e999a6b1d47f1729bb72a1efaea508b73236210febfcc9efdb98f2fc4f7298bd', 'e999a6b1d47f1729bb72a1efaea508b73236210febfcc9efdb98f2fc4f7298bd'), 'src/components/ViewSectionBoxControls.tsx': ('6df6229b3c60fbd22b249ba50de93800dd361cb1da7dda770cdd8ff2d1f9481c', '6df6229b3c60fbd22b249ba50de93800dd361cb1da7dda770cdd8ff2d1f9481c'), 'src/App.tsx': ('de302073ae66617edbd54a9ffeaf4a032d1bd1bca339d59cccd3bb5d6407e33d', 'de302073ae66617edbd54a9ffeaf4a032d1bd1bca339d59cccd3bb5d6407e33d'), 'src/components/TenantEntranceRevealDetailDownload.test.tsx': ('77ea1213436cc944858fddf65e3ae4201dac7a8b03737774f3ba210700fa4790', '77ea1213436cc944858fddf65e3ae4201dac7a8b03737774f3ba210700fa4790'), 'src/lib/tenantEntranceRevealDetailSvg.test.ts': ('7de381eaa40c291a6cf48f5e44bfd750390392fd92cd7216f0ff065047499ef4', '7de381eaa40c291a6cf48f5e44bfd750390392fd92cd7216f0ff065047499ef4'), 'src/lib/tenantEntranceRevealDetailSvg.ts': ('da9c14b7f801dc0444583cacdc58c7d8e70732c3bbfdf15a0b67c37765908f9e', 'da9c14b7f801dc0444583cacdc58c7d8e70732c3bbfdf15a0b67c37765908f9e'), 'src/components/ManufacturerReferenceBudgetSummary.css': ('a08b09ec0506dd3cfea1684a46624a8fbb88ad4abbe210f605e292313253c22b', 'a08b09ec0506dd3cfea1684a46624a8fbb88ad4abbe210f605e292313253c22b'), 'src/components/ManufacturerReferenceBudgetSummary.test.tsx': ('a999a5a2404b001194cb66b4e1e46ab0cf506cb33d45173d44bab834cadf19d3', 'a999a5a2404b001194cb66b4e1e46ab0cf506cb33d45173d44bab834cadf19d3'), 'src/components/ManufacturerReferenceBudgetSummary.tsx': ('381edea974d9aaf8c2022c72354192a1b3e2c75e8267cbe5202603e3980dd957', '381edea974d9aaf8c2022c72354192a1b3e2c75e8267cbe5202603e3980dd957'), 'src/components/MetricsPanel.tsx': ('6b7a70ff822b53962cc01dd04b8e7a22d209d3e9f6d2ff049b57e978b10a2ec3', '6b7a70ff822b53962cc01dd04b8e7a22d209d3e9f6d2ff049b57e978b10a2ec3'), 'src/components/TenantEntranceRevealDetailDownload.tsx': ('7747836915c86acca2da394100acd2b295cd0b719f2ae55882d53b5f5c6d1a25', 'b2f4e571bc2c2ff7af31541b878d53fb21489f00c406297c5ea2558c5ac2f0fc'), 'src/components/TenantFrontageAuthoring.tsx': ('4296220e8d41dba0801387f11fa006d0d3d036eb356e053c61348fce194c4eb7', '27ee9c5af7aff8136dff384609f83cc569a4a7a833e5fc46d1de7593a1fc8992'), 'src/styles.css': ('6428962dee6894f16be7b94461d5101927888e9b0b023c88e19ece75e898ec90', '6428962dee6894f16be7b94461d5101927888e9b0b023c88e19ece75e898ec90'), 'src/lib/spf120PlanningReadout.ts': ('c697ce11cc43d0f9078dc2018a2da78b0d151a88dd17704d8c3ce9c952f2612b', 'c697ce11cc43d0f9078dc2018a2da78b0d151a88dd17704d8c3ce9c952f2612b'), 'src/components/Spf120PlanningDossier.tsx': ('f283009902914afe3ff39e20f846d5db782506a6d66424fd37ab7ffc8b4b250e', 'f283009902914afe3ff39e20f846d5db782506a6d66424fd37ab7ffc8b4b250e'), 'src/components/Spf120PlanningDossier.test.tsx': ('19eee6d28c9a178f55f0de7be617178d4252594ddf0b498d2693f6e8e1408a0c', '19eee6d28c9a178f55f0de7be617178d4252594ddf0b498d2693f6e8e1408a0c'), 'src/lib/tenantServiceReferenceAuditCsv.ts': ('2cfb85f28c21cf77c88f7f485126068b1247877269ee13de4c8e187e30e310eb', '2cfb85f28c21cf77c88f7f485126068b1247877269ee13de4c8e187e30e310eb'), 'src/lib/tenantServiceReferenceAuditCsv.test.ts': ('8fa713833393d0dcd7c8b625087c6524db5af76ad5985a0841de17bbec431d82', '8fa713833393d0dcd7c8b625087c6524db5af76ad5985a0841de17bbec431d82'), 'src/components/TenantServiceReferencePanel.tsx': ('a20ce9047f34d6b3f89886fd7d5d45c36739603ce46d77b9a7b9d3f3512c5b1e', 'a20ce9047f34d6b3f89886fd7d5d45c36739603ce46d77b9a7b9d3f3512c5b1e'), 'src/components/TenantServiceReferencePanel.test.tsx': ('82a1ecda136ecb168647ff564162fa1c42da23da9806f3900a5a5e300d386b64', '82a1ecda136ecb168647ff564162fa1c42da23da9806f3900a5a5e300d386b64')}
common={'src/lib/tenantDepthEntranceRevealAdmission.ts':'38f122ddaa1319c840ceda1a71fa12471012f9f6c277d6d5d7b5f05bca3c8baf','src/lib/tenantDepthConceptAdmission.ts':'2e7e80857e18e91689ad9b5a8e630ab6ea457d78ed9ed42feb508b7a270c7334','src/lib/tenantDepthAuthoredCeilingAdmission.ts':'670efefd3391f9e5ebbf5125e45c6bf4a92f709f3cfc6622d97fe8d580248f15','src/lib/tenantFrontageGeometry.ts':'0762037428f146323529a573e5675cc0c237efdaa6b6bce3107986afc38b9e0b','src/lib/tenantFrontageFrame.ts':'e7f05629f8ff848c77f159cc438df7d856dfb1072d70dee7e87c7e134d8da2c9','src/types.ts':'81b69ce49447b4eff271b165d3803d729aff373d2e4959cdf98f8b8466725551','src/components/TenantEntranceRevealControls.tsx':'98eac59175dc52cf33dbd8ae11e3c0985c2729362dce694b3ecb597d5db46483','src/components/TenantFrontageReference.tsx':'d7b4554e4cf0621aaf988a4ffb0c99ae3eab3227f4bf4f2df5d1981050b48e41'}
expected={k:v[int(candidate)]for k,v in pins.items()}|common
assert candidate and a.baseline_receipt_sha=='2f045bb4690126e3e177665d0dca56f07ffbb719c81eaedcb77a27d4d076de80'
assert sha(Path('/workspace/scratch/ccdb7c42ce26/spf-ui-compact-combined-static/combined-manifest.json'))=='5664d76d99010a5f6a3bf2f32326136496eae2b3e0f82849b3955441b379c986'
assert a.source_root.resolve()==Path('/workspace/scratch/ccdb7c42ce26/spf-utility-dark-glb-combined-current').resolve()
expected=expected|{'src/components/ViewPanel.tsx': 'a0b7fb81465490742b13870b8381890c86fe2677752b120eb5b8f147b5f1bbe6', 'src/components/ViewPanel.test.ts': 'a53d3a219da957d4561353468f29417530f8684b689ddfd8b3189c74c81f6213', 'src/components/ModelAssetLibraryRow.tsx': '576a7cd0cc3631a08d3691cd64839cd9ccfce9747a24bc09f4f8a15c6266f3a8', 'src/components/ModelAssetLibraryRow.css': 'fa4aa8a83c21af002edd42ef433c4d1816b4b8b26ef776a30392670ebfcdea2b', 'src/components/ModelAssetLibraryRow.test.tsx': '8d862c2dcf8f23fcc820decd3ecbccbe85e2dbb583841798565ded18f75b4204'}
for k,v in expected.items():
 f=a.source_root/k;assert (not f.exists() and not f.is_symlink()) if v is None else (f.is_file() and sha(f)==v),k
assert (a.baseline is not None)==candidate==(a.baseline_receipt_sha is not None)
base=None
if candidate:
 assert sha(a.baseline/'receipt.json')==a.baseline_receipt_sha
 base=json.loads((a.baseline/'receipt.json').read_text());assert base['pass'] and base['mode']=='baseline' and base['widths']==a.widths and base['sourcePins']==({k:v[0]for k,v in pins.items()}|common)
W=Path('/workspace/scratch/ccdb7c42ce26')
source=W/'sar-fl-footer-m11-public-current/m11-source-fixtures'
pure=W/'m11-detail-svg-proof';proofPath=pure/'source-proof.json';assert sha(proofPath)=='e08ae42a61b8d1faafc2d2cb6399dd98d830e1a82371d316e0f4cfb07416fc97'
pureproof=json.loads(proofPath.read_text());assert pureproof['pass']
cases={'m11-A-t120':'beb714961632db71e4df04f8519f0727226c91bf67e6e6ba36b1b2ea9e030174','m11-B-t300':'3dfd7cc2e8d92839b4df95b5cfe8a51e72c8b6146edf5cefd1aa31c2846931c6','m11-C-old-glass':'4424f81000d34f5c1153eac0d54eb88edf5381b42f47be5024705e70a5738d5e','m11-D-sign-overlap':'5ba0c9b83b922cb4b3fee23066dd1cc38829be20b021f7bd2a4a52aa396ef83c','m11-E-offset-centerline':'af1126431d047ca92a00aa78b3c00d68bf16dd10d62facb1ff779e607d603350','m11-F-opening-mismatch':'1ee9c7adf5d4e67348de7ca54d74fe4bb69d0f98cc6ace9ff296eae9b3004aaf'}
for k,h in cases.items():assert sha(source/(k+'.json'))==h==pureproof['records'][k]['sourceSha']
createSource=W/'tenant-frontage-authoring-qa/fixtures/inline-absent.json';cases['concept-create-inline']='a92eaa3a047561ae9dc4b6f76072c0c10c58e486ad41f471bf980a37f3b29827';assert sha(createSource)==cases['concept-create-inline']
out=a.out.resolve();out.mkdir(parents=True,exist_ok=False)
report={'mode':a.mode,'buildSha':a.expected_build_sha,'sourcePins':expected,'widths':a.widths,'cases':cases,'pureProofSha':sha(proofPath),'clock':'2026-12-26T00:00:00.000Z','scope':'actual two dark secondary CTA style and public 2D behavior; no whole viewport pixel, WebGL, physical installation or JIS certification','runs':{},'pass':False}
if base:assert base['cases']==cases and base['clock']==report['clock']
def pdf_equal(a,b):
 with fitz.open(a)as A,fitz.open(b)as B:
  assert len(A)==len(B) and len(A)==1
  x,y=A[0],B[0];assert list(x.rect)==list(y.rect) and x.get_text('dict')==y.get_text('dict') and x.get_drawings()==y.get_drawings()
  pa=x.get_pixmap(matrix=fitz.Matrix(2,2),alpha=False);pb=y.get_pixmap(matrix=fitz.Matrix(2,2),alpha=False)
  assert pa.width==pb.width and pa.height==pb.height and pa.samples==pb.samples
 return a.read_bytes()==b.read_bytes()
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.dist.resolve())));threading.Thread(target=srv.serve_forever,daemon=True).start()
try:
 with sync_playwright()as pw:
  browser=pw.chromium.launch(executable_path=a.chrome,headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage'])
  try:
   for tag in cases:
    createCase=tag=='concept-create-inline';positive=not createCase and pureproof['records'][tag]['state']=='generated'
    for w in a.widths:
     key=tag+'/'+str(w);sub=out/tag/str(w);sub.mkdir(parents=True);r={'checks':{},'exports':{},'errors':[]};report['runs'][key]=r
     context=browser.new_context(viewport={'width':w,'height':900 if w==1440 else 720},accept_downloads=True)
     page=context.new_page();page.clock.set_fixed_time(report['clock']);page.set_default_timeout(30000);page.on('pageerror',lambda e:r['errors'].append(str(e)))
     def ck(k,v):r['checks'][k]=bool(v);assert v,k
     def btn(s):return page.get_by_role('button',name=s,exact=True)
     def tab(t):
      q=page.get_by_role('dialog',name='プロジェクト条件とゾーン',exact=True)
      if q.count()and q.is_visible():q.get_by_role('button',name='条件パネルを閉じる',exact=True).click()
      q=btn('編集パネルを開く')
      if q.count()and q.is_visible():q.click()
      page.get_by_role('tab',name=t,exact=True).click()
     def switch_mode_with_view(mode):
      # Source-proven mobile drawer is modal; don't click the toolbar through
      # the scrim. Close via its visible native control, commit ordinary mode,
      # then reopen the same public View tab and require unchanged edge.
      drawer=page.get_by_role('dialog',name='編集と検証',exact=True)
      wasModal=drawer.count()==1 and drawer.is_visible()
      if wasModal:
       drawer.get_by_role('button',name='編集パネルを閉じる',exact=True).click()
       drawer.wait_for(state='hidden')
       page.locator('.panel-scrim').wait_for(state='hidden')
      control=page.locator('button[data-group-value="'+mode+'"]')
      control.click()
      page.wait_for_function('''m=>document.querySelector('button[data-group-value="'+m+'"]')?.getAttribute('aria-pressed')==='true' && !document.querySelector('.app-main')?.inert && !document.querySelector('.app-main')?.hasAttribute('data-interaction-transition-guard')''',arg=mode,timeout=30000)
      if wasModal:tab('表示')
      ck('mode '+mode+' committed unchanged selected edge',pnl.get_by_role('button',name=re.compile('^境界辺 e2、')).get_attribute('aria-pressed')=='true')
      r.setdefault('modeTransitions',[]).append({'mode':mode,'closedAndReopenedModalDrawer':wasModal})
     def save(label,name,t='出力'):
      tab(t);q=page.get_by_role('button',name=re.compile('^'+re.escape(label)))
      with page.expect_download(timeout=60000)as e:q.click()
      f=sub/name;e.value.save_as(str(f));r['exports'][name]=sha(f);return f
     def normal(prefix):
      labels=[('JSON プロジェクト保存','json'),('SVG図面','svg'),('DXF','dxf'),('什器表CSV','csv'),('仕様根拠CSV','spec.csv')]+([('A3設計図PDF','pdf')] if positive and w==1440 else [])
      return {ext:save(label,prefix+'.'+ext)for label,ext in labels}
     def element_state(q):
      return q.evaluate("""el=>{let s=getComputedStyle(el),r=el.getBoundingClientRect(),txt=document.createRange();txt.selectNodeContents(el);let t=txt.getBoundingClientRect(),bg=[];for(let e=el;e;e=e.parentElement)bg.push(getComputedStyle(e).backgroundColor);let id=el.getAttribute('aria-describedby');return {text:el.textContent.trim(),role:el.getAttribute('role'),type:el.type,disabled:el.disabled,describedText:id?document.getElementById(id)?.textContent:null,rect:[r.x,r.y,r.width,r.height],textRect:[t.x,t.y,t.width,t.height],color:s.color,backgrounds:bg,background:s.backgroundColor,border:s.borderColor,outline:s.outlineColor,outlineWidth:s.outlineWidth,outlineStyle:s.outlineStyle,opacity:s.opacity,focusVisible:el.matches(':focus-visible'),focused:document.activeElement===el,scroll:[el.scrollWidth,el.clientWidth,el.scrollHeight,el.clientHeight],uncovered:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===el} }""")
     def rgb(value):
      v=re.findall(r'[\d.]+',value);assert len(v) in(3,4),value
      return [float(x)for x in v]+([1.]if len(v)==3 else [])
     def resolved(bg):
      c=np.zeros(3);remaining=1.
      for x in bg:
       rr,gg,bb,aa=rgb(x);c+=remaining*aa*np.array([rr,gg,bb]);remaining*=1-aa
       if remaining<1e-6:break
      return c+remaining*255
     def luma(c):
      v=np.asarray(c)/255.;return float(np.dot(np.where(v<=.04045,v/12.92,((v+.055)/1.055)**2.4),[.2126,.7152,.0722]))
     def visual(q,tag,enabled=True):
      q.scroll_into_view_if_needed();page.mouse.move(1,1);q.evaluate("el=>{if(document.activeElement===el)el.blur()}")
      state=element_state(q);page.screenshot(path=str(sub/(tag+'-full.png')),caret='initial');f=sub/(tag+'-button.png');q.screenshot(path=str(f),caret='initial');state2=element_state(q)
      ck(tag+' visual pose stable',state==state2)
      im=np.array(Image.open(f).convert('RGB'));assert min(im.shape[:2])>4
      colors,counts=np.unique(im[2:-2,2:-2].reshape(-1,3),axis=0,return_counts=True);mode=colors[np.argmax(counts)]
      nearwhite=float(np.mean(np.all(im[2:-2,2:-2]>=200,axis=2)));foreground=np.array(rgb(state['color'])[:3]);background=resolved(state['backgrounds']);L1,L2=sorted((luma(foreground),luma(background)));contrast=(L2+.05)/(L1+.05)
      state.update(pixelMode=mode.tolist(),nearWhiteFraction=nearwhite,effectiveBg=background.tolist(),contrast=contrast,sha=sha(f));r.setdefault('cta',{})[tag]=state
      x,y,ww,hh=state['rect'];tx,ty,tw,th=state['textRect'];ck(tag+' visible unoccluded and text fits',state['uncovered'] and x>=0 and x+ww<=w and y>=0 and y+hh<=page.viewport_size['height'] and tx>=x-.01 and tx+tw<=x+ww+.01 and ty>=y-.01 and ty+th<=y+hh+.01)
      ck(tag+' native disabled exact',state['disabled']==(not enabled))
      if candidate:
       ck(tag+' min44',ww>=44 and hh>=44);ck(tag+' dark interior',max(mode)<=80 and nearwhite<.15)
       if enabled:ck(tag+' actual resolved text contrast',contrast>=4.5)
      elif enabled:ck(tag+' legacy white observed',min(mode)>=200 and nearwhite>=.15)
      if enabled:
       q.hover();hover=element_state(q);r.setdefault('hover',{})[tag]={'color':hover['color'],'border':hover['border'],'background':hover['background']};q.screenshot(path=str(sub/(tag+'-hover.png')),caret='initial')
       if candidate:ck(tag+' visible hover affordance',hover['border']!=state['border'] or hover['color']!=state['color'])
       page.mouse.move(1,1)
      return state
     def keyfocus(q,tag):
      # Reach the actual target from a prior keyboard-focusable element when caller
      # supplies that path; focus API alone is not considered user action proof.
      state=element_state(q);ck(tag+' keyboard focus visible',state['focused'] and state['focusVisible'] and state['outlineStyle']!='none' and float(state['outlineWidth'].removesuffix('px'))>=2)
      page.screenshot(path=str(sub/(tag+'-focus.png')),caret='initial')
     def surrounding(sec):
      return sec.evaluate("""el=>[...el.querySelectorAll('select,details > summary')].map(e=>{const s=getComputedStyle(e);return {text:e.textContent.trim(),label:e.getAttribute('aria-label'),role:e.tagName,value:e.value??null,disabled:e.disabled??null,background:s.backgroundColor,color:s.color,font:s.fontSize,appearance:s.appearance}})""")
     try:
      inp=createSource if createCase else source/(tag+'.json');d=json.loads(inp.read_text());page.goto('http://127.0.0.1:'+str(srv.server_address[1]))
      tab('出力');page.locator('input[type=file][accept*="json"]').set_input_files(str(inp));btn('読み込んで置き換える').click();tab('編集')
      q=page.get_by_role('dialog',name='編集と検証',exact=True)
      if q.count()and q.is_visible():q.get_by_role('button',name='編集パネルを閉じる',exact=True).click()
      page.locator('button[data-group-value="plan"]').click()
      bef=normal('before');loaded=json.loads(bef['json'].read_text())
      ck('registered sources exact',all(loaded[k]==d[k]for k in ('walls','openings','levels','materials','ceilings','fixtures','obstacles')) and loaded['project']['tenantContext']==d['project']['tenantContext'] and loaded['project'].get('tenantFrontageLayouts')==d['project'].get('tenantFrontageLayouts'))
      tab('表示');pnl=page.locator('[data-role=tenant-context-panel]');toggle=pnl.get_by_role('button',name='施設内テナント参照を表示',exact=True)
      if toggle.get_attribute('aria-pressed')=='false':toggle.click()
      pnl.get_by_role('button',name=re.compile('^境界辺 '+('inline-e2' if createCase else 'e2')+'、')).click()
      author=page.get_by_role('region',name='テナント正面案の編集',exact=True)
      if createCase:
       opener=author.get_by_role('button',name='選択辺に正面案を作成',exact=True);ck('concept create ready',opener.is_enabled());visual(opener,'concept-create')
       opener.click();dialog=page.get_by_role('dialog',name='テナント正面案ワークベンチ');dialog.wait_for();ck('concept create correct edge','辺 inline-e2' in dialog.text_content());page.screenshot(path=str(sub/'concept-create-dialog.png'))
       page.keyboard.press('Escape');dialog.wait_for(state='hidden');ck('create Escape returns focus',opener.evaluate('el=>document.activeElement===el'))
       opener.press('Shift+Tab');page.keyboard.press('Tab');keyfocus(opener,'concept-create' if createCase else 'concept-edit');page.keyboard.press('Enter');dialog.wait_for();dialog.get_by_role('button',name='キャンセル',exact=True).click();dialog.wait_for(state='hidden');ck('create Cancel returns focus',opener.evaluate('el=>document.activeElement===el'))
      if tag=='m11-A-t120':
       opener=author.get_by_role('button',name='選択辺の正面案を編集',exact=True)
       ck('existing concept edit ready',opener.is_enabled());visual(opener,'concept-edit')
       opener.click();dialog=page.get_by_role('dialog',name='テナント正面案ワークベンチ');dialog.wait_for();ck('concept existing edge shown','辺 e2' in dialog.text_content())
       page.screenshot(path=str(sub/'concept-edit-dialog.png'));page.keyboard.press('Escape');dialog.wait_for(state='hidden');ck('concept Escape returns focus',opener.evaluate('el=>document.activeElement===el'))
       opener.press('Shift+Tab');page.keyboard.press('Tab');keyfocus(opener,'concept-create' if createCase else 'concept-edit');page.keyboard.press('Enter');dialog.wait_for();dialog.get_by_role('button',name='キャンセル',exact=True).click();dialog.wait_for(state='hidden');ck('concept Cancel returns focus',opener.evaluate('el=>document.activeElement===el'))
       pnl.get_by_role('button',name=re.compile('^境界辺 e0、')).click();hold=author.get_by_role('button',name='選択辺に正面案を作成',exact=True);ck('concept HOLD disabled with reason',hold.is_disabled() and '所有/階/正面辺は要確認' in author.text_content());visual(hold,'concept-hold',False)
       pnl.get_by_role('button',name=re.compile('^境界辺 e2、')).click();ck('concept edit restored',opener.is_enabled())
       switch_mode_with_view('viewing');hold=author.get_by_role('button',name='選択辺に正面案を作成',exact=True);hold.wait_for();ck('concept browsing explicit protection',hold.is_disabled() and '閲覧モードでは変更不可' in author.text_content());visual(hold,'concept-read-only',False)
       switch_mode_with_view('editing');opener.wait_for();ck('concept editing restored',opener.is_enabled())
      disclosure=page.locator('[data-role=tenant-entrance-detail-disclosure]')
      if not createCase: # both builds include the exact adopted detail feature
       ck('only one new collapsed disclosure',disclosure.count()==1 and disclosure.get_attribute('open') is None)
       summary=disclosure.locator(':scope > summary');summary.scroll_into_view_if_needed();ck('disclosure 44px',summary.bounding_box()['height']>=44)
       page.screenshot(path=str(sub/'detail-collapsed.png'));summary.click()
       sec=page.locator('[data-role=tenant-entrance-detail-download]');sec.wait_for();b=sec.get_by_role('button',name='登録入口壁 詳細図（SVG・参考）を保存',exact=True);status=sec.locator('[data-role=tenant-entrance-detail-status]')
       ck('no auto choice or output',b.is_disabled() and status.get_attribute('data-reason')=='detail-explicit-source-hold')
       if tag=='m11-A-t120':visual(b,'save-hold',False)
       choices=[('入口壁詳細 共用資料','common'),('入口壁詳細 正面負開口','entry'),('入口壁詳細 登録入口壁・通路','front-passage-authored'),('入口壁詳細 登録内壁・通路','passage'),('入口壁詳細 登録天井','authored-ceiling')]
       for name,val in choices:
        select=sec.get_by_role('combobox',name=name,exact=True);ck(name+' explicitly blank',select.input_value()=='');select.select_option(val);ck(name+' 44px',select.bounding_box()['height']>=44)
       ck('no visible camera inputs',sec.get_by_role('textbox').count()==0 and sec.get_by_text('源検査の固定条件：station 2800mm',exact=False).is_visible()==False)
       b.scroll_into_view_if_needed();ck('button 44px and inside viewport',b.bounding_box()['height']>=44 and b.bounding_box()['x']>=0 and b.bounding_box()['x']+b.bounding_box()['width']<=w)
       page.screenshot(path=str(sub/'detail-selected.png'))
       if positive:
        ck('ready exact source',b.is_enabled() and sec.get_attribute('data-output-state')=='ready' and '施工未認証' in status.text_content())
        visual(b,'save-ready');r['surrounding']=surrounding(sec)
        last=sec.get_by_role('combobox',name=choices[-1][0],exact=True);last.focus();page.keyboard.press('Tab');keyfocus(b,'save-ready')
        with page.expect_download(timeout=30000)as event:page.keyboard.press('Enter')
        f=sub/'detail.svg';event.value.save_as(str(f));r['exports']['detail.svg']=sha(f);record=pureproof['records'][tag]
        expectedSvg=pure/record['svg'];ck('actual public SVG byte exact with independent pure proof',sha(expectedSvg)==record['svgSha'] and f.read_bytes()==expectedSvg.read_bytes())
        sec.get_by_role('combobox',name=choices[0][0],exact=True).select_option('');ck('clear source disables output',b.is_disabled())
        sec.get_by_role('combobox',name=choices[0][0],exact=True).select_option('common');ck('explicit restore ready',b.is_enabled())
        with page.expect_download(timeout=30000)as event:b.click()
        f2=sub/'detail-pointer.svg';event.value.save_as(str(f2));r['exports']['detail-pointer.svg']=sha(f2);ck('pointer same exact SVG',f2.read_bytes()==f.read_bytes())
        pnl.get_by_role('button',name=re.compile('^境界辺 e0、')).click();ck('edge change disables',b.is_disabled())
        pnl.get_by_role('button',name=re.compile('^境界辺 e2、')).click();ck('edge return never auto-restores',b.is_disabled())
        for name,val in choices:ck('edge return blank '+name,sec.get_by_role('combobox',name=name,exact=True).input_value()=='')
        ck('edge return explicit HOLD',status.get_attribute('data-reason')=='detail-explicit-source-hold')
        page.screenshot(path=str(sub/'detail-edge-return-reset.png'))
       else:
        ck('original source negative exact reason',b.is_disabled() and status.get_attribute('data-reason')==pureproof['records'][tag]['reason'])
        ck('negative no SVG file',not (sub/'detail.svg').exists())
        r['surrounding']=surrounding(sec)
      aft=normal('after')
      for ext in bef:
       if ext=='pdf':r['normalPdfBeforeAfterRawExact']=pdf_equal(bef[ext],aft[ext])
       else:ck('ordinary before-after exact '+ext,bef[ext].read_bytes()==aft[ext].read_bytes())
      if base:
       br=base['runs'][key];assert not br['errors'] and all(br['checks'].values());bp=a.baseline/tag/str(w)
       ck('unchanged native surrounding semantics and style',r.get('surrounding')==br.get('surrounding'))
       ck('target button set exact',set(r.get('cta',{}))==set(br.get('cta',{})))
       for name,v in r.get('cta',{}).items():
        ck(name+' exact semantic identity',all(v[k]==br['cta'][name][k] for k in ('text','role','type','disabled','describedText')))
        ck(name+' actual baseline image pinned',sha(bp/(name+'-button.png'))==br['cta'][name]['sha'])
       for name,h in br['exports'].items():
        ck('baseline artifact pinned '+name,sha(bp/name)==h)
        if name.endswith('.pdf'):r['normalPdfCrossBuildRawExact']=pdf_equal(bp/name,sub/name)
        else:ck('baseline bytes exact '+name,sha(sub/name)==h)
      ck('no WebGL canvas',page.locator('canvas[aria-label="店舗3Dプレビュー"]').count()==0);ck('no page errors',not r['errors'])
     except Exception as exc:r['errors'].append(str(exc));r['traceback']=traceback.format_exc();page.screenshot(path=str(sub/'HOLD.png'))
     finally:context.close();(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
  finally:browser.close()
finally:srv.shutdown();srv.server_close()
report['pass']=len(report['runs'])==len(cases)*len(a.widths) and all(not r['errors'] and all(r['checks'].values())for r in report['runs'].values())
(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print(json.dumps({'pass':report['pass'],'checks':sum(len(x['checks'])for x in report['runs'].values()),'errors':{k:v['errors']for k,v in report['runs'].items()if v['errors']}},ensure_ascii=False));raise SystemExit(0 if report['pass']else 1)
