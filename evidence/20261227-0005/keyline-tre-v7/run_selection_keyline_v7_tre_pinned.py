"""Independent NEW 3.5px keyline / fixed raw 6/4px dash UI/JSON-only trial, no browser run during authoring. Old V5 visual HOLD preserved.
Root executes A0 -> B -> A1, stop on first genuine hold. Outputs always fresh.
No arbitrary masks, no tolerance, no legacy hold reclassification.
"""
import argparse,functools,hashlib,http.server,json,math,re,socketserver,sys,threading,time
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright,expect

W=Path(__file__).resolve().parent.parent
PIN={
'A0':('catalog-thumb-tre-prospective-mrs-sar1095','8d03d7a39eadd6a5fd3d05d825bc5f87129515ef62ae6632e226df3453cd2c16','8342a5bf6f32863bfa32af5b1c429ed4260f0077eb8cca8fe44af2c0accab58d'),
'B':('keyline-prospective-if-tre-adopted1095','a0c706a1a2a3a7e3e79de8d367911a79190d123eb9b92642e2d59dbfc35c4740','d5d767b7ea0bf47227786584ec946984de8ad33ca3c089762862d9c47b603736')}
CASES={
'hr':('hoshizaki-hr120bt-handle683-added.json','4bede6710c56927b21c72aed0263ddbab81ed1200fc88540edb3ed53fea2a552','fix_my3xe8tc_1ffigj',1.2,.683,90),
'white':('storeexpress-61-830-18-1-white-smalltop-open-h1100-added.json','907615f40e783317d771afd92fc994df5aa7b3642b82f0e92e8133ce4ab62a29','fix_my3xe8tc_1g9niu',1.2,.6,90),
'dark':('before.json','f7ada5f6946f7f48a1de9b8ad976278268f65e3b6a1519db4494b8012dea0cfb','fixture-bakery-equipment-line-checkout1',1.2,.6,0)}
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
def freeze_mask(geom,im):
 # Pixel square intersects physical stroke+1px raster fringe. Exact
 # segment-to-square distance, not a rectangular acceptance ROI. Controls remain
 # outside even if they overlap stroke. A0 only, before candidate pixels.
 w,h=im.size;v=geom['screenPoints'];rad=1.75+1+math.sqrt(.5);mask=[];core=[]
 for y in range(max(0,math.floor(min(z[1]for z in v)-rad)),min(h,math.ceil(max(z[1]for z in v)+rad)+1)):
  for x in range(max(0,math.floor(min(z[0]for z in v)-rad)),min(w,math.ceil(max(z[0]for z in v)+rad)+1)):
   p=(x+.5,y+.5)
   if any(b[0]-1<=p[0]<=b[4]+1 and b[1]-1<=p[1]<=b[5]+1 for b in geom['controlBoxes']):continue
   ds=[segdist(p,v[i],v[(i+1)%4])for i in range(4)];i=min(range(4),key=lambda i:ds[i][0]);d,t,length=ds[i]
   if min(segment_square_dist(v[i],v[(i+1)%4],x,y)for i in range(4))<=1.75+1:mask.append([x,y])
   if d<=.725 and 2<=t*length<=length-2:
    # A0 actual adjacent fill, two sides of edge. Never derive from B.
    a,b=v[i],v[(i+1)%4];nx=-(b[1]-a[1])/length;ny=(b[0]-a[0])/length
    aa=[round(p[0]+nx*3-.5),round(p[1]+ny*3-.5)];bb=[round(p[0]-nx*3-.5),round(p[1]-ny*3-.5)]
    if not all(0<=j[0]<w and 0<=j[1]<h for j in (aa,bb)):continue
    old=im.getpixel((x,y));adj=[im.getpixel(tuple(j))for j in (aa,bb)]
    # New intended screen phase is independent of the old A0 SVG dash
    # attribute, and independent of observed A0 gold. Fixed path station.
    s0=sum(math.dist(v[j],v[j+1])for j in range(i));station=s0+t*length
    on,off=6,4;phase=station%(on+off);cycle=int(station//10)
    fullCycle=(cycle*10>=s0+2 and cycle*10+10<=s0+length-2)
    core.append({'xy':[x,y],'side':i,'old':old,'adj':adj,
     'oldGold':max(abs(a-b)for a,b in zip(old,(255,211,78)))<=32,
     'stationPx':station,'sideLocalStationPx':t*length,'cycle':cycle,'fullCycle':fullCycle,'sourcePhaseScreenPx':phase,'predictedGap':on+.5<=phase<=on+off-.5,'predictedGold':.5<=phase<=on-.5,'distance':d})
 return {'pixels':mask,'core':core,'rules':'NEW 3.5px paint physical mask (tube radius1.75+1AA); core contrast radius .725px retained; no observed B enlargement; two 3px adjacent A0 samples; independent intended screen gold6/gap4 canonical station from vertex order, phase margin .5px, both gold and dark source RGB distance<=32; oldGold is observation only, never a B eligibility filter; exclude text and center-guide bbox+1px; non-target exactly zero'}
def state(pg,f,isB=False):
 d=pg.evaluate("""id=>{const svg=document.querySelector('svg.editor2d-svg'),g=svg.querySelector(':scope > g[transform]'),q=svg.querySelector('polygon[stroke="#ffd34e"][stroke-width="1.45"]'),e=document.getElementById('floorplan-editor-fixture-'+id);if(!svg||!g||!q||!e)throw Error('missing exact selection');const rect=e=>{const q=e.getBoundingClientRect();return[q.x,q.y,q.width,q.height,q.right,q.bottom]},box=e=>{const q=e.getBBox();return[q.x,q.y,q.width,q.height]},m=z=>[z.a,z.b,z.c,z.d,z.e,z.f],attrs=e=>Object.fromEntries([...e.attributes].map(a=>[a.name,a.value])),parents=q.parentElement;const control=[...parents.querySelectorAll('line,circle,text'),...svg.querySelectorAll('text')];return{screen:m(q.getScreenCTM()),ctm:m(q.getCTM()),svgScreen:m(svg.getScreenCTM()),fitTransform:g.getAttribute('transform'),svgBox:rect(svg),gold:attrs(q),goldBBox:box(q),parentBox:box(parents),controlBoxes:control.filter(e=>getComputedStyle(e).visibility!=='hidden').map(rect),controlAttrs:control.map(e=>({a:attrs(e),t:e.textContent})),entity:attrs(e),entityBox:rect(e),extent:[...svg.querySelectorAll('[data-fit-extent=true]')].map(e=>({tag:e.tagName,box:box(e),rect:rect(e)})),selected:[...svg.querySelectorAll('[data-editor-entity][aria-pressed=true]')].map(e=>e.id),active:document.activeElement?.id,hover:[...document.querySelectorAll(':hover')].map(e=>[e.tagName,e.id,e.className?.baseVal??e.className]),underlay:[...svg.querySelectorAll('[data-role="selected-fixture-contrast-underlay"]')].map(e=>({a:attrs(e),box:box(e),stroke:getComputedStyle(e).stroke,pointer:getComputedStyle(e).pointerEvents})),entityRoster:[...svg.querySelectorAll('[data-editor-entity]')].map(e=>({a:attrs(e),rect:rect(e)})),font:document.fonts.status}}""",f['id'])
 raw=[[float(x)for x in z.split(',')]for z in d['gold']['points'].split()]
 expected=points(f);assert len(raw)==4 and all(near(x,y)for x,y in zip(raw,expected)),'independent rotated polygon mismatch'
 d['screenPoints']=[trans(d['screen'],p)for p in expected]
 # Old raw dash and new intended fixed non-scaling dash are checked separately.
 # New actual raster phase is audited below; source attributes alone cannot pass.
 sx=math.hypot(d['screen'][0],d['screen'][1]);sy=math.hypot(d['screen'][2],d['screen'][3])
 assert abs(sx-sy)<1e-7 and abs(d['screen'][0]*d['screen'][2]+d['screen'][1]*d['screen'][3])<1e-7,'nonuniform CTM'
 dash=[float(v)for v in re.split(r'[ ,]+',d['gold']['stroke-dasharray'].strip())];assert len(dash)==2
 d['rawDashValues']=dash;d['rawDashOffset']=float(d['gold'].get('stroke-dashoffset','0'))
 assert abs(d['rawDashOffset'])<1e-10,'nonzero source dash offset'
 if isB:assert d['gold']['stroke-dasharray']=='6 4' and dash==[6,4],'candidate raw fixed non-scaling dash mismatch'
 else:assert near([x*sx for x in dash],[6,4]),'old source dash mismatch'
 d['intendedCanonicalScreenDash']=[6,4]
 return d
def stable(d):
 # Exactly one known intentionally changed gold presentation attribute and
 # candidate-only underlay excluded. All actual geometry and all other gold
 # attributes strict. Raw values are retained in each observations record.
 z={k:v for k,v in d.items()if k not in ('underlay','rawDashValues')}
 z['gold']={k:v for k,v in z['gold'].items()if k!='stroke-dasharray'}
 return z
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
 # Fixed actual encoded RGB source-color proximity, not physical luminance.
 # No adjustment to observed pixels; ambiguous/AA pixels not counted.
 gold=max(abs(a-b)for a,b in zip(p,(255,211,78)))<=32
 dark=max(abs(a-b)for a,b in zip(p,(24,51,45)))<=32
 return 'gold' if gold and not dark else 'dark' if dark and not gold else 'other'
def colors(tag,b,freeze):
 counts=[0]*4;gold=[0]*4;phaseRecords=[];bins={}
 for q in freeze['core']:
  pix=b.getpixel(tuple(q['xy']));c=classify(pix)
  if q['predictedGold'] and c=='gold' and max(contrast(pix,v)for v in q['adj'])>=3:gold[q['side']]+=1
  if q['predictedGap'] and c=='dark' and lum(pix)<lum(q['old']) and contrast(pix,q['old'])>=3 and max(contrast(pix,v)for v in q['adj'])>=3:counts[q['side']]+=1
  if q['fullCycle'] and (q['predictedGold']or q['predictedGap']):
   desired='gold'if q['predictedGold']else'dark'
   k=(q['side'],q['cycle'],math.floor(q['sourcePhaseScreenPx']),desired)
   bins.setdefault(k,[]).append({'xy':q['xy'],'actual':list(pix),'classification':c,'station':q['stationPx']})
 # True raster phase: among full path-station cycles only, classify actual
 # interior 1px bins. A complete cycle requires >=3 distinct correct gold
 # bins and >=2 distinct correct dark bins, no opposite-color sample in a
 # claimed interior bin. Require >=2 such cycles on >=3 distinct sides.
 cycles={}
 for (side,cycle,station,desired),samples in sorted(bins.items()):
  actual={x['classification']for x in samples};wrong=('dark'if desired=='gold'else'gold')in actual
  success=desired in actual and not wrong
  z=cycles.setdefault((side,cycle),{'goldBins':0,'darkBins':0,'wrong':0,'bins':[]})
  z['goldBins'if desired=='gold'else'darkBins']+=int(success);z['wrong']+=int(wrong)
  z['bins'].append({'phaseBin':station,'desired':desired,'samples':samples,'success':success,'wrong':wrong})
 phaseSide=[0]*4
 for (side,cycle),z in sorted(cycles.items()):
  passed=z['goldBins']>=3 and z['darkBins']>=2 and z['wrong']==0
  phaseSide[side]+=int(passed);phaseRecords.append({'side':side,'cycle':cycle,'pass':passed,**z})
 phasePass=sum(n>=2 for n in phaseSide)>=3
 contrastPass=sum(x>=5 for x in (gold if tag=='dark' else counts))>=3
 return {'darkGapContrast3':counts,'goldContrast3':gold,'phaseCyclesPerSide':phaseSide,'phaseRecords':phaseRecords,'phasePass':phasePass,'contrastPass':contrastPass,'pass':phasePass and contrastPass}
def main():
 p=argparse.ArgumentParser();p.add_argument('--lane',required=True,choices=['A0','B','A1']);p.add_argument('--out',required=True,type=Path);p.add_argument('--a0',type=Path);p.add_argument('--freeze-sha');p.add_argument('--a0-receipt-sha');p.add_argument('--case',required=True,choices=list(CASES));p.add_argument('--width',type=int,default=1440,choices=[1440,1281,390,320]);a=p.parse_args()
 assert 'PENDING' not in PIN['B'][1], 'build pin not finalized; no actual run allowed'
 assert a.out.parent.resolve()==W and not a.out.exists() and not a.out.is_symlink()
 a.out.mkdir()
 Dname,build,source=PIN['B'if a.lane=='B'else'A0'];D=W/Dname
 assert D.resolve()==D and sha(D/'dist/index.html')==build and sha(D/'src/components/Editor2D.tsx')==source
 assert sha(D/'src/components/Editor2D.test.tsx')==('dfe094c1c3599457f357080c8938c3378d73dde3eaecd17b44b9c72daeaf56e5' if a.lane=='B' else '0b0452132887e4d1eede10edf19c6a15c37d14df9b05d11d67ccad7bf9785271')
 fname,fsha,ident,fw,fd,rot=CASES[a.case];inp=W/'catalog-thumbnail-v2-1090-actual-1440-2115/B'/fname;assert sha(inp)==fsha
 doc=json.loads(inp.read_text());f=next(x for x in doc['fixtures']if x['id']==ident);assert (f['width'],f['depth'],f['rotation'],f.get('locked'))==(fw,fd,rot,False)
 report={'lane':a.lane,'case':a.case,'width':a.width,'build':build,'source':source,'input':fsha,'runner':sha(Path(__file__)),'scope':'NEW fixed-pixel 3.5 keyline with 6/4 actual phase UI/JSON ONLY; normal 6 + separate A3 and interaction negatives pending; no certification, old visual HOLD retained','clock':CLOCK,'checks':{},'pass':False}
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
    pg.mouse.click(bb['x']+bb['width']/2,bb['y']+bb['height']/2);expect(e).to_have_attribute('aria-pressed','true')
    settle();start=time.monotonic();observations=[]
    for ms in (2500,4000,5000):
     left=ms-1000*(time.monotonic()-start)
     if left>0:pg.wait_for_timeout(left)
     observations.append(state(pg,f,a.lane=='B'))
    report['observations']=observations;g=observations[-1];ck('fixed-settle-stable-state',all(z==g for z in observations));ck('exact-single-selection',g['selected']==['floorplan-editor-fixture-'+ident]);ck('fonts-loaded',g['font']=='loaded')
    v=g['screenPoints'];ck('source-smallest-screen-edge-at-least24',min(math.dist(v[i],v[(i+1)%4])for i in range(4))>=24-1e-7)
    # Strict same actual SVG clipping and viewport geometry. New intended
    # paint radius is 1.75px +1px raster fringe; no clipping permitted.
    box=g['svgBox'];clipMargin=2.75
    ck('new-physical-ink-safe-viewport-and-svg',all(max(0,box[0])+clipMargin<=x<=min(a.width,box[4])-clipMargin and max(0,box[1])+clipMargin<=y<=min({1440:900,1281:900,390:844,320:720}[a.width],box[5])-clipMargin for x,y in v))
    ck('gold-path-same-width-dash-round',g['gold']['stroke']=='#ffd34e' and g['gold']['stroke-width']=='1.45' and g['gold']['stroke-linejoin']=='round' and g['gold']['vector-effect']=='non-scaling-stroke' and 'stroke-dasharray'in g['gold'])
    if a.lane=='B':
     ck('underlay-one-exact-pointer-none-aria-hidden',len(g['underlay'])==1)
     u=g['underlay'][0];ua=u['a'];ck('underlay-equal-outline',ua['points']==g['gold']['points']and ua['stroke-width']=='3.5' and ua['vector-effect']=='non-scaling-stroke' and ua['stroke-linejoin']=='round' and ua['fill']=='none' and ua['stroke']=='#18332d' and ua['aria-hidden']=='true'and u['pointer']=='none'and u['box']==g['goldBBox']and 'data-fit-extent'not in ua)
    else:ck('legacy-underlay-absent',not g['underlay'])
    rawax,report['ax']=ax(cdp);save_json(a.out/'raw-ax.json',rawax);pg.screenshot(path=str(a.out/'selected.png'),caret='initial');report['selectedSha']=sha(a.out/'selected.png');report['geometry']=stable(g)
    im=Image.open(a.out/'selected.png').convert('RGB')
    if a.lane=='A0':
     freeze=freeze_mask(g,im);ck('nonempty-source-projected-freeze',len(freeze['core'])>0 and len(freeze['pixels'])>0);save_json(a.out/'freeze.json',freeze);report['freezeSha']=sha(a.out/'freeze.json')
    else:
     ck('selected-actual-CTM-geometry-controls-exact',stable(g)==base['geometry']);ck('full-visible-AX-semantics-exact',report['ax']==base['ax'])
     old=Image.open(a.a0/'selected.png').convert('RGB');changed,outside=compare_pixels(old,im,freeze);report['pixelDiff']={'changedInside':len(changed),'outside':len(outside),'outsideFirst100':outside[:100]}
     if a.lane=='A1':
      ck('A1-raw-gold-dash-exact',g['gold']['stroke-dasharray']==base['observations'][-1]['gold']['stroke-dasharray']);ck('A1-whole-pixel-exact',not changed and not outside)
     else:
      ck('B-physical-outside-exact',not outside);report['visual']=colors(a.case,im,freeze);ck('new-true-raster-phase-gate',report['visual']['phasePass']);ck('predeclared-contrast-gate',report['visual']['contrastPass']);ck('B-meaningful-pixel-change',bool(changed))
    svg.focus();pg.keyboard.press('Escape');expect(e).to_have_attribute('aria-pressed','false');expect(svg.locator('[data-role="selected-fixture-contrast-underlay"]')).to_have_count(0)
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
