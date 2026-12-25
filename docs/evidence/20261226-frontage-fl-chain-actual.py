"""Public tenant concept elevation exact FL rail A/B.
Actual native vector PDF and ordinary outputs; physical print SVG/PDF geometry only, no printer/JIS/installation certification. Frozen inputs, 3 QA variants and existing simple control."""
import argparse,json,hashlib,re,copy,xml.etree.ElementTree as ET,traceback,threading,http.server,socketserver,functools
from pathlib import Path
from decimal import Decimal
import fitz,numpy as np
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('dist',type=Path);p.add_argument('--expected-build-sha',required=True);p.add_argument('--source-root',type=Path,required=True);p.add_argument('--mode',choices=['baseline','candidate'],required=True);p.add_argument('--baseline',type=Path);p.add_argument('--baseline-receipt-sha');p.add_argument('--out',type=Path,required=True);p.add_argument('--widths',nargs='+',type=int,choices=[1440,390,320],default=[1440,320]);a=p.parse_args()
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(a.dist/'index.html')==a.expected_build_sha
PINS={'src/lib/tenantFrontageElevationSvg.ts':('987c2ba124501e275da7cb34c2823c27e69bf7e256d69958ca15124795f2f818','39aca42147682bfc971897549b49d3842bfd92f85171c913a63a3593e08d6be1'),'src/lib/tenantFrontageElevationSvg.test.ts':('8a490a47b643dfe060539332e6fe685115b0ca5f1af1acbd721e8d673d8c7a6a','639174e5d6022675435698cdb8046a2c91e3a84d5ad07daa989ac5aeb813ea5e'),'src/lib/tenantFrontageElevationPdf.test.ts':('f5d0859f2326d81eaafdd94f60175b001d4f8fba1759b765efe70dbf0d72357b','fc3b7e2c9be1aec4eb886518fb97acc288790bf00a94cc1a42d507d65cee5784'),'src/lib/tenantFrontageElevationPdf.ts':('e23d7313309b22d2327be3ca8c3a8cd3c17796d96581863e6122324818ec5067',)*2,'src/lib/tenantFrontageElevationDxf.ts':('5b434426521bf47fac47a9df5233f874e74399208c7fe7416ca1c2fb1c3e0ba5',)*2,'src/lib/tenantFrontagePdfFontCoverage.ts':('6b928bace0a9e5bedeecc61eafbb269df64ffa542d76c09b562a2838521e0ece',)*2}
idx=int(a.mode=='candidate');assert all(sha(a.source_root/f)==h[idx] for f,h in PINS.items())
assert (a.baseline is None)==(a.baseline_receipt_sha is None)
base=None
if idx:
 assert a.baseline and sha(a.baseline/'receipt.json')==a.baseline_receipt_sha
 base=json.loads((a.baseline/'receipt.json').read_text());assert base['pass'] and base['mode']=='baseline' and base['widths']==a.widths
