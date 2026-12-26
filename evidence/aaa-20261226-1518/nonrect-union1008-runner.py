"""Actual A3 nonrectangular hybrid trial. Independent source polygon/SVG/DXF/PDF geometry, six native strokes, no certification. Candidate build pin intentionally pending until parent stage verification."""
import argparse,hashlib,json,re,functools,http.server,socketserver,threading,sys,math,copy,xml.etree.ElementTree as ET
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from PIL import Image,ImageChops,ImageDraw
import fitz,ezdxf
BASE_BUILD='a4199ba666c408481c755482290f62c903633d5a169c78f2b7e3e24bf977df34'
CANDIDATE_BUILD='1298c45f58b66ed05dbeed5b92c1dae7615b17cdcccc414fea2dc9124c9ccabc'
COMMON_SOURCE_SHA='5bccbddd9df5ffbf1512a77e580ec26c6be9af8ce74a974d8cb52fde4ba6326d'
PINS=json.loads("{\"src/components/ExportPanel.tsx\":[\"8bab7a62c587a09727035cfd44d2af9d43dc9a93\",\"778b8ae070c239fd5a6ea474afbaf9a3f52da3c3\"],\"src/components/Inspector.test.tsx\":[\"7c4e6af68f9278194a1f7505f8ade42e65f3250c\",\"f21654151d789c4bc4e9b904d0ef2b3ba5f0b69b\"],\"src/components/Inspector.tsx\":[\"d025c412c12f8d1ca7f90bf4fb3450d0c89b5132\",\"e13490b610c8c15e65929fe0afff90001f1b1ef2\"],\"src/components/InspectorReferenceCompact.css\":[\"983b4787cf6f36f4b8b1522c0886e8b58512e193\",\"fe0b65171edb577cb3a94490cfc2905183bbd30c\"],\"src/lib/planPdfNonrectDimensions.test.ts\":[null,\"0dd2110882b92ce584209dabc2e773e4eaa9a359\"],\"src/lib/planPdfNonrectDimensions.ts\":[null,\"6b6fc3131ecc903e23b04ffab5a1bf1e7a84dae8\"],\"src/lib/planSvg.worker.ts\":[\"460d1f1879f2d1864b47bb8773b83ee7ad3ef72e\",\"55ad60a8c9dd7e834a9dc54d6580845ba65368e3\"]}")
BROWSER_SHA='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
INPUT_SHA='d457498a6efa2ee95426f467d76b26cad7a422bbfa9bbc55061c0ce4f2f7e0dd'
NS='{http://www.w3.org/2000/svg}'
P=argparse.ArgumentParser();P.add_argument('--lane',choices=['A0','B','A1'],required=True);P.add_argument('--source-root',type=Path,required=True);P.add_argument('--dist',type=Path,required=True);P.add_argument('--expected-build-sha',required=True);P.add_argument('--baseline-receipt',type=Path);P.add_argument('--baseline-receipt-sha');P.add_argument('--fixture',type=Path,required=True,help='pinned original bakery before.json from export-compact-actual-1420/A0-1440')
P.add_argument('--width',type=int,choices=[320,390,1440],default=1440);P.add_argument('--case',choices=['oblique-scope','oblique','l','negative','rect','hole','multi'],default='oblique-scope');P.add_argument('--out',type=Path,required=True);P.add_argument('--chrome',default='/workspace/scratch/ccdb7c42ce26/restore-browser/chromium/chromium');a=P.parse_args()
D=a.source_root.resolve();dist=a.dist.resolve();O=a.out.resolve()
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
git=lambda p:hashlib.sha1(b'blob '+str(len(b:=p.read_bytes())).encode()+b'\0'+b).hexdigest()
assert re.fullmatch('[0-9a-f]{64}',a.expected_build_sha)and dist.parent==D and sha(dist/'index.html')==a.expected_build_sha==(CANDIDATE_BUILD if a.lane=='B'else BASE_BUILD)
assert sha(Path(a.chrome))==BROWSER_SHA and sha(a.fixture)==INPUT_SHA
def pinned():
 paths=[f for k in ('src','assets')for f in (D/k).rglob('*')if f.is_file()and not f.is_symlink()]
 paths.extend(D/n for n in ('index.html','package.json','package-lock.json','tsconfig.app.json','tsconfig.json','tsconfig.node.json','vite.config.ts')if(D/n).is_file())
 inv={str(p.relative_to(D)):git(p)for p in paths}
 return len(inv)==(1303 if a.lane=='B'else 1301)and all(inv.get(k)==v[1 if a.lane=='B'else 0]for k,v in PINS.items())and hashlib.sha256(json.dumps({k:v for k,v in inv.items()if k not in PINS},sort_keys=True,separators=(',',':')).encode()).hexdigest()==COMMON_SOURCE_SHA
