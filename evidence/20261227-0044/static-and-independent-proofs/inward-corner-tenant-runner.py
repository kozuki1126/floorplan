"""Independent NEW inward-only four solid dual-tone corner witness UI/JSON-only trial. Old V7 phase-count HOLD preserved. No candidate pixels during authoring.
Root executes A0 -> B -> A1, stop on first genuine hold. Outputs always fresh.
No arbitrary masks, no tolerance, no legacy hold reclassification.
"""
import argparse,functools,hashlib,http.server,json,math,re,socketserver,sys,threading,time
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright,expect

W=Path(__file__).resolve().parent.parent
PIN={
'A0':('tenant-exhaust-prospective-if-tre-adopted','2b1022adb2990a9bd338fec7e1f4bc43a29667671a6f44860aa87338011321d8','8342a5bf6f32863bfa32af5b1c429ed4260f0077eb8cca8fe44af2c0accab58d'),
'B':('inward-corners-prospective-if-tenant-adopted','3d6481525483b13b068da78909d4b48a7fec11f5eac4ea0bce6bf404b0598daf','4e95e824b17013eb3e10abded9b8a1af6a992b953f09390cf328404f31e80b6b')}
CASES={
'hr':('hoshizaki-hr120bt-handle683-added.json','4bede6710c56927b21c72aed0263ddbab81ed1200fc88540edb3ed53fea2a552','fix_my3xe8tc_1ffigj',1.2,.683,90),
'white':('storeexpress-61-830-18-1-white-smalltop-open-h1100-added.json','907615f40e783317d771afd92fc994df5aa7b3642b82f0e92e8133ce4ab62a29','fix_my3xe8tc_1g9niu',1.2,.6,90),
'dark':('before.json','f7ada5f6946f7f48a1de9b8ad976278268f65e3b6a1519db4494b8012dea0cfb','fixture-bakery-equipment-line-checkout1',1.2,.6,0),
'narrow':('before.json','f7ada5f6946f7f48a1de9b8ad976278268f65e3b6a1519db4494b8012dea0cfb','fixture-bakery-equipment-line-cart1',.495,.62,0),
'rotate':('hoshizaki-hr120bt-handle683-added.json','4bede6710c56927b21c72aed0263ddbab81ed1200fc88540edb3ed53fea2a552','fix_my3xe8tc_1ffigj',1.2,.683,90)}
CLOCK='2026-12-26T04:35:00.000Z'
def sha(f):return hashlib.sha256(f.read_bytes()).hexdigest()
def save_json(f,d):
 with f.open('x') as q:json.dump(d,q,ensure_ascii=False,indent=2)
def near(a,b,eps=1e-7):return all(abs(x-y)<eps for x,y in zip(a,b)) and len(a)==len(b)
def points(f):
 cx=f['x']+f['width']/2;cy=f['y']+f['depth']/2;t=math.radians(f['rotation']);c=math.cos(t);s=math.sin(t)
 return [[cx+x*c-y*s,cy+x*s+y*c]for x,y in [(-f['width']/2,-f['depth']/2),(f['width']/2,-f['depth']/2),(f['width']/2,f['depth']/2),(-f['width']/2,f['depth']/2)]]
def trans(m,p):return [m[0]*p[0]+m[2]*p[1]+m[4],m[1]*p[0]+m[3]*p[1]+m[5]]
def segdist(p,a,b):
 u=[b[0]-a[0],b[1]-a[1]];l=u[0]**2+u[1]**2;t=((p[0]-a[0])*u[0]+(p[1]-a[1])*u[1])/l;j=max(0,min(1,t))
 return math.hypot(p[0]-a[0]-j*u[0],p[1]-a[1]-j*u[1]),t,math.sqrt(l)
def lum(c):
 def q(v):
  z=v/255;return z/12.92 if z<=.04045 else ((z+.055)/1.055)**2.4
 return .2126*q(c[0])+.7152*q(c[1])+.0722*q(c[2])