else:assert a.baseline is None
root=Path('/workspace/scratch/ccdb7c42ce26')
inline=root/'tenant-frontage-corner-scale-proof/actual-1440-B/inline-input.json';simple=root/'tenant-print-scale-proof/B-v3/scale20-input.json'
assert sha(inline)=='7f524fdb13c6edb2b035b59a8a70b49924356c597c6340bba4e477b6f553ebd2' and sha(simple)=='a2bf8ed7632a3575bd9c47ef05edaaaffef3681273c6069296337af9ed7b36e5'
small=copy.deepcopy(json.loads(simple.read_text()));l=small['project']['tenantFrontageLayouts'][0];assert l['edgeId']=='corner-e4' and len(l['elements'])==1
panel=copy.deepcopy(l['elements'][0]);l['heightMm']=2200
l['elements']=[{**panel,'id':'qa-fl-lower','rect':{'startStationMm':0,'endStationMm':5000,'bottomFlMm':0,'topFlMm':1200.5}},{**panel,'id':'qa-fl-upper','rect':{'startStationMm':0,'endStationMm':5000,'bottomFlMm':1200.5,'topFlMm':2200}}]
hold=copy.deepcopy(json.loads(simple.read_text()));hold['project']['tenantFrontageLayouts'][0]['elements'][0]['rect']['bottomFlMm']=.1
tags=('scale50','scale20','control','near-hold')
cases={'scale50':(50,8000,2600,[2600,2490,2200,2100,0]),'scale20':(20,5000,2200,[2200,1200.5,0]),'control':(20,5000,2600,[]),'near-hold':(20,5000,2600,[])}
out=a.out;out.mkdir(parents=True,exist_ok=False)
(out/'scale50-input.json').write_bytes(inline.read_bytes());(out/'control-input.json').write_bytes(simple.read_bytes())
(out/'scale20-input.json').write_text(json.dumps(small,ensure_ascii=False,indent=2));(out/'near-hold-input.json').write_text(json.dumps(hold,ensure_ascii=False,indent=2))
report={'mode':a.mode,'buildSha256':a.expected_build_sha,'sourcePins':{f:h[idx] for f,h in PINS.items()},'widths':a.widths,'inputs':{k:sha(out/(k+'-input.json')) for k in tags},'clock':'2026-12-25T13:35:00.000Z','scope':'actual public A3 tenant FL dimension reference only; exact authored local floor levels and vector paper geometry, not physical printer, construction or JIS certification','runs':{},'pass':False}
if base:assert base['inputs']==report['inputs'] and base['clock']==report['clock']
def canonical(path):
 d=json.loads(path.read_text());d.pop('updatedAt',None);return d
def elems(e,role):return [x for x in e.iter() if x.get('data-role')==role]
def mm(v):return float(v)*25.4/72
def label(fl):return 'FL'+str(int(fl) if int(fl)==fl else fl)
def proof_svg(path,tag):
 e=ET.parse(path).getroot();assert (e.get('width'),e.get('height'),e.get('viewBox'))==('420mm','297mm','0 0 420 297')
 scale,width,height,levels=cases[tag];assert int(e.get('data-scale-denominator'))==scale
 prof,=elems(e,'elevation-profile');assert abs(float(prof.get('data-frame-paper-width'))*scale-width)<1e-7 and abs(float(prof.get('data-frame-paper-height'))*scale-height)<1e-7
 assert len(elems(e,'print-scale-check'))==1
 groups=elems(e,'fl-level-chain');holds=elems(e,'fl-level-chain-hold')
 assert len(groups)==int(bool(levels) and idx) and len(holds)==int(tag=='near-hold' and idx)
 texts=[x.text for x in e.iter()if x.tag.endswith('text')and x.text]
 right=float(prof.get('data-frame-paper-x'))+float(prof.get('data-frame-paper-width'));top=float(prof.get('data-frame-paper-y'));bottom=top+float(prof.get('data-frame-paper-height'))
 rail=right+4;labelx=right+9
 roi=(right+.5,top-.75,labelx+max((len(label(x))*3 for x in levels),default=0)+1,bottom+.75) if levels else ((370,188,411,195) if tag=='near-hold' else None)
 expectedLines=[];expectedTexts=[];textCenters=[]
 if groups:
  g=groups[0];assert g.get('data-fl-datum')=='local-floor' and int(g.get('data-level-count'))==len(levels) and abs(float(g.get('data-paper-rail-x'))-rail)<1e-8
  expectedLines.append([rail,top,rail,bottom]);spine,=elems(g,'fl-level-spine')
  readLine=lambda x:[float(x.get(k))for k in ('x1','y1','x2','y2')]
  assert np.allclose(readLine(spine),expectedLines[0],atol=1e-8,rtol=0)
  for witness,fl in zip(elems(g,'fl-level-witness'),levels,strict=True):
   y=bottom-fl/scale;center=float(witness.get('data-label-paper-y'));assert float(witness.get('data-fl-mm-exact'))==fl and abs(float(witness.get('data-true-paper-y'))-y)<1e-8 and top+3-1e-8<=center<=bottom-3+1e-8
   tick,=elems(witness,'fl-level-tick');leader,=elems(witness,'fl-level-leader');txt,=elems(witness,'fl-level-label')
   wantTick=[right+1,y,rail+1,y];wantLeader=[rail+1,y,labelx-1,center]
   assert np.allclose(readLine(tick),wantTick,atol=1e-8,rtol=0) and np.allclose(readLine(leader),wantLeader,atol=1e-8,rtol=0)
   assert txt.text==label(fl) and float(txt.get('font-size'))==3 and abs(float(txt.get('x'))-labelx)<1e-8 and abs(float(txt.get('y'))-center-1)<1e-8
   expectedLines.extend([wantTick,wantLeader]);expectedTexts.append(label(fl));textCenters.append(center)
  assert all(b-a>=5-1e-8 for a,b in zip(textCenters,textCenters[1:]))
 if holds:assert holds[0].text=='FL寸法は構成表参照' and not groups;expectedTexts=[holds[0].text]
 return scale,texts,{'roi':roi,'levels':levels,'nativeLines':expectedLines,'newTexts':expectedTexts,'textCenters':textCenters,'labelX':labelx,'top':top,'bottom':bottom}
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
def pixels(path,save=None,crop=None,roi=None):
 with fitz.open(path) as d:
  pix=d[0].get_pixmap(matrix=fitz.Matrix(300/72,300/72),alpha=False)
  if save:pix.save(save)
  if crop and roi:d[0].get_pixmap(matrix=fitz.Matrix(300/72,300/72),clip=fitz.Rect(*(v*72/25.4 for v in roi)),alpha=False).save(crop)
  return np.frombuffer(pix.samples,dtype=np.uint8).reshape(pix.height,pix.width,pix.n)