assert pinned()
CASES=['rect','oblique','l','hole','multi']if a.case=='oblique-scope'else ['hole','multi']if a.case=='negative'else[a.case]
L=[(0,0),(4,0),(4,4),(8,4),(8,12),(0,12)]
OB=[(1,1),(7,1),(9,6),(6,12),(1,9)]
HOLE=[(1,1),(1,2),(2,2),(2,1)]
ANNEX=[(9,1),(10,1),(10,2),(9,2)]
assert not O.exists();O.mkdir(parents=True)
r={'scope':'Oblique one synthetic shape scoped trial, not L or all nonrectangular shapes; normal six raw and raster A3 unchanged; L later-paint HOLD explicitly, holes/multiple HOLD; native six bounding strokes only, labels/scale raster; no JIS certification','cases':CASES,'commonSourceSha':COMMON_SOURCE_SHA,'browserSha':BROWSER_SHA,'inputSha':INPUT_SHA,'lane':a.lane,'build':a.expected_build_sha,'width':a.width,'clock':'2026-12-25T13:35:00.000Z','checks':{},'downloads':{},'screens':{},'audits':{},'errors':{}}
baseline=None
if a.lane!='A0':
 assert a.baseline_receipt and a.baseline_receipt_sha and sha(a.baseline_receipt)==a.baseline_receipt_sha
 baseline=json.loads(a.baseline_receipt.read_text());r['baselineReceiptSha']=a.baseline_receipt_sha
 assert baseline['lane']=='A0'and baseline['build']==BASE_BUILD and baseline['commonSourceSha']==COMMON_SOURCE_SHA and baseline['browserSha']==BROWSER_SHA and baseline['pass']and baseline['sourcePinPreserved']and all(baseline['checks'].values())and not baseline['errors']and all(baseline[k]==r[k]for k in ('cases','width','inputSha','clock'))
 for name,meta in baseline['downloads'].items():
  f=a.baseline_receipt.parent/name;assert f.is_file()and sha(f)==meta['sha256']and f.stat().st_size==meta['bytes']
else:assert a.baseline_receipt is None and a.baseline_receipt_sha is None
def ck(k,v):r['checks'][k]=bool(v);assert v,k
def add(f):r['downloads'][f.name]={'sha256':sha(f),'bytes':f.stat().st_size}
def same(k,f):
 if baseline:ck(k,r['downloads'][f.name]==baseline['downloads'][f.name])
