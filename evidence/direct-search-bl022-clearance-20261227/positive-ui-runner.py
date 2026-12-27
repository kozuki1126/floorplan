"""Strict current equipment A0/B/A1 direct-search user interaction and ordinary-six/source verification. No old HOLD reclassification."""
import argparse, functools, gzip, hashlib, http.server, json, re, socketserver, sys, threading
from pathlib import Path
from urllib.parse import urlsplit
from PIL import Image,ImageChops
from playwright.sync_api import sync_playwright, expect

BASE_COMMIT='f8670119f6a3668be695e69186d0dd5fc892ed2f'
BASE_TREE='2fcf57084b06a937f6091515d51ab3c0b7821d75'
DIST_SHA='5453847ca9eaddec4d1bf05d3a5700bae6b7049048a3308acb192d7b66795bdc'
PINNED_INVENTORIES={'src':(1163,'b2e0c386c0e58869438dec10c1e69314abec7b4dc452214a27aa7ab7d1a7b545'),'assets/public/scripts':(318,'7f054abdbcabb0e3f5ac7cb02081b0e17832f07088fea8a8676c894384c2b168'),'dist':(7,'2274a17b86bd84995ec20aa0a709fc6b3aac04bc196dc0f271d2a2bd3fa2ca55')}
B_SRC=(1164,'3dac10c6b4797300e36cb8ad9d62314ee886946bab94452af455b6ed5011d3ec')
DELTA={'src/components/Inspector.tsx':{'before':'ea54122493f8dcb6441cd8ba29ab2bb23f3e356e6a4813ed1cbda139515e5fff','after':'8205537545184f68995bd4306e37282db4bcc048eb31d5367f5e011e44ac3ebc'},'src/components/Inspector.test.tsx':{'before':'7b9675c0a2b8450d499ec8952c30902ecba1c4a8e8b8b39e79bad0289c146a7a','after':'959b7c7862be85fb9fa5cb74f55e37083014cc642d82a885eeeb0846663bf70a'},'src/components/CatalogDirectSearch.css':{'before':None,'after':'b8447cb5831e59826a329b5772eb8b598f2d3209c8e66b3e352e73460180b6f5'}}
SOURCE_SHA='ea54122493f8dcb6441cd8ba29ab2bb23f3e356e6a4813ed1cbda139515e5fff'
TEST_SHA='7b9675c0a2b8450d499ec8952c30902ecba1c4a8e8b8b39e79bad0289c146a7a'
INPUT_SHA='f7ada5f6946f7f48a1de9b8ad976278268f65e3b6a1519db4494b8012dea0cfb'
CHROME_SHA='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
SUPPORT='fixture-bakery-equipment-line-prep2'
CLOCK='2026-12-26T04:35:00.000Z'
SELECTORS={'heading':'.asset-library-block .catalog-heading','guide':'.asset-library-block .catalog-guidance','summary':'details.asset-catalog > summary','search':'details.asset-catalog input[data-catalog-search]','first':'#asset-preset-results [data-asset-preset]','body':'.right-panel > .tab-body','panel':'.right-panel','drawer':'.right-panel > .drawer-dialog-header','tabs':'.right-panel > .tab-bar','catalog':'details.asset-catalog','direct':'.asset-library-block .catalog-direct-search','firstDisclosure':'.asset-library-block > details:first-of-type > summary'}
# Every observation is read-only. No synthetic clicks, scroll setters, scrollIntoView,
# focus setters, or locator click on the measured route.
MEASURE=r"""sel=>{const E=Object.fromEntries(Object.entries(sel).map(([k,v])=>[k,document.querySelector(v)]));
 const rect=e=>{if(!e)return null;let r=e.getBoundingClientRect();return {x:r.left,y:r.top,w:r.width,h:r.height,right:r.right,bottom:r.bottom}};
 const box=e=>{if(!e)return null;const c=getComputedStyle(e),r=rect(e);return {r,overflowX:c.overflowX,overflowY:c.overflowY,position:c.position,top:e.scrollTop,left:e.scrollLeft,scrollHeight:e.scrollHeight,scrollWidth:e.scrollWidth,clientHeight:e.clientHeight,clientWidth:e.clientWidth,display:c.display,visibility:c.visibility}};
 const clip=(a,b)=>({x:Math.max(a.x,b.x),y:Math.max(a.y,b.y),right:Math.min(a.right,b.right),bottom:Math.min(a.bottom,b.bottom)});
 const vp={x:0,y:0,right:innerWidth,bottom:innerHeight};
 const contains=(a,x,y)=>x>=a.x&&x<a.right&&y>=a.y&&y<a.bottom;
 const clipped=(e)=>{if(!e)return null;let c=vp;for(let p=e.parentElement;p;p=p.parentElement){const s=getComputedStyle(p);const r=rect(p);const pr={x:r.x+p.clientLeft,y:r.y+p.clientTop,right:r.x+p.clientLeft+p.clientWidth,bottom:r.y+p.clientTop+p.clientHeight};if(/auto|scroll|hidden|clip/.test(s.overflowX))c={...c,x:Math.max(c.x,pr.x),right:Math.min(c.right,pr.right)};if(/auto|scroll|hidden|clip/.test(s.overflowY))c={...c,y:Math.max(c.y,pr.y),bottom:Math.min(c.bottom,pr.bottom)};}return c};
 const visible=e=>{if(!e)return null;const r=rect(e),c=clipped(e),i=clip(r,c);
 const points=[[.5,.5],[.15,.5],[.85,.5],[.5,.15],[.5,.85],[.15,.15],[.85,.15],[.15,.85],[.85,.85]].map(([u,v])=>{const x=r.x+r.w*u,y=r.y+r.h*v;const hit=contains(c,x,y)?document.elementFromPoint(x,y):null;return {x,y,ok:!!hit&&(hit===e||e.contains(hit)),hit:hit?hit.tagName+'#'+hit.id+'.'+(typeof hit.className==='string'?hit.className:'svg'):null}});
 return {r,clip:c,intersection:i,full:r.w>0&&r.h>0&&i.x<=r.x+.5&&i.y<=r.y+.5&&i.right>=r.right-.5&&i.bottom>=r.bottom-.5&&points.every(p=>p.ok),pointer:points.find(p=>p.ok)??null,points,focus:document.activeElement===e};
 };
 const focus=document.activeElement;return {viewport:vp,open:!!E.catalog?.open,heading:visible(E.heading),guide:visible(E.guide),direct:visible(E.direct),directText:E.direct?.innerText??null,directLabel:E.direct?.getAttribute('aria-label')??null,headingBlock:E.heading&&E.firstDisclosure?rect(E.firstDisclosure).y-rect(E.heading).y:null,firstDisclosure:visible(E.firstDisclosure),summary:visible(E.summary),search:visible(E.search),first:visible(E.first),body:box(E.body),panel:box(E.panel),drawer:box(E.drawer),tabs:box(E.tabs),focus:focus?{tag:focus.tagName,id:focus.id,aria:focus.getAttribute('aria-label')}:null,selected:[...document.querySelectorAll('[data-editor-entity][aria-pressed=true]')].map(x=>x.id),query:E.search?.value??null,count:E.catalog?.querySelector('#asset-result-count')?.textContent??null,rows:E.catalog?.querySelectorAll('[data-asset-preset]').length??0};}"""
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def inventory(stage):
 result={}
 for group in PINNED_INVENTORIES:
  items={str(x.relative_to(stage)):sha(x) for g in group.split('/') for x in (stage/g).rglob('*') if x.is_file()}
  result[group]=(len(items),hashlib.sha256(json.dumps(items,sort_keys=True,separators=(',',':')).encode()).hexdigest())
 return result
