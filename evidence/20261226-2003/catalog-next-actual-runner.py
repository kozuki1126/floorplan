"""Public app catalog UI A/B/A for actual density. UI-only phase deliberately not full admission."""
import argparse,functools,hashlib,http.server,json,re,socketserver,threading,traceback
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from PIL import Image, ImageChops
P=argparse.ArgumentParser();P.add_argument('--out',type=Path,required=True);P.add_argument('--width',type=int,choices=[320,390,1440],required=True);P.add_argument('--ui-only',action='store_true');a=P.parse_args();D=Path(__file__).resolve().parent;pin=json.loads((D/'source-pins.json').read_text());h=lambda x:hashlib.sha256(x.read_bytes()).hexdigest();A=Path(pin['base']);B=Path(pin['candidate']);O=a.out;O.mkdir(parents=True,exist_ok=False);src=Path(pin['input']);chrome=Path(pin['chrome']);assert h(chrome)==pin['chromeSha'] and h(src)==pin['inputSha'];
for name,stage in [('base',A),('candidate',B)]:
 assert h(stage/'dist/index.html')==pin[name+'Build'];actual={str(f.relative_to(stage)):h(f)for k in ['src','assets','scripts','public']for f in (stage/k).rglob('*')if f.is_file()};assert actual==pin[name+'Files']
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
servers={}
for arm,stage in [('A0',A),('B',B),('A1',A)]:
 s=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(stage/'dist')));threading.Thread(target=s.serve_forever,daemon=True).start();servers[arm]=s