def canonical_seg(a,b):return tuple(sorted((tuple(round(float(v),6)for v in a),tuple(round(float(v),6)for v in b))))
def ring_edges(points):return sorted(canonical_seg(points[i],points[(i+1)%len(points)])for i in range(len(points)))
def make(s):
 d=json.loads(a.fixture.read_text())
 if s=='rect':return d,[[(0,0),(8,0),(8,12),(0,12)]],[]
 for key in ('zones','fixtures','obstacles','walls','openings','ceilings','underlays','verticalConnections'):d[key]=[]
 p=d['project'];p.pop('planningReference',None);p.pop('shellPolygon',None)
 p.update({'id':'actual-a3-nonrect-synthetic-'+s,'name':'非矩形合成参考 '+s,'notes':'明示合成設計参考・JIS施工申請未認証','frontage':10,'depth':14})
 outer=OB if s=='oblique'else L
 def ring(id_,pts):return {'id':id_,'points':[{'x':x,'y':y}for x,y in pts]}
 regions=[{'id':'main-'+s,'outer':ring('outer-'+s,outer),'holes':[ring('hole-test',HOLE)]if s=='hole'else []}]
 if s=='multi':regions.append({'id':'annex','outer':ring('annex-ring',ANNEX),'holes':[]})
 p['footprint']={'schemaVersion':4,'coordinateUnit':'m','base':{'id':'set-'+s,'regions':regions},'levelOverrides':[]}
 return d,[outer]+([ANNEX]if s=='multi'else[]),[HOLE]if s=='hole'else[]
def audit_geometry(s,doc,svg,dxf,outers,holes):
 root=ET.parse(svg).getroot();at=root.attrib
 ck(s+'-SVG-paper-scale',at['width']=='420mm'and at['height']=='297mm'and at['viewBox']=='0 0 1400 990'and at['data-scale-mode']=='jis'and at['data-scale-label']=='1:'+at['data-scale-denominator']and 'data-footprint-failure-mode'not in at)
 ck(s+'-SVG-source-scope',at['data-project-id']==doc['project']['id']and at['data-level-id']=='level_ground')
 denom=int(at['data-scale-denominator']);scale=1000/denom/.3
 path=root.find("./"+NS+'path[@data-role="footprint-floor"]');clip=root.find('./'+NS+'defs/'+NS+'clipPath[@id="plan-shell-clip"]/'+NS+'path')
 ck(s+'-SVG-floor-clip-exact',path is not None and clip is not None and path.attrib['d']==clip.attrib['d'])
 pathrings=[]
 for part in path.attrib['d'].split(' Z'):
  if not part.strip():continue
  tok=part.strip().split();ck(s+'-SVG-ring-dialect-'+str(len(pathrings)),len(tok)%3==0 and tok[0]=='M' and all(tok[i]=='L'for i in range(3,len(tok),3)))
  pathrings.append([(float(tok[i+1]),float(tok[i+2]))for i in range(0,len(tok),3)])
 expectedrings=[*outers,*holes];ck(s+'-SVG-ring-count',len(pathrings)==len(expectedrings))
 minx=min(x for ring in pathrings for x,y in ring);miny=min(y for ring in pathrings for x,y in ring);wx=min(x for ring in expectedrings for x,y in ring);wy=min(y for ring in expectedrings for x,y in ring)
 world=[[(round((x-minx)/scale+wx,6),round((y-miny)/scale+wy,6))for x,y in ring]for ring in pathrings]
 ck(s+'-SVG-all-ring-edges-world-exact',sorted(ring_edges(v)for v in world)==sorted(ring_edges(v)for v in expectedrings))
 cad=ezdxf.readfile(str(dxf));entities=cad.modelspace();depth=doc['project']['depth']
 for layer,rings in [('SHELL',outers),('SHELL_VOID',holes)]:
  lines=[canonical_seg((e.dxf.start.x,depth-e.dxf.start.y),(e.dxf.end.x,depth-e.dxf.end.y))for e in entities.query('LINE')if e.dxf.layer==layer]
  ck(s+'-DXF-world-'+layer,sorted(lines)==sorted(edge for ring in rings for edge in ring_edges(ring)))
 group=root.find('./'+NS+'g[@data-role="overall-dimensions"]');lines=[(float(e.attrib['x1'])*.3,float(e.attrib['y1'])*.3,float(e.attrib['x2'])*.3,float(e.attrib['y2'])*.3,float(e.attrib.get('stroke-width',group.attrib['stroke-width']))*.3)for e in group]
 expected_count=10 if s=='rect'else 6;ck(s+'-SVG-dimension-strokes-exact',len(lines)==expected_count)
 allp=[p for ring in outers for p in ring];ww=max(x for x,y in allp)-min(x for x,y in allp);dd=max(y for x,y in allp)-min(y for x,y in allp)
 for axis,span in [('frontage',ww),('depth',dd)]:
  node=root.find('./'+NS+'text[@data-role="'+axis+'-dimension"]');line=group.find('./'+NS+'line[@data-role="'+axis+'-dimension-line"]')
  mm=int(node.attrib['data-dimension-value-mm']);paper=math.hypot(float(line.attrib['x2'])-float(line.attrib['x1']),float(line.attrib['y2'])-float(line.attrib['y1']))*.3
  ck(s+'-SVG-printed-'+axis,mm==round(span*1000) and abs(paper-span*1000/denom)<=.001)
 warning=[n for n in root.findall('./'+NS+'text')if ''.join(n.itertext())=='初期検討用図面（施工・申請用途不可）'];ck(s+'-SVG-original-warning',len(warning)==1)
 return lines,denom,warning[0].attrib
