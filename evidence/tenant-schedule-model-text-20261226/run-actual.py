"""Public A4 equipment schedule A/B: exact NKB-120 wrapped ASCII model searchability.
No WebGL, no authoring, no source writes, no printer or JIS certification.
Root slot only, predeclared exact/edited/non-target controls.
"""
import argparse,json,hashlib,copy,re,traceback,threading,http.server,socketserver,functools,io,math
from pathlib import Path
import fitz,numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('dist',type=Path);p.add_argument('--expected-build-sha',required=True);p.add_argument('--source-root',type=Path,required=True);p.add_argument('--mode',choices=['baseline','candidate'],required=True);p.add_argument('--baseline',type=Path);p.add_argument('--baseline-receipt-sha');p.add_argument('--out',type=Path,required=True);p.add_argument('--widths',nargs='+',type=int,choices=[1440,320],default=[1440]);a=p.parse_args()
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
assert sha(a.dist/'index.html')==a.expected_build_sha
pins={'src/lib/equipmentSchedule.ts':('e1ef3a83850af357248f25b9664c33cab3b0ef122c3fb54fe9f9a404e3070719','ca86fbe4635be1dffefad167a3cff0b422fd6db0d0ffcc811fd1927a3c11dbde'),'src/lib/equipmentSchedule.test.ts':('8c8c437e2767a5613218307895b0f031ae20e4e5331ebff3f9bd6f0bfe8bb593','d87e60c42ec888dee88b707ae2f441bfed0c4c9637d6bb6057ff55ce60c85782'),'src/lib/exporters.ts':('978c877e9091dafc04a691d700b2c08560d843d931fc8cb676a21aba7a15d40f',)*2,'src/lib/floorplanDraftJpFont.ts':('400cfa56ca8f1dbb7ca3bd50bb2514e5707d48badaee99e7321fad2b92687518',)*2,'src/lib/nkb120DrawingReference.ts':('c52c8cc7c7ea050065ee01964747ccb55a5a14e8894d0d61bc531c1b39f977b0',)*2}
idx=int(a.mode=='candidate');assert all(sha(a.source_root/f)==v[idx]for f,v in pins.items())
assert (a.baseline is None)==(a.baseline_receipt_sha is None)
base=None
if idx:
 assert a.baseline and sha(a.baseline/'receipt.json')==a.baseline_receipt_sha
 base=json.loads((a.baseline/'receipt.json').read_text());assert base['pass'] and base['mode']=='baseline' and base['widths']==a.widths
else:assert a.baseline is None
W=Path('/workspace/scratch/ccdb7c42ce26/atomic-roster-optin-proof');nkb=W/'nkb11-A0/loaded.json';bakery=W/'bakery-A0/loaded.json'
assert sha(nkb)=='4516dfcd68b5c8755ad24ba1551ad23632b668d0ad83a5ab4bd5545598ff5223' and sha(bakery)=='01e4cc7a51e4fac9d1a2e732e5e303cda6856378dc04e65b01c30f798812a9dc'
out=a.out;out.mkdir(parents=True,exist_ok=False)
(out/'exact.json').write_bytes(nkb.read_bytes());(out/'control.json').write_bytes(bakery.read_bytes())
edited=json.loads(nkb.read_text());targets=[f for f in edited['fixtures']if f.get('assetPresetId')=='aichi-display-nkb120-back-open-box-shelf-reference'];assert len(targets)==2
targets[0]['width']=1.2005;targets[1]['sourceUrl']='https://example.invalid/qa-unconfirmed';(out/'edited.json').write_text(json.dumps(edited,ensure_ascii=False,indent=2))
report={'mode':a.mode,'buildSha':a.expected_build_sha,'sourcePins':{f:v[idx]for f,v in pins.items()},'widths':a.widths,'inputs':{k:sha(out/(k+'.json'))for k in ('exact','edited','control')},'clock':'2026-12-25T13:35:00.000Z','scope':'actual A4 registered model token search only; not installation, manufacturer inspection, full vector, actual printer or JIS certification','runs':{},'pass':False}
if base:assert base['inputs']==report['inputs'] and base['clock']==report['clock']
def canonical(path):
 d=json.loads(path.read_text());d.pop('updatedAt',None);return d
