"""A0-only independent closed-header reproducibility calibration.
One frozen TRE baseline, five fresh contexts, unchanged public sequence.
No B, no pixel mask/tolerance, old candidate HOLD remains.
"""
import argparse,functools,hashlib,http.server,json,re,socketserver,sys,threading
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright,expect
from PIL import Image,ImageChops
import psutil,os
W=Path(__file__).resolve().parent.parent
BASE=('tenant-exhaust-prospective-if-tre-adopted','2b1022adb2990a9bd338fec7e1f4bc43a29667671a6f44860aa87338011321d8','ea54122493f8dcb6441cd8ba29ab2bb23f3e356e6a4813ed1cbda139515e5fff','7b9675c0a2b8450d499ec8952c30902ecba1c4a8e8b8b39e79bad0289c146a7a')
INPUT=W/'catalog-thumbnail-v2-1090-actual-1440-2115/B/before.json';INPUT_SHA='f7ada5f6946f7f48a1de9b8ad976278268f65e3b6a1519db4494b8012dea0cfb'
THUMBS=[
('hoshizaki-hr120bt-handle683','HR-120BT','catalog-thumbnails/v1/hoshizaki-hr120bt-handle683-53735430e5395689-2eff2cfd87e240d2.webp','2eff2cfd87e240d2d98c3a88b8171828636abd7990a58895658d9b8b855f9502',6706),
('storeexpress-61-830-18-1-white-smalltop-open-h1100','61-830-18-1','catalog-thumbnails/v1/storeexpress-61-830-18-1-white-smalltop-open-h1100-aa53d4ee19006db6-dc153f1457c8bda4.webp','dc153f1457c8bda4ad8355d7a0252b2c3463447cd0d3f2f4f26eff027bccd26d',9142),
('tanico-tre-wt150nb','TRE-WT-150NB','catalog-thumbnails/v1/tanico-tre-wt150nb-3e21cdca239a0639-891cfac040b2338c.webp','891cfac040b2338c476ac6c6f2ec218649d890e227a987c9bb13ea6030543a67',6054)]
HINT='卓上機器だけに適用します。指定台の空き位置を探し、収まらない場合は追加しません。'
CAUTION='内蔵候補は登録情報の照合のみ。外観・表示・施工は未確認。'
SUPPORT='fixture-bakery-equipment-line-prep2';STOVE='maruzen-m822e'
CLOCK='2026-12-26T04:35:00.000Z'
ORIGINAL_HOLD=W/'catalog-search-tre-adopted-1440-actual-2354'
ORIGINAL_HOLD_PINS={'receipt.json':'160e04a037e450ba2f38a304aa4db3ce74180df1fbff7ba403ed0e1cc4f194e5','A0/closed-final.png':'8429439ced84867d198a47506c2cdf62caf9f543bc1e2b943fe3d87979033','B/closed-final.png':'c77341a480ff4e6c76a1c38fe24926ad6e4a1d5f85a4d5af3e747077cff18ef8'}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def bodysha(b):return hashlib.sha256(b).hexdigest()
def exact(r,k,v):r['checks'][k]=bool(v);assert v,k
def write(p,data):
 with p.open('x')as f:json.dump(data,f,ensure_ascii=False,indent=2)
