"""Read actual NKB post A0/B/A1. Exact historical close A0/A1 content, bounded scoped diagnostics."""
from pathlib import Path
from PIL import Image
import numpy as np,json,struct,zlib,re,hashlib,sys
P=Path(sys.argv[1]);H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
r=json.loads((P/'receipt.json').read_text());assert r['terminal']=='MUGI_D_NKB_B_POST_GRAIN_ACTUAL_IMAGES_COMPARE_PENDING'
assert r['sourceGLBSHA']=='b3ff51d1d05c8f04f1559daf1c99e697373e34ef67d6ab5007385090fbcf72b6' and r['sourceFingerprint']=='334eef9d01141e7f80a90db5386f2df4ecff6656d9126fa4290a80fb486bb7e5'
assert r['resolution']==[640,360] and r['samples']==32 and r['seed']==17 and r['denoise'] is False and r['lensMm']==35 and len(r['rig'])==15 and r['actualTargetTriangles']==24 and r['propFirstHitPixels']==6819
old=Path('/tmp/mugi-shelf-dressing-close-actual-NEW/B.png');assert H(old)==r['priorCloseSHA']=='c9b430ff3e6bb5277ad5e680152396ddb2810f71daffc86752de61a72a59a9f3'
assert [x['arm']for x in r['arms']]==['A0','B','A1'] and all(x['nativeFingerprintRestoredExact'] and H(P/(x['arm']+'.png'))==x['sha256']for x in r['arms'])
g=r['grainScope'];assert g['targetTriangles']==24 and g['copyMeshOnly'] and g['allGeometryExact'] and g['nonTargetObjectMaterialGraphExact'] and g['noUVOrImage'] and g['worldInverseMetres']==[125,125,5] and g['boundedMultiplier']==[.88,1.12] and g['roughnessOriginal']==.5 and g['metallicOriginal']==0
rp=Path(__file__).with_name('raw-post-receipt.json');assert H(rp)==r['sourcePostReceiptSHA']=='6902a32f9d2829984208a14dfd908f02edb4998a2a93aea6320627c80361af93'
rois=json.loads(rp.read_text())['rois'];assert r['roiActualRawSourceOwnership']=={k:v['rawFirstHit']for k,v in rois.items()}
KEYS={b'Date':rb'[0-9]{4}/[0-9]{2}/[0-9]{2} [0-9]{2}:[0-9]{2}:[0-9]{2}',b'RenderTime':rb'[0-9]+:[0-9]{2}\.[0-9]{2}',b'cycles.ViewLayer.total_time':rb'[0-9]+:[0-9]{2}\.[0-9]{2}',b'cycles.ViewLayer.render_time':rb'[0-9]+:[0-9]{2}\.[0-9]{2}',b'cycles.ViewLayer.synchronization_time':rb'[0-9]+:[0-9]{2}\.[0-9]{2}'}
def png(p):
 b=p.read_bytes();assert b[:8]==b'\x89PNG\r\n\x1a\n';o=8;parts=[];prov={};idat=[]
 while o<len(b):
  assert o+12<=len(b);n,t=struct.unpack_from('>I4s',b,o);q=b[o+8:o+8+n];crc=struct.unpack_from('>I',b,o+8+n)[0];assert zlib.crc32(t+q)&0xffffffff==crc;rec=(t,q,crc)
  if t==b'tEXt':
   k,sep,v=q.partition(b'\x00');assert sep
   if k in KEYS:assert k not in prov and re.fullmatch(KEYS[k],v);prov[k]=v;rec=(t,k,None)
  if t==b'IDAT':idat.append(q)
  parts.append(rec);o+=12+n
  if t==b'IEND':assert n==0 and o==len(b);break
 assert set(prov)==set(KEYS)and parts[0][0]==b'IHDR'and parts[-1][0]==b'IEND'and idat
 im=Image.open(p);assert im.mode=='RGB' and im.size==(640,360)
 return dict(parts=parts,idat=idat,prov=prov,data=np.asarray(im).astype(np.float64),rawSHA=H(p))
