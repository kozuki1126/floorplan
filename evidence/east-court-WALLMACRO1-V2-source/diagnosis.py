"""Read-only original actual frozen mask metrics; do not reclassify missing sample/seam receipt."""
import numpy as np,json,hashlib,pathlib
from PIL import Image
D=pathlib.Path(__file__).parent;P=pathlib.Path;H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest();O=P('/tmp/east-court-WALLMACRO1-probe-actual')
pins={'source-masks.npz':'18c7dc008d9dd1808c0fa5b122a74460b8e436d17a43873e948a7816f82d37d2','receipt.json':'3c36f0165aa138375f8803d5bb39f91b53edb3f66e306c4f3449d326c374408f','traceback.log':'6fce597e7722e15214bffa544b3e07feae6648d2f34994b5cc52d47d32ca382e'};assert all(H(O/k)==v for k,v in pins.items());r=json.loads((O/'receipt.json').read_text());assert r['terminal']=='HOLD_EAST_WALLMACRO1_SOURCE_OR_RENDER'and not r['frames']and r['privatePrecisionA1Exact']
# Exact scalar type of source sample predicate; boolean cast changes representation only.
delta=.0;resp=.0;F=np.array([[.0]]);y=x=0;q=delta<=2e-5 and abs(resp-F[y,x])<=1e-5;assert isinstance(q,np.bool_) and bool(q)==q
try:json.dumps({'ok':q});raise RuntimeError('expected serialization failure')
except TypeError as ex:err=str(ex)
assert json.loads(json.dumps({'ok':bool(q)}))['ok'] is True
z=np.load(O/'source-masks.npz',allow_pickle=False);old=P('/tmp/east-court-context-stills-v1/B-new-court.png');assert H(old)=='e6a6064eb10567180387981422d863ea80e7e1d4be3e305db7a819ba3b1f9784';A=np.asarray(Image.open(old))@np.array([.2126,.7152,.0722]);g={};counts={}
for k in ['positive','negative','neutral']:
 s=z[k];n=np.unique(z['node'][s]);counts[k]={'pixels':int(s.sum()),'owners':list(map(int,n))};g[k]=bool(s.sum()>=100 and (k=='neutral'or len(n)>=3))
for k in ['floor','ceiling','glass','frame','chair','table','other-wall']:
 s=z[k];counts[k]=int(s.sum());g[k]=s.sum()>=30
for k in ['window','chair','table']:
 E=z['edge-'+k];x,y,dx,dy=E.T;c=float(np.median(A[y+2*dy,x+2*dx]-A[y-dy,x-dx]));counts['edge-'+k]={'pixels':len(E),'contrastDN':c};g['edge-'+k]=len(E)>=30;g['reference-'+k]=abs(c)>=3
g={k:bool(v)for k,v in g.items()};assert len(g)==16 and all(g.values());V1=P('/tmp/east-court-WALLMACRO1-source/masks.py');V2=D/'masks.py';assert V2.read_text()==V1.read_text().replace("'ok':delta<=2e-5 and abs(resp-F[y,x])<=1e-5","'ok':bool(delta<=2e-5 and abs(resp-F[y,x])<=1e-5)")
rec={'terminal':'HOLD_V1_SERIALIZATION_RETAINED_V2_EXACT_BOOL_FIX_SOURCE_ONLY','originalActualPins':pins,'originalNativePrecisionRollbackExact':True,'actualFrozenMaskObservableGates':g,'counts':counts,'wallPixels':int(z['wall'].sum()),'unpersistedAndNotClaimed':['sample64','sourceSeams24'],'sourceScalarType':str(type(q)),'sourceReplicatedSerializationError':err,'nativeBoolRepresentationEquivalent':True,'originalMaskSourceSHA':H(V1),'correctedMaskSourceSHA':H(V2),'scope':'no actual new probe; no original gate relaxed, no original actual result reclassified, V2 requires raw mask bytes exact'}
(D/'diagnosis.json').write_text(json.dumps(rec,indent=2)+'\n');print(rec['terminal'])