def test_added(before,after):
 old={x['id']:x for x in before['fixtures']};new={x['id']:x for x in after['fixtures']};added=set(new)-set(old)
 assert len(added)==1 and all(new.get(k)==v for k,v in old.items()),'one tabletop addition, all old fixtures exact'
 f=new[next(iter(added))]
 assert f['assetPresetId']==STOVE and f['placementMode']=='surface' and f['supportFixtureId']==SUPPORT and [f[k]for k in ('width','depth','height')]==[.6,.32,.164],'registered exact tabletop source identity'
 s=old[SUPPORT];assert s['rotation']==0 and f['rotation']==0 and f['x']>=s['x']-1e-7 and f['y']>=s['y']-1e-7 and f['x']+f['width']<=s['x']+s['width']+1e-7 and f['y']+f['depth']<=s['y']+s['depth']+1e-7,'strict geometric containment, not physical support certification'
 assert all(after[k]==v for k,v in before.items()if k not in ('fixtures','fixtureTypes','assets','updatedAt')),'old nonfixture collections exact'
 ot={x['id']:x for x in before['fixtureTypes']};nt={x['id']:x for x in after['fixtureTypes']}
 assert f['fixtureTypeId']in nt and all(nt.get(k)==v for k,v in ot.items()) and set(nt)-set(ot)=={f['fixtureTypeId']},'new type and old types exact'
 oa={x['id']:x for x in before['assets']};na={x['id']:x for x in after['assets']};assert all(na.get(k)==v for k,v in oa.items()),'old asset identities exact'
 # Only random entity/type IDs omitted in generated new fixture semantic comparison.
 return {k:v for k,v in f.items()if k not in ('id','fixtureTypeId')}
def geom(pg):
 return pg.evaluate("""()=>{const s=document.querySelector('svg.editor2d-svg'),g=s.querySelector(':scope > g[transform]'),m=z=>[z.a,z.b,z.c,z.d,z.e,z.f],b=e=>{const r=e.getBoundingClientRect();return[r.x,r.y,r.width,r.height,r.right,r.bottom]};return{screen:m(g.getScreenCTM()),ctm:m(g.getCTM()),raw:g.getAttribute('transform'),svg:b(s),ext:[...s.querySelectorAll('[data-fit-extent=true]')].map(e=>[e.tagName,b(e)]),selection:[...s.querySelectorAll('[data-editor-entity][aria-pressed=true]')].map(e=>e.id),entities:[...s.querySelectorAll('[data-editor-entity]')].map(e=>[e.id,e.getAttribute('aria-label'),e.getAttribute('aria-pressed'),b(e)])}}""")
def measure(cat):
 return cat.evaluate("""e=>{const b=x=>{if(!x)return null;const r=x.getBoundingClientRect();return[r.x,r.y,r.width,r.height,r.right,r.bottom]},c=e.querySelector('.catalog-content'),s=e.querySelector(':scope > summary'),f=e.querySelector('.asset-filter'),q=e.querySelector('input[data-catalog-search]'),l=e.querySelector('select[aria-label="卓上設置先"]'),h=l.closest('label').nextElementSibling,w=e.querySelector('#asset-catalog-scope'),r=e.querySelector('#asset-preset-results'),first=r.querySelector('[data-asset-preset]'),controls=[s,q,l,e.querySelector('select[aria-label="3Dモデル種別"]'),...e.querySelectorAll('.asset-tab'),...e.querySelectorAll('.asset-preset')];return{summary:b(s),search:b(q),support:b(l),hint:b(h),filter:b(f),caution:b(w),result:b(r),first:b(first),content:b(c),order:[...c.children].map(x=>x.className),hintText:h.innerText,cautionText:w.innerText,supportOptions:[...l.options].map(x=>[x.value,x.text,x.disabled]),supportValue:l.value,rows:[...r.querySelectorAll('[data-asset-preset]')].map(x=>({id:x.dataset.assetPreset,available:x.dataset.assetAvailability,text:x.innerText,title:x.title,aria:x.getAttribute('aria-label'),disabled:x.disabled,tab:x.tabIndex})),controlSizes:controls.map(x=>({name:x.getAttribute('aria-label')??x.innerText??x.tagName,box:b(x)})),count:e.querySelector('#asset-result-count').innerText,scroll:[e.closest('.right-panel').scrollTop,e.closest('.right-panel').scrollHeight]}}""")
def controls(m):
 return {k:m[k] for k in ('hintText','cautionText','supportOptions','supportValue','rows','count')}
