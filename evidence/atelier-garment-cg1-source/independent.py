"""Exact actual PNG/mask optics; whole visual review remains independent HOLD."""
import sys,pathlib,json,hashlib
import numpy as np
from PIL import Image
P=pathlib.Path;H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();d=P(sys.argv[1]);r=json.loads((d/'receipt.json').read_bytes())
assert r['terminal']=='PASS_ATELIER_GARMENT_ACTUAL_CAPTURE_ONLY_PENDING_INDEPENDENT_REVIEW';q=r['garmentScope'];m=np.load(d/'candidate-owner-mask.npy',allow_pickle=False);assert m.shape==(360,640)and set(np.unique(m))<=set(range(5))and H(d/'candidate-owner-mask.npy')==q['maskSHA']
for v in r['frames']:assert H(d/v['file'])==v['sha256']
old=P('/tmp/atelier-industry-1255-B-stills/interior-side-and-sales.png');assert H(old)=='181edba0025163ff67ab8b76ed0f11c0f8d56af112ca82af72638d55b36ebe3d'
im=lambda p:np.array(Image.open(p).convert('RGB'),np.int16);a,b,z=(im(d/(x+'.png'))for x in ('A0','B','A1'));delta=np.abs(a-b).max(2);stats=lambda mask:{'pixels':int(mask.sum()),'medianMaxDN':float(np.median(delta[mask])),'meanMaxDN':float(np.mean(delta[mask])),'share20DN':float((delta[mask]>=20).mean())}
per=[stats(m==k)for k in range(1,5)];outside=stats(m==0);counts=[x['pixels']for x in per];assert counts==q['firstHitCounts']
g={'historicalA0A1Exact':bool(np.array_equal(a,im(old))and np.array_equal(z,a)),'actualVisible':sum(counts)>=1500 and min(counts)>=200,'roleSignalAllFour':all(x['medianMaxDN']>=3 or x['share20DN']>=.30 for x in per),'nonTargetMedian1Mean3':outside['medianMaxDN']<=1 and outside['meanMaxDN']<=3,'sourceAndNoNative':q['sourceMeshExact']and not(q['nativeMutation']or q['priceChanged']or q['stockChanged']or q['physicalSupportAdmission']or q['wholeQualityAdmission'])}
print(json.dumps({'terminal':'PASS_ATELIER_GARMENT_LOCAL_ONLY_VISUAL_REVIEW_REQUIRED'if all(g.values())else'HOLD_ATELIER_GARMENT_OPTICAL','gates':g,'perGarment':per,'outside':outside,'wholeQualityAdmission':False},indent=2));sys.exit(0 if all(g.values())else 2)
