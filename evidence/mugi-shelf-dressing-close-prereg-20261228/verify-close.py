"""Independent read-only actual single B still receipt gate; no visual acceptance."""
import pathlib,json,sys,hashlib,numpy as np
from PIL import Image
P=pathlib.Path(sys.argv[1]);H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();r=json.loads((P/'receipt.json').read_text())
assert r['terminal']=='MUGI_D_CLOSE_SHOT_SINGLE_ACTUAL_RENDER_VISUAL_REVIEW_REQUIRED' and r['nativeSourceFingerprintUnchanged'] and r['cameraNoPath']
assert r['sourceGLBSHA']=='b3ff51d1d05c8f04f1559daf1c99e697373e34ef67d6ab5007385090fbcf72b6' and r['sourceFingerprint']=='334eef9d01141e7f80a90db5386f2df4ecff6656d9126fa4290a80fb486bb7e5'
assert r['sourceHDReceiptSHA']=='18eed732d09bfeb38a3356cdd57d2e4726711d5368748fd256990dc864a9cb92' and r['staticReceiptSHA']=='fa77b58fe85e290ff77e43939269cde8d7d09cfa927c4f232fabdb311cf7445e'
assert r['independentCamera']['planXYZm']==[4.45,9.25,1.55] and r['independentCamera']['planTargetXYZm']==[3.6,7.3,1.18] and r['lensMm']==35 and r['sensorWidthMm']==36
assert r['resolution']==[640,360] and r['samples']==32 and r['seed']==17 and r['denoise'] is False
assert r['fiveSourceAndPropNearRaysClear'] and abs(r['cameraSourceNearestM']-1.39)<.002 and r['cameraPropNearestM']>=1.79
prev=json.loads(pathlib.Path('/tmp/mugi-shelf-dressing-HD-actual-NEW/receipt.json').read_text())
assert len(r['priorRig'])==15 and r['priorRig']==prev['priorRig'] and r['originalCamera']==prev['camera']
a=r['propEvidence'];assert a['objects']==48 and a['triangles']==6208 and a['rows']==prev['propEvidence']['rows'] and len(a['rows'])==48
assert sum(len(x['supportRayDistancesMm'])for x in a['rows'])==432
assert a['fullHDPixelCenterRays']==230400 and sum(a['sourcePriorFirstHitCounts'].values())==230400
assert a['targetVisibleObjects']>=8 and a['targetFirstHitPixels']>=1000 and min(a['targetTierVisibleCounts'].values())>=3 and set(a['targetRoles'])=={'roll','baton','wrapped'}
p=r['targetProjectedProps'];assert len(p)==16 and r['targetSourceCenterRaysClear']==14 and np.median([x['sizePx'][0]for x in p])>=50 and np.median([x['sizePx'][1]for x in p])>=20
im=P/'B.png';assert H(im)==r['actualImageSHA'];a0=np.asarray(Image.open(im).convert('RGB'));assert a0.shape==(360,640,3) and np.isfinite(a0).all()
print(json.dumps(dict(terminal='PASS_INDEPENDENT_SINGLE_CLOSE_STILL_TECHNICAL_SCOPE_VISUAL_REVIEW_REQUIRED',imageSHA=H(im),sourceGLBSHA=r['sourceGLBSHA'],sourceFingerprint=r['sourceFingerprint'],projectedTargetMedianWHpx=[float(np.median([x['sizePx'][i]for x in p]))for i in (0,1)],targetVisibleObjects=a['targetVisibleObjects'],targetFirstHitPixels=a['targetFirstHitPixels'],sourceAndPropCameraClearance=[r['cameraSourceNearestM'],r['cameraPropNearestM']],scope='B-only, no new A0/A1 or cross-camera pixel equivalence, no video/path/safety/real product/stock/budget claim'),indent=2))
