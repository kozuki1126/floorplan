from pathlib import Path
import json,hashlib,numpy as np
d=Path('/tmp/atelier-w1-rack-density-source-v1');s=d/'actual-static';H=lambda b:hashlib.sha256(b).hexdigest()
r=json.loads((s/'receipt.json').read_bytes());assert r['terminal']=='PASS_W1_RIGHT2_KNIT_ACTUAL_STATIC_ONLY' and r['maskSHA256']==H((s/'owners.npz').read_bytes())
prior=Path('/tmp/atelier-right2-successor-w1-v1-actual/successor-owners.npz')
assert H(prior.read_bytes())=='12aea56c927905b94eab4315db5980228f9d675a1a4df80ed42fd04cde1632f1'
with np.load(prior,allow_pickle=False)as p,np.load(s/'owners.npz',allow_pickle=False)as q:
 old=p['wideOwner'];base=q['baseline'];new=q['candidate'];roles=q['roles'].tolist();oldroles=p['roles'].tolist()
 assert old.shape==base.shape==new.shape==(8,180,320) and np.array_equal(old,base) and roles[:len(oldroles)]==oldroles
 codes={k:roles.index(k)+1 for k in roles};newkeys=roles[len(oldroles):];assert len(newkeys)==4 and all(k.startswith('CG_ONLY_ATELIER_RIGHT2_KNIT_')for k in newkeys)
 cloth=codes['CG_ONLY_ATELIER_RIGHT2_KNIT_cloth'];oldcloth=[i for k,i in codes.items()if k.endswith('_cloth')and not k.startswith('CG_ONLY_ATELIER_RIGHT2_KNIT_')];rows=[]
 for i,x in enumerate(r['frames']):
  a,b=old[i],new[i];mask=np.isin(b,[codes[k]for k in newkeys]);assert np.array_equal(a[~mask],b[~mask]) and np.count_nonzero(b==0)==0
  intercept={k:int((a[mask]==v).sum())for k,v in codes.items()if (a[mask]==v).any()};assert intercept==x['interceptedPriorOwners'] and not set(intercept)-{'wall-atelier-facility-east-reference','Shell_Floor'}
  assert int((b==cloth).sum())==x['newClothPixels']>=230 and int(mask.sum())==x['newOwnerPixels'] and H(b.tobytes())==x['ownerDigest'] and x['projection']['minEdgeMarginPx']>=1.5
  oc=int(np.isin(a,oldcloth).sum());nc=int(np.isin(b,oldcloth+[cloth]).sum());assert nc==oc+x['newClothPixels']
  rows.append({'frame':i,'oldClothPixels':oc,'newClothPixels':x['newClothPixels'],'totalClothPixelsAfter':nc,'oldPct':100*oc/57600,'newPct':100*nc/57600,'intercepted':intercept})
 assert r['continuousRouteAll71'] and len(r['supports'])==4 and all(x['actual']['owner']=='fx-atelier-right2' and np.linalg.norm(np.array(x['actual']['pointM'])-np.array(x['expected']))<=2e-5 for x in r['supports'])
 assert len(r['overlap'])==4 and all(x['allowedHostPairs']==0 for x in r['overlap'])
 assert r['sourceTriangles']==71516 and r['newTriangles']==1620 and r['totalTriangles']==73136
 result={'terminal':'INDEPENDENT_W1_RIGHT2_KNIT_STATIC_SOURCE_MASK_EXACT','receiptSHA':H((s/'receipt.json').read_bytes()),'maskSHA':r['maskSHA256'],'priorMaskExact':True,'sourceRecipeGit':r['sourceRecipeGit'],'all71Route':True,'support4Exact':True,'newMesh4NoOverlap':True,'oldGarmentOcclusionPixels':0,'frames':rows,'medianNewClothPct':float(np.median([x['newPct']for x in rows])),'actualRender':False,'wholeQualityAdmission':False,'nativeMutation':False}
 p=d/'independent-static-actual.json';assert json.loads(p.read_bytes())==result;print(json.dumps(result))
