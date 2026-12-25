"""Actual ordinary A3 tenant paper calibration witness A/B, no WebGL.
Frozen source documents; baseline/candidate build pinned. 1:50 existing short
fixture plus QA-only 1:20 on already authored 5m mall front with solid panel.
No printer measurement, JIS or construction certification.
"""
import argparse,json,hashlib,re,copy,xml.etree.ElementTree as ET,traceback,threading,http.server,socketserver,functools
from pathlib import Path
from decimal import Decimal
import fitz,numpy as np
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('dist',type=Path);p.add_argument('--expected-build-sha',required=True);p.add_argument('--source-root',type=Path,required=True);p.add_argument('--mode',choices=['baseline','candidate'],required=True);p.add_argument('--baseline',type=Path);p.add_argument('--baseline-receipt-sha');p.add_argument('--out',type=Path,required=True);p.add_argument('--widths',nargs='+',type=int,choices=[1440,390,320],default=[1440,320]);a=p.parse_args()
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(a.dist/'index.html')==a.expected_build_sha
PINS={'src/lib/tenantFrontageElevationSvg.ts':('c3f39147f413f24ef92859d2a0359c89df2604b3047039edeebaa80ccbff7548','987c2ba124501e275da7cb34c2823c27e69bf7e256d69958ca15124795f2f818'),'src/lib/tenantFrontageElevationSvg.test.ts':('dceab13d0bfe0b2173516bafad6ae7ffa8da33799f185325a13cd553cd238092','8a490a47b643dfe060539332e6fe685115b0ca5f1af1acbd721e8d673d8c7a6a'),'src/lib/tenantFrontageElevationPdf.test.ts':('28b6e6f82c238b04c8159f05b8bf694e5c1d75ed5f11ce0de3e05b7f3403c8d9','f5d0859f2326d81eaafdd94f60175b001d4f8fba1759b765efe70dbf0d72357b'),'src/lib/tenantFrontageElevationPdf.ts':('e23d7313309b22d2327be3ca8c3a8cd3c17796d96581863e6122324818ec5067',)*2,'src/lib/tenantFrontageElevationDxf.ts':('5b434426521bf47fac47a9df5233f874e74399208c7fe7416ca1c2fb1c3e0ba5',)*2,'src/lib/tenantFrontagePdfFontCoverage.ts':('6b928bace0a9e5bedeecc61eafbb269df64ffa542d76c09b562a2838521e0ece',)*2}
idx=int(a.mode=='candidate');assert all(sha(a.source_root/f)==h[idx] for f,h in PINS.items())
assert (a.baseline is None)==(a.baseline_receipt_sha is None)
base=None
if idx:
 assert a.baseline and sha(a.baseline/'receipt.json')==a.baseline_receipt_sha
 base=json.loads((a.baseline/'receipt.json').read_text());assert base['pass'] and base['mode']=='baseline' and base['widths']==a.widths
else:assert a.baseline is None
root=Path('/workspace/scratch/ccdb7c42ce26/tenant-frontage-corner-scale-proof/actual-1440-B')
short=root/'short-input.json';corner=root/'corner-input.json'
assert sha(short)=='93d5bfb2de7b80546ce97af0a31fe129b68bf1152933805e7dac694c02b43c6e' and sha(corner)=='4a86074c84b9e1773d509d0b1ecd7e802955e1a3b0e2f1ece7fec53caca7d5fc'
small=copy.deepcopy(json.loads(corner.read_text()));pr=small['project'];ct=pr['tenantContext'];edge=next(e for e in ct['edges'] if e['id']=='corner-e4');assert edge['role']=='mall-front' and edge['owner']=='tenant'
vertices={v['id']:v for v in ct['vertices']};v0=vertices[edge['startVertexId']];v1=vertices[edge['endVertexId']];assert ((v1['x']-v0['x'])**2+(v1['y']-v0['y'])**2)**.5==5
old=pr['tenantFrontageLayouts'][0];old_panel=next(e for e in old['elements'] if e['kind']=='panel')
layout={**old,'id':'qa-print-scale-small','edgeId':'corner-e4','elements':[{'id':'qa-print-panel','kind':'panel','panelKind':'opaque','evidence':old_panel['evidence'],'rect':{'startStationMm':0,'endStationMm':5000,'bottomFlMm':0,'topFlMm':2600}}]}
pr['tenantFrontageLayouts']=[layout]
# Only a synthetic saved layout is authored for this QA case, never a production sample.
out=a.out;out.mkdir(parents=True,exist_ok=False)
(out/'scale50-input.json').write_bytes(short.read_bytes());(out/'scale20-input.json').write_text(json.dumps(small,ensure_ascii=False,indent=2))
report={'mode':a.mode,'buildSha256':a.expected_build_sha,'sourcePins':{f:h[idx] for f,h in PINS.items()},'widths':a.widths,'inputs':{k:sha(out/(k+'-input.json')) for k in ('scale50','scale20')},'clock':'2026-12-25T13:35:00.000Z','scope':'actual public A3 tenant concept only; paper ruler measured from vector—not physical printer, construction or JIS certification','runs':{},'pass':False}
if base:assert base['inputs']==report['inputs'] and base['clock']==report['clock']
def canonical(path):
 d=json.loads(path.read_text());d.pop('updatedAt',None);return d
