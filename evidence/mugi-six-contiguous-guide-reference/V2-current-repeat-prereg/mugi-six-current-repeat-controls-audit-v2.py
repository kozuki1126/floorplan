#!/usr/bin/env python3
"""Independent fresh current-pipeline A0/A1 exact controls; V1 historic failure remains."""
import pathlib,sys,hashlib,json
import numpy as np
P=pathlib.Path;H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
base=P('/tmp/mugi-six-frame-original-material-audit-v1.py');assert H(base)=='b78c224e35d8d03fb7807c84e7f7406eb24010633056d29d3b95d68daf67e9f6'
dest=P(sys.argv[1]);assert not dest.exists()
marker="try:\n r=json.loads((out/'receipt.json').read_text())";source=base.read_text();assert source.count(marker)==1;prefix=source.split(marker)[0]
sys.argv=['decoder','/tmp/mugi-six-current-control-A0-v2',str(dest)];env={};exec(compile(prefix,str(base),'exec'),env)
report={'terminal':'HOLD_CURRENT_PIPELINE_REPEAT_CONTROL','scope':'new exact A0/A1 current guide compositor same pose fresh independent restores, prior V1 historical B4 exact HOLD retained; no video/filter/quality admission','controls':{}}
try:
 rows=[];prior=P('/tmp/mugi-xfx-presentation-actual/B.png');assert H(prior)=='dd1dc5c2c791ce8e5e0c8f2e843c2b5672ac74ebf5b70b5208bed3c7843457ac';old=env['decoded'](prior)
 for a in ('A0','A1'):
  p=P('/tmp/mugi-six-current-control-'+a+'-v2');env['out']=p;r=json.loads((p/'receipt.json').read_text())
  assert r['terminal']=='MUGI_SIX_V2_CURRENT_PIPELINE_CONTROL_CAPTURED' and r['studyArm']==a and len(r['frames'])==1 and not r['pairs']and not r['freshRepeatControlExact']
  assert r['sourceGLBSHA']=='b3ff51d1d05c8f04f1559daf1c99e697373e34ef67d6ab5007385090fbcf72b6'and r['sourceFingerprint']=='334eef9d01141e7f80a90db5386f2df4ecff6656d9126fa4290a80fb486bb7e5'and r['sourceSupplementaryInitial']==r['sourceSupplementaryFinal']=='d71ed8c0f3fd9568b14d7d3f232dad538a16fa1cb90626f472ef80d26a726d09'
  assert r['historicalV1HoldReceiptSHA']=='2687c5386e542f06633a348270d613d767f9e2802f1b73dd323bb1bcf774228e'
  assert r['oldPoseLedgerSHA']=='a596de87dfca27f14342915acc14279e3a723c5a303f2a228797a7f10e5a196f' and r['pathRecipeSHA']=='f5f7f7d883492ec605619fb745216199c46825722adf6d9d87ccde58aedf8e86'
  prior64=P('/tmp/mugi-xfx-B64-guide-actual/guide-receipt.json');assert H(prior64)=='0bd039d98365f81e33f6e9d3bd307745cf1eb84f7779db9934e3774d78ed8753';q=json.loads(prior64.read_text())
  assert r['sceneLights']==q['sceneLightsExactHistoricalB'] and r['cameraBvh']==q['cameraBvh'] and len(r['sceneLights'])==15
  assert (r['resolution'],r['fps'],r['samples'],r['seed'])==([320,180],8,4,17)and not any(r[k]for k in ('denoise','adaptive','filterAdmission','videoAdmission','renderAdmission'))
  f=r['frames'][0];assert f['index']==0 and f['camera']==q['camera'] and f['sourceExact']
  im=env['decoded'](env['inspect_file'](f));ih=hashlib.sha256(im.tobytes()).hexdigest();assert ih==r['frame0CurrentDecodedSHA']==f['decodedRGBSHA']
  assert r['frame0ComparedWithHistoricalB4DecodedExact']==bool(np.array_equal(im,old))
  assert f['ownerRays']['bytes']==320*180*16;of=env['inspect_file'](f['ownerRays']);owner=of.read_bytes()
  gs={};gr={};assert len(f['guideFiles'])==3 and {z['kind']for z in f['guideFiles']}=={'beauty','albedo','normal'}
  for z in f['guideFiles']:
   k=z['kind'];v=env['exr'](env['inspect_file'](z),k);assert v.shape==(180,320,3)and np.isfinite(v).all()
   gs[k]=v.tobytes();bad=(v<0)if k=='beauty'else(v<0)|(v>1)if k=='albedo'else(v< -1)|(v>1)
   gr[k]={'floatSHA':hashlib.sha256(gs[k]).hexdigest(),'invalidComponents':int(bad.sum()),'invalidPixels':int(bad.any(2).sum()),'rangePass':not bool(bad.any())}
  diff=np.abs(im.astype(np.int16)-old.astype(np.int16))
  report['controls'][a]={'receiptSHA':H(p/'receipt.json'),'decodedRGBSHA':ih,'ownerRaysSHA':H(of),'guides':gr,'historicalB4Difference':{'changedPixels':int(diff.any(2).sum()),'maxAbsDN':int(diff.max())}}
  invariants=['sourceGLBSHA','sourceFingerprint','sourceSupplementaryInitial','sourceSupplementaryFinal','sceneLights','oldPoseLedgerSHA','pathRecipeSHA','resolution','fps','samples','seed','denoise','adaptive','cameraBvh','frameSourceRayProof','ownerTriangles','rawWallBindings','rawGlassBinding','ownerRasterRecord','pairRecord']
  rows.append((im.tobytes(),owner,gs,{k:r[k]for k in invariants},f['camera'],f['cameraAxes']))
 report['bothFreshControlsSourceExact']=rows[0][3:]==rows[1][3:];report['allDecodedAndFloatExact']=rows[0][:3]==rows[1][:3]
 assert report['bothFreshControlsSourceExact']and report['allDecodedAndFloatExact']
 report['terminal']='PASS_CURRENT_PIPELINE_REPEAT_EXACT_ONLY'
except Exception as e:report['error']=repr(e)
dest.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print(report['terminal']);raise SystemExit(0 if report['terminal'].startswith('PASS')else 2)
