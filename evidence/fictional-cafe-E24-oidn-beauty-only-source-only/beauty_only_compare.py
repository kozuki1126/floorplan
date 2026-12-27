"""Independent beauty-only A0/B/A1 same route comparison."""
import json,sys,hashlib,numpy as np
from pathlib import Path
from PIL import Image
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
FLAT={"ceiling":[330,40,430,100],"greenWall":[100,180,220,290],"floor":[400,420,540,500]}
EDGE={"leftGreenInner":[288,150,318,270],"rightGreenInner":[580,145,610,300],"leftWindowFrame":[10,235,45,330],"checkoutRightSilhouette":[365,310,397,390]}
THRESH={"madRatioMax":.8,"meanDeltaAbsMax":3,"highlightsGt250Max":.01,"edgeLocationDeltaPxMax":1,"edgeSignedGradientMagnitudeRatioMin":.8}
def pixels(p):
 x=np.asarray(Image.open(p).convert('RGB'));assert x.shape==(540,960,3);return x

def stats(im):
 l=im.astype(np.float64)@np.array([.2126,.7152,.0722]);flat={};edge={}
 for k,(x0,y0,x1,y1) in FLAT.items():
  q=l[y0:y1,x0:x1];hp=q[1:-1,1:-1]-(q[:-2,1:-1]+q[2:,1:-1]+q[1:-1,:-2]+q[1:-1,2:])/4
  median=np.median(hp);flat[k]={'mean':float(q.mean()),'highPassRobustMAD':float(1.4826*np.median(abs(hp-median))),'highlightsGt250Fraction':float((q>250).mean())}
 for k,(x0,y0,x1,y1) in EDGE.items():
  q=np.median(l[y0:y1,x0:x1],axis=0);d=np.diff(q);i=int(np.argmax(abs(d)))
  edge[k]={'locationPx':x0+i,'signedGradientDN':float(d[i]),'profile':q.tolist()}
 return {'flat':flat,'edge':edge}



p=Path(sys.argv[1]);pr=json.load(open(p));q=Path(sys.argv[2]);r=json.load(open(q/'beauty-display-receipt.json'))
assert r['terminal']=="PASS_BEAUTY_ONLY_LINEAR_DISPLAY_TECHNICAL_A1_RGB_PENDING" and r['preregSHA']==H(p)
assert pr['terminal']=="PREREG_BEAUTY_ONLY_NEW_A0_ROUTE_EXACT_FLOAT_AND_RGB"
assert all(H(f)==h for f,h in pr['pins'].items())
a0=Path('/tmp/E24-oidn-actual/ROUNDTRIP/A0-PFM.png');a=pixels(a0);b=pixels(q/'B-beauty-only.png');a1=pixels(q/'A1-raw-replay.png')
assert H(q/'B-beauty-only.png')==r['BImageSHA'] and H(q/'A1-raw-replay.png')==r['A1ImageSHA']
assert np.array_equal(a,a1),"new A0/A1 same route RGB mismatch"
# Same historical ROI positions and metric thresholds, new same-route A0 actual stats.
assert pr['flatROIs']==FLAT and pr['edgeROIs']==EDGE and pr['thresholds']==THRESH and pr['A0NewRouteStats']==stats(a)
before=pr['A0NewRouteStats'];after=stats(b);flat={};edge={}
for k,v in before['flat'].items():
 z=after['flat'][k];ratio=z['highPassRobustMAD']/v['highPassRobustMAD'];md=z['mean']-v['mean'];flat[k]={"A0":v,"B":z,"MADRatio":ratio,"meanDelta":md,"pass":ratio<=THRESH['madRatioMax'] and abs(md)<=THRESH['meanDeltaAbsMax'] and z['highlightsGt250Fraction']<THRESH['highlightsGt250Max']}
for k,v in before['edge'].items():
 z=after['edge'][k];ratio=abs(z['signedGradientDN']/v['signedGradientDN']);delta=z['locationPx']-v['locationPx'];edge[k]={"A0":v,"B":z,"gradientRatio":ratio,"locationDelta":delta,"pass":ratio>=THRESH['edgeSignedGradientMagnitudeRatioMin'] and abs(delta)<=THRESH['edgeLocationDeltaPxMax'] and z['signedGradientDN']*v['signedGradientDN']>0}
passed=all(v['pass'] for v in list(flat.values())+list(edge.values()))
result={"terminal":"PASS_E24_BEAUTY_ONLY_OIDN_DIAGNOSTIC" if passed else "HOLD_BEAUTY_ONLY_OIDN_NOISE_OR_EDGE","A0A1SameRouteExactRGB":True,"historicalRouteDifference":pr['historicalRouteDifference'],"flat":flat,"edge":edge,"sourceGLBSHA":pr['sourceGLBSHA'],"visualReview":"PENDING; old guided roundtrip HOLD and E64 edge HOLD untouched; no AAA claim"}
print(json.dumps(result,indent=2));sys.exit(0 if passed else 2)