def elems(e,role):return [x for x in e.iter() if x.get('data-role')==role]
def mm(v):return float(v)*25.4/72
ROI=(334,282.5,406,296) # 2.6mm embedded font actual ascent 3.016mm at baseline286; old legend ends x331.1mm.
def proof_svg(path,tag):
 e=ET.parse(path).getroot();assert (e.get('width'),e.get('height'),e.get('viewBox'))==('420mm','297mm','0 0 420 297')
 scale=int(e.get('data-scale-denominator'));assert scale==(20 if tag=='scale20' else 50)
 prof,=elems(e,'elevation-profile');assert abs(float(prof.get('data-frame-paper-width'))*scale-(5000 if scale==20 else 8000))<1e-7 and abs(float(prof.get('data-frame-paper-height'))*scale-2600)<1e-7
 groups=elems(e,'print-scale-check');assert len(groups)==idx
 if idx:
  g=groups[0];assert g.get('data-paper-length-mm')=='50' and g.get('data-model-length-mm')==str(50*scale) and g.get('data-scale-denominator')==str(scale)
  span,=elems(g,'print-scale-span');assert [float(span.get(k))for k in ('x1','y1','x2','y2')]==[345,289,395,289]
  ticks=elems(g,'print-scale-tick');assert [[float(t.get(k))for k in ('x1','y1','x2','y2')]for t in ticks]==[[x,287.8,x,290.2]for x in (345,370,395)]
  assert [t.get('data-paper-station-mm')for t in ticks]==['0','25','50']
  assert [t.text for t in g if t.tag.endswith('text')]==['印刷確認（図上50 mm）','実寸 '+str(50*scale)+' mm']
 return scale,[x.text for x in e.iter()if x.tag.endswith('text')and x.text]
def pdf_data(path,normal=False):
 with fitz.open(path) as d:
  assert len(d)==1;q=d[0];assert q.rotation==0
  kind,raw_box=d.xref_get_key(q.xref,'MediaBox');assert kind=='array'
  box=[Decimal(v) for v in raw_box.strip('[]').split()];assert len(box)==4
  if normal:
   # Existing architectural PDF uses jsPDF's predefined A3 size, exactly
   # 1190.55 x 841.89 pt. This is a DIFFERENT existing physical output
   # contract from the dedicated native facade custom [420,297]mm page.
   # Verify exact raw PDF points, rather than applying the native tolerance
   # to a predefined box rounded to 0.01pt by the existing exporter.
   assert box==[Decimal('0'),Decimal('0'),Decimal('1190.55'),Decimal('841.89')],raw_box
   assert 'JIS-aligned architectural concept drawing' in d.metadata['subject']
  else:
   assert abs(mm(q.rect.width)-420)<.0002 and abs(mm(q.rect.height)-297)<.0002
  spans=[s for b in q.get_text('dict')['blocks'] if 'lines'in b for line in b['lines'] for s in line['spans']]
  draws=q.get_drawings()
  return {'spans':spans,'drawings':draws,'images':q.get_images(),'fonts':q.get_fonts(),'metadata':d.metadata,'pageBoxPt':box}
def pixels(path,save=None,crop=None):
 with fitz.open(path) as d:
  pix=d[0].get_pixmap(matrix=fitz.Matrix(300/72,300/72),alpha=False)
  if save:pix.save(save)
  if crop:
   d[0].get_pixmap(matrix=fitz.Matrix(300/72,300/72),clip=fitz.Rect(*(v*72/25.4 for v in ROI)),alpha=False).save(crop)
  return np.frombuffer(pix.samples,dtype=np.uint8).reshape(pix.height,pix.width,pix.n)