def write(p,d): p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
def full_bytes(d):return (json.dumps(d,ensure_ascii=False,indent=2)+'\n').encode()
def store_gzip(p,d):
 raw=full_bytes(d);stored=gzip.compress(raw,compresslevel=9,mtime=0);p.write_bytes(stored);return {'rawSHA256':hashlib.sha256(raw).hexdigest(),'rawBytes':len(raw),'storedSHA256':hashlib.sha256(stored).hexdigest(),'storedBytes':len(stored)}
def case_compact(d,case):
 info=store_gzip(d/'case-full.json.gz',case)
 write(d/'case.json',{k:v for k,v in case.items()if k not in ('snapshots','setup','actions')}|{'fullReceipt':info})
def report_compact(out,report):
 info=store_gzip(out/'report-full.json.gz',report)
 simple={k:v for k,v in report.items()if k!='arms'}
 simple['arms']={k:{'pass':v.get('pass'),'paired':v.get('paired'),'caseCount':len(v.get('cases',{})),'semanticPass':v.get('semantic',{}).get('pass'),'semanticChecks':v.get('semantic',{}).get('checks',{})}for k,v in report['arms'].items()}
 simple['fullReceipt']=info;write(out/'report.json',simple)
def screenshot_record(pg,path,retain):
 raw=pg.screenshot(caret='initial')
 if retain:path.write_bytes(raw)
 return {'sha256':hashlib.sha256(raw).hexdigest(),'bytes':len(raw),'retained':retain,'path':path.name if retain else None}

THUMBS=[
('hoshizaki-hr120bt-handle683','HR-120BT','catalog-thumbnails/v1/hoshizaki-hr120bt-handle683-53735430e5395689-2eff2cfd87e240d2.webp','2eff2cfd87e240d2d98c3a88b8171828636abd7990a58895658d9b8b855f9502',6706),
('storeexpress-61-830-18-1-white-smalltop-open-h1100','61-830-18-1','catalog-thumbnails/v1/storeexpress-61-830-18-1-white-smalltop-open-h1100-aa53d4ee19006db6-dc153f1457c8bda4.webp','dc153f1457c8bda4ad8355d7a0252b2c3463447cd0d3f2f4f26eff027bccd26d',9142),
('tanico-tre-wt150nb','TRE-WT-150NB','catalog-thumbnails/v1/tanico-tre-wt150nb-3e21cdca239a0639-891cfac040b2338c.webp','891cfac040b2338c476ac6c6f2ec218649d890e227a987c9bb13ea6030543a67',6054)]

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
def test_floor(before,after):
 old={x['id']:x for x in before['fixtures']};new={x['id']:x for x in after['fixtures']};extra=set(new)-set(old)
 assert len(extra)==1 and all(new.get(k)==v for k,v in old.items())
 f=new[next(iter(extra))]
 assert f['assetPresetId']==FLOOR and [round(f[k]*1000,8)for k in ('width','depth','height')]==[1200,683,1910] and f['placementMode']=='floor'and not f.get('supportFixtureId')and not f.get('hostWallId')
 assert all(after[k]==v for k,v in before.items()if k not in ('fixtures','fixtureTypes','assets','updatedAt'))
 ot={x['id']:x for x in before['fixtureTypes']};nt={x['id']:x for x in after['fixtureTypes']};assert set(nt)-set(ot)=={f['fixtureTypeId']}and all(nt.get(k)==v for k,v in ot.items())
 oa={x['id']:x for x in before['assets']};na={x['id']:x for x in after['assets']};model=nt[f['fixtureTypeId']].get('assetModelId')
 assert model in na and '53735430e539'in model and na[model]['mimeType']=='model/gltf-binary' and all(na.get(k)==v for k,v in oa.items())and set(na)-set(oa)<={model}
 return {k:v for k,v in f.items()if k not in ('id','fixtureTypeId')}
def geom(pg):
 return pg.evaluate("""()=>{const s=document.querySelector('svg.editor2d-svg'),g=s.querySelector(':scope > g[transform]'),m=z=>[z.a,z.b,z.c,z.d,z.e,z.f],b=e=>{const r=e.getBoundingClientRect();return[r.x,r.y,r.width,r.height,r.right,r.bottom]};return{screen:m(g.getScreenCTM()),ctm:m(g.getCTM()),raw:g.getAttribute('transform'),svg:b(s),ext:[...s.querySelectorAll('[data-fit-extent=true]')].map(e=>[e.tagName,b(e)]),selection:[...s.querySelectorAll('[data-editor-entity][aria-pressed=true]')].map(e=>e.id),entities:[...s.querySelectorAll('[data-editor-entity]')].map(e=>[e.id,e.getAttribute('aria-label'),e.getAttribute('aria-pressed'),b(e)])}}""")

NORMAL={'json':'JSON プロジェクト保存','svg':'SVG図面','dxf':'DXF','fixtures.csv':'什器表CSV','zones.csv':'面積表CSV','specifications.csv':'仕様根拠CSV'}
STOVE='maruzen-m822e'
FLOOR='hoshizaki-hr120bt-handle683'
INSUFFICIENT='maruzen-ssc05msd-fixed740625715'
HINT='卓上機器だけに適用します。指定台の空き位置を探し、収まらない場合は追加しません。'
CAUTION='内蔵候補は登録情報の照合のみ。外観・表示・施工は未確認。'
GUIDE='必要な種類だけ展開します。実寸プリセット検索は / キーでも開けます。'
def bodysha(b):return hashlib.sha256(b).hexdigest()
def ax(cdp,selector):
 doc=cdp.send('DOM.getDocument')['root']['nodeId'];node=cdp.send('DOM.querySelector',{'nodeId':doc,'selector':selector})['nodeId'];assert node
 raw=cdp.send('Accessibility.getPartialAXTree',{'nodeId':node,'fetchRelatives':False})['nodes'][0]
 return {'name':raw.get('name',{}).get('value'),'role':raw.get('role',{}).get('value'),'description':raw.get('description',{}).get('value')},raw
