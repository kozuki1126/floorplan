"""Independent actual static only; checks exact previous accepted owner arrays and current gates."""
from pathlib import Path as P
import hashlib,numpy as np,json
D=P('/tmp/atelier-w1-multirack-safe-left-v2');A=D/'actual-static';P0=P('/tmp/atelier-w1-rack-density-source-v1/actual-static');H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
r=json.loads((A/'receipt.json').read_bytes());assert r['terminal'] in ['PASS_SAFELEFT_LOCAL_DENSITY_ACTUAL_STATIC_ONLY','HOLD_SAFELEFT_LOCAL_DENSITY_OR_VISIBILITY'];assert r['maskSHA256']==H(A/'owners.npz')
assert H(P0/'receipt.json')=='c0680d9582d415797326c98c9cf11287450eebc9d494f2a6a2d90da4a8990b9f' and H(P0/'owners.npz')=='2f167f75ab3cfa312c41e8f380ce4b2a1d1f132759161a68eeec1063732cc4cb'
assert (D/'actual-prior-preflight'/'receipt.json').read_bytes()==(P0/'receipt.json').read_bytes() and (D/'actual-prior-preflight'/'owners.npz').read_bytes()==(P0/'owners.npz').read_bytes()
assert len(r['supports'])==20 and all(x['actual']['owner']=='fx-atelier-'+x['garment'].split('_')[4].lower() and np.linalg.norm(np.array(x['actual']['pointM'])-np.array(x['expected']))<=2e-5 for x in r['supports'])
assert len(r['meshOverlap'])==20 and all(x['allowedHostPairs']>=0 for x in r['meshOverlap'])
assert r['continuousRouteAll71'] and r['sourceTriangles']==73136 and r['addedTriangles']==4704 and r['totalTriangles']==77840
with np.load(P0/'owners.npz',allow_pickle=False)as old,np.load(A/'owners.npz',allow_pickle=False)as new:
 m=old['candidate'];before=new['baseline'];after=new['candidate'];roles=new['roles'].tolist();prior=old['roles'].tolist();assert m.shape==before.shape==after.shape==(8,180,320) and np.array_equal(m,before) and roles[:len(prior)]==prior
 codes={k:i+1 for i,k in enumerate(roles)};newNames=roles[len(prior):];assert len(newNames)==20 and all(k.startswith('CG_ONLY_ATELIER_SAFELEFT_')for k in newNames)
 newCodes=[codes[k]for k in newNames];oldCloth=[codes[k]for k in prior if k.endswith('_cloth')];newCloth=[codes[k]for k in newNames if k.endswith('_cloth')];assert len(oldCloth)==15 and len(newCloth)==5
 frames=[];visible={k:[] for k in newNames if k.endswith('_cloth')}
 for i,x in enumerate(r['frames']):
  a,b=before[i],after[i];changed=np.isin(b,newCodes);assert np.array_equal(a[~changed],b[~changed]) and not np.any(b==0)
  o=int(np.isin(a,oldCloth).sum());remain=int(np.isin(b,oldCloth).sum());n=int(np.isin(b,newCloth).sum());total=remain+n;assert [o,remain,n,total]==[x[k]for k in ['oldClothPixels','oldClothRemaining','newClothPixels','totalClothPixels']] and remain/o==x['oldRetention']
  for k in visible:visible[k].append(int((b==codes[k]).sum()))
  assert hashlib.sha256(b.tobytes()).hexdigest()==x['ownerDigest'] and x['projection']['minEdgeMarginPx']>=1.5
  frames.append({'frame':i,'oldClothPixels':o,'oldRemaining':remain,'newClothPixels':n,'total':total,'totalPct':100*total/57600,'oldRetention':remain/o})
 gates={'minNetNew250EveryFrame':all(x['total']-x['oldClothPixels']>=250 for x in frames),'medianNetNew300':float(np.median([x['total']-x['oldClothPixels']for x in frames]))>=300,'oldRetention95pctEveryFrame':all(x['oldRetention']>=.95 for x in frames),'all5NewClothAtLeast20PxInAFrame':all(max(v)>=20 for v in visible.values())}
 parentGates={'minTotal3456EveryFrame':all(x['total']>=3456 for x in frames),'medianTotal4032':float(np.median([x['total']for x in frames]))>=4032};assert r['parentDensityGates']==parentGates and r['parentDensityTargetHOLD']
 assert gates==r['gates'] and visible==r['perNewClothPixels'] and (r['terminal']=='PASS_SAFELEFT_LOCAL_DENSITY_ACTUAL_STATIC_ONLY')==all(gates.values())
 result={'terminal':'INDEPENDENT_SAFELEFT_LOCAL_ACTUAL_STATIC_PASS_ONLY'if all(gates.values())else'INDEPENDENT_SAFELEFT_LOCAL_ACTUAL_STATIC_TARGET_HOLD','sourceReceiptSHA':H(A/'receipt.json'),'ownerMaskSHA':H(A/'owners.npz'),'priorOwnerExact':True,'support20Exact':True,'continuousRoute71':True,'gates':gates,'parentDensityGates':parentGates,'parentDensityTargetHOLD':True,'frames':frames,'newClothOwnerPixels':visible,'medianClothPct':float(np.median([x['totalPct']for x in frames])),'actualRender':False,'wholeQualityAdmission':False,'nativeMutation':False,'physicalSupportAdmission':False}
 p=D/'independent-static-actual.json';assert not p.exists();p.write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result))
