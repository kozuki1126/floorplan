"""Actual historical exact ordinary SVG PNG pattern signal, read-only analysis. No new render."""
from pathlib import Path as P
from PIL import Image
import numpy as np,json,hashlib,sys
D=P('/tmp/atelier-schedule-panel-1319-v2-actual');S=D/'a0-ordinary.svg';A=D/'a0-ordinary.png';O=P(sys.argv[1]);assert not O.exists()
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert H(S)=='0c492e37c74da15cfc3d7765b91190deb57304ac8e2b8eb1cad35e207c168c42' and H(A)=='3bcd5436c30cb6b544af48da9632432ddf6bfaad4dadfbf0ba61243e345aa833'
im=Image.open(A).convert('RGB');assert im.size==(1400,990);a=np.array(im)
# Non-overlapping complete tile controls, exact 14 SVG phase rooted at0, no
# post-PDF ROI selection. Ordinary source has visible C01 hatch in all.
rois={'mainSalesTop':[434,336,532,378],'mainSalesLower':[434,378,532,420],'lightAisle':[448,266,532,308]}
Y,X=np.indices((14,14));s=X+Y+1;dist=np.minimum.reduce([abs(s),abs(s-14),abs(s-28)])/np.sqrt(2);dot=np.hypot(X+.5-7,Y+.5-7)
masks={'line':(dist<.8)&(dot>2.5),'dot':dot<1.15,'background':(dist>2)&(dot>3)}
out={}
for n,(x0,y0,x1,y1)in rois.items():
 assert all(x%14==0 for x in (x0,y0,x1,y1))
 z=a[y0:y1,x0:x1];ny=(y1-y0)//14;nx=(x1-x0)//14
 t=z.reshape(ny,14,nx,14,3).transpose(0,2,1,3,4).reshape(nx*ny,14,14,3)
 m=np.median(t,axis=0);bg=np.median(m[masks['background']],axis=0);v=bg-np.array([82,107,121]);sig={}
 for k,mask in masks.items():
  rgb=np.median(m[mask],axis=0);sig[k]={'phaseMedianRGB':rgb.tolist(),'apparentCoverage':float((bg-rgb)@v/(v@v)),'phasePixelCount':int(mask.sum())}
 out[n]={'roi':rois[n],'completeTiles':len(t),'backgroundMedianRGB':bg.tolist(),'signals':sig,'phaseMedianRGB14x14':m.tolist()}
 assert sig['line']['apparentCoverage']>.1 and sig['dot']['apparentCoverage']>sig['line']['apparentCoverage']+.15
m={'terminal':'ATELIER_C01_HISTORICAL_ORDINARY_SOURCE_PHASE_ACTUAL_AUDIT_ONLY','sourceSvgSHA256':H(S),'sourcePngSHA256':H(A),'sourcePngSize':[1400,990],'sourceRenderHistorical':True,'sourceTilePhaseSvg':14,'phaseOriginSvg':[0,0],'sourcePatternColorRGB':[82,107,121],'sourceAuthoredLineAlpha':.38,'sourceAuthoredDotAlpha':.28,'sourceAuthoredFullyCoveredOverlapAlpha':.5536,'phaseMasks':{'line':'distance to any exact diagonal <0.8, dot-center distance>2.5','dot':'distance to center(7,7)<1.15','background':'distance to diagonal>2, dot-center distance>3'},'rois':out,'actualNativePdfProduced':False,'newRender':False,'sourceChanged':False,'notJisCertification':True}
O.write_text(json.dumps(m,indent=2)+'\n')
for k,v in out.items():print(k,v['completeTiles'],v['signals'])
