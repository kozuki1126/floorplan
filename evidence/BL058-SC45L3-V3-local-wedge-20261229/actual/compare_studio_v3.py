"""Fixed prereg metrics; no threshold or ROI changes after viewing B."""
import pathlib,json,hashlib,sys,numpy as np
from PIL import Image
p=pathlib.Path(sys.argv[1]);spec=json.load(open(p/'studio-v3-prereg.json')); rows=[]
def src(path):
 b=path.read_bytes(); im=np.array(Image.open(path).convert('RGB')); assert im.shape==(560,560,3)
 return im,hashlib.sha256(b).hexdigest()
for name,rects in spec['boxes'].items():
 a,ash=src(p/'studio'/(name+'.png'));b,bsh=src(p/'studio-v3-B'/(name+'.png'));c,csh=src(p/'studio-v3-A1'/(name+'.png'))
 assert ash==spec['sourcePins'][('front' if name.startswith('front') else 'rear')+'A0PNG']
 coeff=np.array([.2126,.7152,.0722]);A,B,C=[im.astype(np.float64)@coeff for im in (a,b,c)]
 exact=np.array_equal(a,c); fullDiff=int(np.count_nonzero(np.any(a!=c,axis=2)))
 roi={}
 for k,(x0,y0,x1,y1) in rects.items():
  ar,br,cr=[im[y0:y1,x0:x1] for im in (A,B,C)]
  x={'coords':rects[k],'pixelCount':int(ar.size),'aMeanDN':float(ar.mean()),'bMeanDN':float(br.mean()),'a1MeanDN':float(cr.mean()),'absMeanDeltaDN':float(abs(ar.mean()-br.mean())),'medianAbsDeltaDN':float(np.median(abs(ar-br)))}
  if k=='wedge':
   threshold=spec['metrics']['wedgeDarkThresholdDN']
   an,bn,cn=[int(np.count_nonzero(r<=threshold)) for r in (ar,br,cr)]
   assert an==spec['metrics']['A0DarkCount'][name]
   reduction=1-bn/an;x.update({'aDarkPixels':an,'bDarkPixels':bn,'a1DarkPixels':cn,'darkReductionFraction':reduction,'gatePass':reduction>=spec['metrics']['wedgeDarkReductionMinimumFraction']})
  else:
   x['gatePass']=x['absMeanDeltaDN']<=spec['metrics']['nonTargetControlMaxAbsMeanDeltaDN'] and x['medianAbsDeltaDN']<=spec['metrics']['nonTargetControlMaxMedianAbsoluteDeltaDN']
  roi[k]=x
 rows.append({'view':name,'a0PNGsha':ash,'bPNGsha':bsh,'a1PNGsha':csh,'a0a1DecodedRGBExact':exact,'a0a1PixelDiffCount':fullDiff,'rois':roi,'numericGatePass':exact and all(v['gatePass'] for v in roi.values())})
print(json.dumps({'terminal':'PASS_NUMERIC_LOCAL_ONLY_VISUAL_REVIEW_SEPARATE' if all(r['numericGatePass'] for r in rows) else 'HOLD_FIXED_NUMERIC_GATE','rows':rows,'wholeVisual':'HOLD independently; visual review required, no auto admission'},indent=2))
