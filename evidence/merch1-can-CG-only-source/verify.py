"""Actual raw geometry/analytic normal verification; no product/placement."""
import json,struct,pathlib,sys,hashlib,collections,math
from geometry import mesh,check,ROLE,COLOR,ROUGHNESS,METALLIC,SCOPE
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
results=[]
for lod in ('near','mid','far'):
 raw,d,b=read(P/(lod+'.glb'));assert len(raw)<=1048576
 assert len(d['nodes'])==len(d['meshes'])==len(d['materials'])==1 and len(d['scenes'])==1
 assert not d.get('animations') and not d.get('images') and not d.get('textures') and not d.get('skins') and not d.get('extensions') and not d.get('extensionsUsed') and all('uri' not in q for q in d['buffers'])
 no=d['nodes'][0];assert not any(k in no for k in ['translation','scale','rotation','matrix','children','extensions'])
 assert no['extras']==dict(referenceId='neutral-can-dia66-h122-art-only-v1',scope=SCOPE)
 pr=d['meshes'][0]['primitives'];assert len(pr)==1;pr=pr[0];m=d['materials'][pr['material']];p=m['pbrMetallicRoughness']
 assert m['name']==ROLE and all(abs(x-y)<1e-6 for x,y in zip(p['baseColorFactor'],COLOR)) and len(p['baseColorFactor'])==4 and abs(p['roughnessFactor']-ROUGHNESS)<1e-6 and abs(p['metallicFactor']-METALLIC)<1e-6 and m.get('alphaMode','OPAQUE')=='OPAQUE' and not any(m.get('emissiveFactor',[0,0,0])) and not m.get('emissiveTexture')
 assert set(pr['attributes'])=={'POSITION','NORMAL'} and pr.get('mode',4)==4
 vv=[(x*1000,-z*1000,y*1000)for x,y,z in acc(d,b,pr['attributes']['POSITION'])];nn=[(x,-z,y)for x,y,z in acc(d,b,pr['attributes']['NORMAL'])];ii=[q[0]for q in acc(d,b,pr['indices'])]
 ev,ef,en=mesh(lod);expected=dict(canon([ev[i]for i in f],list(ns))for f,ns in zip(ef,en));assert len(expected)==len(ef)
 actual=set();T=[];err=0;md=1
 for i in range(0,len(ii),3):
  ids=ii[i:i+3];ps=[vv[j]for j in ids];ns=[nn[j]for j in ids];nearest=[min(ev,key=lambda q:math.dist(p,q))for p in ps]
  err=max(err,max(math.dist(a,b)for a,b in zip(ps,nearest)))
  k,n=canon(nearest,ns);assert k in expected and k not in actual;actual.add(k)
  assert all(abs(math.hypot(*q)-1)<1e-5 for q in n);md=min(md,min(dot(a,b)for a,b in zip(n,expected[k])));T.append((ROLE,*ps))
 assert actual==set(expected)and len(ii)==3*len(ef)and err<.0001 and md>.99995,(lod,err,md)
 lo=[min(p[j]for p in vv)for j in range(3)];hi=[max(p[j]for p in vv)for j in range(3)];assert all(abs(a-b)<.0001 for a,b in zip(lo+hi,[-33,-33,0,33,33,122]))
 tests=[('side_X',(50,0,60),(-1,0,0),17),('side_Y',(0,-50,60),(0,1,0),17),('inert_top',(0,0,130),(0,0,-1),9.2),('closed_bottom',(0,0,-10),(0,0,1),11.2),('top_rim',(30.7,0,130),(0,0,-1),8)]
 hits=[]
 for name,o,direction,e in tests:
  h=first(T,o,direction);assert h and h[1]==ROLE and abs(h[0]-e)<.0001,(lod,name,h,e);hits.append(dict(name=name,distanceMM=h[0]))
 clear=[((34,0,-5),(0,0,1)),((0,34,-5),(0,0,1)),((50,0,123),(-1,0,0))];assert all(first(T,o,direction)is None for o,direction in clear)
 results.append(dict(check(lod),bytes=len(raw),sha256=hashlib.sha256(raw).hexdigest(),actualBoundsMM=[lo,hi],maxVertexErrorMM=err,minAnalyticNormalDot=md,roleRays=hits,outsideRaysClear=len(clear)))
print(json.dumps(dict(terminal='PASS_RAW_NEUTRAL_CAN_CG_ONLY_NOT_PRODUCT_OR_PLACED',results=results,scope=SCOPE),indent=2))
