"""Source-pinned fixed comparison for YORU native trial, no thresholds changed after output."""
from pathlib import Path as P
import sys,json,hashlib,subprocess,shutil
from PIL import Image,ImageDraw
import numpy as np
D=P(sys.argv[1]);T=P(sys.argv[2]);PIN=P(sys.argv[3]);p=json.loads(PIN.read_bytes());Q=D/'independent-raster';assert not Q.exists();Q.mkdir()
H=lambda q:hashlib.sha256(q.read_bytes()).hexdigest()
r=json.loads((D/'independent-native-operators.json').read_bytes());assert r['terminal']=='YORU_NATIVE_PDF_OPERATOR_SCOPE_ONLY'
svg=D/'source-FP-01.svg';pdf=D/'FP-01-native-trial.pdf'
assert H(svg)==p['sourceSvgSHA256']==r['sourceSvgSHA256']and H(pdf)==r['pdfSHA256']
A=Q/'source-FP-01.svg.png';B=Q/'native-FP-01.pdf.png';src=T/'source-FP-01-reference.png';assert H(src)==p['sourceBaselinePngSHA256'];shutil.copy2(src,A)
with (Q/'pdf-render.log').open('xb')as f:assert subprocess.run(['pdftoppm','-png','-singlefile','-scale-to-x','1400','-scale-to-y','990',str(pdf),str(B.with_suffix(''))],stdout=f,stderr=subprocess.STDOUT).returncode==0
ims=[Image.open(x).convert('RGB')for x in (A,B)];assert all(i.size==(1400,990)for i in ims);arr=[np.asarray(i,dtype=np.float64)for i in ims];c=p['criteria'];metrics={};errors=[]
def roi(a,b):x0,y0,x1,y1=b;return a[y0:y1,x0:x1]
def centroid(w):
 y,x=np.indices(w.shape);total=w.sum();assert total>0
 return [float((x*w).sum()/total),float((y*w).sum()/total),float(total)]
def geometry_ink(im,role):
 bg=np.array([252,251,247]);fg=np.array([38,52,47])if role=='scaleBarGeometry'else np.array([87,99,106]);v=bg-fg
 z=np.clip(((bg-im)*v).sum(axis=2)/(v*v).sum(),0,1);return np.where(z>=.25,z,0)
for n,v in p['geometryRois'].items():
 try:
  a,b=[centroid(geometry_ink(roi(x,v['roi']),n))for x in arr];shift=[abs(a[i]-b[i])for i in (0,1)];axis=v['axis'];worst=max(shift if axis=='xy'else[shift[0]if axis=='x'else shift[1]])
  if worst>c['geometryLineCenterShiftMaxSvgPixels']:errors.append(n+':geometry shift')
  metrics[n]={'sourceCenter':a,'pdfCenter':b,'shift':shift,'requiredShift':worst}
 except Exception as e:errors.append(n+':'+str(e))
def text_metrics(a,b):
 x0,y0,x1,y1=b;z=roi(a,b);mask=z.max(axis=2)<=c['darkThresholdRgbMax'];cy,cx=np.nonzero(mask);assert len(cx)>0
 return {'center':[float(cx.mean()+x0+.5),float(cy.mean()+y0+.5)],'count':len(cx),'bbox':[int(cx.min()+x0),int(cy.min()+y0),int(cx.max()+x0+1),int(cy.max()+y0+1)]}
for n,v in {**p['centralRois'],**p['mixedRowsRois']}.items():
 try:
  a,b=[text_metrics(x,v['roi'])for x in arr];shift=float(np.linalg.norm(np.array(a['center'])-np.array(b['center'])));ratio=b['count']/a['count']
  if shift>c['centralGlyphInkCentroidShiftMaxSvgPixels']:errors.append(n+':glyph shift')
  if not c['centralGlyphInkCountRatioMin']<=ratio<=c['centralGlyphInkCountRatioMax']:errors.append(n+':ink ratio')
  card=v['bounds']
  insets=[min(z['bbox'][0]-card[0],z['bbox'][1]-card[1],card[2]-z['bbox'][2],card[3]-z['bbox'][3])for z in (a,b)]
  if min(insets)<c['minimumGlyphCardInsetSvgPixels']:errors.append(n+':glyph inset')
  if n in p['centralRois']:
   # Verify all dark pixels in source inner card remain within exact ROI.
   ic=[int(np.ceil(card[0]+1.5)),int(np.ceil(card[1]+1.5)),int(np.floor(card[2]-1.5)),int(np.floor(card[3]-1.5))]
   for z in arr:
    yy,xx=np.nonzero(roi(z,ic).max(axis=2)<=c['darkThresholdRgbMax']);rr=v['roi']
    if np.any(xx+ic[0]<rr[0])or np.any(xx+ic[0]>=rr[2])or np.any(yy+ic[1]<rr[1])or np.any(yy+ic[1]>=rr[3]):errors.append(n+':dark ink outside fixed card ROI')
  metrics[n]={'source':a,'pdf':b,'centerShift':shift,'inkRatio':ratio,'sourceAndPdfInsets':insets}
 except Exception as e:errors.append(n+':'+str(e))
# Contact sheet is raw source vs actual PDF render, not generated substitute.
canvas=Image.new('RGB',(1400,524),'white');draw=ImageDraw.Draw(canvas);draw.text((10,8),'YORU actual source SVG',fill='black');draw.text((710,8),'YORU native PDF trial',fill='black')
for j,im in enumerate(ims):canvas.paste(im.resize((700,495),Image.Resampling.LANCZOS),(j*700,29))
canvas.save(Q/'actual-source-pdf-comparison.png')
result={'terminal':'YORU_NATIVE_RASTER_FIXED_SCOPE_PASS_VISUAL_PENDING'if not errors else'YORU_NATIVE_RASTER_FIXED_SCOPE_HOLD','errors':errors,'metrics':metrics,'sourcePngSHA256':H(A),'pdfPngSHA256':H(B),'comparisonSHA256':H(Q/'actual-source-pdf-comparison.png'),'sourcePngExactHistorical':True,'visualReviewRequired':True,'physicalPrintTested':False,'jisCertification':False}
with (Q/'independent-raster-receipt.json').open('x')as f:json.dump(result,f,indent=2);f.write('\n')
print(result['terminal']);assert not errors,errors
