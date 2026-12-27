#!/usr/bin/env python3
"""Independent current controlled ordinary-output full-viewport A0/B/A1 triad.
Same preregistered remounted/no-feedback state as fresh A0-three reference.
Original V3 message-visible HOLD remains; no masks/tolerance/adoption inference.
"""
import argparse,functools,hashlib,http.server,json,re,socketserver,threading
from pathlib import Path
from PIL import Image,ImageChops
from playwright.sync_api import sync_playwright,expect
BASE_COMMIT='f8670119f6a3668be695e69186d0dd5fc892ed2f'
BASE_TREE='2fcf57084b06a937f6091515d51ab3c0b7821d75'
INDEX='5453847ca9eaddec4d1bf05d3a5700bae6b7049048a3308acb192d7b66795bdc'
PIN={'src':(1163,'b2e0c386c0e58869438dec10c1e69314abec7b4dc452214a27aa7ab7d1a7b545'),'assets/public/scripts':(318,'7f054abdbcabb0e3f5ac7cb02081b0e17832f07088fea8a8676c894384c2b168'),'dist':(7,'2274a17b86bd84995ec20aa0a709fc6b3aac04bc196dc0f271d2a2bd3fa2ca55')}
B_SRC=(1164,'3dac10c6b4797300e36cb8ad9d62314ee886946bab94452af455b6ed5011d3ec')
DELTA={'src/components/Inspector.tsx':{'before':'ea54122493f8dcb6441cd8ba29ab2bb23f3e356e6a4813ed1cbda139515e5fff','after':'8205537545184f68995bd4306e37282db4bcc048eb31d5367f5e011e44ac3ebc'},'src/components/Inspector.test.tsx':{'before':'7b9675c0a2b8450d499ec8952c30902ecba1c4a8e8b8b39e79bad0289c146a7a','after':'959b7c7862be85fb9fa5cb74f55e37083014cc642d82a885eeeb0846663bf70a'},'src/components/CatalogDirectSearch.css':{'before':None,'after':'b8447cb5831e59826a329b5772eb8b598f2d3209c8e66b3e352e73460180b6f5'}}
INPUT='f7ada5f6946f7f48a1de9b8ad976278268f65e3b6a1519db4494b8012dea0cfb'
CHROME='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
CLOCK='2026-12-26T04:35:00.000Z'
NORMAL={'json':'JSON プロジェクト保存','svg':'SVG図面','dxf':'DXF','fixtures.csv':'什器表CSV','zones.csv':'面積表CSV','specifications.csv':'仕様根拠CSV'}
CAPTURE_JS=r"""()=>{const B=e=>{const r=e.getBoundingClientRect();return[r.x,r.y,r.width,r.height,r.right,r.bottom]};const props=['display','visibility','position','overflow-x','overflow-y','font-family','font-size','font-weight','font-style','font-stretch','line-height','letter-spacing','text-rendering','color','background-color','background-image','border-top-color','border-right-color','border-bottom-color','border-left-color','border-top-width','border-right-width','border-bottom-width','border-left-width','border-top-left-radius','border-top-right-radius','border-bottom-right-radius','border-bottom-left-radius','outline-color','outline-width','outline-style','box-shadow','opacity','transform','filter','backdrop-filter','mix-blend-mode','isolation','will-change'];const cs=e=>{let s=getComputedStyle(e);return Object.fromEntries(props.map(k=>[k,s.getPropertyValue(k)]))};const q=sel=>document.querySelector(sel);const sc=e=>({rect:B(e),top:e.scrollTop,left:e.scrollLeft,height:e.scrollHeight,width:e.scrollWidth,clientHeight:e.clientHeight,clientWidth:e.clientWidth,style:cs(e)});const focus=document.activeElement;const panel=q('.right-panel'),body=q('.right-panel > .tab-body');const arr=[...document.querySelectorAll('body *')].map((e,n)=>({e,n,r:B(e)})).filter(({e,r})=>r[2]>0&&r[3]>0&&r[4]>0&&r[5]>0&&r[0]<innerWidth&&r[1]<innerHeight&&getComputedStyle(e).visibility!=='hidden'&&getComputedStyle(e).display!=='none').map(({e,n,r})=>({index:n,tag:e.tagName,id:e.id,cls:e.getAttribute('class'),role:e.getAttribute('role'),aria:e.getAttribute('aria-label'),title:e.getAttribute('title'),text:e.childElementCount===0?e.textContent:null,rect:r,style:cs(e),disabled:e.hasAttribute('disabled'),pressed:e.getAttribute('aria-pressed'),selected:e.getAttribute('aria-selected')}));return {viewport:[innerWidth,innerHeight,devicePixelRatio,screen.colorDepth,screen.pixelDepth],preferences:{reduced:matchMedia('(prefers-reduced-motion:reduce)').matches,dark:matchMedia('(prefers-color-scheme:dark)').matches},focus:{tag:focus.tagName,id:focus.id,aria:focus.getAttribute('aria-label')},mouseNeutralExpected:[1,1],fonts:{status:document.fonts.status,faces:[...document.fonts].map(f=>[f.family,f.style,f.weight,f.status])},animations:document.getAnimations().filter(x=>x.playState==='running').map(x=>[x.constructor.name,x.playState,x.effect?.target?.id??null]),feedbackCount:document.querySelectorAll('.export-message').length,noodleCombustibleCount:document.querySelectorAll('[data-role="noodle-combustible-reference"]').length,tenantFixed:{authoring:document.querySelectorAll('[data-role="tenant-fixed-authoring"]').length,form:document.querySelectorAll('[data-role="tenant-fixed-form"]').length,receipt:document.querySelectorAll('[data-role="tenant-fixed-reference-receipt"]').length},openingDisclosure:{count:document.querySelectorAll('[data-role="architectural-opening-disclosure"]').length,open:!!q('[data-role="architectural-opening-disclosure"]')?.open,tableAction:document.querySelectorAll('[data-role="architectural-opening-action"]').length,markAction:document.querySelectorAll('[data-role="architectural-opening-mark-action"]').length},inspectorCount:document.querySelectorAll('.inspector').length,exportCount:document.querySelectorAll('.export-panel').length,panel:sc(panel),body:sc(body),doc:{top:document.scrollingElement.scrollTop,left:document.scrollingElement.scrollLeft},visible:arr};}"""
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def inventory(q):
 d={}
 for group in PIN:
  rows={str(p.relative_to(q)):sha(p)for g in group.split('/')for p in(q/g).rglob('*')if p.is_file()}
  d[group]=(len(rows),hashlib.sha256(json.dumps(rows,sort_keys=True,separators=(',',':')).encode()).hexdigest())
 return d
