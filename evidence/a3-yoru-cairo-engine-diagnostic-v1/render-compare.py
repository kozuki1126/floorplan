"""YORU separate same-version Cairo/Splash engine diagnostic. Original fixed raster HOLD remains."""
from pathlib import Path as P
import sys,json,hashlib,subprocess,shutil,os,re
from PIL import Image,ImageDraw
import numpy as np
ROOT=P(sys.argv[1]);assert not ROOT.exists()
D=P('/tmp/yoru-explicit-font-reference-v1-1456-actual');OLD=P('/tmp/yoru-native-pdf-v1-1454-actual');PIN=P('/tmp/a3-yoru-native-pdf-sink-v1-payload/independent-yoru-raster-prereg.json')
H=lambda q:hashlib.sha256(q.read_bytes()).hexdigest()
assert H(PIN)=='d1e8c30620b2f3f511b1631e185ca939ae6309028ba51cff26a9b3ff8c3df59a';p=json.loads(PIN.read_bytes())
S=D/'explicit-font-reference.png';PDF=OLD/'FP-01-native-trial.pdf';A0=D/'independent-raster/independent-raster-receipt.json';assert H(S)=='5a49b9ab321938c6aef2daa4f0acd4b64cd94c61a835fe13ed7c2346f21f1677'and H(PDF)=='9c8edcf28861348279c9ff9b3e46a8117a602a958cb7c9e7c6624dc5d4a9820a'and H(A0)=='fdca1458dec7bd51de915699a70d2ee438f84a972c71df86f3d9a7b8515efbf8'
old=json.loads(A0.read_bytes());assert old['terminal']=='YORU_EXPLICIT_FONT_REFERENCE_RASTER_FIXED_SCOPE_HOLD'and len(old['errors'])==4
op=json.loads((OLD/'independent-native-operators.json').read_bytes());assert op['terminal']=='YORU_NATIVE_PDF_OPERATOR_SCOPE_ONLY'and op['pdfSHA256']==H(PDF)
assert H(D/'independent-raster/native-FP-01.pdf.png')=='6c887c3a14d9ae26cf1c5f78cdd413f7e453c354b8b064fb25a27cc6f9bd363a'
assert H(D/'explicit-font-reference.svg')=='ddefa1952e9315bb0da4a5f5e93007c84af0821b91a13da73f6802c8a9d9c0f3'
TOOLS={'systemSplash25':('/usr/bin/pdftoppm','f22d753dfb4c31c9f0198d608982dac5b06a3c5d9a08d7d9bf0c6004f08a1a56'),'systemCairo25':('/usr/bin/pdftocairo','fae8b2fcb657cd4243be875978db1f5c0f5cfad6ef5b4e5d4b6f524867567e0e')}
for exe,pin in TOOLS.values():
 assert H(P(exe))==pin and b'version 25.03.0' in subprocess.check_output([exe,'-v'],stderr=subprocess.STDOUT)
def mem():
 m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M).group(1));assert m>=4194304,'HOLD_BEFORE_RENDER_MEMORY_GATE';return m
def cpu():return re.search(r'^Cpus_allowed_list:\s*(\d+)',P('/proc/self/status').read_text(),re.M).group(1)
ROOT.mkdir()
def evaluate(A,B,Q,label):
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
 return {'terminal':'SAME_FIXED_NUMERICAL_SCOPE_PASS' if not errors else 'SAME_FIXED_NUMERICAL_SCOPE_HOLD','errors':errors,'metrics':metrics,'sourcePngSHA256':H(A),'pdfPngSHA256':H(B),'diagnosticOnly':True,'label':label,'oldSplashHoldPreserved':True}
results={}
for label,(exe,pin) in TOOLS.items():
 Q=ROOT/label;Q.mkdir();A=Q/'explicit-font-reference.svg.png';B=Q/'native-FP-01.pdf.png';shutil.copy2(S,A);assert H(A)==H(S)
 argv=['taskset','-c',cpu(),exe,'-png','-singlefile','-scale-to-x','1400','-scale-to-y','990',str(PDF),str(B.with_suffix(''))];available=mem()
 with (Q/'render.log').open('xb')as f:ret=subprocess.run(argv,stdout=f,stderr=subprocess.STDOUT)
 assert ret.returncode==0 and B.is_file();assert Image.open(B).size==(1400,990)
 q=evaluate(A,B,Q,label);q.update(argv=argv,MemAvailableKiB=available,binarySHA256=pin,popplerVersion='25.03.0',sameOldRoisAndThresholds=True)
 with (Q/'receipt.json').open('x')as f:json.dump(q,f,indent=2);f.write('\n')
 results[label]=q
# Show old renderer, same-version Splash control, and Cairo using one actual source.
names=[('Explicit OFL source',S),('Prior Splash 26.05 HOLD',D/'independent-raster/native-FP-01.pdf.png'),('System Splash 25.03',ROOT/'systemSplash25/native-FP-01.pdf.png'),('System Cairo 25.03',ROOT/'systemCairo25/native-FP-01.pdf.png')]
canvas=Image.new('RGB',(1400,1048),'white');draw=ImageDraw.Draw(canvas)
for i,(title,png) in enumerate(names):
 x=(i%2)*700;y=(i//2)*524;draw.text((x+10,y+8),title,fill='black');canvas.paste(Image.open(png).convert('RGB').resize((700,495),Image.Resampling.LANCZOS),(x,y+29))
canvas.save(ROOT/'actual-renderer-comparison.png')
summary={'terminal':'YORU_SAME_VERSION_CAIRO_SPLASH_ENGINE_DIAGNOSTIC_ONLY','oldSplash26_05Terminal':old['terminal'],'oldSplash26_05Errors':old['errors'],'oldRasterReceiptSHA256':H(A0),'originalFixedRoiThresholdSHA256':H(PIN),'sourcePngSHA256':H(S),'nativePdfSHA256':H(PDF),'engineVersionMatched':True,'systemSplash25':results['systemSplash25'],'systemCairo25':results['systemCairo25'],'comparisonSHA256':H(ROOT/'actual-renderer-comparison.png'),'originalHoldPreserved':True,'noSourceOrPdfChanges':True,'noThresholdChanges':True,'referenceApproved':False,'diagnosticOnly':True}
with (ROOT/'summary.json').open('x')as f:json.dump(summary,f,indent=2);f.write('\n')
print(summary['terminal']);print('systemSplash25',results['systemSplash25']['terminal'],results['systemSplash25']['errors']);print('systemCairo25',results['systemCairo25']['terminal'],results['systemCairo25']['errors'])
