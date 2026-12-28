import pathlib,hashlib,json,numpy as np,sys
from PIL import Image
P=pathlib.Path;H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
cur=P('/tmp/mugi-six-frame-original-material-actual-v1');old=P('/tmp/mugi-xfx-presentation-actual');r=json.loads((cur/'receipt.json').read_text());o=json.loads((old/'receipt.json').read_text())
assert H(cur/'receipt.json')=='2687c5386e542f06633a348270d613d767f9e2802f1b73dd323bb1bcf774228e'
assert H(cur/'frame-000000.png')=='8e6f08b0075b10b1f65d72e71ee20a3d465627b55500c66682be17e126ebee77' and H(old/'B.png')=='dd1dc5c2c791ce8e5e0c8f2e843c2b5672ac74ebf5b70b5208bed3c7843457ac'
assert H(cur/'frame-000000-owner-rays.bin')=='39e3abdbc84fbb9b224c41a8d40f496f50a4d22a292122ff9be8942e0f2fb6dc'
assert r['terminal']=='MUGI_SIX_FRAME_CAPTURE_PENDING'and not r['frames'] and not r['pairs'] and not r['frame0ControlExact']
def rgb(p):
 with Image.open(p)as im:assert im.mode=='RGB'and im.size==(320,180);return np.array(im)
a=rgb(old/'B.png');b=rgb(cur/'frame-000000.png');d=np.abs(a.astype(np.int16)-b.astype(np.int16));m=d.any(2);y,x=np.unravel_index(d.max(2).argmax(),d.shape[:2]);own=np.fromfile(cur/'frame-000000-owner-rays.bin',dtype=[('tri','<i4'),('q','<f4',(3,))]);assert len(own)==57600
tr=int(own[y*320+x]['tri']);groups={k:int(np.isin(own['tri'],v)[m.ravel()].sum())for k,v in r['ownerTriangles'].items()}
assert [k for k,v in r['ownerTriangles'].items()if tr in v]==['Mesh_824']
g={'terminal':'STRICT_FRAME0_HISTORICAL_EXACT_HOLD_READONLY_CONFIRMED','scope':'one native partial frame, no sequence/video; read-only RGB delta and pre-render source/rig receipt, actual cause unproven','oldDecodedSHA':hashlib.sha256(a.tobytes()).hexdigest(),'actualDecodedSHA':hashlib.sha256(b.tobytes()).hexdigest(),'changedPixels':int(m.sum()),'changedComponents':int((d>0).sum()),'meanAbsDN':float(d.mean()),'componentHistogram':{int(k):int(v)for k,v in zip(*np.unique(d,return_counts=True))},'maxDifferencePixel':{'xy':[int(x),int(y)],'oldRGB':a[y,x].tolist(),'actualRGB':b[y,x].tolist(),'sourceTriangle':tr,'firstHitWorldXYZ':own[y*320+x]['q'].tolist(),'owner':'Mesh_824'},'changedPixelsKnownOwnerCounts':groups,'changedXY':[(int(x),int(y))for y,x in np.argwhere(m)],'preRenderReadbackExact':{'sourceGLBSHA':r['sourceGLBSHA']==o['sourceGLBSHA'],'sourceFingerprint':r['sourceFingerprint']==o['sourceFingerprint'],'cameraBvh':r['cameraBvh']==o['cameraBvh'],'sceneLights':r['sceneLights']==o['arms'][1]['sceneLights'],'cameraPose':r['frameSourceRayProof'][0]['camera']==o['camera'],'resolution':r['resolution']==o['resolution'],'samples':r['samples']==o['samples'],'seed':r['seed']==o['seed'],'denoise':r['denoise']==o['denoise']},'unproven':'old B4 producer exact script and adaptive/compositor/pass configuration unavailable; no causal assertion or tolerance change'}
print(json.dumps(g,ensure_ascii=False,indent=2))