def contrast(a,b):
 x,y=sorted((lum(a),lum(b)));return (y+.05)/(x+.05)
def segment_square_dist(a,b,x,y):
 # Exact Euclidean segment-to-closed-square distance, via segment intersection
 # and all endpoint/edge nearest distances. Independent of B.
 def inside(q):return x<=q[0]<=x+1 and y<=q[1]<=y+1
 def cross(u,v):return u[0]*v[1]-u[1]*v[0]
 def intersects(a,b,c,d):
  r=(b[0]-a[0],b[1]-a[1]);s=(d[0]-c[0],d[1]-c[1]);v=(c[0]-a[0],c[1]-a[1]);den=cross(r,s)
  if abs(den)<1e-12:
   return min(segdist(c,a,b)[0],segdist(d,a,b)[0],segdist(a,c,d)[0],segdist(b,c,d)[0])<1e-10
  return 0<=cross(v,s)/den<=1 and 0<=cross(v,r)/den<=1
 if inside(a)or inside(b):return 0
 v=[(x,y),(x+1,y),(x+1,y+1),(x,y+1)]
 z=math.inf
 for i,c in enumerate(v):
  d=v[(i+1)%4]
  if intersects(a,b,c,d):return 0
  z=min(z,segdist(c,a,b)[0],segdist(a,c,d)[0],segdist(b,c,d)[0])
 return z
def independent_corners(v):
 # Source polygon independent actual CTM projection; no application helper.
 w,h=math.dist(v[0],v[1]),math.dist(v[1],v[2])
 guard=min(w,h)>=28-1e-7 and min(math.hypot(w/2-8.5,h/2-3.5),math.hypot(w/2-3.5,h/2-8.5))>=14.95-1e-7
 if not guard:return None
 out=[]
 for i,p in enumerate(v):
  a,b=v[(i+3)%4],v[(i+1)%4];u=[(x-y)/math.dist(a,p)for x,y in zip(a,p)];z=[(x-y)/math.dist(b,p)for x,y in zip(b,p)]
  elbow=[p[j]+3.5*(u[j]+z[j])for j in (0,1)]
  out.append([[elbow[j]+5*u[j]for j in (0,1)],elbow,[elbow[j]+5*z[j]for j in (0,1)]])
 return out
def freeze_mask(geom,im,eligible):
 # Strict OLD perimeter paint protection: selected rectangle 2.2px stroke
 # plus 1AA. No B pixels can expand or reclassify this exclusion.
 if not eligible:return {'pixels':[],'core':[],'corners':None,'negative':True,'rules':'negative controls: full pixel exact'}
 w,h=im.size;v=geom['screenPoints'];corners=independent_corners(v);assert corners
 mask=[];core=[];rad=3.25+math.sqrt(.5)
 arms=[(i,j,corners[i][j],corners[i][j+1])for i in range(4)for j in (0,1)]
 for y in range(max(0,math.floor(min(q[1]for c in corners for q in c)-rad)),min(h,math.ceil(max(q[1]for c in corners for q in c)+rad)+1)):
  for x in range(max(0,math.floor(min(q[0]for c in corners for q in c)-rad)),min(w,math.ceil(max(q[0]for c in corners for q in c)+rad)+1)):
   p=(x+.5,y+.5)
   if any(b[0]-1<=p[0]<=b[4]+1 and b[1]-1<=p[1]<=b[5]+1 for b in geom['controlBoxes']):continue
   if min(segment_square_dist(v[i],v[(i+1)%4],x,y)for i in range(4))<=2.1:continue
   if min(segment_square_dist(a,b,x,y)for i,j,a,b in arms)>3.25:continue
   mask.append([x,y]);ds=[segdist(p,a,b)for i,j,a,b in arms];ix=min(range(len(ds)),key=lambda i:ds[i][0]);d,t,L=ds[ix];corner,arm,_,_=arms[ix]
   if 0<=t<=1 and d<=2.25:core.append({'xy':[x,y],'corner':corner,'arm':arm,'station':t*L,'distance':d,'old':im.getpixel((x,y)),'goldCore':d<=.75,'darkFlank':1.15<=d<=2.25})
 return {'pixels':mask,'core':core,'corners':corners,'negative':False,'rules':'canonical inward L segment-to-pixel-square tube<=3.25, old perimeter selected rect max stroke2.2+AA1 protected exact, text and center guides bbox+AA1 protected exact, no B-derived mask. Fixed core gold d<=.75/dark flank1.15..2.25; both arms individually witnessed.'}