def proof_pdf(path,scale,texts,sub):
 z=pdf_data(path);assert not z['images'] and [s['text']for s in z['spans']]==texts and len(z['fonts'])==2 and all(f[2]=='Type0' and 'FloorplanTenantDraftJP'in f[3]for f in z['fonts'])
 assert 'A3 1:'+str(scale) in z['metadata']['subject']
 if idx:
  labels=z['spans'][-2:];assert labels[0]['text']=='印刷確認（図上50 mm）' and labels[1]['text']=='実寸 '+str(scale*50)+' mm'
  for s in labels:
   box=[mm(v)for v in s['bbox']];assert box[0]>=ROI[0] and box[1]>=ROI[1] and box[2]<=ROI[2] and box[3]<=ROI[3],box
  paths=z['drawings'][-4:];lines=[]
  for d in paths:
   assert len(d['items'])==1 and d['items'][0][0]=='l'
   _,p1,p2=d['items'][0];lines.append([mm(p1.x),mm(p1.y),mm(p2.x),mm(p2.y)])
  expected=[[345,289,395,289]]+[[x,287.8,x,290.2]for x in (345,370,395)]
  assert np.allclose(lines,expected,atol=.001,rtol=0),lines
  r={'paperLengthMm':lines[0][2]-lines[0][0],'modelLengthMm':50*scale,'nativeLabelBoundsMm':[[mm(v)for v in s['bbox']]for s in labels],'nativeLineEndpointsMm':lines,'images':0}
 else:r={'images':0}
 pixels(path,sub/'actual-a3-300dpi.png',sub/'actual-print-footer-300dpi.png')
 return z,r
def compare_pdf(before,after):
 old=pdf_data(before);new=pdf_data(after)
 assert old['spans']==new['spans'][:-2] and old['drawings']==new['drawings'][:-4],'existing native text/vector operations changed'
 A=pixels(before);B=pixels(after);assert A.shape==B.shape
 diff=np.any(A!=B,axis=2);h,w=diff.shape;y,x=np.ogrid[:h,:w];S=300/25.4
 # Include a conservative 1px edge halo only around the predeclared paper ROI.
 roi=(x>=ROI[0]*S-1)&(x<=ROI[2]*S+1)&(y>=ROI[1]*S-1)&(y<=ROI[3]*S+1)
 outside=int((diff&~roi).sum());inside=int((diff&roi).sum());assert outside==0 and inside>0,(outside,inside)
 return {'existingSpansExact':True,'existingDrawingsExact':True,'changedOutsideRoi':outside,'changedInsideRoi':inside,'roiPaperMm':ROI}
