import pathlib,json,sys,hashlib,numpy as np
from PIL import Image
P=pathlib.Path(sys.argv[1]);H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();r=json.loads((P/'receipt.json').read_text())
assert r['terminal']=='MUGI_D_SHELF_DRESSING_ACTUAL_COMPARE_PENDING' and [x['arm']for x in r['arms']]==['A0','B','A1']
assert r['sourceGLBSHA']=='b3ff51d1d05c8f04f1559daf1c99e697373e34ef67d6ab5007385090fbcf72b6'
assert r['propEvidence']['objects']==48 and r['propEvidence']['triangleCount']<=7488 and r['propEvidence']['visibleObjects']>=12 and r['propEvidence']['visibleHostCount']>=2
assert all(x['nativeSourceFingerprintUnchanged'] and H(P/(x['arm']+'.png'))==x['sha256'] and x['sceneLights']==r['priorRig']for x in r['arms'])
prior=pathlib.Path('/tmp/mugi-xfx-presentation-actual/B.png');prev=json.loads((prior.parent/'receipt.json').read_text());assert H(prior)==next(x['sha256']for x in prev['arms']if x['arm']=='B')
a,b,c=[np.asarray(Image.open(x).convert('RGB'),dtype=np.int16)for x in [P/'A0.png',P/'B.png',P/'A1.png']];assert a.shape==b.shape==c.shape==(360,640,3) and r['resolution']==[640,360] and r['samples']==16
assert np.array_equal(a,c),'strict independent HD undressed control image HOLD'
changed=int(np.count_nonzero(np.any(a!=b,axis=2)));assert changed>0
res=dict(terminal='PASS_MUGI_D_PROP_PRESENTATION_SCOPE_ONLY_VISUAL_REVIEW_REQUIRED',independentHighResA0A1DecodedExact=True,previousLowResBaselinePinned=True,changedPixels=changed,visiblePropObjects=r['propEvidence']['visibleObjects'],visiblePropFirstHitPixels=r['propEvidence']['firstHitPixels'],sourceGLBSHA=r['sourceGLBSHA'],scope='original generic scene dressing only, no inventory, budget, actual stock, SKU, route, food/support/operation approval')
(P/'comparison.json').write_text(json.dumps(res,indent=2)+'\n');print(json.dumps(res,indent=2))