R={'status':'HOLD','scope':'UI only, JSON invariance; NOT full seven-output admission'if a.ui_only else'full catalog actual UI and seven outputs','width':a.width,'arms':{},'cross':{}}
def persist():(O/'receipt.json').write_text(json.dumps(R,ensure_ascii=False,indent=2)+'\n')
NORMAL={'json':'JSON プロジェクト保存','svg':'SVG図面','dxf':'DXF','pdf':'A3設計図PDF','csv':'什器表CSV','spec.csv':'仕様根拠CSV','zones.csv':'面積表CSV'}
try:
 with sync_playwright() as pw:
  br=pw.chromium.launch(executable_path=str(chrome),headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage']);assert br.version=='158.0.8127.0'
  try:
   for arm in ['A0','B','A1']:
    sub=O/arm;sub.mkdir();r={'checks':{},'errors':[],'metrics':{},'exports':{}};R['arms'][arm]=r;origin=f'http://127.0.0.1:{servers[arm].server_address[1]}';width=a.width;height={320:720,390:844,1440:900}[width];ctx=br.new_context(viewport={'width':width,'height':height},device_scale_factor=1,has_touch=width<1000,accept_downloads=True,reduced_motion='reduce');pg=ctx.new_page();pg.clock.set_fixed_time('2026-12-26T04:35:00.000Z');pg.set_default_timeout(20000);pg.on('pageerror',lambda e:r['errors'].append(str(e)));ctx.route('**/*',lambda q:q.continue_()if q.request.url.startswith(origin+'/')or q.request.url.startswith(('blob:','data:'))else q.abort())
    def ck(k,v):r['checks'][k]=bool(v);assert v,k
    def btn(name,scope=None):return (scope or pg).get_by_role('button',name=name,exact=True)
    def drawer_close():
     for cl,label in (('.sidebar','条件パネルを閉じる'),('.right-panel','編集パネルを閉じる')):
      x=pg.locator(cl+'[role="dialog"]')
      if x.count()and x.is_visible():btn(label,x).click();expect(x).to_be_hidden()
    def right(tab):
     drawer_close();x=pg.locator('.right-panel')
     if not x.is_visible():btn('編集パネルを開く').click();expect(x).to_be_visible()
     x.get_by_role('tab',name=tab,exact=True).click();return x
    def dl(prefix):
     panel=right('出力').locator('[data-role="standard-plan-exports"]');out={}
     for key,label in NORMAL.items():
      if a.ui_only and key!='json':continue
      loc=panel.get_by_role('button',name=re.compile('^'+re.escape(label)));expect(loc).to_have_count(1)
      with pg.expect_download(timeout=65000)as ev:loc.click()
      f=sub/(prefix+'.'+key);ev.value.save_as(str(f));out[key]=h(f);r['exports'][f.name]=out[key]
     return out
    def settle():pg.evaluate('async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))}')
    def measure(tag,c):
     settle();m=c.evaluate("""e=>{const body=document.querySelector('#right-tabpanel'),list=e.querySelector('#asset-preset-results'),filter=e.querySelector('.asset-filter'),legend=e.querySelector('.asset-catalog-availability-keys'),rect=q=>{const b=q.getBoundingClientRect();return [b.x,b.y,b.width,b.height,b.right,b.bottom]},lr=rect(list),br=rect(body);const opaqueBg=q=>{for(let z=q;z;z=z.parentElement){const c=getComputedStyle(z).backgroundColor;if(/^rgb\(/.test(c)||/^rgba\([^)]*, 1\)$/.test(c))return c;}return null;};const rows=[...list.querySelectorAll('[data-asset-preset]')].map(q=>{const z=q.querySelector('.asset-availability'),box=rect(q),text=[...q.querySelectorAll('.asset-preset-name,.asset-preset-model,.asset-preset-size,.asset-availability')].map(x=>{const range=document.createRange();range.selectNodeContents(x);return{class:x.className,text:x.textContent,rects:[...range.getClientRects()].filter(w=>w.width&&w.height).map(w=>[w.x,w.y,w.right,w.bottom]),font:getComputedStyle(x).fontSize}});return{id:q.dataset.assetPreset,available:q.dataset.assetAvailability,disabled:q.disabled,tab:q.tabIndex,aria:q.getAttribute('aria-label'),title:q.title,label:z.textContent,sourceLabel:z.dataset.catalogFullLabel||z.textContent,presentation:z.dataset.catalogAvailabilityPresentation||'literal',badgeTitle:z.title,native:z.dataset.native,glyph:z.querySelector('svg')?.getAttribute('class')||null,box,text,overflow:q.scrollWidth>q.clientWidth+1,visible:box[1]>=Math.max(lr[1],br[1],0)-.25&&box[5]<=Math.min(lr[5],br[5],innerHeight)+.25};});return{count:e.querySelector('#asset-result-count').textContent,filter:rect(filter),list:lr,listScroll:list.scrollHeight,listClient:list.clientHeight,listHorizontal:[list.scrollWidth,list.clientWidth],combined:rect(filter)[3]+list.scrollHeight,legend:legend?{text:legend.textContent,box:rect(legend),glyphs:[...legend.querySelectorAll('svg')].map(q=>q.getAttribute('class')),font:getComputedStyle(legend).fontSize,overflow:legend.scrollWidth>legend.clientWidth,interactive:legend.querySelectorAll('button,a,[role=button]').length,colors:[...legend.querySelectorAll(':scope > span')].map(q=>({foreground:getComputedStyle(q).color,background:opaqueBg(q),box:rect(q)}))}:null,notice:e.querySelector('#asset-catalog-scope').textContent,category:[...filter.querySelectorAll('[data-asset-category]')].map(q=>[q.dataset.assetCategory,q.textContent,q.getAttribute('aria-pressed'),q.tabIndex]),options:[...filter.querySelectorAll('select option')].map(q=>[q.value,q.textContent]),complete:rows.filter(q=>q.visible).length,rows};}""");r['metrics'][tag]=m
     def lum(color):
      assert color and re.fullmatch(r'rgba?\(\d+, \d+, \d+(?:, 1)?\)',color),color
      c=[int(n)/255 for n in re.findall(r'\d+',color)[:3]];c=[v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in c];return sum(v*w for v,w in zip(c,(.2126,.7152,.0722)))
     if m['legend']:
      ratios=[]
      for c in m['legend']['colors']:
       ll=sorted([lum(c['foreground']),lum(c['background'])]);ratios.append((ll[1]+.05)/(ll[0]+.05))
      m['legend']['contrast']=ratios;ck(tag+'-legend-both-contrast-at-least4.5',len(ratios)==2 and min(ratios)>=4.5)
     ck(tag+'-text-range-within-row',all(all(q['box'][0]-1<=rr[0] and rr[2]<=q['box'][4]+1 and q['box'][1]-1<=rr[1] and rr[3]<=q['box'][5]+1 for x in q['text']for rr in x['rects'])for q in m['rows']))
     ck(tag+'-no-horizontal-overflow',m['listHorizontal'][0]<=m['listHorizontal'][1]+1 and not any(q['overflow']for q in m['rows']));ck(tag+'-row-size',all(q['box'][3]>=44-.25 for q in m['rows']) if width<1000 else True);ck(tag+'-notice',m['notice']=='内蔵候補は登録情報の照合のみ。外観・表示・施工は未確認。');return m
    try:
     pg.goto(origin+'/',wait_until='domcontentloaded');right('出力');pg.locator('input[type=file][accept*="json"]').set_input_files(str(src));btn('読み込んで置き換える').click();drawer_close();pg.locator('button[data-group-value="plan"]').click();before=dl('before');x=right('編集');cat=x.locator('details.asset-catalog');expect(cat).to_have_count(1);cat.locator('summary').click();search=cat.locator('input[data-catalog-search]');expect(search).to_be_visible();search.fill('');cat.locator('.asset-filter').scroll_into_view_if_needed();settle();pg.mouse.move(1,1);r.setdefault('screenPanelBounds',{})['catalog-filter']=x.bounding_box();pg.screenshot(path=str(sub/'catalog-filter.png'),caret='initial');cat.locator('#asset-preset-results').scroll_into_view_if_needed();cat.locator('#asset-preset-results').evaluate('e=>e.scrollTop=0');m=measure('all',cat);r.setdefault('screenPanelBounds',{})['catalog-list']=x.bounding_box();pg.screenshot(path=str(sub/'catalog-list.png'),caret='initial');ck('all-large',len(m['rows'])>=40)
     if arm=='B':
      ck('one-legend-and-two-glyphs',m['legend'] is not None and m['legend']['text']=='内蔵実寸3D汎用3D'and len(set(m['legend']['glyphs']))==2 and not m['legend']['overflow'] and m['legend']['interactive']==0);ck('exact-reconstruction',all((('内蔵実寸3D・'if q['presentation']=='builtin'else'汎用3D・'if q['presentation']=='generic'else'')+q['label'])==q['sourceLabel'] for q in m['rows']))
     else:ck('baseline-literal',m['legend'] is None and all(q['presentation']=='literal' for q in m['rows']))
     search.fill('MIH-02C');settle();one=measure('single',cat);ck('literal-small',1<=len(one['rows'])<8 and one['legend']is None and all(q['presentation']=='literal'for q in one['rows']));search.press('ArrowDown');ck('keyboard-focus',pg.evaluate('document.activeElement?.dataset.assetPreset')==one['rows'][0]['id']);search.focus();search.press('Escape');expect(search).to_have_value('');rest=measure('restored',cat);ck('roster-after-filter-exact',[q['id']for q in rest['rows']]==[q['id']for q in m['rows']]);drawer_close();pg.locator('button[data-group-value="viewing"]').click();pg.wait_for_function("document.querySelector('button[data-group-value=viewing]')?.getAttribute('aria-pressed')==='true'");rx=right('情報');rc=rx.locator('details.asset-catalog')
     if rc.get_attribute('open') is None:rc.locator('summary').click()
     ro=measure('readonly',rc);ck('readonly-disabled-all',len(ro['rows'])>40 and all(q['disabled'] for q in ro['rows']));drawer_close();pg.locator('button[data-group-value="plan"]').click();after=dl('after');ck('source-before-after-raw-exact',before==after);ck('zero-page-errors',not r['errors']);r['status']='PASS';persist()
    except Exception:
     r['failure']=traceback.format_exc();pg.screenshot(path=str(sub/'terminal-HOLD.png'));persist();raise
    finally:ctx.close()
  finally:br.close()
  def cross(k,v):R['cross'][k]=bool(v);assert v,k
  def sem(m):return [{k:q[k]for k in ['id','available','disabled','tab','aria','title','sourceLabel','badgeTitle','native']}for q in m['rows']]
  for tag in ['all','single','restored','readonly']:
   aa,bb,cc=(R['arms'][arm]['metrics'][tag]for arm in ['A0','B','A1']);cross(tag+'-A0-A1-exact',aa==cc);cross(tag+'-B-semantic-exact',sem(aa)==sem(bb) and aa['category']==bb['category'] and aa['options']==bb['options']);cross(tag+'-same-fonts',all([x['font']for x in aq['text']]==[x['font']for x in bq['text']]for aq,bq in zip(aa['rows'],bb['rows'])))
   if tag=='single':cross('single-small-exact',aa==bb)
  R['pixelRestoration']={}
  for name in ['catalog-filter','catalog-list']:
   p0=R['arms']['A0']['screenPanelBounds'][name];p1=R['arms']['A1']['screenPanelBounds'][name];cross(name+'-panel-bounds-A0-A1-exact',p0==p1);clip=(max(0,round(p0['x'])),max(0,round(p0['y'])),min(a.width,round(p0['x']+p0['width'])),min({320:720,390:844,1440:900}[a.width],round(p0['y']+p0['height'])))
   im0=Image.open(O/'A0'/(name+'.png')).convert('RGB');im1=Image.open(O/'A1'/(name+'.png')).convert('RGB');d=ImageChops.difference(im0,im1);panel=d.crop(clip);bbox=d.getbbox();R['pixelRestoration'][name]={'fullDiffBoundingBox':bbox,'fullDiffPixels':sum(any(p)for p in d.getdata()),'fullMaxChannelDelta':max(v for p in d.getdata() for v in p),'targetPanelRoi':clip,'panelDiffPixels':sum(any(p)for p in panel.getdata())};cross(name+'-target-panel-pixels-A0-A1-exact',panel.getbbox() is None)
  aa,bb=(R['arms'][arm]['metrics']['all']for arm in ['A0','B']);R['density']={'A0':aa['combined'],'B':bb['combined'],'delta':bb['combined']-aa['combined'],'complete':[aa['complete'],bb['complete']]};cross('effective-height-gate',aa['combined']-bb['combined']>=(80 if a.width==320 else 0));cross('visible-count-not-worse',bb['complete']>=aa['complete']);cross('raw-cross-exact',R['arms']['A0']['exports']==R['arms']['A1']['exports']==R['arms']['B']['exports']);R['status']='PASS_UI_ONLY'if a.ui_only else'PASS';persist()
except Exception:R['failure']=traceback.format_exc();persist();raise
finally:
 for s in servers.values():s.shutdown()