def pdf(s,path,lines=None):
 with fitz.open(path) as f:
  ck(s+'-single-A3-media',len(f)==1 and abs(f[0].rect.width*25.4/72-420)<.01 and abs(f[0].rect.height*25.4/72-297)<.01)
  page=f[0];imgs=page.get_images(full=True);ck(s+'-one-raster-layer',len(imgs)==1 and imgs[0][2:4]==(3360,2376))
  paths=page.get_drawings()
  if lines is not None:
   ck(s+'-six-native-dimension-strokes-only',len(paths)==6 and all(len(x['items'])==1 and x['items'][0][0]=='l' and x['type']=='s'for x in paths))
   got=[]
   for p in paths:
    _,q,z=p['items'][0];got.append([q.x*25.4/72,q.y*25.4/72,z.x*25.4/72,z.y*25.4/72,p['width']*25.4/72])
   ck(s+'-native-strokes-paper-0.01mm',all(abs(x-y)<=.01 for p,q in zip(got,lines)for x,y in zip(p,q)))
   ck(s+'-no-fake-native-raster-labels',not page.get_text().strip())
   ck(s+'-explicit-PDF-subject','six checked nonrectangular external bounding dimension strokes native' in f.metadata['subject'] and 'not certified' in f.metadata['subject'])
  pix=page.get_pixmap(dpi=300,alpha=False);image=Image.frombytes('RGB',(pix.width,pix.height),pix.samples)
  fpath=path.with_suffix('.300dpi.png');image.save(fpath);r['screens'][fpath.name]={'sha256':sha(fpath),'size':list(image.size)}
  return image,paths