def classify_new(z,proof):
 roi=proof['roi'];expected=proof['newTexts'];chosen=[]
 for i,s in enumerate(z['spans']):
  box=[mm(v)for v in s['bbox']]
  if expected and s['text'] in expected and roi[0]<=box[0] and box[2]<=roi[2] and roi[1]<=box[1] and box[3]<=roi[3]:chosen.append(i)
 assert [z['spans'][i]['text']for i in chosen]==expected
 found=[]
 for i,d in enumerate(z['drawings']):
  if len(d['items'])!=1 or d['items'][0][0]!='l':continue
  _,p1,p2=d['items'][0];coords=[mm(p1.x),mm(p1.y),mm(p2.x),mm(p2.y)]
  if any(np.allclose(coords,v,atol=.001,rtol=0)for v in proof['nativeLines']):found.append((i,coords))
 assert len(found)==len(proof['nativeLines']) and all(np.allclose(v,w,atol=.001,rtol=0)for (_,v),w in zip(found,proof['nativeLines'],strict=True))
 return chosen,[i for i,_ in found]
def proof_pdf(path,scale,texts,sub,proof):
 z=pdf_data(path);assert not z['images'] and [s['text']for s in z['spans']]==texts and len(z['fonts'])==2 and all(f[2]=='Type0' and 'FloorplanTenantDraftJP'in f[3]for f in z['fonts'])
 assert 'A3 1:'+str(scale) in z['metadata']['subject']
 ts,ds=classify_new(z,proof)
 if proof['levels'] and idx:
  spans=[z['spans'][i]for i in ts];assert all(abs(mm(s['size'])-3)<.001 for s in spans)
  boxes=[[mm(v)for v in s['bbox']]for s in spans];assert all(a[3]<b[1] for a,b in zip(boxes,boxes[1:]))
  for s,center in zip(spans,proof['textCenters'],strict=True):assert abs(mm(s['origin'][1])-center-1)<.001
 else:boxes=[]
 pixels(path,sub/'actual-a3-300dpi.png',sub/'actual-fl-region-300dpi.png',proof['roi'])
 return z,{'newNativeTextBoxesMm':boxes,'newVectorLineCount':len(ds),'expected':proof,'images':0}
