"""Exact original project-generated GLB BIN-only visual lip candidate.
Default in-memory, explicit --write only separate root authorization.
"""
import struct,hashlib,json,sys,copy
from pathlib import Path
D=Path('/tmp/epson-tm303h621w-model');G=D/'actual-NEW';ASSET='epson-tm303h621w-white-upper-discharge-closed-reference-UNADOPTED'
PINS={'near':'a8cb868fff1fcea76f3f7c0c4c4eb7225a43eebe352fec9737affcc36ffce98b','mid':'07265636c57477e66bc17c1d1863e9e865d70d3027e0a310288dfdb05e23d63b','far':'04d376c8962302b1eb595e09c2aa9ec9264ecf847c304b2db97dc1b09a0e1f07'}
BOUNDS=[[-49.,43.],[-49.10,-48.00],[123.01,123.35]]
DELTA=5.09
sha=lambda b:hashlib.sha256(b).hexdigest()
def parse(b):
 magic,v,total=struct.unpack_from('<4sII',b);assert magic==b'glTF'and v==2 and total==len(b)
 n,t=struct.unpack_from('<I4s',b,12);assert t==b'JSON';j=json.loads(b[20:20+n]);q,t=struct.unpack_from('<I4s',b,20+n);assert t==b'BIN\0'and 28+n+q==len(b)
 return j,28+n
def patch(a,lod):
 assert sha(a)==PINS[lod];j,binAt=parse(a);out=bytearray(a)
 rec=next(m for m in j['meshes']if m['name']=='recess');assert len(rec['primitives'])==1
 p=rec['primitives'][0];pa=j['accessors'][p['attributes']['POSITION']];v=j['bufferViews'][pa['bufferView']];assert pa['componentType']==5126 and pa['type']=='VEC3'and 'byteStride'not in v
 po=binAt+v.get('byteOffset',0)+pa.get('byteOffset',0);pts=[struct.unpack_from('<fff',a,po+12*k)for k in range(pa['count'])]
 local=lambda q:(q[0]*1000,-q[2]*1000,q[1]*1000)
 target={i for i,q in enumerate(pts)if all(lo-.001<=x<=hi+.001 for x,(lo,hi)in zip(local(q),BOUNDS))}
 ia=j['accessors'][p['indices']];iv=j['bufferViews'][ia['bufferView']];fmt={5123:'H',5125:'I'}[ia['componentType']];isz=struct.calcsize('<'+fmt);io=binAt+iv.get('byteOffset',0)+ia.get('byteOffset',0);ix=[struct.unpack_from('<'+fmt,a,io+isz*k)[0]for k in range(ia['count'])]
 touched=[]
 for k in range(0,len(ix),3):
  q=ix[k:k+3];hits=sum(i in target for i in q);assert hits in (0,3)
  if hits:touched.extend(q)
 assert len(touched)==36 and set(touched)==target
 changed=set()
 for i in sorted(target):
  old=po+12*i+4;struct.pack_into('<f',out,old,pts[i][1]+DELTA/1000);changed.update(range(old,old+4))
 # Full JSON chunk bytes, and all BIN outside selected scalar slots, exact.
 assert a[:binAt]==out[:binAt] and all(x==y or k in changed for k,(x,y)in enumerate(zip(a,out)))
 q,at=parse(out);assert q==j and at==binAt
 now=[struct.unpack_from('<fff',out,po+12*k)for k in range(pa['count'])]
 assert all(abs(now[i][1]-pts[i][1]-DELTA/1000)<1e-8 and now[i][::2]==pts[i][::2]for i in target)
 assert all(now[i]==pts[i]for i in set(range(len(pts)))-target)
 assert [[min(q[k]for q in now),max(q[k]for q in now)]for k in range(3)]==[[pa['min'][k],pa['max'][k]]for k in range(3)]
 return bytes(out),{'lod':lod,'originalSHA':sha(a),'candidateSHA':sha(out),'bytes':len(out),'targetTriangleCount':12,'targetPositionVertexCount':len(target),'allowedScalarByteSlots':len(changed),'changedActualBytes':sum(x!=y for x,y in zip(a,out)),'jsonByteExact':True,'nonTargetBINByteExact':True,'normalIndexMaterialExact':True,'recessAccessorBoundsExact':True,'targetDeltaZMm':DELTA,'sourceActualSlitDepthUnknown':True,'allAdmissionFalse':True}
if __name__=='__main__':
 out=None
 if len(sys.argv)>1:
  assert len(sys.argv)==3 and sys.argv[1]=='--write';out=Path(sys.argv[2]);assert not out.exists();out.mkdir()
 rows=[]
 for l in PINS:
  b,r=patch((G/(ASSET+'-'+l+'.glb')).read_bytes(),l);rows.append(r)
  if out:(out/(ASSET+'-visual-lip-v3-'+l+'.glb')).write_bytes(b)
 print(json.dumps({'status':'PASS_EXACT_LOCAL_BIN_PATCH_ONLY','rows':rows,'written':bool(out),'actualRender':False,'allAuthoritiesFalse':True},indent=2))
