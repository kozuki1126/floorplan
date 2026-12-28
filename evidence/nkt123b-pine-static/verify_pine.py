"""Offline immutable output gate. No Blender or source writes."""
import sys,json,hashlib
from pathlib import Path
import numpy as np
from PIL import Image,ImageFilter
P=Path(sys.argv[1]); O=Path(sys.argv[2]); q=json.loads((P/'pine-diagnostic.json').read_text()); checks=[]; stats={}
def gate(n,v):checks.append({'name':n,'pass':bool(v)})
def arr(path):
 a=np.asarray(Image.open(path).convert('RGB'),dtype=np.int16)
 assert a.shape==(600,600,3);return a
def rms(x):return float(np.sqrt(np.mean(x.astype(np.float64)**2)))
gate('same mesh signatures',len({a['meshSignature'] for a in q['arms'].values()})==1)
gate('same non-target material signatures',len({a['nonTargetMaterialSignature'] for a in q['arms'].values()})==1)
gate('exact original Near and one selected role',q['originalGLBUnchanged'] and q['arms']['A0']['shader'] is None and q['arms']['A1']['shader'] is None and q['arms']['B']['shader']['material']=='pine-cover')
for v in ('front','oblique'):
 a,b,c=(arr(P/n/(v+'.png')) for n in ('A0','B','A1')); old=arr(O/(v+'.png')); d=b-a
 gate(v+' A0/A1 all pixels exact',np.array_equal(a,c))
 gate(v+' original neutral studio raw pixels exact',np.array_equal(a,old))
 gate(v+' far-margin background exact',np.array_equal(a[:35],b[:35]))
 stats[v]={'fullChangedPixels':int(np.any(d,axis=2).sum()),'fullRMS':rms(d)}
 if v=='front':
  for i,(x0,y0,x1,y1) in enumerate(((160,170,440,225),(160,270,440,320))):
   r=d[y0:y1,x0:x1]; lum=r@np.array([.2126,.7152,.0722])
   # Source static front image panel ROIs, small fixed 1px Gaussian filter only to measure directional signal, not to relax image parity.
   smooth=np.asarray(Image.fromarray((lum+128).clip(0,255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1)),dtype=float)
   dx=rms(np.diff(smooth,axis=1));dy=rms(np.diff(smooth,axis=0));ratio=dx/max(dy,1e-9)
   mean_abs=float(np.max(np.abs(np.mean(r,axis=(0,1)))))
   s={'rms':rms(r),'maxAbsMeanChannel':mean_abs,'dx':dx,'dy':dy,'directionalRatio':ratio};stats[v]['backboard'+str(i)]=s
   gate('backboard'+str(i)+' local nontrivial restrained change',1<=s['rms']<=12 and mean_abs<=4)
   gate('backboard'+str(i)+' vertical-direction grain signal',ratio>=1.25)
  # Non-target pine-box original face centers; no exact same pixels promised under changed indirect bounce.
  for i,(x0,y0,x1,y1) in enumerate(((145,425,225,460),(265,425,345,460),(385,425,455,460))):
   r=d[y0:y1,x0:x1];val=rms(r);stats[v]['nonTargetBox'+str(i)+'RMS']=val;gate('non-target box center bounded indirect change '+str(i),val<=3)
result={'status':'PASS_LOCAL_PINE_PIXEL_GATES_ONLY' if all(x['pass'] for x in checks) else 'HOLD','checks':checks,'stats':stats,'scope':'local procedural cover shading diagnostic; whole SKU finish remains unverified, qualitative visual review required'}
print(json.dumps(result,indent=2));sys.exit(0 if all(x['pass'] for x in checks) else 1)