def rowsem(cat):
 return cat.evaluate("""e=>{const list=e.querySelector('#asset-preset-results'),q=e.querySelector('input[data-catalog-search]'),s=e.querySelector('select[aria-label="卓上設置先"]'),m=e.querySelector('select[aria-label="3Dモデル種別"]');return{rows:[...list.querySelectorAll('[data-asset-preset]')].map(x=>({id:x.dataset.assetPreset,model:x.dataset.assetAvailability,text:x.innerText,title:x.title,aria:x.getAttribute('aria-label'),disabled:x.disabled,tab:x.tabIndex})),query:q.value,support:{value:s.value,disabled:s.disabled,options:[...s.options].map(x=>[x.value,x.text,x.disabled])},model:{value:m.value,options:[...m.options].map(x=>[x.value,x.text,x.disabled])},categories:[...e.querySelectorAll('[data-asset-category]')].map(x=>[x.dataset.assetCategory,x.innerText,x.getAttribute('aria-pressed'),x.tabIndex]),hint:s.closest('label').nextElementSibling.innerText,caution:e.querySelector('#asset-catalog-scope').innerText,count:e.querySelector('#asset-result-count').innerText};}""")
def strict_same_pixels(a,b):
 x=Image.open(a).convert('RGB');y=Image.open(b).convert('RGB');assert x.size==y.size
 diff=ImageChops.difference(x,y);return {'same':x.tobytes()==y.tobytes(),'bbox':diff.getbbox(),'differentPixels':sum(any(p)for p in diff.getdata()),'maxChannelDelta':max(v for pixel in diff.getdata() for v in pixel)}