def state(pg,f,rotating=False):
 d=pg.evaluate("""([id,rotating])=>{const svg=document.querySelector('svg.editor2d-svg'),g=svg.querySelector(':scope > g[transform]'),q=svg.querySelector(rotating?'polygon[stroke="#43d8b4"][stroke-width="1.45"]':'polygon[stroke="#ffd34e"][stroke-width="1.45"]'),e=document.getElementById('floorplan-editor-fixture-'+id);if(!svg||!g||!q||!e)throw Error('missing exact selection');const rect=e=>{const q=e.getBoundingClientRect();return[q.x,q.y,q.width,q.height,q.right,q.bottom]},box=e=>{const q=e.getBBox();return[q.x,q.y,q.width,q.height]},m=z=>[z.a,z.b,z.c,z.d,z.e,z.f],attrs=e=>Object.fromEntries([...e.attributes].map(a=>[a.name,a.value])),parents=q.parentElement;const control=[...parents.querySelectorAll('line,circle,text'),...svg.querySelectorAll('text')];return{screen:m(q.getScreenCTM()),ctm:m(q.getCTM()),svgScreen:m(svg.getScreenCTM()),fitTransform:g.getAttribute('transform'),svgBox:rect(svg),gold:attrs(q),goldBBox:box(q),parentBox:box(parents),controlBoxes:control.filter(e=>getComputedStyle(e).visibility!=='hidden').map(rect),controlAttrs:control.map(e=>({a:attrs(e),t:e.textContent})),entity:attrs(e),entityBox:rect(e),extent:[...svg.querySelectorAll('[data-fit-extent=true]')].map(e=>({tag:e.tagName,box:box(e),rect:rect(e)})),selected:[...svg.querySelectorAll('[data-editor-entity][aria-pressed=true]')].map(e=>e.id),active:document.activeElement?.id,hover:[...document.querySelectorAll(':hover')].map(e=>[e.tagName,e.id,e.className?.baseVal??e.className]),witness:[...svg.querySelectorAll('[data-role="selected-fixture-corner-witness"]')].map(e=>({a:attrs(e),box:box(e),pointer:getComputedStyle(e).pointerEvents,lines:[...e.querySelectorAll('polyline')].map(p=>({a:attrs(p),m:m(p.getScreenCTM()),box:box(p),pointer:getComputedStyle(p).pointerEvents}))})),entityRoster:[...svg.querySelectorAll('[data-editor-entity]')].map(e=>({a:attrs(e),rect:rect(e)})),font:document.fonts.status,mode:svg.parentElement.className}}""",[f['id'],rotating])
 raw=[[float(x)for x in z.split(',')]for z in d['gold']['points'].split()]
 expected=points(f);assert len(raw)==4 and all(near(x,y)for x,y in zip(raw,expected)),'independent rotated polygon mismatch'
 d['screenPoints']=[trans(d['screen'],p)for p in expected]
 # Original gold/green perimeter attributes must remain exact A0/B/A1.
 sx=math.hypot(d['screen'][0],d['screen'][1]);sy=math.hypot(d['screen'][2],d['screen'][3])
 assert abs(sx-sy)<1e-7 and abs(d['screen'][0]*d['screen'][2]+d['screen'][1]*d['screen'][3])<1e-7,'nonuniform CTM'
 dash=[float(v)for v in re.split(r'[ ,]+',d['gold']['stroke-dasharray'].strip())]
 assert near([x*sx for x in dash],[6,4]),'legacy perimeter raw dash mismatch'
 return d
