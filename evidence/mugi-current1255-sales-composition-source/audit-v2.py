"""Independent actual whole-image camera-only source mask, metrics and A0/A1 audit."""
from pathlib import Path
import json,hashlib
import numpy as np
from PIL import Image
D=Path('/tmp/mugi-current1255-sales-composition-actual');H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
r=json.loads((D/'receipt.json').read_text());assert r['terminal']in('MUGI_MERCH_VIEW_CAMERA_LOCAL_PASS_WHOLE_VISUAL_REVIEW','HOLD_MUGI_MERCH_VIEW_CAMERA_VISUAL_GATES')and r['A0A1DecodedExact']and r['compositionScope']['cameraOnly']and r['compositionScope']['sourceStockUnchanged']
s=r['compositionSourcePreflight'];assert s['maskSha']==H(D/'composition-masks.npz')and all(s['gates'].values())
m=np.load(D/'composition-masks.npz');a,b=m['Aprop'],m['Bprop'];an,bn=m['Anative'],m['Bnative'];assert a.shape==b.shape==an.shape==bn.shape==(360,640)
p=np.load('/tmp/mugi-current1255-packaged-stock-actual/source-owner-masks.npz');assert np.array_equal(a,p['propIndex']) and np.array_equal(an==1,p['checkoutNativeMask']>0)
assert int((a>=0).sum())==s['A']['firstHitPixels']==982 and int((b>=0).sum())==s['B']['firstHitPixels'] and not np.any((bn==1)&(b>=0))
f={q['role']:q for q in r['frames']};assert set(f)=={'A0','B','A1'}
def read(k):
 q=f[k];p=D/q['file'];im=np.asarray(Image.open(p));assert im.shape==(360,640,3)and im.dtype==np.uint8 and H(p)==q['pngSHA']and hashlib.sha256(im.tobytes()).hexdigest()==q['decodedRGBSHA'];return im
A,B,A1=map(read,('A0','B','A1'));assert np.array_equal(A,A1)and hashlib.sha256(A.tobytes()).hexdigest()=='dd640be20958da763bcb4dee9441f78b2462e3a1a16be221d12af78eefff3f3c'
L=np.array([.2126,.7152,.0722])
def measure(im,owner,native):
 l=im.astype(float)@L;res={'wholeLumaMean':float(l.mean()),'darkBelow20':float((l<20).mean()),'allChannel250Clip':float(np.all(im>=250,axis=2).mean()),'checkoutLumaMean':float(l[(native==1)&(owner<0)].mean()),'sourceRoleHighpass':{}}
 for k,name in ((2,'ceiling'),(3,'floor')):
  mask=(native==k)&(owner<0);sel=mask[1:-1,1:-1]&mask[:-2,1:-1]&mask[2:,1:-1]&mask[1:-1,:-2]&mask[1:-1,2:];assert int(sel.sum())>=100
  hp=l[1:-1,1:-1]-(l[:-2,1:-1]+l[2:,1:-1]+l[1:-1,:-2]+l[1:-1,2:])/4
  res['sourceRoleHighpass'][name]={'eligiblePixels':int(sel.sum()),'rms':float(np.sqrt(np.mean(hp[sel]**2)))}
 dif=[]
 for dx,dy in ((1,0),(0,1),(-1,0),(0,-1)):
  z=(owner[1:-1,1:-1]>=0)&(owner[1+dy:359+dy,1+dx:639+dx]<0)
  dif.extend(abs(l[1:-1,1:-1][z]-l[1+dy:359+dy,1+dx:639+dx][z]).tolist())
 assert len(dif)>=100;res['packageBoundaryMedianLumaDN']=float(np.median(dif));return res
M0=measure(A,a,an);M1=measure(B,b,bn);v={'wholeLumaDriftAtMost20DN':abs(M1['wholeLumaMean']-M0['wholeLumaMean'])<=20,'darkFractionIncreaseAtMost2Pct':M1['darkBelow20']<=M0['darkBelow20']+.02,'highlightClipIncreaseAtMostHalfPct':M1['allChannel250Clip']<=M0['allChannel250Clip']+.005,'trueCheckoutMeanAtLeast85Pct':M1['checkoutLumaMean']>=.85*M0['checkoutLumaMean'],'ceilingFloorHighpassAtMost1p25':all(M1['sourceRoleHighpass'][k]['rms']<=1.25*M0['sourceRoleHighpass'][k]['rms']for k in ('ceiling','floor')),'packageBoundaryMedianAtLeast10DNAnd75Pct':M1['packageBoundaryMedianLumaDN']>=max(10,.75*M0['packageBoundaryMedianLumaDN'])}
# Independent V2 diagnostic: exactly three explicitly observed one-ULP positive differences, not a tolerance waiver.
import math
priorHold=D/'independent-audit-v1-HOLD-note.json';assert H(priorHold)=='7b51cf155ad8ed9108759506a4949e1c16c2d210c05b122200175f3b60fa777b'
assert H(D/'receipt.json')=='db8a6fc00cb923aacdf36ce9e6d1c9dcd98a9ec1d7ecc3207da4a067a975ec15'
expected={'A.wholeLumaMean':('0x1.0173256623c1ep+7','0x1.0173256623c1dp+7'),'A.sourceRoleHighpass.ceiling.rms':('0x1.23cec896d7db6p+5','0x1.23cec896d7db5p+5'),'B.sourceRoleHighpass.ceiling.rms':('0x1.4f5dd66210bb4p+5','0x1.4f5dd66210bb3p+5')}
differences={}
def exact_tree(a,b,path):
 if isinstance(a,dict):
  assert isinstance(b,dict)and set(a)==set(b)
  for k in a:exact_tree(a[k],b[k],path+'.'+k)
 elif a!=b:
  assert isinstance(a,float)and isinstance(b,float)and path in expected and (a.hex(),b.hex())==expected[path] and math.nextafter(b,math.inf)==a
  differences[path]={'independentHex':a.hex(),'rendererHex':b.hex(),'ULPdelta':1}
 else:assert path not in expected
exact_tree(M0,r['compositionVisual']['A'],'A');exact_tree(M1,r['compositionVisual']['B'],'B')
assert set(differences)==set(expected)and v==r['compositionVisual']['gates']
result={'terminal':'PASS_MUGI_MERCH_CAMERA_INTER_RUNTIME_LOCAL_ONLY_V2'if all(v.values())else'HOLD_MUGI_MERCH_CAMERA_ACTUAL_VISUAL','receiptSHA':H(D/'receipt.json'),'actualMaskSHA':s['maskSha'],'restoredDecodedExact':True,'sourceGates':s['gates'],'actualPropPixelsA':s['A']['firstHitPixels'],'actualPropPixelsB':s['B']['firstHitPixels'],'sourceCheckoutA':s['A']['checkoutSourcePixels'],'sourceCheckoutB':s['B']['checkoutSourcePixels'],'wholeFrameA':M0,'wholeFrameB':M1,'visualGates':v,'scope':'same source camera-only composition, highpass includes source texture, not independent noise/photometry/AAA; whole visual review required','qualityAdmission':False,'priorIndependentV1HoldSHA':H(priorHold),'interRuntimeExactThreeULP':differences,'allOtherMetricValuesExact':True,'allGateBooleansExact':True,'thresholdOrROIChanged':False}
p=D/'independent-audit-v2.json';assert not p.exists();p.write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n');print(result['terminal'])
