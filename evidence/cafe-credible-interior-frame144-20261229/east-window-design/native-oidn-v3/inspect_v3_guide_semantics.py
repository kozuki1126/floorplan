#!/usr/bin/env python3
"""Read-only diagnostic of existing V3 actual true guides vs previously admitted source straight rays; no render/filter."""
import json,hashlib,math,sys
from pathlib import Path
import numpy as np
from PIL import Image
P=Path
H=lambda b:hashlib.sha256(b).hexdigest()
def exact(p,h):
 b=P(p).read_bytes();assert H(b)==h,p;return b
q=P('/tmp/cafe-p0-guide-source-plan/exr32.py');exact(q,'8f54653e519204a24ef7115f8eac0ab92af944b47b464b1edad14429082b0fd1');sys.dont_write_bytecode=True;sys.path.insert(0,str(q.parent));from exr32 import read
p=P('/tmp/east-court-native-oidn-v3')
j=json.loads(exact(p/'receipt.json','30e0960903c98f91bce41f9433e2229f2eb195dc9a6af6f1db18d8d6aba43e5d'))
r=json.loads(exact('/tmp/east-court-combined-preflight-v2.json','8c127fc6986f62f135b8986b044ead7320ef26b4c5c2b239c3311976a8559d05'))
assert j['terminal']=='HOLD_EAST_COURT_NATIVE_OIDN'and not j['directDenoiserOutputDiffersFromRaw']and j['privatePrecisionA1Exact']and all(r['gates'].values())
for v in j['actualGuideEvidence']:exact(p/v['file'],v['sha256'])
a,_=read(p/'guide-albedo-0001.exr','RGB');n,_=read(p/'guide-normal-0001.exr','XYZ')
assert H(a.tobytes())=='6e6b2e29e5d48bec776ad9e983bb67d1ce1dfecceca21bc8102a6e6e90569aaf'and H(n.tobytes())=='9a5859a95cb0e16995e2318818a1eb3149e7067d7a4cc2671862e0e5b7c8b1a8'
exact(p/'A0-raw-0001.png','6f0a9b22390815f20361dde943924790ff52dc8abbfac8251f5a2a66de33850b');im=np.asarray(Image.open(p/'A0-raw-0001.png'))
assert a.shape==n.shape==im.shape==(360,640,3)and np.isfinite(a).all()and np.isfinite(n).all()
def patch(x,y):
 assert 1<=x<639 and 1<=y<359
 def stats(v):
  v=v[y-1:y+2,x-1:x+2].astype(np.float64);return {'mean':v.mean((0,1)).tolist(),'std':v.std((0,1)).tolist(),'min':v.min((0,1)).tolist(),'max':v.max((0,1)).tolist()}
 return {'center':[x,y],'actualNormalXYZ':stats(n),'actualAlbedoRGBLinear':stats(a),'actualRawBeautyRGBEncoded':stats(im)}
windows=[]
for q in j['fixedPreRenderLowresMasks']:
 if not q['eligible']:continue
 assert len(q['samples'])==9 and all(z['eligible'] and z['B']['first']['role']['nativePaneSourceId']==q['nativePane'] and z['B']['exit']['role']['nativePaneSourceId']==q['nativePane']and z['B']['nextRole']==q['contextRole']for z in q['samples'])
 windows.append({**patch(*q['center']),'nativePane':q['nativePane'],'sourceNextRole':q['contextRole'],'actualStraightRayCount':9})
assert len(windows)==5
pose=j['pose'];eye=np.array(pose['blenderEyeM']);f=np.array(pose['blenderForward']);u=np.array(pose['blenderUp']);right=np.cross(f,u)
hf=math.tan(math.radians(pose['lens']['horizontalFovDeg'])/2);vf=math.tan(math.radians(pose['lens']['verticalFovDeg'])/2)
direct=[]
for q in r['target60']:
 if q['frame']!=144:continue
 h=q['actualNewSource']['new-court'];assert h['pass']and h['hit']['role']['role']=='fixture'and h['hit']['role']['sourceId']==q['target']
 v=np.array(q['referencePoint'])-eye;z=v@f;x=round(320*(1+(v@right)/(z*hf))-.5);y=round(180*(1-(v@u)/(z*vf))-.5)
 direct.append({**patch(x,y),'sourceRayTarget':q['target'],'pointM':q['referencePoint'],'scope':'source point ray projected to nearest image pixel; adjacent eight guide values observation only'})
assert len(direct)==10
visual=[]
for k,b in j['preregisteredROIs']['flatHalfOpenXY'].items():
 visual.append({**patch((b[0]+b[2])//2,(b[1]+b[3])//2),'visualROILabel':k,'scope':'prior frozen visual ROI center; not validated source ray owner'})
out={'terminal':'EAST_V3_ACTUAL_GUIDE_SEMANTIC_DIAGNOSTIC_ONLY','sourceReceiptSHA':H((p/'receipt.json').read_bytes()),'windows':windows,'directTableControls':direct,'priorVisualFlatCentres':visual,'officialRTDocumentation':'https://www.openimagedenoise.org/documentation.html','interpretation':'Guide normal and albedo vary between same-pane low-wall and screen straight-through source roles; not uniform pane-only. Correlation is not proof of actual optical transport or exact reflected/refracted source topology; first-hit guides may not preserve transparent scene details. Direct tabletop source points show stable view-like horizontal normals and neutral albedo. Fixed global ROI thresholds unchanged; separately report direct and window performance if offline candidate exists.','noNewRender':True,'noNewFilter':True,'priorV3HoldUnchanged':True,'qualityAdmission':False,'opticalTransmissionAdmission':False}
print(json.dumps(out,indent=2,allow_nan=False))
