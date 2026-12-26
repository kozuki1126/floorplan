"""Current adopted NKB compact CSS A/B, non-target KZ and mismatch controls. Public 2D only."""
import argparse,hashlib,json,re,functools,http.server,socketserver,threading,traceback,struct
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
P=argparse.ArgumentParser();P.add_argument('--stage',type=Path,required=True);P.add_argument('--dist',type=Path,required=True);P.add_argument('--expected-build-sha',required=True);P.add_argument('--phase',choices=['A0','B'],required=True);P.add_argument('--width',type=int,choices=[320,390,768,1440],required=True);P.add_argument('--case',choices=['nkb','kz','generic'],required=True);P.add_argument('--baseline',type=Path);P.add_argument('--baseline-receipt-sha');P.add_argument('--original-a0',type=Path,required=True);P.add_argument('--original-a0-receipt-sha',required=True);P.add_argument('--out',type=Path,required=True);P.add_argument('--chrome',required=True);a=P.parse_args()
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
D=a.stage.resolve();dist=a.dist.resolve();O=a.out.resolve();B=a.phase=='B';baseBuild='6ba2ec32e8c37ca572ac6895ddbfdade42934c351d8af8fa261f2f19e7ded759'
baseSource='bedf09f67c4d6705c8cc395bcd646861afb7872e32849fe7ce3d60dc46c5a416';candidateSource='840fc5607f034f77227acfc001eece06052120436036a15b70c8e3b00696e974'
assert not B and a.case=='kz' and a.width==1440 and a.baseline is None and a.baseline_receipt_sha is None
assert dist.parent==D and sha(dist/'index.html')==a.expected_build_sha and (a.expected_build_sha!=baseBuild if B else a.expected_build_sha==baseBuild)
files={f.relative_to(D).as_posix():sha(f)for f in (D/'src').rglob('*')if f.is_file()};inventory=hashlib.sha256(json.dumps(files,sort_keys=True,separators=(',',':')).encode()).hexdigest()
assert len(files)==(981 if B else 975) and inventory==(candidateSource if B else baseSource)
assert files['src/components/InspectorReferenceCompact.css']==('1d49fa887adf5b8f6b109a3fa1823cd706b2cf1e68bcfd2ceff20aa5abd5ba88'if B else '54c917af2b58aa65b6917d53bf9dd7323a07d34da562bb9720a26004f24de30f')
assert {f.relative_to(D).as_posix():sha(f)for f in dist.rglob('*')if f.is_file()}=={'dist/index.html':a.expected_build_sha,'dist/tenant-pdf-fonts/v1.floorplan-pdf-fontpack.json':'8d2aafb3c19fec0eb707d0445e3a8f6ce0e458ffa94757b3af170e8b22ee1396'}
assert sha(Path(a.chrome))=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
sample,keys,pres,sourceSha=('bakery-nkb120-display-trial',['nkb120-reference-1','nkb120-reference-2'],'compact-nkb120','a563d11608beab1014868fd20e0e4426bb3851146f29c9ce3f4569289d44ec2b') if a.case=='nkb' else ('bakery-nkb120-display-trial',['frbc'],None,'a563d11608beab1014868fd20e0e4426bb3851146f29c9ce3f4569289d44ec2b') if a.case=='generic' else ('convenience-board-gondola-trial',['board-double','board-single'],'compact-kz-board','ed330ea305667fdc95e9059fc49e746bb877ea0fc5bf53e9d68cd915bca951f8')
src=D/'assets/samples'/(sample+'.json');assert sha(src)==sourceSha;manifest=json.loads(src.read_text());expected={x['key']:x['presetId']for x in manifest['fixtures']if x['key']in keys};assert set(expected)==set(keys)
r={'protocol':'nkb-density-generic-44-diagnostic-v2','phase':a.phase,'build':a.expected_build_sha,'sourceInventory':inventory,'browserSHA256':sha(Path(a.chrome)),'width':a.width,'case':a.case,'sample':sample,'sampleSHA':sourceSha,'clock':'2026-12-26T03:40:00.000Z','checks':{},'metrics':{},'exports':{},'captures':{},'errors':[],'legacyDeficits':{},'diagnosticComplete':False,'strict44':True,'pass':False}
old=None
if B:
 assert sha(a.baseline/'receipt.json')==a.baseline_receipt_sha
 old=json.loads((a.baseline/'receipt.json').read_text());assert old['diagnosticComplete'] and (old['pass'] or (old['strict44'] is False and old['legacyDeficits'] and a.width>1024 and a.case in ('nkb','generic'))) and old['phase']=='A0' and old['build']==baseBuild and old['sourceInventory']==baseSource and all(r[k]==old[k]for k in ('protocol','browserSHA256','width','case','sample','sampleSHA','clock'))