O,A,B,C=map(png,(old,P/'A0.png',P/'B.png',P/'A1.png'))
assert O['parts']==A['parts']==C['parts'] and O['idat']==A['idat']==C['idat'] and np.array_equal(O['data'],A['data']) and np.array_equal(A['data'],C['data']),'strict prior close/A0/A1 PNG content HOLD'
assert not np.array_equal(A['data'],B['data'])
l=lambda rgb:rgb@np.array([.2126,.7152,.0722])
def stats(rect):
 x0,y0,x1,y1=rect;a=A['data'][y0:y1,x0:x1];b=B['data'][y0:y1,x0:x1];d=b-a;res=l(d)
 # Signed B-A removes the frozen baseline; residual can still include indirect
 # transport/noise from material change and is not a material BRDF measurement.
 gx=float(np.mean(abs(np.diff(res,axis=1))));gy=float(np.mean(abs(np.diff(res,axis=0))))
 return dict(rect=rect,medianRGB_A=np.median(a.reshape(-1,3),axis=0).tolist(),medianRGB_B=np.median(b.reshape(-1,3),axis=0).tolist(),medianLumaDelta=float(np.median(l(b))-np.median(l(a))),meanAbsRGB=float(np.mean(abs(d))),meanAbsLumaResidual=float(np.mean(abs(res))),changedFraction=float(np.mean(np.any(d!=0,axis=2))),residualHorizontalGradient=gx,residualVerticalGradient=gy,residualDirectionRatio=(gx/gy if gy>1e-9 else None),newBlackClipFraction=float(np.mean((np.max(b,axis=2)<=10)&(np.max(a,axis=2)>10))),newWhiteClipFraction=float(np.mean((np.min(b,axis=2)>=245)&(np.min(a,axis=2)<245))))
metrics={k:stats(v['rect'])for k,v in rois.items()};metrics['propControlDiagnostic']=stats(r['propControl']['bbox'])
target=[metrics[k]for k in ('left','right')];ctrl=[metrics[k]for k in ('woodCounter','frameHorizontal','wall','window','floor')]
gates=dict(targetChangedFractionAtLeast20pct=all(m['changedFraction']>=.2 for m in target),
 targetMeanAbsLumaAtLeast0_5=all(m['meanAbsLumaResidual']>=.5 for m in target),
 targetMedianLumaDeltaWithin3=all(abs(m['medianLumaDelta'])<=3 for m in target),
 targetResidualDirectionAtLeast1_15=all(m['residualDirectionRatio']is not None and m['residualDirectionRatio']>=1.15 for m in target),
 targetNoNewBlackWhiteClipOver1pct=all(max(m['newBlackClipFraction'],m['newWhiteClipFraction'])<=.01 for m in target),
 nonTargetMeanAbsRGBWithin2=all(m['meanAbsRGB']<=2 for m in ctrl),nonTargetMedianLumaWithin1_5=all(abs(m['medianLumaDelta'])<=1.5 for m in ctrl))
ok=all(gates.values())
res=dict(terminal='PASS_NKB_POST_COLOR_GRAIN_SCOPED_METRICS_VISUAL_REVIEW_REQUIRED'if ok else'HOLD_NKB_POST_COLOR_GRAIN_SCOPED_METRICS',gates=gates,priorCloseA0A1DecodedExact=True,IDATExact=len(A['idat']),allNonProvenanceExact=True,allowedTimingKeys=[k.decode()for k in KEYS],images=[x['rawSHA']for x in (O,A,B,C)],metrics=metrics,propControlOwnership=r['propControl'],scope='one illustrative vertical color-only grain, encoded residual diagnostics not calibrated product/material optics. No source/registry or noise fix/visual approval.')
(P/'comparison.json').write_text(json.dumps(res,indent=2)+'\n');print(json.dumps(res,indent=2));sys.exit(0 if ok else 1)