def normal_pdf_equal(a,b):
 za,zb=pdf_data(a,normal=True),pdf_data(b,normal=True);assert za['pageBoxPt']==zb['pageBoxPt']
 # The normal drawing may contain raster images. Check rendered pages and
 # extracted vector/text semantics; raw bytes are recorded separately.
 assert za['spans']==zb['spans'] and za['drawings']==zb['drawings'] and np.array_equal(pixels(a),pixels(b))
 return a.read_bytes()==b.read_bytes()
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.dist.resolve())));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='/tmp/gk-chromium/chromium',headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl'])
 try:
  for tag in ('scale50','scale20'):
   for w in a.widths:
    key=tag+'/'+str(w);sub=out/tag/str(w);sub.mkdir(parents=True);r={'checks':{},'exports':{},'errors':[],'fontRequests':[]};report['runs'][key]=r
    ctx=browser.new_context(viewport={'width':w,'height':{1440:900,390:844,320:720}[w]},accept_downloads=True);page=ctx.new_page();page.clock.set_fixed_time(report['clock']);page.set_default_timeout(30000)
    page.on('pageerror',lambda e:r['errors'].append(str(e)));page.on('console',lambda m:r['errors'].append(m.text) if m.type=='error' else None);page.on('request',lambda q:r['fontRequests'].append(q.url) if 'fontpack' in q.url else None)
    def ck(k,v):r['checks'][k]=bool(v);assert v,k
    def btn(s):return page.get_by_role('button',name=s,exact=True)
    def tab(t):
     q=page.get_by_role('dialog',name='プロジェクト条件とゾーン',exact=True)
     if q.count()and q.is_visible():q.get_by_role('button',name='条件パネルを閉じる',exact=True).click()
     q=btn('編集パネルを開く')
     if q.count()and q.is_visible():q.click()
     page.get_by_role('tab',name=t,exact=True).click()
    def save(label,name,mode='出力'):
     tab(mode);q=page.get_by_role('button',name=re.compile('^'+re.escape(label)))
     with page.expect_download(timeout=60000)as e:q.click()
     f=sub/name;e.value.save_as(str(f));r['exports'][name]={'sha256':sha(f),'bytes':f.stat().st_size,'name':e.value.suggested_filename};return f
    def normal(prefix):
     labels=[('JSON プロジェクト保存','json'),('SVG図面','svg'),('DXF','dxf'),('什器表CSV','csv')]+([('A3設計図PDF','pdf')] if w==1440 else [])
     return {ext:save(label,prefix+'.'+ext)for label,ext in labels}
    try:
     inp=out/(tag+'-input.json');d=json.loads(inp.read_text())
     page.goto('http://127.0.0.1:'+str(srv.server_address[1]));tab('出力');page.locator('input[type=file][accept*="json"]').set_input_files(str(inp));btn('読み込んで置き換える').click();tab('編集')
     q=page.get_by_role('dialog',name='編集と検証',exact=True)
     if q.count()and q.is_visible():q.get_by_role('button',name='編集パネルを閉じる',exact=True).click()
     page.locator('button[data-group-value="plan"]').click();bef=normal('before')
     ck('selected layout exact',canonical(bef['json'])['project']['tenantFrontageLayouts']==d['project']['tenantFrontageLayouts'])
     tab('表示');panel=page.locator('[data-role=tenant-context-panel]');toggle=panel.get_by_role('button',name='施設内テナント参照を表示',exact=True)
     if toggle.get_attribute('aria-pressed')=='false':toggle.click()
     edge=d['project']['tenantFrontageLayouts'][0]['edgeId'];panel.get_by_role('button',name=re.compile('^境界辺 '+edge+'、')).click()
     svgcard=page.locator('[data-role=tenant-frontage-svg-download]').first;pdfcard=page.locator('[data-role=tenant-native-pdf-download]')
     ck('svg/pdf selected exact ready',svgcard.get_attribute('data-output-state')=='ready' and pdfcard.get_attribute('data-state')=='coverage-ready' and btn('A3概念SVGを保存').is_enabled() and btn('A3概念PDFを保存（試作）').is_enabled())
     ck('no implicit font load',not r['fontRequests'])
     svgcard.scroll_into_view_if_needed();page.screenshot(path=str(sub/'actual-ready-card.png'))
     svg=save('A3概念SVGを保存','concept.svg','表示');scale,texts=proof_svg(svg,tag)
     pdf=save('A3概念PDFを保存（試作）','concept.pdf','表示');_,r['pdfProof']=proof_pdf(pdf,scale,texts,sub);ck('native pdf explicit font load',bool(r['fontRequests']))
     ck('independent dxf ready',page.locator('[data-role=tenant-frontage-dxf-download]').get_attribute('data-output-state')=='ready')
     concept_dxf=save('概念立面DXFを保存','concept.dxf','表示');ck('ASCII R12',concept_dxf.read_bytes().isascii() and b'AC1009' in concept_dxf.read_bytes())
     aft=normal('after');ck('normal doc exact',canonical(bef['json'])==canonical(aft['json']))
     for ext in bef:
      if ext=='pdf':r['normalPdfBeforeAfterRawExact']=normal_pdf_equal(bef[ext],aft[ext])
      else:ck('normal bytes '+ext,bef[ext].read_bytes()==aft[ext].read_bytes())
     if base:
      bp=a.baseline/tag/str(w);br=base['runs'][key];assert not br['errors'] and all(br['checks'].values())
      for name,v in br['exports'].items():assert sha(bp/name)==v['sha256']
      old=bp/'concept.svg';new=svg.read_bytes();removed,count=re.subn(rb'<g data-role="print-scale-check"[^>]*>[\s\S]*?</g>\n',b'',new)
      ck('candidate svg only added calibration group',count==1 and removed==old.read_bytes())
      r['visualCompare']=compare_pdf(bp/'concept.pdf',pdf)
      for name,v in br['exports'].items():
       if name in ('concept.svg','concept.pdf'):continue
       if name.endswith('.pdf'):r['normalPdfCrossBuildRawExact']=normal_pdf_equal(bp/name,sub/name)
       else:ck('baseline exact '+name,sha(sub/name)==v['sha256'])
     ck('no page errors',not r['errors']);ck('no 3d canvas',page.locator('canvas[aria-label="店舗3Dプレビュー"]').count()==0)
    except Exception as ex:r['errors'].append(str(ex));r['traceback']=traceback.format_exc();page.screenshot(path=str(sub/'HOLD.png'))
    finally:ctx.close();(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
 finally:browser.close();srv.shutdown();srv.server_close()
report['pass']=len(report['runs'])==2*len(a.widths) and all(not r['errors'] and all(r['checks'].values()) for r in report['runs'].values()) and all(sha(a.source_root/f)==h[idx]for f,h in PINS.items())
(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));print(json.dumps({'pass':report['pass'],'checks':sum(len(r['checks'])for r in report['runs'].values()),'errors':{k:r['errors']for k,r in report['runs'].items()if r['errors']}},ensure_ascii=False));raise SystemExit(0 if report['pass']else 1)