assert sha(a.original_a0/'receipt.json')==a.original_a0_receipt_sha
original=json.loads((a.original_a0/'receipt.json').read_text())
assert original['pass'] and original['phase']=='A0' and original['build']==baseBuild and original['sourceInventory']==baseSource and all(original[k]==r[k]for k in ('protocol','browserSHA256','width','case','sample','sampleSHA','clock'))
r['diagnosticA1']={'originalReceiptSha':a.original_a0_receipt_sha,'scope':'Same-source A1 legacy capture first; independent explicit-fit self-control only after original workflow. No mask or threshold.'}
O.mkdir(parents=True,exist_ok=False)
def ck(k,v):r['checks'][k]=bool(v);assert v,k
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(dist)));threading.Thread(target=srv.serve_forever,daemon=True).start();origin=f'http://127.0.0.1:{srv.server_address[1]}'
w=a.width;h={320:720,390:844,768:1024,1440:900}[w]
def canonical(p):d=json.loads(p.read_text());d.pop('updatedAt',None);return d
with sync_playwright()as pw:
 browser=pw.chromium.launch(executable_path=a.chrome,headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage'])
 r['browserVersion']=browser.version;assert browser.version=='158.0.8127.0'
 ctx=browser.new_context(viewport={'width':w,'height':h},device_scale_factor=1,has_touch=w<=1024,reduced_motion='reduce',accept_downloads=True)
 page=ctx.new_page();page.clock.set_fixed_time(r['clock']);page.set_default_timeout(20000);page.on('pageerror',lambda e:r['errors'].append(str(e)))
 svg=page.locator('.editor2d-svg');panel=page.locator('.selected-properties');body=page.locator('#right-tabpanel')
 def btn(s,scope=None):return (scope or page).get_by_role('button',name=s,exact=True)
 def close_right():
  drawer=page.locator('.right-panel[role="dialog"]')
  if drawer.count()and drawer.is_visible():btn('編集パネルを閉じる',drawer).click();drawer.wait_for(state='hidden');page.locator('.panel-scrim').wait_for(state='hidden')
 def tab(s):
  q=page.get_by_role('dialog',name='プロジェクト条件とゾーン',exact=True)
  if q.count()and q.is_visible():btn('条件パネルを閉じる',q).click()
  q=btn('編集パネルを開く')
  if q.count()and q.is_visible():q.click()
  page.get_by_role('tab',name=s,exact=True).click()
 def save(label,name):
  tab('出力')
  with page.expect_download(timeout=60000)as e:page.locator('[data-role="standard-plan-exports"]').get_by_role('button',name=re.compile('^'+re.escape(label))).click()
  f=O/name;e.value.save_as(str(f));r['exports'][name]=sha(f);return f
 def normal(prefix):return {ext:save(label,prefix+'.'+ext)for label,ext in [('JSON プロジェクト保存','json'),('SVG図面','svg'),('DXF','dxf'),('什器表CSV','csv'),('仕様根拠CSV','spec.csv'),('面積表CSV','zones.csv')]}
 def cap(tag,loc=None,diagnostic=False):
  anchor=None
  if loc is not None:
   expect(loc).to_be_visible();loc.scroll_into_view_if_needed();anchor=loc.bounding_box()
   ck('capture-anchor-'+tag,anchor and anchor['y']<h and anchor['y']+anchor['height']>0 and anchor['x']<w and anchor['x']+anchor['width']>0)
  state=lambda:page.evaluate("""()=>{const box=e=>{if(!e)return null;const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,s:e.scrollTop,l:e.scrollLeft}};const f=document.activeElement;return {viewport:[innerWidth,innerHeight],root:box(document.documentElement),right:box(document.querySelector('.right-panel')),body:box(document.querySelector('#right-tabpanel')),active:[f?.tagName??null,f?.id??null,f?.getAttribute('aria-label')??null]}}""")
  pre=state();f=O/(tag+'.png');page.screenshot(path=str(f),full_page=False,caret='initial');post=state();png=f.read_bytes();size=list(struct.unpack('>II',png[16:24]))if png[:8]==b'\x89PNG\r\n\x1a\n'else None
  r['captures'][tag]={'before':pre,'after':post,'size':size,'anchor':anchor,'sha':sha(f)}
  if not diagnostic:ck('capture-state-'+tag,pre==post and size==[w,h])
 def edit():tab('編集');expect(panel).to_be_visible()
 def select(key):
  close_right();target=svg.locator('#floorplan-editor-fixture-'+ids[key]);target.focus();target.press('Enter');expect(target).to_have_attribute('aria-pressed','true');edit()
  ck('only-selected-'+key,svg.locator('[data-editor-entity=fixture][aria-pressed=true]').count()==1)
 def model():return panel.locator('section.model-reference-card[aria-label="実寸モデル参照情報"]')
 def field(label):
  return panel.locator('fieldset[aria-label="基本配置"] label.field').filter(has=page.get_by_text(label,exact=True)).locator('input')
 def metrics(tag,expectedProfile):
  c=model();expect(c).to_have_count(1);expect(c.locator('.model-reference-summary')).to_be_visible()
  if expectedProfile:expect(c).to_have_attribute('data-presentation',expectedProfile)
  else:ck(tag+'-no-compact',c.get_attribute('data-presentation') is None)
  m=c.evaluate("""e=>{const parent=e.closest('.selected-properties'),origin=parent.getBoundingClientRect();const box=q=>{const b=q.getBoundingClientRect();return {x:b.x-origin.x,y:b.y-origin.y,w:b.width,h:b.height,right:b.right-origin.x}};const lines=q=>{const t=document.createRange();t.selectNodeContents(q);return [...t.getClientRects()].filter(b=>b.width&&b.height).map(b=>({x:b.x-origin.x,y:b.y-origin.y,right:b.right-origin.x,h:b.height}))};const font=q=>{let s=getComputedStyle(q);return [s.fontSize,s.fontWeight,s.lineHeight,s.color]};const b=e.getBoundingClientRect();return {card:box(e),basic:box(parent.querySelector('fieldset[aria-label="基本配置"]')),envelope:box(parent.querySelector('[data-role="fixture-envelope-readout"]')),summary:e.querySelector('.model-reference-summary').innerText,scope:e.querySelector('.model-reference-scope').innerText,allText:e.innerText,axFacts:[...e.querySelectorAll('.reference-compact-facts > span')].map(x=>({text:x.textContent,font:font(x),lines:lines(x),visible:x.checkVisibility()})),warnings:[...e.querySelectorAll('.model-reference-warning,.reference-compact-caution')].map(x=>({text:x.innerText,font:font(x),visible:x.checkVisibility()})),controls:[...e.querySelectorAll('summary')].filter(x=>x.checkVisibility()).map(x=>({text:x.innerText,box:box(x),expanded:x.parentElement.open})),overflow:e.scrollWidth>e.clientWidth+1,bodyOverflow:document.querySelector('#right-tabpanel').scrollWidth>document.querySelector('#right-tabpanel').clientWidth+1}}""")
  m['ax']=c.aria_snapshot();r['metrics'][tag]=m
  ck(tag+'-no-horizontal-overflow',not m['overflow']and not m['bodyOverflow'])
  strict=bool(m['controls']) and all(x['box']['w']>=44 and x['box']['h']>=44 for x in m['controls'])
  targetedGeneric=expectedProfile is None and w>1024
  if not B and targetedGeneric:
   # Preexisting 34px desktop target is recorded as a failed strict contract,
   # not accepted as a PASS. Finish source observations for the new fix.
   deficits=[x for x in m['controls']if x['box']['h']<44 or x['box']['w']<44]
   r['legacyDeficits'][tag]=deficits;r['strict44']=r['strict44']and strict
   ck(tag+'-legacy-34px-defect-observed',not strict and bool(deficits) and all(x['box']['w']>=44 and abs(x['box']['h']-34)<.001 for x in deficits))
  else:ck(tag+'-all-controls-44',strict)
  ck(tag+'-warning-and-full-facts-visible',all(x['visible']for x in m['warnings'])and all(f['visible']and all(l['x']>=m['card']['x']-1 and l['right']<=m['card']['right']+1 for l in f['lines'])for f in m['axFacts']))
  if expectedProfile=='compact-nkb120':ck(tag+'-exact-three-facts', [f['text']for f in m['axFacts']]==['棚位置・枠・車輪・色は推定','メーカー棚30kg/段・資料値のみ','メーカー価格未確認']and '未認証'in m['summary']and '登録・図面照合のみ'in m['scope'])
  if B:
   p=old['metrics'][tag]
   if expectedProfile=='compact-nkb120':
    ck(tag+'-text-and-AX-exact',all(m[k]==p[k]for k in ('summary','scope','allText','ax','warnings')) and [{k:f[k]for k in ('text','font','visible')}for f in m['axFacts']]==[{k:f[k]for k in ('text','font','visible')}for f in p['axFacts']])
    dh=p['card']['h']-m['card']['h'];db=p['basic']['y']-m['basic']['y'];ck(tag+'-density-and-basic-advance',dh>=(14 if w>=768 else 0)and abs(db-dh)<=1)
   elif targetedGeneric:
    ck(tag+'-legacy-deficit-recorded',bool(old['legacyDeficits'].get(tag)))
    ck(tag+'-generic-exact-text-warning-AX',all(m[k]==p[k]for k in ('summary','scope','allText','ax','warnings','axFacts','overflow','bodyOverflow')))
    ck(tag+'-generic-controls-same-order-state',len(m['controls'])==len(p['controls'])and all(x['text']==y['text']and x['expanded']==y['expanded']and x['box']['x']==y['box']['x']and x['box']['w']==y['box']['w'] and x['box']['h']==max(44,y['box']['h'])for x,y in zip(m['controls'],p['controls'])))
    added=sum(x['box']['h']-y['box']['h'] for x,y in zip(m['controls'],p['controls']))
    ck(tag+'-only-target-height-delta',added>0 and all(m['card'][k]==p['card'][k]for k in ('x','y','w','right'))and abs(m['card']['h']-p['card']['h']-added)<=.01 and all(all(m[k][j]==p[k][j]for j in ('x','w','h','right'))and abs(m[k]['y']-p[k]['y']-added)<=.01 for k in ('basic','envelope')))
   else:ck(tag+'-non-target-local-layout-content-AX-exact',m==p)
  cap(tag,c)
  if B and expectedProfile!='compact-nkb120' and not targetedGeneric:ck(tag+'-non-target-viewport-pixel-exact',sha(O/(tag+'.png'))==sha(a.baseline/(tag+'.png')))
 def history(key):
  close_right();svg.focus();page.keyboard.press(key)
 try:
  page.goto(origin+'/');tab('出力');menu=page.get_by_role('combobox',name='業態別設計サンプル');menu.select_option(sample);btn('選択中の業態サンプルを読み込む').click();btn('読み込んで置き換える').click();close_right();page.locator('button[data-group-value="plan"]').click();btn('図面全体を表示').click()
  before=normal('before');doc=canonical(before['json']);ck('source-exact-sample',doc['project']['id']=='business-sample-'+sample and len(doc['fixtures'])==len(manifest['fixtures']))
  ids={k:'fixture-'+sample+'-'+k for k in keys};fixtures={f['id']:f for f in doc['fixtures']};ck('exact-selected-preset-identities',all(fixtures[ids[k]]['assetPresetId']==expected[k]for k in keys))
  for k in keys:
   select(k);metrics(k+'-closed',pres)
   c=model();summary=c.locator('details.model-reference-details > summary').filter(has_text='登録・編集寸法の詳細');expect(summary).to_have_count(1);summary.focus();summary.press('Enter');expect(summary.locator('..')).to_have_attribute('open','');detail=c.locator('.model-reference-detail-body');expect(detail).to_be_visible();r['metrics'][k+'-details']={'text':detail.inner_text(),'ax':detail.aria_snapshot()}
   if B:ck(k+'-expanded-reference-content-exact',r['metrics'][k+'-details']==old['metrics'][k+'-details'])
   summary.press('Space');expect(summary.locator('..')).not_to_have_attribute('open','');ck(k+'-close-focus-exact',summary.evaluate('e=>document.activeElement===e'))
  if a.case=='nkb':
   select(keys[0]);baseFixture=fixtures[ids[keys[0]]]
   # Native authored input, then exact mismatch and Undo, no synthetic state.
   panel.get_by_role('radio',name='mm（ミリメートル）',exact=True).click();f=field('幅');expect(f).to_have_count(1);f.fill('1200.1');f.press('Enter');expect(model()).not_to_have_attribute('data-presentation','compact-nkb120')
   changed=canonical(save('JSON プロジェクト保存','changed.json'));cf=next(x for x in changed['fixtures']if x['id']==baseFixture['id']);ck('width-edit-0.1mm-exact',abs(cf['width']-1.2001)<1e-9 and all(v==cf[k]for k,v in baseFixture.items()if k!='width'))
   edit();metrics('mismatch-fallback',None);history('Control+z');restored=canonical(save('JSON プロジェクト保存','width-undo.json'));ck('width-undo-exact',restored==doc);edit();expect(model()).to_have_attribute('data-presentation','compact-nkb120')
   spec=panel.locator('details.business-specification-card');s=spec.locator(':scope > summary');s.focus();s.press('Enter');expect(spec).to_have_attribute('open','');adjust=spec.get_by_label('調整の由来',exact=True);adjust.select_option('custom-dimension');draft=spec.get_by_label('調整理由',exact=True);draft.fill('QA 0.1mm 確認');ck('actual-draft-focus-value',draft.evaluate('e=>e===document.activeElement') and draft.input_value()=='QA 0.1mm 確認');draft.press('Tab')
   written=canonical(save('JSON プロジェクト保存','adjusted.json'));wf=next(x for x in written['fixtures']if x['id']==baseFixture['id']);ck('adjustment-draft-committed-exact',wf.get('adjustment',{}).get('kind')=='custom-dimension' and wf['adjustment']['reason']=='QA 0.1mm 確認')
   history('Control+z');history('Control+z');ck('adjustment-undo-exact',canonical(save('JSON プロジェクト保存','adjustment-undo.json'))==doc)
   edit();btn('什器をロック',panel).click();expect(panel.locator('#selected-element-lock-hint')).to_be_visible();ck('locked-basic-width-disabled',field('幅').is_disabled());btn('什器のロックを解除',panel).click();ck('unlock-restores-model',canonical(save('JSON プロジェクト保存','unlocked.json'))==doc)
  after=normal('after');ck('ordinary-raw-six-exact',all(before[k].read_bytes()==after[k].read_bytes()for k in before))
  if B:
   for name,digest in old['exports'].items():ck('cross-raw-export-'+name,r['exports'].get(name)==digest and sha(a.baseline/name)==digest)
  ck('no-WebGL-no-page-error',page.locator('canvas[aria-label="店舗3Dプレビュー"]').count()==0 and not r['errors'])
  # Existing A0 workflow has finished. Do not alter its first-capture timing.
  for name,digest in original['exports'].items():ck('same-source-A0-A1-raw-'+name,r['exports'].get(name)==digest and sha(a.original_a0/name)==digest)
  r['diagnosticA1']['originalCaptures']={}
  for k in keys:
   name=k+'-closed.png';older=sha(a.original_a0/name);new=sha(O/name);r['diagnosticA1']['originalCaptures'][k]={'A0':older,'A1':new,'wholeViewportExact':older==new}
   ck(k+'-A0-A1-local-model-exact',r['metrics'][k+'-closed']==original['metrics'][k+'-closed'])
  # Separate new protocol: explicit user Fit; same selection and inspector focus,
  # then font readiness and finite 0/2/4 RAF observations. No screenshot masks.
  select(keys[0]);fit=btn('図面全体を表示');expect(fit).to_be_enabled();fit.click();edit()
  target=svg.locator('#floorplan-editor-fixture-'+ids[keys[0]]);expect(target).to_have_attribute('aria-pressed','true')
  model().scroll_into_view_if_needed()
  page.evaluate('async()=>{await document.fonts.ready;return document.fonts.status}')
  def observation():
   d=page.evaluate("""()=>{const e=document.querySelector('.editor2d-svg');const b=e.getBoundingClientRect(),m=e.getScreenCTM();const f=document.activeElement;const rect=q=>{const b=q.getBoundingClientRect();return [b.x,b.y,b.width,b.height]};return {svg:{width:e.getAttribute('width'),height:e.getAttribute('height'),viewBox:e.getAttribute('viewBox'),rect:[b.x,b.y,b.width,b.height],ctm:m?[m.a,m.b,m.c,m.d,m.e,m.f]:null,transforms:[...e.querySelectorAll('g[transform]')].map(g=>g.getAttribute('transform')),style:[getComputedStyle(e).display,getComputedStyle(e).transform,getComputedStyle(e).shapeRendering]},selection:[...e.querySelectorAll('[data-editor-entity=fixture][aria-pressed=true]')].map(q=>[q.id,rect(q)]),font:document.fonts.status,fontFaces:[...document.fonts].map(x=>[x.family,x.status,x.style,x.weight]),focus:[f?.tagName??null,f?.id??null,f?.getAttribute('aria-label')??null],viewport:[innerWidth,innerHeight,devicePixelRatio],panel:rect(document.querySelector('.right-panel')),bodyScroll:document.querySelector('#right-tabpanel').scrollTop,animations:document.getAnimations().map(a=>({playState:a.playState,currentTime:a.currentTime,target:a.effect?.target?.tagName??null})),svgMarkup:e.outerHTML}}""")
   markup=d.pop('svgMarkup');d['svgMarkupSha']=hashlib.sha256(markup.encode()).hexdigest();return d
  obs=[]
  for count in (0,2,4):
   if count:page.evaluate("()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))")
   beforeObs=observation();cap('fit-settle-'+str(count));afterObs=observation()
   obs.append({'raf':count,'before':beforeObs,'after':afterObs,'imageSha':sha(O/('fit-settle-'+str(count)+'.png'))})
  r['diagnosticA1']['explicitFitObservations']=obs
  r['diagnosticA1']['selfExact']={'captureStateAll':all(x['before']==x['after'] for x in obs),'terminalDOMAll':all(x['after']==obs[0]['after']for x in obs),'wholeViewportAll':all(x['imageSha']==obs[0]['imageSha']for x in obs),'fontLoadedAll':all(x['after']['font']=='loaded'for x in obs)}
  print('A1_DIAGNOSTIC',json.dumps({'originalCaptures':r['diagnosticA1']['originalCaptures'],'selfExact':r['diagnosticA1']['selfExact']}))
 except Exception as e:r['errors'].append(str(e));r['traceback']=traceback.format_exc()
 finally:
  try:
   if r['errors']:cap('HOLD-observed',diagnostic=True)
  except Exception:pass
  ctx.close();browser.close();srv.shutdown();srv.server_close()
r['diagnosticComplete']=not r['errors'] and bool(r['checks'])and all(r['checks'].values())and all(sha(D/f)==v for f,v in files.items());r['pass']=r['diagnosticComplete'] and r['strict44'];(O/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n');print('PASS'if r['pass']else'LEGACY_DEFICIT_OBSERVED'if r['diagnosticComplete']and not B else'HOLD',len(r['checks']),r['errors']);raise SystemExit(0 if r['diagnosticComplete'] and (r['pass']or not B) else 1)