def mask_diff(s,normal,trial,lines,warning):
 ck(s+'-same-render-size',normal.size==trial.size)
 diff=ImageChops.difference(normal,trial)
 draw=ImageDraw.Draw(diff)
 sx=normal.width/420;sy=normal.height/297
 boxes=[]
 for x1,y1,x2,y2,w in lines:
  # Predetermined union of native stroke and actual raster AA (3 print pixels).
  box=(math.floor((min(x1,x2)-w/2)*sx)-3,math.floor((min(y1,y2)-w/2)*sy)-3,math.ceil((max(x1,x2)+w/2)*sx)+3,math.ceil((max(y1,y2)+w/2)*sy)+3)
  boxes.append(box);draw.rectangle(box,fill=(0,0,0))
 # Existing warning deliberately changes only in preview. Mask full original AND
 # preview actual expected text lane, conservative 1.2em per codepoint, no guessed ROI.
 x,y,z=float(warning['x'])*.3,float(warning['y'])*.3,float(warning['font-size'])*.3
 extent=max(len('初期検討用図面（施工・申請用途不可）'),len('寸法線ベクター試作（正本・施工・申請不可）'))*z*1.2
 box=(math.floor((x-extent)*sx)-3,math.floor((y-z*1.3)*sy)-3,math.ceil((x+z*.2)*sx)+3,math.ceil((y+z*.45)*sy)+3);boxes.append(box);draw.rectangle(box,fill=(0,0,0))
 ck(s+'-non-target-raster-exact-zero',diff.getbbox() is None);return boxes
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(dist)));threading.Thread(target=srv.serve_forever,daemon=True).start();origin=f'http://127.0.0.1:{srv.server_address[1]}'
H=900 if a.width==1440 else 844 if a.width==390 else 680
EX={'json':('JSON','プロジェクト保存・再読込用'),'svg':('SVG図面','A3・標準尺度・mm寸法'),'dxf':('DXF','R12・1単位=1m／取込時にm指定・自動倍率非保証'),'fixtures.csv':('什器表CSV','階ID・階名付き什器一覧'),'zones.csv':('面積表CSV','階ID・階名付きゾーン一覧'),'specifications.csv':('仕様根拠CSV','現在階・登録寸法差／価格出典（参考）'),'A3.pdf':('A3設計図PDF','標準尺度・100%印刷用（規格適合未認証）')}
try:
 with sync_playwright()as pw:
  B=pw.chromium.launch(executable_path=a.chrome,headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage'])
  assert B.version=='158.0.8127.0'
  for s in CASES:
   C=B.new_context(viewport={'width':a.width,'height':H},device_scale_factor=1,accept_downloads=True,has_touch=a.width!=1440,reduced_motion='reduce')
   C.route('**/*',lambda z:z.continue_()if z.request.url.startswith(origin+'/')or z.request.url.startswith(('blob:','data:'))else z.abort())
   pg=C.new_page();pg.clock.set_fixed_time(r['clock']);pg.set_default_timeout(25000);pg.on('pageerror',lambda e:r['errors'].update({s+':pageerror':str(e)}))
   def btn(t,scope=None):return(pg if scope is None else scope).get_by_role('button',name=t,exact=True)
   def close_drawer():
    scrim=pg.locator('.panel-scrim')
    if scrim.count()and scrim.is_visible():
     drawer=pg.locator('.right-panel[role="dialog"]')
     if drawer.count()and drawer.is_visible():btn('編集パネルを閉じる',drawer).click()
     else:pg.keyboard.press('Escape')
     scrim.wait_for(state='hidden');pg.wait_for_function("()=>!document.querySelector('.app-header')?.inert")
   def tab():
    p=pg.locator('.right-panel')
    if not(p.count()and p.is_visible()):
     close_drawer();btn('編集パネルを開く').click();expect(p).to_be_visible()
    p.get_by_role('tab',name='出力',exact=True).click();return p
   def dl(loc,name):
    expect(loc).to_be_enabled()
    with pg.expect_download(timeout=90000)as ev:loc.click()
    f=O/(s+'-'+name);ev.value.save_as(str(f));add(f);expect(pg.locator('.export-message.success')).to_be_visible();return f
   def state():return pg.evaluate("""()=>({wh:[innerWidth,innerHeight],right:document.querySelectorAll('.right-panel').length,tab:document.querySelector('.right-panel [role="tab"][aria-selected="true"]')?.textContent,trial:document.querySelector('[data-role="prototype-plan-exports"]')?.open})""")
   def cap(name,loc):
    loc.scroll_into_view_if_needed();pre=state();f=O/(s+'-'+name+'.png');pg.screenshot(path=str(f),full_page=False);post=state()
    with Image.open(f)as im:size=list(im.size)
    ck(s+'-'+name+'-capture-invariant',pre==post and pre['wh']==[a.width,H]and size==[a.width,H]and pre['right']==1);r['screens'][f.name]={'sha256':sha(f),'size':size,'state':pre}
   try:
    doc,outers,holes=make(s);src=O/(s+'-input.json');src.write_text(json.dumps(doc,ensure_ascii=False));add(src)
    pg.goto(origin+'/',wait_until='domcontentloaded');p=tab();inp=p.locator('input[type=file][accept=".json,application/json"]');expect(inp).to_have_count(1);inp.set_input_files(str(src));btn('読み込んで置き換える').click();close_drawer();pg.locator('button[data-group-value="plan"]').click()
    p=tab();grid=p.locator('[data-role="standard-plan-exports"]')
    output={}
    for ext,(label,note)in EX.items():
     loc=grid.get_by_role('button',name=re.compile('^'+re.escape(label)+r'\s*'+re.escape(note)+'$'));expect(loc).to_have_count(1);f=dl(loc,'normal.'+ext);output[ext]=f;same(s+'-normal-byte-'+ext,f)
    restored=json.loads(output['json'].read_text());ck(s+'-exact-import-and-no-new-geometry',restored['project']['id']==doc['project']['id']and len(restored['fixtures'])==len(doc['fixtures'])and len(restored['zones'])==len(doc['zones']))
    lines,denom,warning=audit_geometry(s,restored,output['svg'],output['dxf'],outers,holes)
    normal,normal_paths=pdf(s+'-normal',output['A3.pdf']);ck(s+'-normal-raster-no-vector',len(normal_paths)==0)
    proto=p.locator('[data-role="prototype-plan-exports"]');summary=proto.locator('summary');ck(s+'-trial-closed-initial',not proto.evaluate('e=>e.open'));summary.click()
    trialnote='外形寸法線・対応する縮尺バー／寸法文字をベクター化、その他ラスタ・正本ではない'if a.lane=='B'else'外形寸法線・縮尺バー・対応する寸法文字をベクター化、その他ラスタ・正本ではない'
    target=proto.get_by_role('button',name=re.compile('^A3寸法線ベクターPDF（試作）\s*'+re.escape(trialnote)+'$'));expect(target).to_have_count(1)
    if s=='rect'or(a.lane=='B'and s=='oblique'):
     f=dl(target,'hybrid.pdf');cap('trial-ready',target)
     if s=='rect':
      trial,paths=pdf(s+'-rect-hybrid',f);ck(s+'-old-rect-native-paths',len(paths)>=10);same(s+'-old-rect-hybrid-raw-byte-exact',f)
     else:
      trial,paths=pdf(s+'-nonrect-hybrid',f,lines);mask=mask_diff(s,normal,trial,lines,warning)
      r['audits'][s]={'paperDenominator':denom,'vectorLinesMm':lines,'nonTargetExclusionPixelBoxes':mask,'rasterDpi':300,'notCertified':True}
    else:
     events=[];pg.on('download',lambda d:events.append(d.suggested_filename));target.click()
     message=pg.locator('.export-message.error');expect(message).to_be_visible(timeout=90000);expect(grid).to_have_attribute('aria-busy','false')
     expected=('非矩形外形寸法と後続描画が重なります'if s=='l'else'外形の直線寸法を検証できません')if a.lane=='B'else'矩形外形の直線寸法のみベクター試作に対応します'
     ck(s+'-expected-hold-and-no-download',expected in message.inner_text()and not events);r['audits'][s]={'hold':message.inner_text(),'paperDenominator':denom};cap('trial-HOLD',target)
    after=dl(grid.get_by_role('button',name=re.compile('^JSON\s*プロジェクト保存・再読込用$')),'after.json')
    ck(s+'-no-design-mutation',after.read_bytes()==output['json'].read_bytes());same(s+'-after-json-exact',after)
   except Exception as e:
    r['errors'][s]=repr(e)
    try:pg.screenshot(path=str(O/(s+'-HOLD-unexpected.png')),full_page=False)
    except Exception:pass
   finally:C.close()
  B.close()
except Exception as e:r['errors']['fatal']=repr(e)
finally:
 srv.shutdown();r['sourcePinPreserved']=pinned();r['pass']=not r['errors'] and bool(r['checks'])and all(r['checks'].values())and r['sourcePinPreserved'];(O/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps({'pass':r['pass'],'checks':len(r['checks']),'errors':r['errors']},ensure_ascii=False));sys.exit(0 if r['pass']else 1)