def semantic(browser,a,origin,inp,armout,isB,arm):
 d=armout/'semantic';d.mkdir();s={'checks':{},'exports':{},'thumbs':{},'requests':[],'rawAX':{},'readOnly':{},'errors':[],'openingFontPackRequests':[],'pass':False};arm['semantic']=s
 def ck(k,v):s['checks'][k]=bool(v);write(d/'receipt.json',s);assert v,k
 ctx=browser.new_context(viewport={'width':a.width,'height':{1440:900,390:844,320:720}[a.width]},device_scale_factor=1,has_touch=a.width<1440,reduced_motion='reduce',accept_downloads=True)
 allowed={x[2]:x for x in THUMBS}
 def route(r):
  u=r.request.url;path=urlsplit(u).path.lstrip('/')
  if '/catalog-thumbnails/'in u and (not u.startswith(origin+'/')or path not in allowed or r.request.method!='GET'):r.abort()
  elif u.startswith(origin+'/')or u.startswith(('blob:','data:')):r.continue_()
  else:r.abort()
 ctx.route('**/*',route);pg=ctx.new_page();pg.clock.set_fixed_time(CLOCK);pg.set_default_timeout(25000);cdp=ctx.new_cdp_session(pg);responses=[]
 pg.on('pageerror',lambda e:s['errors'].append(str(e)))
 pg.on('request',lambda q:s['requests'].append(urlsplit(q.url).path.lstrip('/'))if '/catalog-thumbnails/'in q.url else None)
 pg.on('request',lambda q:s['openingFontPackRequests'].append(q.url)if '/opening-schedule-pdf-fonts/'in q.url else None)
 pg.on('response',lambda q:responses.append(q)if '/catalog-thumbnails/'in q.url else None)
 def btn(name,scope=pg):return scope.get_by_role('button',name=name,exact=True)
 def close_drawer():
  for cls,n in (('.sidebar','条件パネルを閉じる'),('.right-panel','編集パネルを閉じる')):
   x=pg.locator(cls+'[role="dialog"]')
   if x.count()and x.is_visible():btn(n,x).click();expect(x).to_be_hidden();pg.locator('.panel-scrim').wait_for(state='hidden')
 def right(tab):
  z=pg.locator('.right-panel')
  if not z.is_visible():close_drawer();btn('編集パネルを開く').click();expect(z).to_be_visible()
  z.get_by_role('tab',name=tab,exact=True).click();return z
 def settle():
  pg.mouse.move(1,1);pg.evaluate('async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))}');pg.wait_for_timeout(140)
 def screen(tag):
  settle();retain=isB or tag.startswith('ordinary-');s.setdefault('screenshots',{})[tag]=screenshot_record(pg,d/(tag+'.png'),retain)
 def save_one(name,extension='json'):
  region=right('出力').locator('[data-role="standard-plan-exports"]');b=region.get_by_role('button',name=re.compile('^'+re.escape(NORMAL[extension])));expect(b).to_have_count(1)
  with pg.expect_download(timeout=65000)as ev:b.click()
  f=d/(name+'.'+extension);ev.value.save_as(str(f));return f
 def bundle(name):
  v={k:{'sha256':sha(f),'bytes':f.stat().st_size}for k in NORMAL for f in [save_one(name,k)]};s['exports'][name]=v;disclosure=pg.locator('[data-role="architectural-opening-disclosure"]');expect(disclosure).to_have_count(1);expect(disclosure).not_to_have_attribute('open','');expect(pg.locator('[data-role="architectural-opening-action"]')).to_have_count(0);expect(pg.locator('[data-role="architectural-opening-mark-action"]')).to_have_count(0);ck(name+'-ordinary-output-AOP3-inactive',True);return v
 def catalog(viewing=False):
  panel=right('情報' if viewing else '編集');expect(pg.locator('[data-role="tenant-fixed-authoring"], [data-role="tenant-fixed-form"], [data-role="tenant-fixed-reference-receipt"], [data-role="noodle-combustible-reference"]')).to_have_count(0);return panel.locator('details.asset-catalog')
 def open_cat():
  c=catalog();su=c.locator(':scope > summary')
  if c.get_attribute('open')is None:su.click()
  expect(c.locator('input[data-catalog-search]')).to_be_visible();return c
 def fit():
  close_drawer();btn('図面全体を表示').click();settle();pg.wait_for_timeout(5000);return geom(pg)
 def undo():
  close_drawer();b=pg.locator('.app-header .history-controls button[aria-label="元に戻す"]');expect(b).to_be_enabled();b.click();pg.locator('svg.editor2d-svg').focus();pg.keyboard.press('Escape');settle()
 def b_direct():
  z=pg.locator('.asset-library-block .catalog-direct-search');expect(z).to_have_count(1);expect(z).to_be_enabled();return z
 try:
  pg.goto(origin+'/',wait_until='domcontentloaded');right('出力');pg.locator('input[type=file][accept*="json"]').set_input_files(str(inp));btn('読み込んで置き換える').click();close_drawer();pg.locator('button[data-group-value="plan"]').click();settle()
  s['fitBefore']=fit();s['ordinaryBefore']=bundle('before');screen('ordinary-before-full-nontarget')
  before=d/'before.json';raw=json.loads(before.read_text());ck('ordinary-json-standalone-no-tenant-context',not any('tenant'in k.lower()for k in raw)and not any('tenant'in k.lower()for k in raw['project']));ck('closed-before-first-catalog-no-thumbnail',not s['requests'])
  c=catalog();summary=c.locator(':scope > summary');expect(c).not_to_have_attribute('open','')
  if isB:
   direct=b_direct();expect(direct).to_have_attribute('aria-label','実寸プリセット検索を開く');expect(direct).to_have_attribute('title',GUIDE);expect(direct).to_have_attribute('aria-controls','asset-preset-catalog');expect(direct).to_have_attribute('aria-describedby','catalog-direct-search-help')
   ck('direct-full-original-guide-accessible',pg.locator('#catalog-direct-search-help').text_content()==GUIDE)
   # Native keyboard route begins at first normal kind summary. The public
   # summary click and Enter restore its original closed state, Shift+Tab goes
   # to the new native button without a programmatic focus call.
   first=pg.locator('.asset-library-block > details:first-of-type > summary');first.click();expect(first).to_be_focused();pg.keyboard.press('Enter');expect(first.locator('xpath=..')).not_to_have_attribute('open','')
   pg.keyboard.press('Shift+Tab');expect(direct).to_be_focused()
   pg.keyboard.press('Tab');expect(first).to_be_focused();pg.keyboard.press('Shift+Tab');expect(direct).to_be_focused()
   pg.keyboard.press('Enter');expect(c).to_have_attribute('open','');expect(c.locator('input[data-catalog-search]')).to_be_focused();settle()
   v=pg.evaluate(MEASURE,SELECTORS);ck('native-enter-visible-search-focus',v['search']['full']);screen('native-enter')
   summary.click();expect(c).not_to_have_attribute('open','');first.click();expect(first).to_be_focused();pg.keyboard.press('Enter');expect(first.locator('xpath=..')).not_to_have_attribute('open','');pg.keyboard.press('Shift+Tab');expect(direct).to_be_focused();pg.keyboard.press('Space');expect(c).to_have_attribute('open','');expect(c.locator('input[data-catalog-search]')).to_be_focused();settle()
   ck('native-space-visible-search-focus',pg.evaluate(MEASURE,SELECTORS)['search']['full']);screen('native-space')
   s['directAX'],s['rawAX']['direct']=ax(cdp,'.catalog-direct-search');ck('direct-AX-name-role-description',s['directAX']=={'name':'実寸プリセット検索を開く','role':'button','description':GUIDE})
  else:
   oldguide=pg.locator('.catalog-guidance');expect(oldguide).to_be_visible();ck('old-guide-visible-exact',oldguide.text_content()==GUIDE)
   # Match B's two open/close incidences and explicit focus scroll using the
   # pre-existing public slash control, not an extra catalog mount.
   first=pg.locator('.asset-library-block > details:first-of-type > summary')
   for i in range(2):
    first.click();expect(first).to_be_focused();pg.keyboard.press('Enter');expect(first.locator('xpath=..')).not_to_have_attribute('open','');pg.keyboard.press('/');expect(c).to_have_attribute('open','');expect(c.locator('input[data-catalog-search]')).to_be_focused();settle();ck('legacy-slash-native-control-visible-'+str(i),pg.evaluate(MEASURE,SELECTORS)['search']['full']);screen('legacy-slash-'+str(i))
    if i==0:summary.click();expect(c).not_to_have_attribute('open','')
  q=c.locator('input[data-catalog-search]');support=c.get_by_role('combobox',name='卓上設置先',exact=True);model=c.get_by_role('combobox',name='3Dモデル種別',exact=True)
  expect(q).to_be_visible();s['initial']=rowsem(c);ck('all157-and-source-cautions-exact',len(s['initial']['rows'])==157 and s['initial']['hint']==HINT and s['initial']['caution']==CAUTION and s['initial']['query']=='' and s['initial']['support']['value']=='' and s['initial']['model']['value']=='all')
  s['existingAX']={}
  for k,sel in [('search','details.asset-catalog input[data-catalog-search]'),('model','details.asset-catalog select[aria-label="3Dモデル種別"]'),('support','details.asset-catalog select[aria-label="卓上設置先"]'),('summary','details.asset-catalog > summary')]:s['existingAX'][k],s['rawAX'][k]=ax(cdp,sel)
  ck('existing-AX-search-support-model-names',s['existingAX']['search']['name']=='実寸プリセットを検索'and s['existingAX']['support']['name']=='卓上設置先'and s['existingAX']['model']['name']=='3Dモデル種別')
  q.fill('ZZZ-NO-CATALOG-000');expect(c.locator('[data-asset-preset]')).to_have_count(0);expect(c.locator('.asset-empty')).to_be_visible();q.press('Escape');expect(q).to_have_value('');expect(q).to_be_focused()
  q.press('/');expect(q).to_have_value('/');expect(q).to_be_focused();q.press('Escape');expect(q).to_have_value('');ck('empty-query-and-slash-in-editing-field',True)
  tab=c.locator('[data-asset-category="all"]');tab.focus();tab.press('ArrowRight');expect(tab).to_have_attribute('aria-pressed','false');expect(c.locator('[data-asset-category][aria-pressed=true]')).to_be_focused();s['categoryFiltered']=rowsem(c);pg.keyboard.press('Home');expect(tab).to_have_attribute('aria-pressed','true')
  model.select_option('generic');expect(c.locator('[data-asset-preset][data-asset-availability="builtin"]')).to_have_count(0);s['generic']=rowsem(c)
  model.select_option('builtin');expect(c.locator('[data-asset-preset][data-asset-availability="generic"]')).to_have_count(0);s['builtin']=rowsem(c);model.select_option('all')
  support.select_option(SUPPORT);expect(support).to_have_value(SUPPORT);model.select_option('builtin');c.locator('[data-asset-category="refrigeration"]').click();expect(c.locator('[data-asset-category="refrigeration"]')).to_have_attribute('aria-pressed','true');q.fill('HR-120BT');expect(c.locator('[data-asset-preset="'+FLOOR+'"]')).to_have_count(1);settle();state=rowsem(c)
  # Closing remains normal native behavior. The new action and the legacy
  # keyboard shortcut must reopen without resetting any filter/source state.
  summary.click();expect(c).not_to_have_attribute('open','')
  if isB:b_direct().click()
  else:pg.keyboard.press('/')
  expect(c).to_have_attribute('open','');expect(q).to_be_focused();ck('explicit-support-and-existing-query-retained-on-reopen',rowsem(c)==state)
  s['reopened']=rowsem(c);model.select_option('all');tab.click();expect(tab).to_have_attribute('aria-pressed','true')
  for tid,query,path,digest,bytecount in THUMBS:
   q.fill(query);row=c.locator('[data-asset-preset="'+tid+'"]');expect(row).to_have_count(1);q.focus();q.press('ArrowDown');expect(c.locator('[data-asset-preset]').first).to_be_focused()
   for _ in range(c.locator('[data-asset-preset]').count()):
    if row.evaluate('e=>document.activeElement===e'):break
    pg.keyboard.press('ArrowDown')
   expect(row).to_be_focused();expect(support).to_have_value(SUPPORT)
   im=row.locator('img[data-catalog-thumbnail="'+tid+'"]');expect(im).to_have_count(1);pg.wait_for_function('e=>e.complete&&e.naturalWidth===128&&e.naturalHeight===128',arg=im.element_handle())
   v=im.evaluate("""async e=>{const b=await(await fetch(e.src)).arrayBuffer(),h=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b))).map(x=>x.toString(16).padStart(2,'0')).join('');return{sha:h,bytes:b.byteLength,px:[e.naturalWidth,e.naturalHeight],alt:e.alt,hidden:e.getAttribute('aria-hidden'),tab:e.getAttribute('tabindex'),display:[e.clientWidth,e.clientHeight]}}""")
   rr=[r for r in responses if urlsplit(r.url).path.lstrip('/')==path];ck(tid+'-real-network-bytes',bool(rr)and all(z.status==200 and z.headers.get('content-type')=='image/webp'and bodysha(z.body())==digest and len(z.body())==bytecount for z in rr))
   ck(tid+'-decoded-thumb-exact',v=={'sha':digest,'bytes':bytecount,'px':[128,128],'alt':'','hidden':'true','tab':None,'display':[48,48]});s['thumbs'][tid]=v;screen(tid+'-filtered')
  # Global viewing mode: source App.tsx right-tab-edit has public name 情報,
  # not 編集. Original independent V2 HOLD is preserved; do not skip this
  # negative or alter the application's intentionally protected UI semantics.
  close_drawer();viewing=pg.locator('button[data-group-value="viewing"]');viewing.click();expect(viewing).to_have_attribute('aria-pressed','true')
  c=catalog(viewing=True);panel=pg.locator('.right-panel');edit_id=panel.locator('#right-tab-edit')
  expect(panel.get_by_role('tab',name='情報',exact=True)).to_have_count(1);expect(panel.get_by_role('tab',name='編集',exact=True)).to_have_count(0);expect(edit_id).to_have_text('情報');expect(edit_id).to_have_attribute('aria-selected','true');expect(c).to_have_count(1)
  ck('viewing-mode-public-information-tab-stable-id-edit-label-absent',True)
  summary=c.locator(':scope > summary');expect(summary).to_be_visible()
  if c.get_attribute('open')is not None:summary.click()
  if isB:b_direct().click()
  else:pg.keyboard.press('/')
  q=c.locator('input[data-catalog-search]');expect(q).to_be_focused();expect(q).to_be_enabled();settle();ck('readonly-existing-search-fully-visible-focused',pg.evaluate(MEASURE,SELECTORS)['search']['full'])
  q.fill('');expect(c.locator('[data-asset-preset]')).to_have_count(157)
  ck('readonly-all157-preset-add-disabled',c.locator('[data-asset-preset]').evaluate_all('rows=>rows.length===157&&rows.every(r=>r.disabled)'))
  expect(c.get_by_role('combobox',name='卓上設置先',exact=True)).to_be_disabled()
  q.fill('HR-120BT');row=c.locator('[data-asset-preset="'+FLOOR+'"]');expect(row).to_have_count(1);expect(row).to_be_disabled();expect(q).to_have_value('HR-120BT');expect(q).to_be_focused()
  q.press('ArrowDown');expect(q).to_be_focused();expect(q).to_have_value('HR-120BT');ck('readonly-arrowdown-cannot-transfer-focus-to-disabled-result',not row.evaluate('e=>document.activeElement===e'))
  s['readOnly']['source']=rowsem(c);ck('readonly-search-access-while-add-and-support-disabled',True);screen('readonly-search')
  ck('readonly-global-mode-search-ordinary-project-raw-exact',sha(save_one('readonly'))==sha(before))
  close_drawer();editing=pg.locator('button[data-group-value="editing"]');editing.click();expect(editing).to_have_attribute('aria-pressed','true');c=open_cat()
  panel=pg.locator('.right-panel');edit_id=panel.locator('#right-tab-edit');expect(panel.get_by_role('tab',name='編集',exact=True)).to_have_count(1);expect(panel.get_by_role('tab',name='情報',exact=True)).to_have_count(0);expect(edit_id).to_have_text('編集');expect(edit_id).to_have_attribute('aria-selected','true')
  ck('editing-mode-restores-public-edit-tab-same-id-information-label-absent',True)
  q=c.locator('input[data-catalog-search]');support=c.get_by_role('combobox',name='卓上設置先',exact=True);expect(support).to_be_enabled();support.select_option(SUPPORT)
  q.fill('SSC-05MSD');bad=c.locator('[data-asset-preset="'+INSUFFICIENT+'"]');expect(bad).to_have_count(1);bad.press('Enter')
  alert=pg.get_by_role('dialog',name='指定した支持面に卓上機器を配置できません',exact=True);expect(alert).to_be_visible();expect(alert.get_by_text('卓上機器は追加せず、既存図面は変更していません。',exact=True)).to_be_visible();screen('support-refusal');alert.get_by_role('button',name='閉じる',exact=True).click();expect(alert).to_be_hidden()
  ck('search-filter-readonly-refusal-no-write',sha(save_one('refused'))==sha(before))
  c=open_cat();q=c.locator('input[data-catalog-search]');support=c.get_by_role('combobox',name='卓上設置先',exact=True);support.select_option(SUPPORT);q.fill('HR-120BT');floor=c.locator('[data-asset-preset="'+FLOOR+'"]');expect(floor).to_have_count(1);floor.press('Enter');settle()
  s['floorAdded']=test_floor(json.loads(before.read_text()),json.loads(save_one('floor-added').read_text()));ck('floor-explicit-host-ignored-geometry-exact',True);undo();ck('floor-undo-raw-exact',sha(save_one('floor-undo'))==sha(before))
  c=open_cat();q=c.locator('input[data-catalog-search]');support=c.get_by_role('combobox',name='卓上設置先',exact=True);support.select_option(SUPPORT);q.fill('M-822E');row=c.locator('[data-asset-preset="'+STOVE+'"]');expect(row).to_have_count(1);row.press('Enter');settle()
  s['tabletopAdded']=test_added(json.loads(before.read_text()),json.loads(save_one('tabletop-added').read_text()));ck('tabletop-explicit-host-geometry-exact',True);undo();ck('tabletop-undo-raw-exact',sha(save_one('tabletop-undo'))==sha(before))
  # Existing locked fixture behavior is compared, not redefined.
  close_drawer();item=pg.locator('#floorplan-editor-fixture-'+SUPPORT);item.click();expect(item).to_have_attribute('aria-pressed','true');right('編集');btn('什器をロック').click();expect(btn('什器のロックを解除')).to_be_visible();c=catalog();summary=c.locator(':scope > summary')
  if c.get_attribute('open')is not None:summary.click()
  if isB:b_direct().click()
  else:pg.keyboard.press('/')
  q=c.locator('input[data-catalog-search]');expect(q).to_be_focused();q.fill('HR-120BT');s['lockedSelection']=rowsem(c);ck('locked-selection-searchable',True);undo();ck('locked-selection-undo-raw-exact',sha(save_one('lock-undo'))==sha(before))
  s['fitAfter']=fit();ck('fit-before-after-exact',s['fitBefore']==s['fitAfter'])
  s['ordinaryAfter']=bundle('after');ck('ordinary-six-raw-before-after-exact',s['ordinaryBefore']==s['ordinaryAfter']);screen('ordinary-after-full-nontarget')
  ck('no-AOP3-opening-fontpack-request-without-action',not s['openingFontPackRequests']);ck('no-page-errors',not s['errors']);s['pass']=True
 finally:
  write(d/'receipt.json',s);ctx.close()

