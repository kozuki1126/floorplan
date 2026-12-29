"""Fixed source-defined ROI raster QA only after native-operator PASS.
Different renderers are expected; no global pixel-equality claim. Never change
mask/threshold after seeing results. Save all raw images and HOLD on failure."""
from pathlib import Path as P
import hashlib,json,sys,subprocess
from PIL import Image,ImageDraw,ImageFont
import numpy as np
D=P(sys.argv[1]);PINS=P(sys.argv[2]);Q=D/'independent-raster';assert not Q.exists();Q.mkdir()
p=json.loads(PINS.read_bytes());r=json.loads((D/'independent-native-operators.json').read_bytes());assert r['terminal']=='PRIMARY_NATIVE_PDF_OPERATOR_SCOPE_ONLY'
svg=D/'source-FP-01.svg';pdf=D/'FP-01-native-trial.pdf';H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert H(svg)==p['sourceSvgSHA256']==r['sourceSvgSHA256']and H(pdf)==r['pdfSHA256']
A=Q/'source-FP-01.svg.png';B=Q/'native-FP-01.pdf.png'
with (Q/'source-render.log').open('xb')as f:assert subprocess.run(['inkscape',str(svg),'--export-type=png','--export-filename='+str(A),'--export-width=1400','--export-height=990'],stdout=f,stderr=subprocess.STDOUT).returncode==0
with (Q/'pdf-render.log').open('xb')as f:assert subprocess.run(['pdftoppm','-png','-singlefile','-scale-to-x','1400','-scale-to-y','990',str(pdf),str(B.with_suffix(''))],stdout=f,stderr=subprocess.STDOUT).returncode==0
ims=[Image.open(x).convert('RGB')for x in (A,B)];assert all(i.size==(1400,990)for i in ims);arr=[np.asarray(i,dtype=np.float64)for i in ims]
rois=p['fixedRasterRoisSvg'];c=p['fixedRasterCriteria'];metrics={};errors=[]
def slice_roi(a,b):x0,y0,x1,y1=b;return a[y0:y1,x0:x1]
def center(weights):
 y,x=np.indices(weights.shape);total=weights.sum()
 if total<=0:raise ValueError('no source-defined ink')
 return [float((x*weights).sum()/total),float((y*weights).sum()/total),float(total)]
# Source dimension stroke #57636a on page #fcfbf7 exceeds dark-max100
# by six blue DN. Detect geometry with predeclared weighted color projection,
# not text darkness. Pin source colors and ink coverage threshold=.25.
def geometry_ink(img,role):
 bg=np.array([252,251,247]);fg=np.array([38,52,47])if role=='scaleBarGeometry'else np.array([87,99,106]);v=bg-fg
 coverage=np.clip(((bg-img)*v).sum(axis=2)/(v*v).sum(),0,1)
 return np.where(coverage>=.25,coverage,0)
for name,axis in [('scaleBarGeometry','xy'),('frontageDimensionLineInterior','y'),('depthDimensionLineInterior','x')]:
 try:
  a,b=[center(geometry_ink(slice_roi(x,rois[name]),name))for x in arr];shift=[abs(x-y)for x,y in zip(a[:2],b[:2])]
  worst=max(shift if axis=='xy'else [shift[0]if axis=='x'else shift[1]])
  if worst>c['geometryLineCenterShiftMaxSvgPixels']:errors.append(name+': geometry shift')
  metrics[name]={'sourceCenter':a[:2],'pdfCenter':b[:2],'axis':axis,'shift':shift,'maxRequiredShift':worst,'sourceInkWeight':a[2],'pdfInkWeight':b[2]}
 except Exception as e:errors.append(name+': '+str(e))
