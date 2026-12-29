"""Strict V1 HOLD cause: only read existing ordinary/reference/inverse raster; do not alter mask or re-render."""
from pathlib import Path as P
from PIL import Image
import numpy as np,json,hashlib
from scipy.ndimage import label,find_objects
D=P('/tmp/atelier-schedule-panel-1319-diagnosis');A=P('/tmp/atelier-schedule-panel-1319-actual')
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
old=json.loads((A/'raster-receipt.json').read_bytes())
assert old['terminal']=='HOLD' and old['fixedMaskHalfOpen']==[938,698,1333,851] and old['outsideTargetPixelTolerance']==0
out={'terminal':'V1_HOLD_ROUNDED_DETAIL_BOTTOM_CORNER_SPILL_AND_GLYPH_MARGIN','oldReceiptSHA':H(A/'raster-receipt.json'),'fixedMaskHalfOpen':old['fixedMaskHalfOpen'],'outsideTargetPixelTolerance':0,'arms':{},'newRender':False,'newAdoption':False}
reference=None
for arm in ('a0','b','a1'):
 paths=[A/(arm+'-'+k+'.png') for k in ('ordinary','reference','inverse')]
 a,b,r=[np.array(Image.open(p).convert('RGBA'))for p in paths]
 assert a.shape==b.shape==r.shape==(990,1400,4) and np.array_equal(a,r)
 delta=np.abs(a.astype(np.int16)-b.astype(np.int16));z=delta.max(axis=2)
 m=np.ones(z.shape,dtype=bool);m[698:851,938:1333]=False
 yy,xx=np.where((z>0)&m);pairs=[[int(x),int(y),*[int(k)for k in a[y,x]],*[int(k)for k in b[y,x]]]for y,x in zip(yy,xx)]
 if reference is None:reference=pairs
 assert pairs==reference,'arm outside details not exact'
 c,n=label((z>0)&m);components=[]
 for i,o in enumerate(find_objects(c)):
  y,x=o;k=c[o]==i+1;components.append({'boxHalfOpen':[x.start,y.start,x.stop,y.stop],'count':int(k.sum()),'max':int(z[o][k].max())})
 assert len(xx)==22 and len(components)==2
 svg=(A/(arm+'-ordinary.svg')).read_text();new=(A/(arm+'-reference.svg')).read_text()
 anchor='<rect x="956" y="424" width="358" height="276" rx="6" fill="#f8faf9" stroke="#cbd4d0"/>'
 assert svg.count(anchor)==new.count(anchor.replace('height="276"','height="348"'))==1
 assert [k['boxHalfOpen']for k in components]==[[955,694,959,698],[1311,694,1315,698]]
 out['arms'][arm]={'pngSHA':[H(p)for p in paths],'allChanged':int((z>0).sum()),'outsideChanged':len(xx),'outsideMaxRGBA':[int(v)for v in delta[m].max(axis=0)],'components':components,'outsidePixelsXYOrdinaryRGBAReferenceRGBA':pairs,'inverseExact':True}
g=json.loads((D/'glyph-query.json').read_bytes());a=g['a0-reference']
gap=a['footer1'][1]-a['phase-group'][3]
assert gap<1.5
out['glyphDiagnostic']={'phaseFooterGapSVG':gap,'thresholdUnchanged':1.5,'querySHA':H(D/'glyph-query.json'),'queryOnlyNoRaster':True}
out['cause']='V1 detail rect bottom y700 rx6 moved to y772; lower rounded corners begin y694. Exact symmetric pixel change outside fixed mask from genuine removal of old corners; not renderer scale drift.'
with (D/'pixel-diagnosis.json').open('x')as f:json.dump(out,f,indent=2);f.write('\n')
print(out['terminal'],out['glyphDiagnostic'])