def run_routes(browser,a,origin,inp,armout,isB,arm):
    for selected in (False,True):
     for initially_open in (False,True):
      for route in ('mouse','slash'):
       key=('selected' if selected else 'none')+'-'+('open' if initially_open else 'closed')+'-'+route;d=armout/key;d.mkdir();case={'setup':[],'actions':[],'snapshots':{},'success':False};arm['cases'][key]=case
       ctx=browser.new_context(viewport={'width':a.width,'height':{1440:900,390:844,320:720}[a.width]},device_scale_factor=1,has_touch=a.width<1440,reduced_motion='reduce',accept_downloads=True)
       ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith((origin+'/','blob:','data:')) else r.abort())
       pg=ctx.new_page();pg.clock.set_fixed_time(CLOCK);pg.set_default_timeout(25000);errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
       def button(n,scope=pg):return scope.get_by_role('button',name=n,exact=True)
       def close_drawer():
        for cls,n in (('.sidebar','条件パネルを閉じる'),('.right-panel','編集パネルを閉じる')):
         x=pg.locator(cls+'[role="dialog"]')
         if x.count() and x.is_visible():button(n,x).click();expect(x).to_be_hidden();pg.locator('.panel-scrim').wait_for(state='hidden')
       def right(tab):
        z=pg.locator('.right-panel')
        if not z.is_visible():close_drawer();button('編集パネルを開く').click();expect(z).to_be_visible()
        z.get_by_role('tab',name=tab,exact=True).click();return z
       def settle():
        pg.evaluate('async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))}')
        pg.wait_for_timeout(140)
       def m():return pg.evaluate(MEASURE,SELECTORS)
       def snap(tag):
        settle();case['snapshots'][tag]=m();retain=route=='mouse'and not initially_open and tag in ('start','after-summary','focused');case.setdefault('screenshots',{})[tag]=screenshot_record(pg,d/(tag+'.png'),retain);return case['snapshots'][tag]
       def action_click(which,log):
        b=m()[which];assert b and b['pointer'], ('target-not-hit-testable',which)
        pt=b['pointer'];before=m();pg.mouse.click(pt['x'],pt['y']);settle();log.append({'kind':'click','target':which,'point':pt,'before':before,'after':m()})
       def nudge(which,log,target_top=None):
        # Use the actual nested scrollport beneath the pointer; no forced DOM scrolling.
        for i in range(16):
         z=m();b=z[which];assert b and b['r']['h']>0,('missing-target',which)
         if b['full'] and (target_top is None or abs(b['r']['y']-target_top)<2):return True
         c=b['clip'];body=z['body']['r'];x=(max(c['x'],body['x'])+min(c['right'],body['right']))/2;y=(max(c['y'],body['y'])+min(c['bottom'],body['bottom']))/2
         assert x>=0 and y>=0 and x<a.width and y<{1440:900,390:844,320:720}[a.width],('no scrollport',which,c,body)
         goal=target_top if target_top is not None else c['y']+12
         delta=b['r']['y']-goal if target_top is not None or b['r']['y']<c['y'] else b['r']['bottom']-c['bottom']+12
         if not delta:delta=32
         delta=max(-520,min(520,round(delta)))
         if not delta:delta=1
         pg.mouse.move(x,y);pg.mouse.wheel(0,delta);settle();after=m();entry={'kind':'wheel','for':which,'point':[x,y],'delta':delta,'before':z,'after':after,'ownerDeltas':{k:after[k]['top']-z[k]['top'] for k in ('body','panel')}};log.append(entry)
         if not any(entry['ownerDeltas'].values()):return bool(after[which]['full'])
        return bool(m()[which]['full'])
       try:
        pg.goto(origin+'/',wait_until='domcontentloaded');right('出力');pg.locator('input[type=file][accept*="json"]').set_input_files(str(inp));button('読み込んで置き換える').click();close_drawer();pg.locator('button[data-group-value="plan"]').click();button('図面全体を表示').click();settle()
        if selected:
         item=pg.locator('#floorplan-editor-fixture-'+SUPPORT);expect(item).to_be_visible();item.click();expect(item).to_have_attribute('aria-pressed','true')
        else:
         pg.locator('svg.editor2d-svg').focus();pg.keyboard.press('Escape')
        right('編集');settle();initial=snap('natural')
        assert initial['selected']==(['floorplan-editor-fixture-'+SUPPORT] if selected else []), ('selected-state',initial['selected'])
        assert not initial['open'] and initial['query']==''
        # Prep initial state using public pointer, then reacquire heading with actual wheels.
        if initially_open:
         assert nudge('summary',case['setup']);action_click('summary',case['setup']);assert m()['open']
        target=m()['heading']['clip']['y']+12
        assert nudge('heading',case['setup'],target),('heading is not fully reachable',m()['heading'])
        start=snap('start');assert start['heading']['full'] and start['open']==initially_open
        assert pg.locator('[data-role="tenant-fixed-authoring"], [data-role="tenant-fixed-form"], [data-role="tenant-fixed-reference-receipt"], [data-role="noodle-combustible-reference"]').count()==0
        case['startTargetY']=target;case['startHeadingAbsoluteY']=start['heading']['r']['y']
        if isB:
         z=start['direct'];assert z and z['full'] and min(z['r']['w'],z['r']['h'])>=44 and start['directLabel']=='実寸プリセット検索を開く' and '検索' in start['directText'] and '/' in start['directText'],('B-direct-not-fully-hit44',z,start['directText'])
        else:assert start['direct'] is None
        if route=='slash':
         # Pointer acquisition leaves focus on non-editable tab/summary; keyboard is an independent control.
         assert start['focus']['tag'] not in ('INPUT','TEXTAREA','SELECT')
         pg.keyboard.press('/');settle();case['actions'].append({'kind':'key','key':'/','before':start,'after':m()})
        else:
         if isB and not start['open']:
          action_click('direct',case['actions'])
         else:
          if not start['open']:
           if not start['summary']['full']:assert nudge('summary',case['actions'])
           action_click('summary',case['actions']);assert m()['open']
           snap('after-summary')
          if not m()['search']['full']:assert nudge('search',case['actions'])
          if not m()['search']['focus']:action_click('search',case['actions'])
        end=snap('focused');assert end['open'] and end['search']['full'] and end['search']['focus'],('focus-not-visible',end)
        assert end['query']=='' and end['rows']==157
        pg.keyboard.type('HR-120BT');expect(pg.locator('[data-asset-preset="hoshizaki-hr120bt-handle683"]')).to_have_count(1);typed=snap('typed');assert typed['search']['focus'] and typed['query']=='HR-120BT'
        pg.keyboard.press('Escape');end_clear=snap('clear');assert end_clear['query']=='' and end_clear['search']['focus'] and end_clear['rows']==157
        case['success']=True;case['pointerClicks']=sum(x['kind']=='click' for x in case['actions']);case['measuredWheels']=sum(x['kind']=='wheel' for x in case['actions']);case['totalActions']=len(case['actions']);case['searchAbsoluteY']=end['search']['r']['y'];case['searchFullyVisible']=True
        assert not errors,errors
       finally:
        case_compact(d,case);ctx.close()
    pairs={}
    for state in ('none-closed','none-open','selected-closed','selected-open'):
     l=arm['cases'][state+'-mouse'];r=arm['cases'][state+'-slash'];lm=l['snapshots']['start'];rm=r['snapshots']['start'];pairs[state]={'headingYDelta':lm['heading']['r']['y']-rm['heading']['r']['y'],'bodyTopDelta':lm['body']['top']-rm['body']['top'],'panelTopDelta':lm['panel']['top']-rm['panel']['top'],'mouseClicks':l['pointerClicks'],'mouseWheels':l['measuredWheels'],'slashActions':r['totalActions'],'absoluteSearchYMouse':l['searchAbsoluteY'],'absoluteSearchYSlash':r['searchAbsoluteY'],'sameStart':abs(lm['heading']['r']['y']-rm['heading']['r']['y'])<=1 and lm['body']['top']==rm['body']['top'] and lm['panel']['top']==rm['panel']['top']}
    arm['paired']=pairs
    # In the closed state, one old pointer activation already reaching focused search falsifies the proposed shortcut deficit.
    # Open state is measured but is a control: any existing one-click open-state route is NOT a claimed benefit.
    arm['admitClosedWorkflow']=all(v['sameStart'] and ((v['mouseClicks']==1 and v['mouseWheels']==0) if isB else v['mouseClicks']>=2) and v['slashActions']==1 for k,v in pairs.items() if k.endswith('-closed')) and all(v['sameStart'] and v['slashActions']==1 and (not k.endswith('-open') or v['mouseClicks']==1 and v['mouseWheels']==0) for k,v in pairs.items())
    assert arm['admitClosedWorkflow'],('route-admission',pairs)
    arm['pass']=all(v['success'] for v in arm['cases'].values()) and all(v['sameStart'] for v in pairs.values());assert arm['pass']