def stable(d):return {k:v for k,v in d.items()if k!='witness'}
def ax(cdp):
 rows=cdp.send('Accessibility.getFullAXTree')['nodes']
 def semantic(z):
  if isinstance(z,dict):return {k:semantic(v)for k,v in z.items()if k not in ('backendDOMNodeId','nodeId','parentId','childIds')}
  if isinstance(z,list):return [semantic(v)for v in z]
  return z
 return rows,[semantic({k:e[k]for k in ('role','name','description','value','properties')if k in e})for e in rows if not e.get('ignored')]
def compare_pixels(a,b,freeze):
 assert a.size==b.size
 pa,pb=a.load(),b.load();mask={tuple(x)for x in freeze['pixels']};changed=[];outside=[]
 for y in range(a.height):
  for x in range(a.width):
   if pa[x,y]!=pb[x,y]:
    (changed if (x,y)in mask else outside).append([x,y])
 return changed,outside
def classify(p):
 gold=max(abs(a-b)for a,b in zip(p,(255,211,78)))<=32
 dark=max(abs(a-b)for a,b in zip(p,(24,51,45)))<=32
 return 'gold' if gold and not dark else 'dark' if dark and not gold else 'other'
def colors(tag,b,freeze):
 # A corner qualifies only when both arms witness ACTUAL dark and gold
 # (at adjacent station <=2px, contrast>=3), with >=5 distinct meaningful
 # pixels in each color across its arms. Pale: dark vs old fixture >=3;
 # dark SKU: gold vs old dark source >=3. Never infer from a source token.
 result=[];qualifying=0
 for i in range(4):
  darkXY=set();goldXY=set();arms=[]
  for arm in (0,1):
   samples=[(q,b.getpixel(tuple(q['xy'])))for q in freeze['core']if q['corner']==i and q['arm']==arm]
   dark=[(q,p)for q,p in samples if q['darkFlank']and classify(p)=='dark'and (tag=='dark' or contrast(p,q['old'])>=3)]
   gold=[(q,p)for q,p in samples if q['goldCore']and classify(p)=='gold'and (tag!='dark' or contrast(p,q['old'])>=3)]
   pairs=[]
   for d,dp in dark:
    for g,gp in gold:
     if abs(d['station']-g['station'])<=2 and contrast(dp,gp)>=3:
      darkXY.add(tuple(d['xy']));goldXY.add(tuple(g['xy']));pairs.append({'darkXY':d['xy'],'darkRGB':dp,'goldXY':g['xy'],'goldRGB':gp,'ratio':contrast(dp,gp)})
   arms.append({'arm':arm,'pairCount':len(pairs),'pairs':pairs})
  passed=all(z['pairCount']>=1 for z in arms)and len(darkXY)>=5 and len(goldXY)>=5
  qualifying+=int(passed);result.append({'corner':i,'darkDistinct':len(darkXY),'goldDistinct':len(goldXY),'arms':arms,'pass':passed})
 return {'corners':result,'qualifyingCorners':qualifying,'pass':qualifying>=3}
