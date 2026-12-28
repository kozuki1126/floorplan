"""Read-only independent receipt/image check; no visual quality promotion."""
import hashlib,json,pathlib,sys
import numpy as np
from PIL import Image
D=pathlib.Path(sys.argv[1]); P=pathlib.Path('/tmp/mugi-walkthrough-pilot-keyframe-source'); M=pathlib.Path('/tmp/mugi-walkthrough-pilot-1255-source/camera-math-actual.json')
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
p=json.loads((D/'pilot-probe.json').read_text());r=json.loads((D/'receipt.json').read_text());m=json.loads(M.read_text());assert p['terminal']=='PASS_MUGI_KEYFRAME_SOURCE_PROBE_ONLY'and all(p['gates'].values())
assert r['terminal']=='MUGI_FOUR_NATIVE_KEYFRAMES_CAPTURED_REVIEW_REQUIRED' and r['pilotProbeSHA']==H(D/'pilot-probe.json') and p['maskSHA']==H(D/'keyframe-owner-masks.npz')
assert p['sourceFingerprint']==r['sourceFingerprint']=='334eef9d01141e7f80a90db5386f2df4ecff6656d9126fa4290a80fb486bb7e5'
assert p['packageFingerprint']==r['packageFingerprint']=='9010b49b768c3af1ff3d95b66aed7df37d997adcc29a9e490ae3ed9afd85281c'
assert [x['index']for x in r['frames']]==[0,11,12,18]
masks=np.load(D/'keyframe-owner-masks.npz');rows=[]
for x in r['frames']:
 i=x['index'];f=D/x['file'];assert x['sha256']==H(f) and x['authoritativePose']==m['frames'][i]
 im=Image.open(f);assert im.size==(640,360) and im.mode=='RGB';rgb=np.asarray(im).astype(float);l=rgb@np.array([.2126,.7152,.0722])
 assert l.std()>1
 n=masks[f'f{i}_native'];p0=masks[f'f{i}_props'];assert n.shape==p0.shape==(360,640)
 roles={}
 for k in ['bread-b','bread-c','cash','mixer','proofer']:
  ids=[j+1 for j,q in enumerate(p['fixtureOwnerLegend'])if q.endswith('-'+k)];assert len(ids)==1
  z=(n==ids[0])&(p0<0);roles[k]={'firstHitPixels':int(z.sum()),'meanLuma':float(l[z].mean())if z.any()else None}
 rows.append({'index':i,'pngSHA':H(f),'decodedRGBSHA':hashlib.sha256(np.asarray(im).tobytes()).hexdigest(),'wholeMeanLuma':float(l.mean()),'darkFractionBelow20':float((l<20).mean()),'whiteClip250Fraction':float(np.all(rgb>=250,axis=2).mean()),'ownerLumaDiagnostics':roles,'propPixels':int((p0>=0).sum())})
assert len({q['decodedRGBSHA']for q in rows})==4
print(json.dumps({'terminal':'PASS_FOUR_NATIVE_KEYFRAME_FILES_SOURCE_LINK_ONLY_HUMAN_VISUAL_REVIEW_PENDING','sourceFingerprint':p['sourceFingerprint'],'rows':rows,'qualityAdmission':False,'videoAdmission':False},indent=2))