# Source card dimensions from authoritative exact FP-01 metadata, fixed at
# candidate registration; the text mask is restricted to original ROI.
cards={'zone6CentralGlyphInsideCard':[548,530,642,554],'zone7CentralGlyphInsideCard':[315.5,633,345.5,653]}
def dark(img):return img.max(axis=2)<=c['darkThresholdRgbMax']
for name,card in cards.items():
 try:
  b=rois[name];details=[]
  for x in arr:
   mask=dark(slice_roi(x,b));cy,cx=np.nonzero(mask)
   if not len(cx):raise ValueError('no glyph ink')
   # Require no glyph darkness outside declared ROI within the unclipped
   # inner card (border light color is above dark threshold).
   ic=[int(np.ceil(card[0]+1.5)),int(np.ceil(card[1]+1.5)),int(np.floor(card[2]-1.5)),int(np.floor(card[3]-1.5))]
   full=dark(slice_roi(x,ic));iy,ix=np.nonzero(full)
   if np.any(ix+ic[0]<b[0])or np.any(ix+ic[0]>=b[2])or np.any(iy+ic[1]<b[1])or np.any(iy+ic[1]>=b[3]):errors.append(name+': dark card ink outside fixed ROI')
   lo=[int(cx.min()+b[0]),int(cy.min()+b[1])];hi=[int(cx.max()+b[0]+1),int(cy.max()+b[1]+1)]
   inset=min(lo[0]-card[0],lo[1]-card[1],card[2]-hi[0],card[3]-hi[1]);details.append({'center':[float(cx.mean()+b[0]+.5),float(cy.mean()+b[1]+.5)],'darkCount':len(cx),'bbox':[lo,hi],'cardInset':inset})
  a,z=details;shift=float(np.linalg.norm(np.array(a['center'])-np.array(z['center'])));ratio=z['darkCount']/a['darkCount']
  if shift>c['centralGlyphInkCentroidShiftMaxSvgPixels']:errors.append(name+': glyph shift')
  if not c['centralGlyphInkCountRatioMin']<=ratio<=c['centralGlyphInkCountRatioMax']:errors.append(name+': glyph count ratio')
  if min(a['cardInset'],z['cardInset'])<c['minimumGlyphCardInsetSvgPixels']:errors.append(name+': card inset')
  metrics[name]={'source':a,'pdf':z,'centerShift':shift,'inkRatio':ratio}
 except Exception as e:errors.append(name+': '+str(e))
# Facade long lines remain a visual reviewer gate, with fixed ROI numerical
# differences provided as diagnostics, not post-hoc acceptance thresholds.
a,b=[slice_roi(x,rois['facadeTwoLines'])for x in arr];d=np.abs(a-b);metrics['facadeTwoLines']={'meanRgbAbsDiff':float(d.mean()),'changedPctAnyChannelGt10':float(np.mean(d.max(axis=2)>10)*100),'sourceDarkCount':int(dark(a).sum()),'pdfDarkCount':int(dark(b).sum()),'visualReviewRequired':True}
font='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc';f=lambda n:ImageFont.truetype(font,n,index=0)
canvas=Image.new('RGB',(1640,1190),'#f0f3f6');draw=ImageDraw.Draw(canvas)
draw.text((24,14),'ひびき市場｜FP-01 本図 ネイティブPDF試験',font=f(28),fill='#20374b')
draw.text((24,52),'左：正本SVG　右：実PDF　A3・1:100（参考／施工未認証）',font=f(19),fill='#42586b')
for i,img in enumerate(ims):
 x=20+i*810;canvas.paste(img.resize((800,566),Image.Resampling.LANCZOS),(x,88));draw.rectangle((x,88,x+800,654),outline='#99aab7')
for i,name in enumerate(['zone6CentralGlyphInsideCard','zone7CentralGlyphInsideCard','facadeTwoLines']):
 box=rois[name];x=20+i*540;yp=690;draw.text((x,yp),name,font=f(16),fill='#20374b')
 for j,img in enumerate(ims):
  crop=img.crop(tuple(box));w,h=crop.size;scale=min(260/w,200/h);new=crop.resize((int(w*scale),int(h*scale)),Image.Resampling.NEAREST);canvas.paste(new,(x+j*265,yp+36));draw.rectangle((x+j*265,yp+36,x+j*265+new.width,yp+36+new.height),outline='#99aab7')
draw.text((24,1005),'固定ROI数値検証：'+('HOLD'if errors else'スコープ内PASS／目視監査未完了'),font=f(24),fill='#a13d36'if errors else'#24664c')
draw.text((24,1050),'本図PDF候補は独立目視監査・実印刷・JIS適合未認証',font=f(18),fill='#42586b')
canvas.save(Q/'actual-primary-svg-pdf-comparison.png')
out={'terminal':'PRIMARY_NATIVE_RASTER_FIXED_SCOPE_HOLD'if errors else'PRIMARY_NATIVE_RASTER_FIXED_SCOPE_PASS_VISUAL_PENDING','sourceSvgSHA256':H(svg),'pdfSHA256':H(pdf),'sourcePngSHA256':H(A),'nativePngSHA256':H(B),'comparisonSHA256':H(Q/'actual-primary-svg-pdf-comparison.png'),'metrics':metrics,'errors':errors,'fixedRois':rois,'fixedCriteria':c,'geometryCoverageThreshold':.25,'visualReviewCompleted':False,'primaryReferenceApproved':False,'jisCertification':False,'physicalPrintTested':False}
with (Q/'independent-raster-receipt.json').open('x')as f0:json.dump(out,f0,ensure_ascii=False,indent=2);f0.write('\n')
print(out['terminal'],errors)
if errors:raise SystemExit(2)