def ax(cdp,selector):
 doc=cdp.send('DOM.getDocument')['root']['nodeId'];node=cdp.send('DOM.querySelector',{'nodeId':doc,'selector':selector})['nodeId'];assert node
 raw=cdp.send('Accessibility.getPartialAXTree',{'nodeId':node,'fetchRelatives':False})['nodes'][0]
 # Semantic names/roles/description only; exact raw CDP data retained separately.
 return {'name':raw.get('name',{}).get('value'),'role':raw.get('role',{}).get('value'),'description':raw.get('description',{}).get('value')},raw
def header_snapshot(pg):
 return pg.evaluate("""()=>{
  const header=document.querySelector('.app-header');
  if(!header)throw Error('header missing');
  const box=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}};
  const attrs=e=>[...e.attributes].filter(a=>a.name.startsWith('aria-')||['title','role','disabled','tabindex','data-group-value','data-role'].includes(a.name)).map(a=>[a.name,a.value]).sort((a,b)=>a[0].localeCompare(b[0]));
  const props=['display','visibility','opacity','borderRadius','borderTopLeftRadius','borderTopRightRadius','borderBottomLeftRadius','borderBottomRightRadius','borderTopWidth','borderRightWidth','borderBottomWidth','borderLeftWidth','borderTopColor','borderRightColor','borderBottomColor','borderLeftColor','backgroundColor','backgroundImage','boxShadow','outlineStyle','outlineWidth','outlineColor','outlineOffset','transform','transitionProperty','transitionDuration','transitionDelay','animationName','animationDuration','fontFamily','fontSize','fontWeight','lineHeight','color','pointerEvents'];
  const style=e=>{const c=getComputedStyle(e);return Object.fromEntries(props.map(k=>[k,c[k]]))};
  const desc=e=>e instanceof Element?{tag:e.tagName,id:e.id||null,class:e.getAttribute('class'),attrs:attrs(e),text:e.innerText??null}:e?{kind:e.constructor?.name??'non-element'}:null;
  const scalar=v=>typeof v==='number'&&!Number.isFinite(v)?String(v):v===null||['string','number','boolean'].includes(typeof v)?v:v===undefined?null:String(v);
  const animations=header.getAnimations({subtree:true}).map(a=>({playState:a.playState,currentTime:scalar(a.currentTime),playbackRate:scalar(a.playbackRate),pending:a.pending,effectTarget:desc(a.effect?.target),timing:a.effect?Object.fromEntries(Object.entries(a.effect.getComputedTiming()).map(([k,v])=>[k,scalar(v)])):null}));
  return {header:box(header),viewport:{w:innerWidth,h:innerHeight,dpr:devicePixelRatio},active:desc(document.activeElement),
   focusVisible:document.activeElement?.matches(':focus-visible')??false,hovered:[...header.querySelectorAll(':hover')].map(desc),
   headerAnimations:animations,allAnimationCount:document.getAnimations().length,
   elements:[header,...header.querySelectorAll('*')].map((e,i)=>({i,...desc(e),rect:box(e),computed:style(e),inlineStyle:e.getAttribute('style'),
     focused:e===document.activeElement,focusVisible:e.matches(':focus-visible'),hover:e.matches(':hover')}))};
 }""")
def full_pixel_diff(a,b):
 # Full decoded RGBA raster, every channel, zero tolerance. Keep raw PNG
 # SHA separately; do not conflate PNG metadata with pixel equality.
 with Image.open(a)as x,Image.open(b)as y:
  x=x.convert('RGBA');y=y.convert('RGBA');assert x.size==y.size
  delta=ImageChops.difference(x,y);channels=delta.split()
  m=channels[0]
  for ch in channels[1:]:m=ImageChops.lighter(m,ch)
  hist=m.histogram();return {'size':list(x.size),'changedPixels':sum(hist[1:]),'maxChannelAbs':max(v[1]for v in delta.getextrema()),'changedBounds':m.getbbox(),'pngByteExact':sha(a)==sha(b)}