def main():
 p=argparse.ArgumentParser();p.add_argument('--lane',required=True,choices=['A0','B','A1']);p.add_argument('--out',required=True,type=Path);p.add_argument('--a0',type=Path);p.add_argument('--freeze-sha');p.add_argument('--a0-receipt-sha');p.add_argument('--case',required=True,choices=list(CASES));p.add_argument('--width',type=int,default=1440,choices=[1440,1281,390,320]);a=p.parse_args()
 assert 'PENDING' not in PIN['B'][1], 'build pin not finalized; no actual run allowed'
 assert a.out.parent.resolve()==W and not a.out.exists() and not a.out.is_symlink()
 a.out.mkdir()
 Dname,build,source=PIN['B'if a.lane=='B'else'A0'];D=W/Dname
 assert D.resolve()==D and sha(D/'dist/index.html')==build and sha(D/'src/components/Editor2D.tsx')==source
 assert sha(D/'src/components/Editor2D.test.tsx')==('6d664afea746b42768fccc62fbac1f6fc1da17898bcdb6fa0edf5f1c0a6be3d2' if a.lane=='B' else '0b0452132887e4d1eede10edf19c6a15c37d14df9b05d11d67ccad7bf9785271')
 fname,fsha,ident,fw,fd,rot=CASES[a.case];inp=W/'catalog-thumbnail-v2-1090-actual-1440-2115/B'/fname;assert sha(inp)==fsha
 doc=json.loads(inp.read_text());f=next(x for x in doc['fixtures']if x['id']==ident);assert (f['width'],f['depth'],f['rotation'],f.get('locked'))==(fw,fd,rot,False)
 report={'lane':a.lane,'case':a.case,'width':a.width,'build':build,'source':source,'input':fsha,'runner':sha(Path(__file__)),'scope':'NEW inward-only four corner witnesses UI/JSON ONLY; normal6 + separate A3 and other interaction negatives pending; no certification, old V7 HOLD retained','clock':CLOCK,'checks':{},'pass':False}
 def ck(k,v):report['checks'][k]=bool(v);assert v,k
 if a.lane!='A0':
  assert a.a0 is not None and a.freeze_sha and a.a0_receipt_sha and sha(a.a0/'freeze.json')==a.freeze_sha and sha(a.a0/'receipt.json')==a.a0_receipt_sha
  report['frozenA0Hash']=a.freeze_sha;report['frozenA0ReceiptHash']=a.a0_receipt_sha
  base=json.loads((a.a0/'receipt.json').read_text());freeze=json.loads((a.a0/'freeze.json').read_text())
  assert base['pass'] and base['lane']=='A0' and base['case']==a.case and base['width']==a.width and base['runner']==report['runner'] and base['input']==report['input'] and base['build']==PIN['A0'][1] and base['freezeSha']==sha(a.a0/'freeze.json') and base['selectedSha']==sha(a.a0/'selected.png')
 class Quiet(http.server.SimpleHTTPRequestHandler):
  def log_message(self,*_):pass
 class FixedOriginServer(socketserver.TCPServer):
  allow_reuse_address=True
 # Sequential fresh browser lanes bind the identical localhost origin. A
 # busy port fails before any page is served; never fall back to another URL.
 srv=FixedOriginServer(('127.0.0.1',18749),functools.partial(Quiet,directory=str(D/'dist')));assert srv.server_address==('127.0.0.1',18749)
 threading.Thread(target=srv.serve_forever,daemon=True).start();origin='http://127.0.0.1:18749'
 try:
  with sync_playwright()as pw:
   chrome=W/'restore-browser/chromium/chromium';assert sha(chrome)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
   browser=pw.chromium.launch(executable_path=str(chrome),headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage']);assert browser.version=='158.0.8127.0'
   try:
    ctx=browser.new_context(viewport={'width':a.width,'height':{1440:900,1281:900,390:844,320:720}[a.width]},device_scale_factor=1,has_touch=a.width<=1280,accept_downloads=True,reduced_motion='reduce')
    ctx.route('**/*',lambda q:q.continue_()if q.request.url.startswith(origin+'/')or q.request.url.startswith(('blob:','data:'))else q.abort())
    pg=ctx.new_page();pg.clock.set_fixed_time(CLOCK);pg.set_default_timeout(25000);errors=[];pg.on('pageerror',lambda e:errors.append(str(e)));cdp=ctx.new_cdp_session(pg)
    def btn(name,scope=None):return (pg if scope is None else scope).get_by_role('button',name=name,exact=True)
    def close():
     for cls,label in (('.sidebar','条件パネルを閉じる'),('.right-panel','編集パネルを閉じる')):
      r=pg.locator(cls+'[role="dialog"]')
      if r.count()and r.is_visible():btn(label,r).click();expect(r).to_be_hidden();pg.locator('.panel-scrim').wait_for(state='hidden')
    def right(tab):
     close();r=pg.locator('.right-panel')
     if not r.is_visible():btn('編集パネルを開く').click();expect(r).to_be_visible()
     r.get_by_role('tab',name=tab,exact=True).click();return r
    def download(name):
     r=right('出力').locator('[data-role="standard-plan-exports"]');b=r.get_by_role('button',name=re.compile('^JSON プロジェクト保存'))
     with pg.expect_download(timeout=60000)as ev:b.click()
     ev.value.save_as(str(a.out/name))
    def settle():
     pg.mouse.move(1,1);pg.evaluate('async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))}')
    pg.goto(origin+'/',wait_until='domcontentloaded');right('出力');pg.locator('input[type=file][accept*="json"]').set_input_files(str(inp));btn('読み込んで置き換える').click();close();pg.locator('button[data-group-value="plan"]').click();settle();download('before.json');close();settle()
    btn('図面全体を表示').click();settle();pg.wait_for_timeout(5000)
    svg=pg.locator('svg.editor2d-svg');e=pg.locator('[id="floorplan-editor-fixture-'+ident+'"]');expect(e).to_be_visible()
    # Use pointer on actual transformed body center; no force / direct state.
    bb=e.bounding_box();ck('fixture-visible-center',bb and bb['width']>0 and bb['height']>0)
    if a.case=='rotate':pg.mouse.dblclick(bb['x']+bb['width']/2,bb['y']+bb['height']/2);expect(pg.locator('.editor2d')).to_have_class(re.compile('mode-rotate'))
    else:pg.mouse.click(bb['x']+bb['width']/2,bb['y']+bb['height']/2)
    expect(e).to_have_attribute('aria-pressed','true')
    settle();start=time.monotonic();observations=[]
    for ms in (2500,4000,5000):
     left=ms-1000*(time.monotonic()-start)
     if left>0:pg.wait_for_timeout(left)
     observations.append(state(pg,f,a.case=='rotate'))
    report['observations']=observations;g=observations[-1];ck('fixed-settle-stable-state',all(z==g for z in observations));ck('exact-single-selection',g['selected']==['floorplan-editor-fixture-'+ident]);ck('fonts-loaded',g['font']=='loaded')
    v=g['screenPoints'];corners=independent_corners(v);eligible=corners is not None and a.case!='rotate'
    ck('independent-source-admission-expected',eligible==(a.case not in ('narrow','rotate')))
    ck('old-perimeter-width-round-vector-effect-exact',g['gold']['stroke']==('#43d8b4'if a.case=='rotate'else'#ffd34e')and g['gold']['stroke-width']=='1.45' and g['gold']['stroke-linejoin']=='round' and g['gold']['vector-effect']=='non-scaling-stroke' and 'stroke-dasharray'in g['gold'])
    if a.lane=='B' and eligible:
     ck('one-corner-witness-group',len(g['witness'])==1)
     u=g['witness'][0];ck('group-aria-hidden-pointer-none-no-new-fit',u['a']['aria-hidden']=='true'and u['pointer']=='none'and 'data-fit-extent'not in u['a']and len(u['lines'])==8)
     for i in range(4):
      for j,(role,col,stroke)in enumerate((('selected-fixture-corner-dark','#18332d','4.5'),('selected-fixture-corner-gold','#ffd34e','2'))):
       line=u['lines'][2*i+j];at=line['a'];raw=[[float(k)for k in z.split(',')]for z in at['points'].split()];actual=[trans(line['m'],q)for q in raw]
       ck(f'corner{i}-{role}-exact-projected-source',len(actual)==3 and all(near(a,b)for a,b in zip(actual,corners[i])))
       ck(f'corner{i}-{role}-exact-presentation',at['data-role']==role and at['stroke']==col and at['stroke-width']==stroke and at['fill']=='none'and at['vector-effect']=='non-scaling-stroke'and at['stroke-linejoin']=='round'and at['stroke-linecap']=='round'and line['pointer']=='none'and 'stroke-dasharray'not in at and 'data-fit-extent'not in at and 'data-editor-entity'not in at)
    else:ck('legacy-no-corner-witness',not g['witness'])
    if eligible:
     box=g['svgBox'];ck('inward-ink-safe-viewport',all(max(0,box[0])+3.25<=x<=min(a.width,box[4])-3.25 and max(0,box[1])+3.25<=y<=min({1440:900,1281:900,390:844,320:720}[a.width],box[5])-3.25 for c in corners for x,y in c))
    rawax,report['ax']=ax(cdp);save_json(a.out/'raw-ax.json',rawax);pg.screenshot(path=str(a.out/'selected.png'),caret='initial');report['selectedSha']=sha(a.out/'selected.png');report['geometry']=stable(g)
    im=Image.open(a.out/'selected.png').convert('RGB')
    if a.lane=='A0':
     freeze=freeze_mask(g,im,eligible);ck('source-projected-freeze-mode',bool(freeze['core'])==eligible and bool(freeze['pixels'])==eligible);save_json(a.out/'freeze.json',freeze);report['freezeSha']=sha(a.out/'freeze.json')
    else:
     ck('selected-actual-CTM-geometry-controls-exact',stable(g)==base['geometry']);ck('full-visible-AX-semantics-exact',report['ax']==base['ax'])
     old=Image.open(a.a0/'selected.png').convert('RGB');changed,outside=compare_pixels(old,im,freeze);report['pixelDiff']={'changedInside':len(changed),'outside':len(outside),'outsideFirst100':outside[:100]}
     if a.lane=='A1' or not eligible:ck('whole-pixel-exact-original-or-negative',not changed and not outside)
     else:
      ck('B-physical-outside-exact-including-old-perimeter',not outside);report['visual']=colors(a.case,im,freeze);ck('new-corner-contrast-gate-both-arms',report['visual']['pass']);ck('B-meaningful-pixel-change',bool(changed))
    svg.focus();pg.keyboard.press('Escape');expect(e).to_have_attribute('aria-pressed','false');expect(svg.locator('[data-role="selected-fixture-corner-witness"]')).to_have_count(0)
    settle();pg.screenshot(path=str(a.out/'unselected.png'),caret='initial');report['unselectedSha']=sha(a.out/'unselected.png')
    if a.lane!='A0':ck('unselected-full-viewport-exact',report['unselectedSha']==base['unselectedSha'])
    download('after.json');ck('within-lane-raw-JSON-exact',sha(a.out/'before.json')==sha(a.out/'after.json'))
    if a.lane!='A0':ck('cross-lane-raw-JSON-exact',sha(a.out/'before.json')==sha(a.a0/'before.json'))
    ck('zero-pageerror',not errors);ctx.close()
   except Exception:
    if 'pg'in locals() and not pg.is_closed():
     try:pg.screenshot(path=str(a.out/'HOLD.png'),caret='initial');report['holdImageSha']=sha(a.out/'HOLD.png')
     except Exception as capture_error:report['holdCaptureError']=str(capture_error)
    raise
   finally:browser.close()
 except Exception as e:report['fatal']=str(e)
 finally:srv.shutdown();srv.server_close()
 report['pass']='fatal'not in report and all(report['checks'].values()) and sha(D/'dist/index.html')==build and sha(D/'src/components/Editor2D.tsx')==source
 save_json(a.out/'receipt.json',report);print(json.dumps({'pass':report['pass'],'checks':len(report['checks']),'fatal':report.get('fatal'),'visual':report.get('visual'),'diff':report.get('pixelDiff')},ensure_ascii=False));return 0 if report['pass']else 1
if __name__=='__main__':sys.exit(main())