def write(p,x):p.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n')
def px(a,b):
 x=Image.open(a).convert('RGB');y=Image.open(b).convert('RGB');assert x.size==y.size==(1440,900);z=ImageChops.difference(x,y)
 return {'same':x.tobytes()==y.tobytes(),'differentPixels':sum(any(v)for v in z.getdata()),'maxChannelDelta':max(c for v in z.getdata()for c in v),'bbox':z.getbbox()}
def font_probe(cdp):
 cdp.send('DOM.enable');cdp.send('CSS.enable');root=cdp.send('DOM.getDocument')['root']['nodeId'];result={}
 for selector in ['#right-tab-export','.right-panel .export-panel h2','.right-panel .export-panel .export-text','.right-panel .dimension-reference-entry button','.app-header button']:
  nodes=cdp.send('DOM.querySelectorAll',{'nodeId':root,'selector':selector})['nodeIds'];result[selector]=[]
  for n in nodes:
   fonts=cdp.send('CSS.getPlatformFontsForNode',{'nodeId':n})['fonts'];result[selector].append(sorted(fonts,key=lambda z:(z.get('familyName',''),z.get('postScriptName',''),z.get('glyphCount',0))))
 return result
def main():
 p=argparse.ArgumentParser();p.add_argument('--workspace',type=Path,required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--stage',type=Path,required=True);p.add_argument('--b-stage',type=Path,required=True);p.add_argument('--b-index-sha',required=True);p.add_argument('--b-dist-digest',required=True);p.add_argument('--baseline-reference',type=Path,required=True);a=p.parse_args()
 w=a.workspace.resolve();stage=a.stage.resolve();b_stage=a.b_stage.resolve();reference=a.baseline_reference.resolve();inp=w/'catalog-thumbnail-v2-1090-actual-1440-2115/B/before.json';chrome=w/'restore-browser/chromium/chromium'
 assert stage==w/'floorplan-recovered-repo'and b_stage==w/'catalog-direct-search-bl022-clearance-adopted1164'and reference==w/'catalog-direct-search-A0-bl022-clearance-controlled-repro-1440'and a.out.parent.resolve()==w and not a.out.exists()and not a.out.is_symlink()
 assert re.fullmatch('[0-9a-f]{64}',a.b_index_sha)and re.fullmatch('[0-9a-f]{64}',a.b_dist_digest)and a.b_index_sha!=INDEX and a.b_dist_digest!=PIN['dist'][1]
 before=inventory(stage);assert before==PIN and sha(stage/'dist/index.html')==INDEX and sha(inp)==INPUT and sha(chrome)==CHROME
 b_before=inventory(b_stage);assert b_before=={'src':B_SRC,'assets/public/scripts':PIN['assets/public/scripts'],'dist':(7,a.b_dist_digest)}and sha(b_stage/'dist/index.html')==a.b_index_sha
 sm=lambda q:{str(p.relative_to(q)):sha(p)for p in(q/'src').rglob('*')if p.is_file()};s0=sm(stage);sb=sm(b_stage);assert {k:{'before':s0.get(k),'after':sb.get(k)}for k in s0.keys()|sb.keys()if s0.get(k)!=sb.get(k)}==DELTA
 proof=json.loads((b_stage/'direct-search-bl022-clearance-source-only-proof.json').read_text());assert proof['baseCommit']==BASE_COMMIT and proof['baseTree']==BASE_TREE and proof['baseIndex']==INDEX and proof['candidateSourceDigest']==B_SRC[1]and proof['exactDelta']==DELTA and proof['candidateStage']==str(b_stage)
 ref_report=reference/'report.json';rr=json.loads(ref_report.read_text());assert rr['contextSuitable']and rr['result']=='THREE_FRESH_A0_FULL_VIEWPORT_EXACT_CONTROLLED_CONTEXT_ONLY'and rr['baseCommit']==BASE_COMMIT and rr['baseTree']==BASE_TREE and rr['index']==INDEX and rr['sourceDataDistUnchanged']and len(rr['cases'])==3 and len(rr['cross'])==2 and all(v['pass']for v in rr['cases'].values())and all(v['rawOrdinarySixExact']and v['domExact']and v['platformFontsExact']and v['pixels']['same']for v in rr['cross'].values())
 assert proof['currentControlledA0ReportSHA256']==sha(ref_report)
 ref=reference/'A0-1';ref_case=rr['cases']['A0-1'];assert sha(ref/'f0.png')==ref_case['frames']['f0']['pngSHA']and sha(ref/'f0.dom.json')==ref_case['frames']['f0']['domSHA']and sha(ref/'f0.fonts.json')==ref_case['frames']['f0']['fontSHA']
 original=json.loads(inp.read_text());assert not any('tenant' in k.lower() for k in original) and not any('tenant' in k.lower() for k in original['project'])
 a.out.mkdir();report={'scope':'Independent controlled A0/B/A1 full viewport exact comparison after public remount of persistent feedback; fresh current A0-three reference. Original V3 message-visible HOLD remains. No UI candidate adoption.','priorV3HoldArchive':'d9125e634acc996aa825079a884dc14a2ddcaa3e','priorTenantControlledA0Archive':'e706c7f40b960c8a64deff98798f3d69926ad8cd','priorV3ReportSHA256':'32e28a88d86ff8cae09d8133af24446116d671498e22981683aec85a924051ac','baseCommit':BASE_COMMIT,'baseTree':BASE_TREE,'index':INDEX,'runner':sha(Path(__file__)),'input':INPUT,'inventoryBefore':{'A0':before,'B':b_before},'BIndex':a.b_index_sha,'BDist':a.b_dist_digest,'exactSourceDelta':DELTA,'currentA0ReferenceReportSHA':sha(ref_report),'BStageProofSHA':sha(b_stage/'direct-search-bl022-clearance-source-only-proof.json'),'cases':{},'cross':{},'controlledComparisonPass':False,'result':'CONTROLLED_COMPARISON_PENDING'}
 class Quiet(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*_):pass
 servers={}
 for label,q in [('A0',stage),('B',b_stage)]:
  srv=socketserver.ThreadingTCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(q/'dist')));threading.Thread(target=srv.serve_forever,daemon=True).start();servers[label]=srv
 try:
  with sync_playwright()as pw:
   br=pw.chromium.launch(executable_path=str(chrome),headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage','--force-color-profile=srgb']);assert br.version=='158.0.8127.0'
   try:
    for key in ('A0','B','A1'):
     origin='http://127.0.0.1:'+str(servers['B'if key=='B'else'A0'].server_address[1]);sub=a.out/key;sub.mkdir();z={'checks':{},'exports':{},'frames':{},'openingFontPackRequests':[],'pass':False};report['cases'][key]=z
     ctx=br.new_context(viewport={'width':1440,'height':900},device_scale_factor=1,has_touch=False,color_scheme='light',reduced_motion='reduce',accept_downloads=True);ctx.route('**/*',lambda r:r.continue_()if r.request.url.startswith((origin+'/','blob:','data:'))else r.abort())
     pg=ctx.new_page();pg.clock.set_fixed_time(CLOCK);pg.set_default_timeout(25000);cdp=ctx.new_cdp_session(pg);errors=[];pg.on('pageerror',lambda e:errors.append(str(e)));pg.on('request',lambda q:z['openingFontPackRequests'].append(q.url)if '/opening-schedule-pdf-fonts/'in q.url else None)
     def ck(k,v):z['checks'][k]=bool(v);write(sub/'case.json',z);assert v,k
     def right(tab):
      panel=pg.locator('.right-panel')
      if not panel.is_visible():pg.get_by_role('button',name='編集パネルを開く',exact=True).click()
      t=panel.get_by_role('tab',name=tab,exact=True);t.click();expect(t).to_have_attribute('aria-selected','true');return panel
     def closed_optional_opening(tag):
      disclosure=pg.locator('[data-role="architectural-opening-disclosure"]');expect(disclosure).to_have_count(1);expect(disclosure).not_to_have_attribute('open','');expect(pg.locator('[data-role="architectural-opening-action"]')).to_have_count(0);expect(pg.locator('[data-role="architectural-opening-mark-action"]')).to_have_count(0);ck(tag+'-AOP3-disclosure-closed-actions-unmounted',True)
     def raf():
      pg.evaluate('async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))}')
     try:
      pg.goto(origin+'/',wait_until='domcontentloaded');right('出力');pg.locator('input[type=file][accept*="json"]').set_input_files(str(inp));pg.get_by_role('button',name='読み込んで置き換える',exact=True).click();pg.locator('button[data-group-value="plan"]').click();pg.get_by_role('button',name='図面全体を表示',exact=True).click();raf();pg.wait_for_timeout(5000)
      right('出力');closed_optional_opening('initial')
      for ext,label in NORMAL.items():
       region=right('出力').locator('[data-role="standard-plan-exports"]');button=region.get_by_role('button',name=re.compile('^'+re.escape(label)));expect(button).to_have_count(1)
       with pg.expect_download(timeout=65000)as ev:button.click()
       f=sub/('ordinary.'+ext);ev.value.save_as(str(f));z['exports'][ext]={'sha256':sha(f),'bytes':f.stat().st_size}
      saved=json.loads((sub/'ordinary.json').read_text());ck('ordinary-json-still-standalone-no-tenant-context',not any('tenant' in k.lower()for k in saved)and not any('tenant' in k.lower()for k in saved['project']));expect(pg.locator('.export-message.success')).to_have_text('仕様根拠CSVを書き出しました');ck('persistent-feedback-present-after-export',True);closed_optional_opening('ordinary-after-six')
      # Feedback is persistent React state, not timed toast. Public tab remount
      # intentionally creates the independently preregistered feedback-absent state.
      right('表示');expect(pg.locator('.export-panel')).to_have_count(0);expect(pg.locator('[data-role="tenant-fixed-authoring"]')).to_have_count(0);expect(pg.locator('[data-role="tenant-fixed-form"]')).to_have_count(0);expect(pg.locator('[data-role="tenant-fixed-reference-receipt"]')).to_have_count(0);ck('standalone-view-no-landlord-fixed-authoring-or-receipt',True);expect(pg.locator('[data-role="noodle-combustible-reference"]')).to_have_count(0);ck('bakery-view-no-selected-noodle-combustible-reference',True);panel=right('出力');expect(pg.locator('.export-panel')).to_have_count(1);expect(pg.locator('.export-message')).to_have_count(0);expect(pg.locator('.inspector')).to_have_count(0);expect(panel.locator('#right-tab-export')).to_be_focused();closed_optional_opening('controlled-remount')
      # Actual public wheel-to-top, no synthetic scroll/focus state writes.
      body=panel.locator('.tab-body');for_scroll=body.bounding_box();assert for_scroll
      z['wheelSetup']=[]
      for i in range(4):
       vv=pg.evaluate(CAPTURE_JS);b=[vv['panel']['top'],vv['body']['top'],vv['panel']['left'],vv['body']['left']]
       if b==[0,0,0,0]:break
       pg.mouse.move(for_scroll['x']+for_scroll['width']/2,for_scroll['y']+for_scroll['height']/2);pg.mouse.wheel(0,-2400);raf();pg.wait_for_timeout(100);after=pg.evaluate(CAPTURE_JS);z['wheelSetup'].append({'before':b,'after':[after['panel']['top'],after['body']['top'],after['panel']['left'],after['body']['left']]})
      pg.mouse.move(1,1);pg.wait_for_timeout(500);raf()
      for frame in ('f0','f1'):
       if frame=='f1':pg.wait_for_timeout(250);raf()
       m=pg.evaluate(CAPTURE_JS);fonts=font_probe(cdp)
       ck(frame+'-controlled-state-exact',m['viewport']==[1440,900,1,24,24]and m['preferences']=={'reduced':True,'dark':False}and m['focus']['id']=='right-tab-export'and m['feedbackCount']==0 and m['noodleCombustibleCount']==0 and m['tenantFixed']=={'authoring':0,'form':0,'receipt':0}and m['openingDisclosure']=={'count':1,'open':False,'tableAction':0,'markAction':0}and m['inspectorCount']==0 and m['exportCount']==1 and m['fonts']['status']=='loaded'and not m['animations']and m['doc']=={'top':0,'left':0}and all(m[g][k]==0 for g in ('panel','body')for k in ('top','left')))
       f=sub/(frame+'.png');pg.screenshot(path=str(f),caret='initial');where=sub/(frame+'.dom.json');write(where,m);fp=sub/(frame+'.fonts.json');write(fp,fonts);z['frames'][frame]={'pngSHA':sha(f),'domSHA':sha(where),'fontSHA':sha(fp)}
      z['internalPixels']=px(sub/'f0.png',sub/'f1.png');ck('same-context-two-full-frames-exact',z['internalPixels']['same']);ck('same-context-dom-and-platform-fonts-exact',z['frames']['f0']['domSHA']==z['frames']['f1']['domSHA']and z['frames']['f0']['fontSHA']==z['frames']['f1']['fontSHA']);ck('no-AOP3-hosted-opening-fontpack-request-without-explicit-action',not z['openingFontPackRequests']);ck('no-page-errors',not errors);z['pass']=True
      if key=='A0':
       z['reference']={'rawOrdinarySixExact':z['exports']==ref_case['exports'],'domExact':z['frames']['f0']['domSHA']==ref_case['frames']['f0']['domSHA'],'platformFontsExact':z['frames']['f0']['fontSHA']==ref_case['frames']['f0']['fontSHA'],'pixels':px(ref/'f0.png',sub/'f0.png')};ck('fresh-current-A0-repeats-proven-reference-before-B',z['reference']['rawOrdinarySixExact']and z['reference']['domExact']and z['reference']['platformFontsExact']and z['reference']['pixels']['same'])
     finally:
      z['errors']=errors;write(sub/'case.json',z);ctx.close()
   finally:br.close()
  base=report['cases']['A0']
  for k in ('B','A1'):
   other=report['cases'][k];cross={'rawOrdinarySixExact':base['exports']==other['exports'],'domExact':base['frames']['f0']['domSHA']==other['frames']['f0']['domSHA'],'platformFontsExact':base['frames']['f0']['fontSHA']==other['frames']['f0']['fontSHA'],'pixels':px(a.out/'A0'/'f0.png',a.out/k/'f0.png')};report['cross'][k]=cross;write(a.out/'report.json',report)
   assert cross['rawOrdinarySixExact']and cross['domExact']and cross['platformFontsExact']and cross['pixels']['same'],('controlled-full-viewport-triad-not-exact',k,cross)
  report['controlledComparisonPass']=all(v['pass']for v in report['cases'].values());report['result']='A0_B_A1_FULL_VIEWPORT_EXACT_CONTROLLED_CONTEXT_ONLY'
 except BaseException as e:report['fatal']=repr(e);report['result']='CONTROLLED_COMPARISON_HOLD_OR_UNSUITABLE';raise
 finally:
  for srv in servers.values():srv.shutdown();srv.server_close()
  report['inventoryAfter']={'A0':inventory(stage),'B':inventory(b_stage)};report['sourceDataDistUnchanged']=report['inventoryAfter']=={'A0':before,'B':b_before}
  if not report['sourceDataDistUnchanged']:report['controlledComparisonPass']=False;report['result']='UNSUITABLE_SOURCE_CHANGED'
  write(a.out/'report.json',report);print(json.dumps({'controlledComparisonPass':report['controlledComparisonPass'],'result':report['result'],'cross':report['cross'],'fatal':report.get('fatal')}))
if __name__=='__main__':main()
