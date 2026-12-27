"""Compare future opaque-alpha vs CG dielectric optical closure actual, fixed ROI.
First strict HOLD preserves output. No geometry/asset edits.
Usage python compare.py roi.json historical.png A0.png B.png A1.png
"""
import sys,struct,zlib,json,hashlib,pathlib
import numpy as np
from PIL import Image
roiF,hist,A0,B,A1=map(pathlib.Path,sys.argv[1:])
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(hist)=='c8b2381b1edf7bb05cbe033b7eecde23c105545af15d6051e14abb8955d6b143'
roi=json.loads(roiF.read_text());assert roi['originalObliquePNGSHA256']==sha(hist)
allow={b'Date',b'RenderTime',b'cycles.ViewLayer.total_time',b'cycles.ViewLayer.render_time',b'cycles.ViewLayer.synchronization_time'}
def png(p):
 a=p.read_bytes();i=8;assert a[:8]==b'\x89PNG\r\n\x1a\n';exact=[];provenance={}
 while i<len(a):
  n,t=struct.unpack_from('>I4s',a,i);v=a[i+8:i+8+n];crc=struct.unpack_from('>I',a,i+8+n)[0];assert zlib.crc32(t+v)==crc
  key=v.split(b'\x00',1)[0]if t==b'tEXt'else None
  if key in allow:assert key not in provenance;provenance[key]=v
  else:exact.append((t,v))
  i+=12+n
 assert set(provenance)==allow and exact[-1][0]==b'IEND' and i==len(a)
 im=Image.open(p);assert im.size==(640,640) and im.mode=='RGBA'
 return exact,np.asarray(im),{k.decode():v.decode(errors='strict')for k,v in provenance.items()}
old=png(hist);a=png(A0);b=png(B);c=png(A1)
result={'scope':'CG-only optical closure not manufacturer calibration','historical':sha(hist),'A0':sha(A0),'B':sha(B),'A1':sha(A1),'provenance':{'historic':old[2],'A0':a[2],'B':b[2],'A1':c[2]},'checks':{}}
checks=result['checks']
checks['exactOldA0A1DecodedRGBA_IDAT_and_nonprovenance']=bool(old[0]==a[0]==c[0] and np.array_equal(old[1],a[1]) and np.array_equal(a[1],c[1]))
checks['candidateAlphaChannelUnchanged']=bool(np.array_equal(a[1][:,:,3],b[1][:,:,3]))
def luma(x):return x[:,:,:3].astype(float)@np.array([.2126,.7152,.0722])
ya,yb=luma(a[1]),luma(b[1]);details={}
for i in range(6):
 k=f'shelf_rail_{i}_0';pts=roi['rolePixels'][k]['pixels']
 def stats(y):
  v=np.array([y[p[1],p[0]]-(y[q[1],q[0]]+y[r[1],r[0]])/2 for p,q,r in pts])
  return dict(absMedian=float(np.median(abs(v))),signedMedian=float(np.median(v)),sameSignFraction=float(max(np.sum(v>0),np.sum(v<0))/len(v)))
 v,w=stats(ya),stats(yb);assert abs(v['absMedian']-roi['rolePixels'][k]['oldContrastDN'])<1e-8 or not checks['exactOldA0A1DecodedRGBA_IDAT_and_nonprovenance']
 checks[k]=w['absMedian']>=v['absMedian']+3 and abs(w['signedMedian'])>=3 and w['sameSignFraction']>=.70
 details[k]={'n':len(pts),'A0':v,'B':w}
result['railMetrics']=details;result['controls']={}
for name,x,y in [('background',30,30),('top',275,125),('side',450,300),('panel',325,405)]:
 d=abs(a[1][y-4:y+5,x-4:x+5,:3].astype(float)-b[1][y-4:y+5,x-4:x+5,:3].astype(float))
 m,p95=float(np.median(d)),float(np.quantile(d,.95));checks['control_'+name]=m<=1 and p95<=2;result['controls'][name]={'medianAbsRGBDN':m,'p95AbsRGBDN':p95}
# fixed broad glaze ROI all six direct point strips; cannot claim appearance if clipping introduced.
xy=[p for row in roi['rolePixels'].values()for sample in row['pixels']for p in sample]
ca=np.array([a[1][y,x,:3] for x,y in xy]);cb=np.array([b[1][y,x,:3] for x,y in xy]);clip=lambda z:float(np.mean(np.max(z,axis=1)>=254))
result['targetClipFraction']={'A0':clip(ca),'B':clip(cb)}
checks['targetNoAdditionalHighlightsClip']=clip(cb)<=clip(ca)
checks['targetMeanAbsRGBChangeAtLeast3']=float(np.mean(abs(ca.astype(float)-cb.astype(float))))>=3
checks['BImageDifferent']=not np.array_equal(a[1],b[1])
result['terminal']='PASS_LOCAL_OPTICAL_SIGNAL_VISUAL_REVIEW_REQUIRED' if all(checks.values()) else 'HOLD_LOCAL_OPTICAL_SIGNAL_OR_CONTROL'
print(json.dumps(result,indent=2))
sys.exit(0 if all(checks.values()) else 1)
