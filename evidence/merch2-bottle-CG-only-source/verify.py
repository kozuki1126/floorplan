"""Actual raw geometry/analytic normal verification; no product/placement."""
import json,struct,pathlib,sys,hashlib,collections,math
from geometry import mesh,check,MAT,BODY,CAP,SCOPE
P=pathlib.Path(sys.argv[1])
def read(p):
 b=p.read_bytes();magic,ver,n=struct.unpack_from('<4sII',b);assert (magic,ver,n)==(b'glTF',2,len(b));i=12;chunks={}
 while i<len(b):
  n,k=struct.unpack_from('<I4s',b,i);i+=8;assert k not in chunks;chunks[k]=b[i:i+n];i+=n
 assert set(chunks)=={b'JSON',b'BIN\0'} and i==len(b);return b,json.loads(chunks[b'JSON']),chunks[b'BIN\0']
def acc(d,b,idx):
 a=d['accessors'][idx];v=d['bufferViews'][a['bufferView']];fmt={5126:'f',5121:'B',5123:'H',5125:'I'}[a['componentType']];k={'SCALAR':1,'VEC3':3}[a['type']];sz=struct.calcsize('<'+fmt*k);o=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',sz)
 assert 'sparse' not in a and o+(a['count']-1)*stride+sz<=len(b)
 return [struct.unpack_from('<'+fmt*k,b,o+i*stride)for i in range(a['count'])]
def key(p):return tuple(round(x,5)for x in p)
def tri(p):
 a,b,c=map(key,p);return min((a,b,c),(b,c,a),(c,a,b))
def cross(a,b):return(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def first(T,o,d):
 hits=[]
 for role,a,b,c in T:
  e1=sub(b,a);e2=sub(c,a);h=cross(d,e2);det=dot(e1,h)
  if abs(det)<1e-9:continue
  inv=1/det;s=sub(o,a);u=dot(s,h)*inv;q=cross(s,e1);v=dot(d,q)*inv;t=dot(e2,q)*inv
  if u>=-1e-8 and v>=-1e-8 and u+v<=1+1e-8 and t>=0:hits.append((t,role))
 return min(hits)if hits else None
def canon(p,n):
 ids=[key(q)for q in p];i=min(range(3),key=lambda i:tuple(ids[i:]+ids[:i]));return tuple(ids[i:]+ids[:i]),tuple(n[i:]+n[:i])
def rays(T):
 tests=[('side_X',(50,0,60),(-1,0,0),BODY,20),('side_Y',(0,-50,60),(0,1,0),BODY,20),('shoulder',(50,0,121),(-1,0,0),BODY,23),('visible_neck',(50,0,142),(-1,0,0),BODY,33.5),('cap_skirt',(50,0,160),(-1,0,0),CAP,30),('cap_top',(0,0,200),(0,0,-1),CAP,16),('cap_step',(0,50,178),(0,-1,0),CAP,35),('bottom',(0,0,-10),(0,0,1),BODY,11.4)]
 hits=[]
 for name,o,direction,role,e in tests:
  q=first(T,o,direction);assert q and q[1]==role and abs(q[0]-e)<.0001,(name,q,role,e);hits.append(dict(name=name,firstRole=role,distanceMM=q[0]))
 clear=[((31,0,-5),(0,0,1)),((0,31,-5),(0,0,1)),((50,0,185),(-1,0,0))];assert all(first(T,o,direction)is None for o,direction in clear)
 return hits,len(clear)
results=[]
for lod in ('near','mid','far'):
 raw,d,b=read(P/(lod+'.glb'));assert len(raw)<=1048576
 assert len(d['nodes'])==len(d['meshes'])==len(d['materials'])==2 and len(d['scenes'])==1
 assert not d.get('animations') and not d.get('images') and not d.get('textures') and not d.get('skins') and not d.get('extensions') and not d.get('extensionsUsed') and all('uri' not in q for q in d['buffers'])
 expectedMeshes=mesh(lod);allpts=[];T=[];roleProof=[]
 for no in d['nodes']:
  assert not any(k in no for k in ['translation','scale','rotation','matrix','children','extensions'])
  assert no['extras']==dict(referenceId='neutral-pet-dia60-h184-capped-art-only-v1',scope=SCOPE)
  pr=d['meshes'][no['mesh']]['primitives'];assert len(pr)==1;pr=pr[0];m=d['materials'][pr['material']];p=m['pbrMetallicRoughness'];role=m['name'];C,R,M=MAT[role]
  assert role in expectedMeshes and all(abs(x-y)<1e-6 for x,y in zip(p['baseColorFactor'],C)) and len(p['baseColorFactor'])==4 and abs(p['roughnessFactor']-R)<1e-6 and abs(p.get('metallicFactor',1)-M)<1e-6 and m.get('alphaMode','OPAQUE')==('BLEND'if role==BODY else 'OPAQUE') and not any(m.get('emissiveFactor',[0,0,0])) and not m.get('emissiveTexture')
  assert set(pr['attributes'])=={'POSITION','NORMAL'} and pr.get('mode',4)==4
  vv=[(x*1000,-z*1000,y*1000)for x,y,z in acc(d,b,pr['attributes']['POSITION'])];nn=[(x,-z,y)for x,y,z in acc(d,b,pr['attributes']['NORMAL'])];ii=[q[0]for q in acc(d,b,pr['indices'])]
  ev,ef,en=expectedMeshes[role];expected=dict(canon([ev[i]for i in f],list(ns))for f,ns in zip(ef,en));assert len(expected)==len(ef)
  actual=set();err=0;md=1
  for i in range(0,len(ii),3):
   ids=ii[i:i+3];ps=[vv[j]for j in ids];ns=[nn[j]for j in ids];nearest=[min(ev,key=lambda q:math.dist(p,q))for p in ps]
   err=max(err,max(math.dist(a,b)for a,b in zip(ps,nearest)))
   k,n=canon(nearest,ns);assert k in expected and k not in actual;actual.add(k)
   assert all(abs(math.hypot(*q)-1)<1e-5 for q in n);md=min(md,min(dot(a,b)for a,b in zip(n,expected[k])));T.append((role,*ps))
  assert actual==set(expected)and len(ii)==3*len(ef)and err<.0001 and md>.99995,(lod,role,err,md)
  roleProof.append(dict(role=role,triangles=len(ef),maxVertexErrorMM=err,minAnalyticNormalDot=md));allpts+=vv
 assert {r['role']for r in roleProof}=={BODY,CAP}
 lo=[min(p[j]for p in allpts)for j in range(3)];hi=[max(p[j]for p in allpts)for j in range(3)];assert all(abs(a-b)<.0001 for a,b in zip(lo+hi,[-30,-30,0,30,30,184]))
 hits,clear=rays(T)
 results.append(dict(check(lod),bytes=len(raw),sha256=hashlib.sha256(raw).hexdigest(),actualBoundsMM=[lo,hi],actualRoles=roleProof,roleRays=hits,outsideRaysClear=clear))
print(json.dumps(dict(terminal='PASS_RAW_NEUTRAL_CAPPED_PET_CG_ONLY_NOT_PRODUCT_OR_PLACED',results=results,scope=SCOPE),indent=2))
