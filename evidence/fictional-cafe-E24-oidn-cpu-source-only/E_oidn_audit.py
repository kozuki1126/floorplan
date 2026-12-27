"""Independent exact RGB and same E24 ROI/edge audit, no image editing/denoise.
python E_oidn_audit.py capture CAPTURE HIST_PIN
python E_oidn_audit.py roundtrip CAPTURE ROUNDTRIP HIST_PIN
python E_oidn_audit.py compare CAPTURE ROUNDTRIP DENOISED HIST_PIN
"""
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


mode=sys.argv[1];req=lambda x,m:None if x else (_ for _ in ()).throw(ValueError(m))
cap=Path(sys.argv[2]);pin=Path(sys.argv[-1]);p=json.load(open(pin));req(H(pin)=="32d2fcc0ea89f6561683fca7792b5414bdbe978b0abd4e931712acfd1e5faf45","exact original E24 pin")
old=Path(p['historicalReceiptPath']).parent/'frame-000001.png';req(H(old)==p['historicalImageSHA'],"historical exact")
a=pixels(old);rr=json.load(open(cap/'guide-receipt.json'));req(rr['terminal']=="PASS_TRUE_GUIDE_CAPTURE_TECHNICAL_RGB_CHECK_PENDING" and rr['historicalImageSHA']==H(old) and rr['actualImageSHA']==H(cap/'frame-000001.png'),"actual capture")
def diff(x,y):
 r=np.abs(x.astype(np.int16)-y.astype(np.int16));return {"changedPixels":int(np.count_nonzero(np.any(r!=0,axis=2))),"maxChannelDelta":int(r.max()),"meanAbsChannelDelta":float(r.mean())}
s=diff(a,pixels(cap/'frame-000001.png'));result={"captureVsHistorical":s,"terminal":"HOLD_CAPTURE_HISTORICAL_RGB"}
if s['changedPixels']!=0:print(json.dumps(result,indent=2));sys.exit(2)
result['terminal']="A0_TRUE_GUIDE_CAPTURE_EXACT_RGB_PASS_ONLY"
if mode=='capture':print(json.dumps(result,indent=2));sys.exit(0)
rounddir=Path(sys.argv[3]);rt=json.load(open(rounddir/'roundtrip-receipt.json'));req(rt['terminal']=="PASS_TRUE_FLOAT_GUIDE_PFM_TECHNICAL_RGB_CHECK_PENDING" and rt['captureReceiptSHA']==H(cap/'guide-receipt.json'),"roundtrip technical")
d1=diff(a,pixels(rounddir/'A0-direct-exr.png'));d2=diff(a,pixels(rounddir/'A0-PFM.png'))
req(rt['A0DirectImageSHA']==H(rounddir/'A0-direct-exr.png') and rt['A0PFMRoundtripImageSHA']==H(rounddir/'A0-PFM.png'),"actual display images exact")
result.update({"directEXRVsHistorical":d1,"PFMVsHistorical":d2,"roundtripReceiptSHA":H(rounddir/'roundtrip-receipt.json'),"captureReceiptSHA":H(cap/'guide-receipt.json')})
if d1['changedPixels'] or d2['changedPixels']:
 result['terminal']="HOLD_A0_AGX_ROUNDTRIP_RGB";print(json.dumps(result,indent=2));sys.exit(2)
result['terminal']="A0_CAPTURE_AND_AGX_PFM_ROUNDTRIP_EXACT_RGB_PASS"
if mode=='roundtrip':
 f=rounddir/'roundtrip-exact-gate.json';req(not f.exists(),"gate already exists");f.write_text(json.dumps(result,indent=2)+"\n");print(json.dumps(result,indent=2));sys.exit(0)
req(mode=='compare',"mode")
q=Path(sys.argv[4]);br=json.load(open(q/'roundtrip-receipt.json'))
req(br['terminal']=="PASS_OIDN_LINEAR_DISPLAY_TECHNICAL_RGB_AUDIT_PENDING" and br['A0GateSHA']==H(rounddir/'roundtrip-exact-gate.json') and br['BImageSHA']==H(q/'B-OIDN.png') and br['A1ImageSHA']==H(q/'A1-raw-replay.png'),"actual OIDN display")
b=pixels(q/'B-OIDN.png');a1=pixels(q/'A1-raw-replay.png');d3=diff(a,a1);result['rawReplayA1VsHistorical']=d3
if d3['changedPixels']!=0:result['terminal']="HOLD_A1_AGX_RAW_REPLAY";print(json.dumps(result,indent=2));sys.exit(2)
before=p['historicalStats'];after=stats(b);req(before==stats(a) and p['flatROIs']==FLAT and p['edgeROIs']==EDGE and p['thresholds']==THRESH,"same prereg original stats")
checks={};edges={}
for k,v in before['flat'].items():
 z=after['flat'][k];ratio=z['highPassRobustMAD']/v['highPassRobustMAD'];md=z['mean']-v['mean'];checks[k]={"A0":v,"B":z,"MADRatio":ratio,"meanDelta":md,"pass":ratio<=THRESH['madRatioMax'] and abs(md)<=THRESH['meanDeltaAbsMax'] and z['highlightsGt250Fraction']<THRESH['highlightsGt250Max']}
for k,v in before['edge'].items():
 z=after['edge'][k];ratio=abs(z['signedGradientDN']/v['signedGradientDN']);delta=z['locationPx']-v['locationPx'];edges[k]={"A0":v,"B":z,"gradientRatio":ratio,"locationDelta":delta,"pass":ratio>=THRESH['edgeSignedGradientMagnitudeRatioMin'] and abs(delta)<=THRESH['edgeLocationDeltaPxMax'] and z['signedGradientDN']*v['signedGradientDN']>0}
passed=all(v['pass'] for v in list(checks.values())+list(edges.values()))
result.update({"terminal":"PASS_E24_OIDN_GRAIN_DIAGNOSTIC_ONLY" if passed else "HOLD_OIDN_NOISE_OR_EDGE","flat":checks,"edge":edges,"visualReview":"PENDING; overall quality remains separate","sourceGeometryPolicy":"same actual E24 HDR data only, no model change"})
print(json.dumps(result,indent=2));sys.exit(0 if passed else 2)