def main():
 p=argparse.ArgumentParser();p.add_argument('--width',required=True,type=int,choices=[1440,390,320]);p.add_argument('--out',required=True,type=Path);a=p.parse_args();assert a.out.parent.resolve()==W and not a.out.exists() and not a.out.is_symlink();a.out.mkdir()
 assert sha(INPUT)==INPUT_SHA
 assert psutil.virtual_memory().available>=5*1024**3
 for name,h in ORIGINAL_HOLD_PINS.items():assert sha(ORIGINAL_HOLD/name)==h
 assert json.loads((ORIGINAL_HOLD/'receipt.json').read_text())['fatal']=='B-closed-final-pixel-exact'
 paths={x[2]:x for x in THUMBS};servers={}
 for label,rec in [('A0',BASE)]:
  name,build,source,test=rec;stage=W/name
  assert stage.resolve()==stage and sha(stage/'dist/index.html')==build and sha(stage/'src/components/Inspector.tsx')==source and sha(stage/'src/components/Inspector.test.tsx')==test
  assert all(sha(stage/'dist'/x[2])==x[3] and (stage/'dist'/x[2]).stat().st_size==x[4]for x in THUMBS)
  class Quiet(http.server.SimpleHTTPRequestHandler):
   def log_message(self,*_):pass
  srv=socketserver.ThreadingTCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(stage/'dist')));threading.Thread(target=srv.serve_forever,daemon=True).start();servers[label]=srv
 report={'scope':'A0-only exact TRE baseline closed-header reproducibility calibration, five independent fresh contexts; no B or reclassification of original candidate HOLD','runner':sha(Path(__file__)),'parentRunnerSha':sha(Path(__file__).with_name('original-pinned.py')),'width':a.width,'input':INPUT_SHA,'preregisteredSnapshotsMs':[2500,4000,5000],'arms':{},'cross':{},'temporalDiagnostics':{},'originalHoldPins':ORIGINAL_HOLD_PINS,'originalHoldUnreclassified':True,'browserClosed':False,'pass':False}
 try:
  with sync_playwright()as pw:
   chrome=W/'restore-browser/chromium/chromium';assert sha(chrome)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
   br=pw.chromium.launch(executable_path=str(chrome),headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage']);assert br.version=='158.0.8127.0'
   stop=threading.Event();guard=threading.Event()
   def memory_watch():
    while not stop.wait(.2):
     if psutil.virtual_memory().available<2*1024**3:
      guard.set()
      for proc in psutil.Process(os.getpid()).children(recursive=True):
       try:
        if proc.name()=='chromium'and not any(v.startswith('--type=')for v in proc.cmdline()):proc.terminate()
       except(psutil.NoSuchProcess,psutil.AccessDenied):pass
      return
   watch=threading.Thread(target=memory_watch,daemon=True);watch.start()
   try:
    for lane in ('A0-1','A0-2','A0-3','A0-4','A0-5'):
     assert not guard.is_set()
     isB=False;stage=BASE;sub=a.out/lane;sub.mkdir();r={'checks':{},'build':stage[1],'requests':[],'responses':[]};report['arms'][lane]=r;ck=lambda k,v:exact(r,k,v)
     origin='http://127.0.0.1:'+str(servers['A0'].server_address[1]);ctx=br.new_context(viewport={'width':a.width,'height':{1440:900,390:844,320:720}[a.width]},device_scale_factor=1,has_touch=a.width<1440,accept_downloads=True,reduced_motion='reduce')
     def route(q):
      u=q.request.url;path=urlsplit(u).path.lstrip('/')
      if '/catalog-thumbnails/'in u and (not u.startswith(origin+'/')or path not in paths or q.request.method!='GET'):q.abort()
      elif u.startswith(origin+'/')or u.startswith(('blob:','data:')):q.continue_()
      else:q.abort()
     ctx.route('**/*',route);pg=ctx.new_page();pg.clock.set_fixed_time(CLOCK);pg.set_default_timeout(25000);err=[];cdp=ctx.new_cdp_session(pg);responses=[]
     pg.on('request',lambda q:r['requests'].append(urlsplit(q.url).path.lstrip('/'))if '/catalog-thumbnails/'in q.url else None)
     pg.on('response',lambda q:responses.append(q)if '/catalog-thumbnails/'in q.url else None)
     pg.on('pageerror',lambda e:err.append(str(e)))
     def btn(name,scope=None):return (pg if scope is None else scope).get_by_role('button',name=name,exact=True)
     def close_drawer():
      for cls,label in (('.sidebar','条件パネルを閉じる'),('.right-panel','編集パネルを閉じる')):
       z=pg.locator(cls+'[role="dialog"]')
       if z.count()and z.is_visible():btn(label,z).click();expect(z).to_be_hidden();pg.locator('.panel-scrim').wait_for(state='hidden')
     def right(tab):
      z=pg.locator('.right-panel')
      if not z.is_visible():close_drawer();btn('編集パネルを開く').click();expect(z).to_be_visible()
      z.get_by_role('tab',name=tab,exact=True).click();return z
     def settle():
      pg.mouse.move(1,1);pg.evaluate('async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))}')
     def screen(t):
      settle();pg.screenshot(path=str(sub/(t+'.png')),caret='initial');return sha(sub/(t+'.png'))
     def save(t):
      z=right('出力').locator('[data-role="standard-plan-exports"]').get_by_role('button',name=re.compile('^JSON プロジェクト保存'))
      with pg.expect_download(timeout=60000)as ev:z.click()
      f=sub/(t+'.json');ev.value.save_as(str(f));return f
     def cat(tab='編集'):return right(tab).locator('details.asset-catalog')
     def opened(tab='編集'):
      c=cat(tab)
      if c.get_attribute('open')is None:c.locator(':scope > summary').click()
      expect(c.locator('input[data-catalog-search]')).to_be_visible();return c
     def fit():
      close_drawer();btn('図面全体を表示').click();settle();pg.wait_for_timeout(5000);return geom(pg)
     try:
      pg.goto(origin+'/',wait_until='domcontentloaded');right('出力');pg.locator('input[type=file][accept*="json"]').set_input_files(str(INPUT));btn('読み込んで置き換える').click();close_drawer();pg.locator('button[data-group-value="plan"]').click();settle();before=save('before');r['beforeFit']=fit();ck('no-closed-catalog-thumbnail-request',not r['requests'])
      c=opened();summary=c.locator(':scope > summary');q=c.locator('input[data-catalog-search]');support=c.get_by_role('combobox',name='卓上設置先',exact=True);model=c.get_by_role('combobox',name='3Dモデル種別',exact=True)
      # Fixed common anchor; scroll only via actual DOM scroll to the real summary,
      # then measure source-relative Y for the whole subtree independently.
      summary.evaluate('e=>e.scrollIntoView({block:"start",inline:"nearest"})');settle()
      m=measure(c);r['natural']=m;r['naturalPNG']=screen('natural')
      ck('warning-text-exact',m['hintText']==HINT and m['cautionText']==CAUTION)
      ck('support-hint-visible-before-results',m['hint'][3]>0 and m['support'][5]<=m['hint'][1]and m['hint'][5]<=m['result'][1])
      ck('source-caution-visible-before-results',m['caution'][3]>0 and m['caution'][5]<=m['result'][1])
      ck('intended-native-DOM-order',m['order']==(['asset-filter','field','hint','asset-preset-list']if isB else['field','hint','asset-filter','asset-preset-list']))
      ck('exact-support-source-option',any(z[0]==SUPPORT for z in m['supportOptions'])and m['supportValue']=='')
      r['ax']={};rawax={}
      for name,sel in [('search','details.asset-catalog input[data-catalog-search]'),('support','details.asset-catalog select[aria-label="卓上設置先"]'),('model','details.asset-catalog select[aria-label="3Dモデル種別"]'),('summary','details.asset-catalog > summary')]:
       r['ax'][name],rawax[name]=ax(cdp,sel)
      write(sub/'raw-ax.json',rawax)
      ck('AX-search-support-model-names',r['ax']['search']['name']=='実寸プリセットを検索'and r['ax']['support']['name']=='卓上設置先'and r['ax']['model']['name']=='3Dモデル種別')
      # Strict mobile control baseline. Desktop existing 26/34 etc recorded,
      # no claim of 44 across old controls and no source-size change here.
      if a.width<1440:ck('mobile-44-all-primary-catalog-controls',all(z['box']and min(z['box'][2:4])>=44 for z in m['controlSizes']))
      # Native actual Tab order with existing roving tabs and search input.
      summary.focus();expect(summary).to_be_focused();seq=[]
      for _ in range(5):
       pg.keyboard.press('Tab');seq.append(pg.evaluate("""()=>{const e=document.activeElement;if(e.matches('input[data-catalog-search]'))return'search';if(e.matches('select[aria-label="卓上設置先"]'))return'support';if(e.matches('select[aria-label="3Dモデル種別"]'))return'model';if(e.matches('[data-asset-category]'))return'category:'+e.dataset.assetCategory;if(e.matches('[data-asset-preset]'))return'result:'+e.dataset.assetPreset;return'other:'+e.tagName+':'+e.getAttribute('aria-label')}"""))
      roving=[q['id']for q in m['rows']if q['tab']==0];ck('one-native-roving-result',len(roving)==1)
      r['nativeTabOrder']=seq;ck('native-order-exact',seq==(['search','category:all','model','support','result:'+roving[0]]if isB else['support','search','category:all','model','result:'+roving[0]]))
      summary.click();expect(c).not_to_have_attribute('open','');summary.focus();pg.keyboard.press('/');expect(c).to_have_attribute('open','');expect(q).to_be_focused()
      ck('slash-actual-open-focus',True)
      q.fill('ZZZ-NO-CATALOG-000');expect(c.locator('.asset-empty')).to_be_visible();expect(c.locator('[data-asset-preset]')).to_have_count(0)
      q.press('Escape');expect(q).to_have_value('');expect(q).to_be_focused();ck('escape-clear-and-no-drawer-close',True)
      tab=c.locator('[data-asset-category="all"]');tab.focus();tab.press('ArrowRight');expect(tab).to_have_attribute('aria-pressed','false');expect(c.locator('[data-asset-category][aria-pressed=true]')).to_be_focused();ck('category-arrow-public',True);pg.keyboard.press('Home');expect(tab).to_be_focused();expect(tab).to_have_attribute('aria-pressed','true')
      model.select_option('generic');expect(c.locator('[data-asset-preset][data-asset-availability="builtin"]')).to_have_count(0);ck('generic-only',True);model.select_option('builtin');expect(c.locator('[data-asset-preset][data-asset-availability="generic"]')).to_have_count(0);ck('native-only',True);model.select_option('all')
      support.select_option(SUPPORT);expect(support).to_have_value(SUPPORT)
      r['thumbs']={}
      for tid,query,path,digest,bytecount in THUMBS:
       q.fill(query);row=c.locator('[data-asset-preset="'+tid+'"]');expect(row).to_have_count(1);q.focus();q.press('ArrowDown');expect(c.locator('[data-asset-preset]').first).to_be_focused()
       for _ in range(c.locator('[data-asset-preset]').count()):
        if row.evaluate('e=>document.activeElement===e'):break
        pg.keyboard.press('ArrowDown')
       expect(row).to_be_focused();expect(support).to_have_value(SUPPORT)
       im=row.locator('img[data-catalog-thumbnail="'+tid+'"]');expect(im).to_have_count(1);pg.wait_for_function('e=>e.complete&&e.naturalWidth===128&&e.naturalHeight===128',arg=im.element_handle())
       v=im.evaluate("""async e=>{const b=await(await fetch(e.src)).arrayBuffer(),h=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b))).map(x=>x.toString(16).padStart(2,'0')).join('');return{sha:h,bytes:b.byteLength,px:[e.naturalWidth,e.naturalHeight],alt:e.alt,hidden:e.getAttribute('aria-hidden'),tab:e.getAttribute('tabindex'),display:[e.clientWidth,e.clientHeight]}}""")
       rr=[x for x in responses if urlsplit(x.url).path.lstrip('/')==path];ck(tid+'-real-network-byte-identity',bool(rr)and all(x.status==200 and x.headers.get('content-type')=='image/webp' and bodysha(x.body())==digest and len(x.body())==bytecount for x in rr))
       ck(tid+'-decoded-blob-exact',v=={'sha':digest,'bytes':bytecount,'px':[128,128],'alt':'','hidden':'true','tab':None,'display':[48,48]});r['thumbs'][tid]=v
       screen(tid+'-filtered')
      q.fill('M-822E');row=c.locator('[data-asset-preset="'+STOVE+'"]');expect(row).to_have_count(1);q.focus();q.press('ArrowDown');expect(c.locator('[data-asset-preset]').first).to_be_focused()
      for _ in range(c.locator('[data-asset-preset]').count()):
       if row.evaluate('e=>document.activeElement===e'):break
       pg.keyboard.press('ArrowDown')
      expect(row).to_be_focused();expect(support).to_have_value(SUPPORT);row.press('Enter')
      added=save('added');r['addedSemantic']=test_added(json.loads(before.read_text()),json.loads(added.read_text()));ck('actual-tabletop-add-source-geometry-pass',True)
      close_drawer();undo=pg.locator('.app-header .history-controls button[aria-label="元に戻す"]');expect(undo).to_be_enabled();undo.click();restored=save('undo');ck('public-Undo-raw-JSON-exact',sha(before)==sha(restored))
      lock=right('表示').locator('#active-level-panel').get_by_role('checkbox',name='ロック',exact=True);expect(lock).not_to_be_checked();lock.check();expect(lock).to_be_checked()
      c=opened();expect(c.get_by_role('combobox',name='卓上設置先',exact=True)).to_be_disabled();cq=c.locator('input[data-catalog-search]');cq.fill('M-822E');expect(c.locator('[data-asset-preset="'+STOVE+'"]')).to_be_disabled();ck('locked-level-support-and-add-disabled-search-intact',True)
      lock=right('表示').locator('#active-level-panel').get_by_role('checkbox',name='ロック',exact=True);expect(lock).to_be_checked();lock.uncheck();expect(lock).not_to_be_checked();unlock=save('unlock');ck('public-lock-unlock-raw-JSON-exact',sha(before)==sha(unlock))
      close_drawer();pg.locator('button[data-group-value="viewing"]').click();c=opened('情報');support=c.get_by_role('combobox',name='卓上設置先',exact=True);expect(support).to_be_disabled();q=c.locator('input[data-catalog-search]');q.fill('M-822E');row=c.locator('[data-asset-preset="'+STOVE+'"]');expect(row).to_be_disabled();ck('readonly-search-visible-add-and-support-disabled',True);close_drawer();pg.locator('button[data-group-value="editing"]').click();pg.locator('svg.editor2d-svg').focus();pg.keyboard.press('Escape')
      final=save('final');ck('same-raw-JSON-no-filter-or-readonly-mutation',sha(before)==sha(final))
      close_drawer();btn('図面全体を表示').click();settle()
      t0=pg.evaluate('performance.now()');r['closedCalibrationClockOrigin']=t0;r['closedSamples']={}
      for target in (2500,4000,5000):
       now=pg.evaluate('performance.now()');remaining=t0+target-now
       # A previous snapshot that consumed the next target is a protocol
       # setup HOLD, not a reason to shift or retry the schedule.
       assert remaining>=0,('missed preregistered absolute target',target,now-t0)
       pg.wait_for_timeout(remaining)
       diag=header_snapshot(pg);actual=pg.evaluate('performance.now()')-t0
       f=sub/('closed-'+str(target)+'ms.png');pg.screenshot(path=str(f),caret='initial')
       end=pg.evaluate('performance.now()')-t0
       r['closedSamples'][str(target)]={'targetMs':target,'captureStartMs':actual,'captureEndMs':end,'pngSha':sha(f),'header':diag}
      r['finalFit']=geom(pg);ck('fit-and-geometry-roundtrip-exact',r['beforeFit']==r['finalFit']);r['closedPNG']=r['closedSamples']['5000']['pngSha'];ck('zero-page-errors',not err)
      r['networkIdentity']=sorted(set(r['requests']));r['networkCounts']={k:r['requests'].count(k)for k in r['networkIdentity']};ck('only-authorized-thumbnail-urls',all(k in paths for k in r['networkIdentity']));ck('all-three-real-images-and-request-roster',set(r['thumbs'])=={x[0]for x in THUMBS} and set(r['networkIdentity'])==set(paths) and all(r['networkCounts'][k]>=1 for k in paths))
      r['pass']=True
     except Exception as e:
      r['fatal']=str(e)
      try:screen('HOLD')
      except Exception:pass
      raise
     finally:ctx.close()
    if len(report['arms'])==5 and all(v.get('pass')for v in report['arms'].values()):
     lanes=list(report['arms']);baseline=report['arms'][lanes[0]]
     for lane in lanes[1:]:
      r=report['arms'][lane];ck=lambda k,v:report['cross'].__setitem__(lane+'-'+k,bool(v))
      ck('semantics-exact',controls(baseline['natural'])==controls(r['natural']))
      ck('AX-exact',baseline['ax']==r['ax']);ck('thumbnail-bytes-and-display-exact',baseline['thumbs']==r['thumbs'])
      ck('thumbnail-request-roster-count-exact',baseline['networkCounts']==r['networkCounts']);ck('actual-add-semantic-exact',baseline['addedSemantic']==r['addedSemantic'])
      ck('raw-JSON-cross-exact',sha(a.out/lanes[0]/'before.json')==sha(a.out/lane/'before.json')==sha(a.out/lane/'final.json'))
      ck('actual-Fit-geometry-exact',baseline['beforeFit']==r['beforeFit']and baseline['finalFit']==r['finalFit'])
      ck('natural-exact',baseline['natural']==r['natural']and baseline['naturalPNG']==r['naturalPNG'])
     # All ten independent pairs, full viewport pixels, three declared times.
     # No exclusion, no threshold, no candidate run. Early frames diagnosis
     # only; terminal 5000ms is the predeclared exact pixel acceptance.
     for i,left in enumerate(lanes):
      report['temporalDiagnostics'][left]={}
      for t in (2500,4000):
       report['temporalDiagnostics'][left][str(t)+'-to-5000']=full_pixel_diff(a.out/left/('closed-'+str(t)+'ms.png'),a.out/left/'closed-5000ms.png')
      for right in lanes[i+1:]:
       key=left+'__'+right;diffs={}
       for t in (2500,4000,5000):
        name='closed-'+str(t)+'ms.png';diffs[str(t)]=full_pixel_diff(a.out/left/name,a.out/right/name)
       report['temporalDiagnostics'][key]=diffs
       report['cross'][key+'-terminal-full-pixel-exact']=diffs['5000']['changedPixels']==0 and diffs['5000']['maxChannelAbs']==0
   finally:
    stop.set();watch.join();br.close();report['browserClosed']=True;report['memoryGuardTriggered']=guard.is_set()
 except Exception as e:report['fatal']=str(e)
 finally:
  for s in servers.values():s.shutdown();s.server_close()
 report['pass']='fatal'not in report and report['browserClosed']and not report.get('memoryGuardTriggered',True)and all(r.get('pass')for r in report['arms'].values())and len(report['arms'])==5 and all(report['cross'].values())
 write(a.out/'receipt.json',report);print(json.dumps({'pass':report['pass'],'fatal':report.get('fatal'),'cross':report['cross']},ensure_ascii=False));return 0 if report['pass']else 1
if __name__=='__main__':sys.exit(main())
