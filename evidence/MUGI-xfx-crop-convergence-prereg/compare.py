"""Separate raw crop-convergence objective metrics; no guide/clamp/denoise."""
from pathlib import Path
import json,hashlib,sys,numpy as np
from PIL import Image
P=Path(sys.argv[1]);F=Path(sys.argv[2]);H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
r=json.loads((P/'receipt.json').read_bytes());assert r['terminal']=='MUGI_XFX_RAW_CROP_CONVERGENCE_ACTUAL_COMPARE_PENDING' and r['sourceFingerprint']=='334eef9d01141e7f80a90db5386f2df4ecff6656d9126fa4290a80fb486bb7e5' and r['sourceSupplementaryInitial']==r['sourceSupplementaryFinal'] and H(P/'source-ray-pixels.json')==r['sourceRayPixelsSHA'] and r['invalidGuideFirstHitRegisteredWindowCount']==233
assert H(F)=='9ab85a9fd5958cfd7c2c93bcd436224daa2ce3e63a0e65d86a6a3dc356e2ec35'
full=np.asarray(Image.open(F).convert('RGB'));assert full.shape==(540,960,3)
assert r['regions']=={'glass':[240,155,360,190],'ceiling':[410,25,550,70]} and len(r['arms'])==6
flat={'glass':[245,178,355,188],'ceiling':[420,35,540,60]};edge_roi=[245,155,355,166];stripe=[260,165,336,177]
def local(a,roi,reg):
 x0,y0,x1,y1=roi;X,Y,_,_=reg;assert X<=x0<x1<=reg[2] and Y<=y0<y1<=reg[3]
 return a[y0-Y:y1-Y,x0-X:x1-X]
def stats(q):
 hp=q[1:-1,1:-1]-(q[:-2,1:-1]+q[2:,1:-1]+q[1:-1,:-2]+q[1:-1,2:])/4
 return {'meanDN':float(q.mean()),'medianDN':float(np.median(q)),'highpassRobustMAD':float(1.4826*np.median(np.abs(hp-np.median(hp)))),'p95DN':float(np.percentile(q,95))}
def edge(q,y0):
 p=np.median(q,axis=1);g=np.diff(p);i=int(np.argmax(abs(g)));return {'edgePixelY':y0+i,'signedGradientDN':float(g[i]),'profileDN':p.tolist()}
def d(a,b):
 q=np.abs(a.astype(np.int16)-b.astype(np.int16));return {'changedPixels':int(np.count_nonzero(np.any(q!=0,axis=2))),'maxChannelDN':int(q.max()),'meanAbsChannelDN':float(q.mean())}
result={'terminal':'HOLD_MUGI_XFX_RAW_CROP_CONVERGENCE','sourceReceiptSHA':H(P/'receipt.json'),'historicFullB64SHA':H(F),'sameCameraFullPixelBounds':r['regions'],'sourcePixelRoleCounts':r['actualSourcePixelRoleCounts'],'oldInvalidAlbedoGlassFirstHits':r['invalidGuideFirstHitRegisteredWindowCount'],'noDenoiseNoGuideCorrection':True,'thresholds':{'crop64A0A1DecodedChangedPixels':0,'flatMadRatioMax':.8,'flatMeanDeltaAbsDNMax':3,'edgePositionDeltaPxMax':1,'edgeGradientRatioMin':.8,'newAllChannelClipFractionMax':.01},'regions':{}}
for key,reg in r['regions'].items():
 a0,br,a1=[next(x for x in r['arms']if x['region']==key and x['arm']==arm)for arm in ['A0','B','A1']]
 assert [a0['samples'],br['samples'],a1['samples']]==[64,512,64] and all(x['sourceUnchanged'] and H(P/x['file'])==x['sha256']for x in [a0,br,a1])
 a,b,c=[np.asarray(Image.open(P/q['file']).convert('RGB'))for q in [a0,br,a1]];x0,y0,x1,y1=reg;assert a.shape==b.shape==c.shape==(y1-y0,x1-x0,3)
 control=d(a,c);full_delta=d(a,full[y0:y1,x0:x1]);full_semantics='OBSERVED_DECODED_EXACT_FOR_THIS_CROP_ONLY'if full_delta['changedPixels']==0 else'NOT_EXACT_USE_SEPARATE_CROP64_CONTROL'
 l=lambda q:q.astype(np.float64)@np.array([.2126,.7152,.0722])
 al,bl=l(a),l(b);u,v=stats(local(al,flat[key],reg)),stats(local(bl,flat[key],reg));ratio=v['highpassRobustMAD']/u['highpassRobustMAD'] if u['highpassRobustMAD']>0 else None;md=v['meanDN']-u['meanDN']
 clip=float(np.mean((np.min(b,axis=2)>=250)&(np.min(a,axis=2)<250)))
 checks={'decodedA0A1Exact':control['changedPixels']==0,'flatMadRatio':ratio is not None and ratio<=.8,'flatMeanDelta':abs(md)<=3,'newClip':clip<=.01}
 ret={'bounds':reg,'A0A1Decoded':control,'historicFull64CropPixelDifferenceDiagnostic':full_delta,'historicFull64SamplingSemantics':full_semantics,'flatBounds':flat[key],'flatA64':u,'flatB512':v,'flatMADRatio':ratio,'flatMeanDeltaDN':md,'newClipFraction':clip,'checks':checks}
 if key=='glass':
  ea,eb=edge(local(al,edge_roi,reg),edge_roi[1]),edge(local(bl,edge_roi,reg),edge_roi[1]);rat=abs(eb['signedGradientDN']/ea['signedGradientDN'])if ea['signedGradientDN'] else None;ed=eb['edgePixelY']-ea['edgePixelY']
  checks['windowTopEdgeLocation']=abs(ed)<=1;checks['windowTopEdgeContrast']=rat is not None and rat>=.8 and ea['signedGradientDN']*eb['signedGradientDN']>0
  ret['windowTopEdge']={'bounds':edge_roi,'A64':ea,'B512':eb,'locationDeltaPx':ed,'gradientRatio':rat}
  ret['specularStripeDiagnosticOnly']={'bounds':stripe,'A64':stats(local(al,stripe,reg)),'B512':stats(local(bl,stripe,reg)),'scope':'reflection/bright strip not a geometry edge or corrected albedo guide'}
 result['regions'][key]=ret
result['allCropControlsExact']=all(z['checks']['decodedA0A1Exact']for z in result['regions'].values())
if all(all(z['checks'].values())for z in result['regions'].values()):result['terminal']='MUGI_XFX_RAW_CROP_CONVERGENCE_DIAGNOSTIC_PASS_ONLY'
out=P/'comparison.json';assert not out.exists();out.write_text(json.dumps(result,indent=2,allow_nan=False)+'\n');print(result['terminal'],{k:v['checks']for k,v in result['regions'].items()},flush=True);sys.exit(0 if result['terminal'].endswith('PASS_ONLY')else 2)