def compare_pdf(before,after,proof):
 old=pdf_data(before);new=pdf_data(after);ts,ds=classify_new(new,proof)
 assert old['spans']==[s for i,s in enumerate(new['spans'])if i not in ts],'existing native spans changed'
 # Insertion shifts paint sequence numbers only. All other geometry/style fields and original order exact.
 norm=lambda d:{k:v for k,v in d.items()if k!='seqno'}
 assert [norm(d)for d in old['drawings']]==[norm(d)for i,d in enumerate(new['drawings'])if i not in ds],'existing native paths changed'
 A=pixels(before);B=pixels(after);assert A.shape==B.shape
 diff=np.any(A!=B,axis=2);h,w=diff.shape;y,x=np.ogrid[:h,:w];S=300/25.4;roi=proof['roi']
 if proof['newTexts']:
  assert roi
  mask=(x>=roi[0]*S-1)&(x<=roi[2]*S+1)&(y>=roi[1]*S-1)&(y<=roi[3]*S+1)
  outside=int((diff&~mask).sum());inside=int((diff&mask).sum());assert outside==0 and inside>0,(outside,inside)
 else:
  outside=int(diff.sum());inside=0;assert outside==0 and before.read_bytes()==after.read_bytes()
 return {'existingSpansExact':True,'existingDrawingsExactApartFromInsertedPaintSequence':True,'changedOutsideRoi':outside,'changedInsideRoi':inside,'roiPaperMm':roi}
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
  for tag in tags:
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
     svg=save('A3概念SVGを保存','concept.svg','表示');scale,texts,proof=proof_svg(svg,tag)
     pdf=save('A3概念PDFを保存（試作）','concept.pdf','表示');_,r['pdfProof']=proof_pdf(pdf,scale,texts,sub,proof);ck('native pdf explicit font load',bool(r['fontRequests']))
     ck('independent dxf ready',page.locator('[data-role=tenant-frontage-dxf-download]').get_attribute('data-output-state')=='ready')
     concept_dxf=save('概念立面DXFを保存','concept.dxf','表示');ck('ASCII R12',concept_dxf.read_bytes().isascii() and b'AC1009' in concept_dxf.read_bytes())
     aft=normal('after');ck('normal doc exact',canonical(bef['json'])==canonical(aft['json']))
     for ext in bef:
      if ext=='pdf':r['normalPdfBeforeAfterRawExact']=normal_pdf_equal(bef[ext],aft[ext])
      else:ck('normal bytes '+ext,bef[ext].read_bytes()==aft[ext].read_bytes())
     if base:
      bp=a.baseline/tag/str(w);br=base['runs'][key];assert not br['errors'] and all(br['checks'].values())
      for name,v in br['exports'].items():assert sha(bp/name)==v['sha256']
      old=bp/'concept.svg';new=svg.read_bytes();expected=old.read_bytes()
      if proof['levels']:
       # Exact bytes of the original SVG remain, remove only the nested FL chain up to its next known sibling.
       start=new.index(b'<g data-role="fl-level-chain"');end=new.index(b'<g data-role="dimension-rails"',start);assert new[end-5:end]==b'</g>\n';removed=new[:start]+new[end:]
      elif tag=='near-hold':
       removed,count=re.subn(r'<text[^>]*data-role="fl-level-chain-hold"[^>]*>FL寸法は構成表参照</text>\n'.encode(),b'',new);assert count==1
      else:removed=new
      ck('candidate SVG only FL group or explicit hold note',removed==expected)
      r['visualCompare']=compare_pdf(bp/'concept.pdf',pdf,proof)
      for name,v in br['exports'].items():
       if name in ('concept.svg','concept.pdf'):continue
       if name.endswith('.pdf'):r['normalPdfCrossBuildRawExact']=normal_pdf_equal(bp/name,sub/name)
       else:ck('baseline exact '+name,sha(sub/name)==v['sha256'])
     ck('no page errors',not r['errors']);ck('no 3d canvas',page.locator('canvas[aria-label="店舗3Dプレビュー"]').count()==0)
    except Exception as ex:r['errors'].append(str(ex));r['traceback']=traceback.format_exc();page.screenshot(path=str(sub/'HOLD.png'))
    finally:ctx.close();(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
 finally:browser.close();srv.shutdown();srv.server_close()
report['pass']=len(report['runs'])==len(tags)*len(a.widths) and all(not r['errors'] and all(r['checks'].values()) for r in report['runs'].values()) and all(sha(a.source_root/f)==h[idx]for f,h in PINS.items())
(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));print(json.dumps({'pass':report['pass'],'checks':sum(len(r['checks'])for r in report['runs'].values()),'errors':{k:r['errors']for k,r in report['runs'].items()if r['errors']}},ensure_ascii=False));raise SystemExit(0 if report['pass']else 1)