def mm(pt):return pt*25.4/72
MODEL='NKB-120';ROW=32*297/1754;X=636*210/1240
IDS=['fixture-bakery-nkb120-display-trial-nkb120-reference-1','fixture-bakery-nkb120-display-trial-nkb120-reference-2']
def collect(path):
 pages=[]
 with fitz.open(path)as d:
  assert 'Whole-building equipment schedule' in d.metadata['subject']
  for page in d:
   assert abs(mm(page.rect.width)-210)<.001 and abs(mm(page.rect.height)-297)<.001
   spans=[s for b in page.get_text('dict')['blocks']if 'lines'in b for l in b['lines']for s in l['spans']]
   images=page.get_image_info(xrefs=True);assert len(images)==1 and images[0]['width']==1240 and images[0]['height']==1754
   raw=d.extract_image(images[0]['xref'])['image'];image=np.asarray(Image.open(io.BytesIO(raw)).convert('RGB'))
   assert image.shape==(1754,1240,3)
   pages.append({'spans':spans,'searchCount':len(page.search_for(MODEL)),'pageRect':list(page.rect),'drawings':page.get_drawings(),'image':image,'imageSha':hashlib.sha256(raw).hexdigest(),'fonts':page.get_fonts()})
 return pages
def baseline_geometry(pdf):
 old=collect(pdf);assert len(old)==2 and sum(z['searchCount']for z in old)==0
 anchors=[]
 for fid in IDS:
  key='什器ID: '+fid+' / 階ID: level_ground'
  rows=[(i,j)for i,page in enumerate(old)for j,s in enumerate(page['spans'])if s['text']==key];assert len(rows)==1
  i,j=rows[0];assert i==1;spans=old[i]['spans'];dim=spans[j+1]
  assert dim['text']=='登録寸法 W1200 × D600 × H1500 mm'
  baseline=mm(dim['origin'][1])+ROW;yp=round(baseline*1754/297)
  # Actual model glyph pixels from the existing PDF's embedded JPEG only.
  # Nearby maker/placement rows are 32px away and excluded from this search.
  ys,xs=np.where(np.max(old[i]['image'][yp-23:yp+3,636:850],axis=2)<140);assert len(xs)>0
  left,right=int(xs.min()+636),int(xs.max()+637);top,bottom=int(ys.min()+yp-23),int(ys.max()+yp-22)
  assert 636<=left<right<800 and yp-23<=top<bottom<=yp+3
  x0=(left//16)*16;x1=((right+15)//16)*16+16;y0=(top//16)*16;y1=((bottom+15)//16)*16
  assert x1<850 and y0>=yp-32 and y1<=yp+16
  # Separate raw JPEG MCU ROI and visible PDF glyph metric ROI. Native font
  # ascent/descent can extend beyond old dark raster pixels; only the extra
  # 16px below is included for visible composite, all existing native spans
  # remain exact and raw non-target image pixels outside MCU remain exact.
  anchors.append({'id':fid,'page':i,'modelOriginMm':[X,baseline],'oldGlyphPixelBounds':[left,top,right,bottom],'jpegMcuRoi':[x0,y0,x1,y1],'pdfVisualRoiSourcePx':[x0,y0,x1,y1+16]})
 return anchors
def render(pdf,sub,anchors=None):
 with fitz.open(pdf)as d:
  for i,page in enumerate(d):
   pix=page.get_pixmap(matrix=fitz.Matrix(150/72,150/72),alpha=False);pix.save(sub/f'schedule-{i+1}.png')
  if anchors:
   for k,q in enumerate(anchors):
    x0,y0,x1,y1=q['pdfVisualRoiSourcePx'];rect=fitz.Rect(x0*210/1240*72/25.4,y0*297/1754*72/25.4,x1*210/1240*72/25.4,y1*297/1754*72/25.4)
    p0=d[q['page']].get_pixmap(matrix=fitz.Matrix(300/72,300/72),clip=rect,alpha=False);p0.save(sub/f'model-token-{k+1}-300dpi.png')
def compare_positive(ap,bp,anchors):
 A=collect(ap);B=collect(bp);assert len(A)==len(B)==2
 assert sum(z['searchCount']for z in A)==0 and sum(z['searchCount']for z in B)==2
 rec=[]
 for i,(old,new) in enumerate(zip(A,B)):
  assert old['pageRect']==new['pageRect'] and old['drawings']==new['drawings']
  fresh=[s for s in new['spans']if s['text'] in ('NKB-120',' NKB-120')]
  assert old['spans']==[s for s in new['spans']if s['text'] not in ('NKB-120',' NKB-120')],'existing native cells changed'
  here=[q for q in anchors if q['page']==i];assert len(fresh)==len(here)
  for s,q in zip(fresh,here):
   actual=[mm(v)for v in s['origin']];assert max(abs(x-y)for x,y in zip(actual,q['modelOriginMm']))<.001,(actual,q)
   box=[mm(v)for v in s['bbox']];x0,y0,x1,y1=q['pdfVisualRoiSourcePx'];roi=[x0*210/1240,y0*297/1754,x1*210/1240,y1*297/1754]
   assert box[0]>=roi[0] and box[1]>=roi[1] and box[2]<=roi[2] and box[3]<=roi[3],(box,roi)
   gx0,gy0,gx1,gy1=q['oldGlyphPixelBounds'];assert not np.any(np.max(new['image'][gy0:gy1,gx0:gx1],axis=2)<140),'raster ghost token remained'
   q['actualNativeOriginMm']=actual;q['actualNativeBoundsMm']=box
  mask=np.zeros((1754,1240),dtype=bool)
  for q in here:
   x0,y0,x1,y1=q['jpegMcuRoi'];mask[y0:y1,x0:x1]=True
  diff=np.any(old['image']!=new['image'],axis=2);outside=int((diff&~mask).sum());inside=int((diff&mask).sum());assert outside==0 and (inside>0)==bool(here),(i,outside,inside)
  rec.append({'page':i+1,'newNativeTokens':len(fresh),'jpegChangedOutside':outside,'jpegChangedInside':inside,'oldImageSha':old['imageSha'],'newImageSha':new['imageSha']})
 with fitz.open(ap)as x,fitz.open(bp)as y:
  for i,z in enumerate(rec):
   u=x[i].get_pixmap(matrix=fitz.Matrix(300/72,300/72),alpha=False);v=y[i].get_pixmap(matrix=fitz.Matrix(300/72,300/72),alpha=False);assert (u.width,u.height,u.n)==(v.width,v.height,v.n)
   A0=np.frombuffer(u.samples,dtype=np.uint8).reshape(u.height,u.width,u.n);B0=np.frombuffer(v.samples,dtype=np.uint8).reshape(v.height,v.width,v.n)
   diff=np.any(A0!=B0,axis=2);mask=np.zeros(diff.shape,dtype=bool)
   for q in [q for q in anchors if q['page']==i]:
    x0,y0,x1,y1=q['pdfVisualRoiSourcePx'];scaleX=u.width/1240;scaleY=u.height/1754
    mask[max(0,math.floor(y0*scaleY)-1):min(u.height,math.ceil(y1*scaleY)+1),max(0,math.floor(x0*scaleX)-1):min(u.width,math.ceil(x1*scaleX)+1)]=True
   z['fullCompositeChangedOutside']=int((diff&~mask).sum());z['fullCompositeChangedInside']=int((diff&mask).sum());assert z['fullCompositeChangedOutside']==0
 return {'pages':rec,'anchors':anchors,'newSearchHits':2,'priorNativeExact':True}
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(a.dist.resolve())));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright()as pw:
 browser=pw.chromium.launch(executable_path='/tmp/gk-chromium/chromium',headless=True,args=['--no-sandbox','--disable-gpu','--disable-webgl'])
 try:
  for tag in ('exact','edited','control'):
   for w in a.widths:
    key=tag+'/'+str(w);sub=out/tag/str(w);sub.mkdir(parents=True);r={'checks':{},'exports':{},'errors':[]};report['runs'][key]=r
    ctx=browser.new_context(viewport={'width':w,'height':900 if w==1440 else 680},accept_downloads=True);page=ctx.new_page();page.clock.set_fixed_time(report['clock']);page.set_default_timeout(30000)
    page.on('pageerror',lambda e:r['errors'].append(str(e)));page.on('console',lambda m:r['errors'].append(m.text)if m.type=='error'else None)
    def ck(k,v):r['checks'][k]=bool(v);assert v,k
    def btn(s):return page.get_by_role('button',name=s,exact=True)
    def tab(t):
     q=page.get_by_role('dialog',name='プロジェクト条件とゾーン',exact=True)
     if q.count()and q.is_visible():q.get_by_role('button',name='条件パネルを閉じる',exact=True).click()
     q=btn('編集パネルを開く')
     if q.count()and q.is_visible():q.click()
     page.get_by_role('tab',name=t,exact=True).click()
    def save(label,name):
     tab('出力');q=page.get_by_role('button',name=re.compile('^'+re.escape(label)))
     with page.expect_download(timeout=60000)as e:q.click()
     f=sub/name;e.value.save_as(str(f));r['exports'][name]={'sha256':sha(f),'bytes':f.stat().st_size,'name':e.value.suggested_filename};return f
    def normal(prefix):
     return {ext:save(label,prefix+'.'+ext)for label,ext in [('JSON プロジェクト保存','json'),('SVG図面','svg'),('DXF','dxf'),('什器表CSV','fixtures.csv'),('仕様根拠CSV','spec.csv')]}
    try:
     inp=out/(tag+'.json');source=json.loads(inp.read_text())
     page.goto('http://127.0.0.1:'+str(srv.server_address[1]));tab('出力');page.locator('input[type=file][accept*="json"]').set_input_files(str(inp));btn('読み込んで置き換える').click();tab('編集')
     q=page.get_by_role('dialog',name='編集と検証',exact=True)
     if q.count()and q.is_visible():q.get_by_role('button',name='編集パネルを閉じる',exact=True).click()
     page.locator('button[data-group-value="plan"]').click()
     bef=normal('before');live=canonical(bef['json'])
     ck('source fixture all authored records exact',live['fixtures']==source['fixtures'] and live['fixtureTypes']==source['fixtureTypes'] and live['assets']==source['assets'])
     tab('出力');page.get_by_role('button',name=re.compile('^全館什器台帳PDF')).scroll_into_view_if_needed();page.screenshot(path=str(sub/'actual-export-ready.png'))
     pdf=save('全館什器台帳PDF','schedule.pdf');data=collect(pdf);r['pageCount']=len(data);r['searchHits']=sum(z['searchCount']for z in data)
     ck('expected NKB search count',r['searchHits']==(2 if idx and tag=='exact'else 0))
     anchors=None
     if tag=='exact':
      if not idx:anchors=baseline_geometry(pdf);r['baselineAnchors']=anchors
      else:
       bp=a.baseline/tag/str(w);br=base['runs'][key];assert not br['errors'] and all(br['checks'].values()) and sha(bp/'schedule.pdf')==br['exports']['schedule.pdf']['sha256']
       anchors=copy.deepcopy(br['baselineAnchors']);r['modelTokenComparison']=compare_positive(bp/'schedule.pdf',pdf,anchors)
     render(pdf,sub,anchors)
     aft=normal('after')
     for ext in bef:ck('ordinary bytes '+ext,bef[ext].read_bytes()==aft[ext].read_bytes())
     if base:
      bp=a.baseline/tag/str(w);br=base['runs'][key];assert not br['errors'] and all(br['checks'].values())
      for name,v in br['exports'].items():
       assert sha(bp/name)==v['sha256']
       if name=='schedule.pdf'and tag=='exact':continue
       ck('baseline exact bytes '+name,sha(sub/name)==v['sha256'])
     ck('no page errors',not r['errors']);ck('no 3d canvas',page.locator('canvas[aria-label="店舗3Dプレビュー"]').count()==0)
    except Exception as e:r['errors'].append(str(e));r['traceback']=traceback.format_exc();page.screenshot(path=str(sub/'HOLD.png'))
    finally:ctx.close();(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
 finally:browser.close();srv.shutdown();srv.server_close()
report['pass']=len(report['runs'])==3*len(a.widths)and all(not r['errors']and all(r['checks'].values())for r in report['runs'].values()) and all(sha(a.source_root/f)==v[idx]for f,v in pins.items())
(out/'receipt.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));print(json.dumps({'pass':report['pass'],'checks':sum(len(r['checks'])for r in report['runs'].values()),'errors':{k:r['errors']for k,r in report['runs'].items()if r['errors']}},ensure_ascii=False));raise SystemExit(0 if report['pass']else 1)