def main():
 p=argparse.ArgumentParser();p.add_argument('--workspace',type=Path,required=True);p.add_argument('--width',type=int,choices=[1440,390,320],required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--b-index-sha',required=True);p.add_argument('--b-dist-digest',required=True);a=p.parse_args()
 w=a.workspace.resolve();stages={'A0':w/'floorplan-recovered-repo','B':w/'catalog-direct-search-bl022-clearance-adopted1164','A1':w/'floorplan-recovered-repo'};inp=w/'catalog-thumbnail-v2-1090-actual-1440-2115/B/before.json';chrome=w/'restore-browser/chromium/chromium'
 assert a.out.parent.resolve()==w and not a.out.exists() and not a.out.is_symlink()
 proof_path=stages['B']/'direct-search-bl022-clearance-source-only-proof.json';proof=json.loads(proof_path.read_text());assert proof['baseCommit']==BASE_COMMIT and proof['baseTree']==BASE_TREE and proof['baseSourceDigest']==PINNED_INVENTORIES['src'][1]and proof['baseIndex']==DIST_SHA and proof['candidateSourceDigest']==B_SRC[1]and proof['exactDelta']==DELTA and proof['candidateStage']==str(stages['B'])
 controlled_path=w/'catalog-direct-search-bl022-clearance-controlled-triad-1440/report.json';controlled=json.loads(controlled_path.read_text());assert controlled['baseCommit']==BASE_COMMIT and controlled['baseTree']==BASE_TREE and controlled['controlledComparisonPass']and controlled['result']=='A0_B_A1_FULL_VIEWPORT_EXACT_CONTROLLED_CONTEXT_ONLY'and controlled['sourceDataDistUnchanged']and controlled['BIndex']==a.b_index_sha and controlled['BDist']==a.b_dist_digest and all(v['pixels']['same']and v['rawOrdinarySixExact']and v['domExact']and v['platformFontsExact']for v in controlled['cross'].values())
 assert sha(inp)==INPUT_SHA and sha(chrome)==CHROME_SHA and re.fullmatch('[0-9a-f]{64}',a.b_index_sha) and re.fullmatch('[0-9a-f]{64}',a.b_dist_digest) and a.b_index_sha!=DIST_SHA and a.b_dist_digest!=PINNED_INVENTORIES['dist'][1]
 def srcmap(stage):return {str(x.relative_to(stage)):sha(x)for x in(stage/'src').rglob('*')if x.is_file()}
 amap=srcmap(stages['A0']);bmap=srcmap(stages['B']);assert {k:{'before':amap.get(k),'after':bmap.get(k)}for k in amap.keys()|bmap.keys()if amap.get(k)!=bmap.get(k)}==DELTA
 source_before={k:inventory(stages[k])for k in stages};assert source_before['A0']==source_before['A1']==PINNED_INVENTORIES
 assert source_before['B']['src']==B_SRC and source_before['B']['assets/public/scripts']==PINNED_INVENTORIES['assets/public/scripts'] and source_before['B']['dist']==(7,a.b_dist_digest)
 assert sha(stages['A0']/'dist/index.html')==DIST_SHA and sha(stages['B']/'dist/index.html')==a.b_index_sha
 a.out.mkdir();report={'scope':'Independent current A0/B/A1 positive direct-search UI, native input/keyboard, ordinary-six/source. Controlled output triad separately exact. Original message-visible full-frame pixel gate remains strict independent HOLD/PASS, no global pixel-identical/adoption claim. Compact raw receipts losslessly gzip; predeclared selected screenshots retained.','width':a.width,'baseCommit':BASE_COMMIT,'baseTree':BASE_TREE,'A0Index':DIST_SHA,'BIndex':a.b_index_sha,'inventoryBefore':source_before,'exactSourceDelta':DELTA,'input':INPUT_SHA,'runner':sha(Path(__file__)),'priorBKActualArchive':'a82fa76f5511e0074a5735c6dd3089594d3c11f9','priorV2TerminalA0HoldArchive':'a1729fceeb548d9086262afb06eedf43f5e175fd','priorV2TerminalA0HoldReportSHA256':'faea2edb38473da9fe75c1bb454427404ca38af490c0f83616f14bd98651ad25','historicalEquipmentStageProofGit':'adc4a138b23817c6df4cf2c3d72238db133a6abf','conditionalStageProofSHA256':sha(proof_path),'controlledTriadReportSHA256':sha(controlled_path),'controlledTriadArchive':'f52f79b8e53c9c5b0271ef0a312978ef18447983','currentControlledA0Archive':'65197e61713384add22ed360fe3a01cbafb6487a','originalV3HoldArchive':'d9125e634acc996aa825079a884dc14a2ddcaa3e','arms':{},'cross':{},'positiveScopePass':False,'messageVisiblePixelOutcome':'PENDING','pass':False}
 class Quiet(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*_):pass
 servers={}
 try:
  for k in ('A0','B'):
   srv=socketserver.ThreadingTCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(stages[k]/'dist')));threading.Thread(target=srv.serve_forever,daemon=True).start();servers[k]=srv
  with sync_playwright()as pw:
   browser=pw.chromium.launch(executable_path=str(chrome),headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage']);assert browser.version=='158.0.8127.0'
   try:
    for lane in ('A0','B','A1'):
     armout=a.out/lane;armout.mkdir();arm={'cases':{},'pass':False};report['arms'][lane]=arm;isB=lane=='B';origin='http://127.0.0.1:'+str(servers['B' if isB else 'A0'].server_address[1])
     run_routes(browser,a,origin,inp,armout,isB,arm);semantic(browser,a,origin,inp,armout,isB,arm);write(armout/'arm-summary.json',{'pass':arm['pass'],'paired':arm['paired'],'semanticChecks':arm['semantic']['checks'],'semanticPass':arm['semantic']['pass']})
   finally:browser.close()
  x=report['arms'];cross=report['cross']
  def ck(k,v):cross[k]=bool(v);report_compact(a.out,report);assert v,k
  ck('A0-A1-route-repeat-exact',x['A0']['paired']==x['A1']['paired'])
  for state in ('none-closed','none-open','selected-closed','selected-open'):
   for route in ('mouse','slash'):
    name=state+'-'+route;z0=x['A0']['cases'][name]['snapshots']['start'];z1=x['A1']['cases'][name]['snapshots']['start'];zB=x['B']['cases'][name]['snapshots']['start']
    ck(name+'-A0-A1-heading-start-exact',z0==z1)
    ck(name+'-B-header-block-not-taller',zB['headingBlock'] is not None and z0['headingBlock'] is not None and zB['headingBlock']<=z0['headingBlock']+.01)
    if state.endswith('-closed')and route=='mouse':
     ck(name+'-B-explicit-1-click-0-wheel',x['B']['cases'][name]['pointerClicks']==1 and x['B']['cases'][name]['measuredWheels']==0 and x['A0']['cases'][name]['pointerClicks']>=2 and x['A1']['cases'][name]['pointerClicks']>=2)
  # All existing catalog controls/model/support/source/AX and actual world changes
  # are compared to current A0, not historical metrics/tenant/host evidence.
  s0=x['A0']['semantic']
  for lane in ('B','A1'):
   z=x[lane]['semantic']
   for tag in ('initial','existingAX','categoryFiltered','generic','builtin','reopened','thumbs','readOnly','lockedSelection','floorAdded','tabletopAdded','fitBefore','fitAfter','ordinaryBefore','ordinaryAfter'):
    ck(lane+'-semantic-'+tag+'-exact',z[tag]==s0[tag])
   ck(lane+'-source-thumb-network-counts-exact',sorted(z['requests'])==sorted(s0['requests']))
   for tag in ('ordinary-before-full-nontarget','ordinary-after-full-nontarget'):
    px=strict_same_pixels(a.out/'A0'/'semantic'/(tag+'.png'),a.out/lane/'semantic'/(tag+'.png'));cross[lane+'-'+tag+'-pixels']=px;cross[lane+'-'+tag+'-strict-exact']=px['same'];report_compact(a.out,report)
  report['positiveScopePass']=all(z['pass']and z['semantic']['pass']for z in x.values())and all(v is True for k,v in cross.items()if '-full-nontarget-'not in k)
  strict_pixels=[v for k,v in cross.items()if k.endswith('-full-nontarget-strict-exact')];assert len(strict_pixels)==4;report['messageVisiblePixelOutcome']='PASS_EXACT'if all(strict_pixels)else'HOLD_STRICT_EXACT';report['pass']=report['positiveScopePass']and report['messageVisiblePixelOutcome']=='PASS_EXACT';report['result']='POSITIVE_SCOPE_PASS_MESSAGE_VISIBLE_'+report['messageVisiblePixelOutcome']if report['positiveScopePass']else'POSITIVE_SCOPE_HOLD'
 except BaseException as e:report['fatal']=repr(e);raise
 finally:
  for srv in servers.values():srv.shutdown();srv.server_close()
  report['inventoryAfter']={k:inventory(stages[k])for k in stages};report['allSourceDataDistUnchanged']=report['inventoryAfter']==source_before
  if not report['allSourceDataDistUnchanged']:report['pass']=False;report['positiveScopePass']=False;report['fatal']='source/data/dist changed during observation'
  report_compact(a.out,report);print(json.dumps({'pass':report['pass'],'positiveScopePass':report['positiveScopePass'],'messageVisiblePixelOutcome':report['messageVisiblePixelOutcome'],'width':a.width,'routePairs':{k:v.get('paired')for k,v in report['arms'].items()},'semanticChecks':{k:len(v.get('semantic',{}).get('checks',{}))for k,v in report['arms'].items()},'cross':report['cross'],'fatal':report.get('fatal')},ensure_ascii=False))
if __name__=='__main__':main()
