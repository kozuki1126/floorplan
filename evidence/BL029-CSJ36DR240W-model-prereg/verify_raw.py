#!/usr/bin/env python3
"""Independent actual GLB byte and raw triangle audit. No Blender or generator import."""
import collections,hashlib,json,math,struct,sys
from pathlib import Path
P=Path(sys.argv[1]);ID='citizen-csj36dr240w-closed-off-reference'
MATS={'white_coated_shell_proxy','white_closed_drawer_face_proxy','silver_center_lock_proxy','dark_rubber_and_lock_proxy'}
EXPECT={'near':1092,'mid':756,'far':204}
def H(b):return hashlib.sha256(b).hexdigest()
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def cross(a,b):return(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def norm(a):return math.sqrt(dot(a,a))
def near(a,b,tol=.025):return abs(a-b)<=tol
def bounds(tt):
 return [min(v[k]for t in tt for v in t)for k in range(3)]+[max(v[k]for t in tt for v in t)for k in range(3)]
def size(b):return [b[k+3]-b[k]for k in range(3)]
def close(a,b,tol=.025):return len(a)==len(b) and all(near(x,y,tol)for x,y in zip(a,b))
def parse(lod):
 f=P/f'{ID}-{lod}.glb';raw=f.read_bytes()
 assert raw[:4]==b'glTF'and struct.unpack_from('<II',raw,4)==(2,len(raw))and len(raw)<=1048576
 n,t=struct.unpack_from('<II',raw,12);assert t==0x4e4f534a;j=json.loads(raw[20:20+n]);n2,t=struct.unpack_from('<II',raw,20+n);assert t==0x004e4942 and 28+n+n2==len(raw);buf=raw[28+n:]
 assert not j.get('images') and not j.get('textures')and not j.get('animations')and all('uri'not in b for b in j['buffers'])
 assert len(j['nodes'])==5 and len(j['meshes'])==4
 for nd in j['nodes']:assert not any(k in nd for k in ('matrix','translation','scale','rotation')),nd
 roots=j['scenes'][j.get('scene',0)]['nodes'];assert len(roots)==1
 e=j['nodes'][roots[0]]['extras'];assert e['assetId']==ID and e['sku']=='CSJ36DR240W' and e['lod']==lod and e['nominalMm']==[278,395,108] and e['modeledReferenceMm']==[278,397.5,108] and e['lockProjectionBeyondBodyEstimatedMm']==2.5 and e['closedUnloadedOFF'] and e['notHostOrMounted'] and e['footXAndDiameterEstimated'] and e['rearHolesShallowVisualProxy'] and e['rearProxyOmittedFar']==(lod=='far')
 def acc(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];assert not a.get('sparse')and v['buffer']==0
  fmt={5121:'B',5123:'H',5125:'I',5126:'f'}[a['componentType']];k={'SCALAR':1,'VEC3':3}[a['type']];n=struct.calcsize('<'+fmt*k)
  off=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',n);assert off+(a['count']-1)*stride+n<=v.get('byteOffset',0)+v['byteLength']<=len(buf)
  return [struct.unpack_from('<'+fmt*k,buf,off+stride*i)for i in range(a['count'])]
 per={};mn=1
 for mesh in j['meshes']:
  assert len(mesh['primitives'])==1
  q=mesh['primitives'][0];assert q.get('mode',4)==4
  mat=j['materials'][q['material']];name=mat['name'];assert name in MATS and name not in per
  assert mat.get('alphaMode','OPAQUE')=='OPAQUE'and mat['pbrMetallicRoughness']['baseColorFactor'][-1]==1
  pp=[(1000*x,-1000*z,1000*y)for x,y,z in acc(q['attributes']['POSITION'])];nn=[(x,-z,y)for x,y,z in acc(q['attributes']['NORMAL'])];assert len(pp)==len(nn)and all(math.isfinite(x)for v in pp+nn for x in v)
  ids=[x[0]for x in acc(q['indices'])];assert len(ids)%3==0 and all(0<=i<len(pp)for i in ids);tris=[]
  for i in range(0,len(ids),3):
   a,b,c=ids[i:i+3];f=(pp[a],pp[b],pp[c]);v=cross(sub(f[1],f[0]),sub(f[2],f[0]));L=norm(v);assert L>1e-5,('degenerate',lod,name,f)
   for k in (a,b,c):x=dot(v,nn[k])/(L*norm(nn[k]));mn=min(mn,x);assert x>.999,(lod,name,x)
   tris.append(f)
  per[name]=tris
 assert set(per)==MATS and sum(map(len,per.values()))==EXPECT[lod]
 return raw,per,mn
def components(tt):
 # Independent position weld at one micron; actual direction, component positive volume.
 keys=[tuple(tuple(round(v*1000)for v in p)for p in t)for t in tt];E=collections.defaultdict(list);adj=collections.defaultdict(set)
 for j,k in enumerate(keys):
  assert len(set(k))==3
  for a,b in zip(k,k[1:]+k[:1]):E[tuple(sorted((a,b)))].append((j,a,b))
 for edge,L in E.items():
  assert len(L)==2 and L[0][1:]==L[1][1:][::-1],('nonmanifold or winding',edge,L)
  a,b=L[0][0],L[1][0];adj[a].add(b);adj[b].add(a)
 left=set(range(len(tt)));out=[]
 while left:
  q=[left.pop()];seen=[q[0]]
  while q:
   a=q.pop()
   for b in adj[a]&left:left.remove(b);q.append(b);seen.append(b)
  ts=[tt[i]for i in seen];bb=bounds(ts);origin=tuple(bb[k]for k in range(3));vol=sum(dot(sub(t[0],origin),cross(sub(t[1],origin),sub(t[2],origin)))/6 for t in ts)
  assert vol>1e-6,('nonpositive solid',bb,vol)
  out.append({'triangles':ts,'bounds':bb,'triangleCount':len(ts),'signedVolumeMm3':vol})
 return out
def first(tt,o,d):
 hits=[]
 for a,b,c in tt:
  e1=sub(b,a);e2=sub(c,a);h=cross(d,e2);det=dot(e1,h)
  if abs(det)<1e-8:continue
  v=sub(o,a);u=dot(v,h)/det
  if u<-1e-7 or u>1+1e-7:continue
  q=cross(v,e1);w=dot(d,q)/det
  if w<-1e-7 or u+w>1+1e-7:continue
  t=dot(e2,q)/det
  if t>=0:hits.append(t)
 return min(hits)if hits else None

def at(tt,x,z,front=True):
 o=(x,-250 if front else 250,z);d=(0,1 if front else -1,0);hits=[]
 for k,tris in tt.items():
  t=first(tris,o,d)
  if t is not None:hits.append((t,k))
 assert hits,(x,z,front)
 t,k=min(hits);return k,o[1]+d[1]*t
out=[]
for lod in ('near','mid','far'):
 raw,per,nm=parse(lod);tt=[t for v in per.values()for t in v];b=bounds(tt);body='white_coated_shell_proxy';face='white_closed_drawer_face_proxy';metal='silver_center_lock_proxy';dark='dark_rubber_and_lock_proxy'
 assert close(b,[-139,-200,0,139,197.5,108]),(lod,b)
 assert close(bounds(per[body]),[-139,-197.5,10,139,197.5,108])
 assert close(bounds(per[face]),[-130.5,-196.5,19,130.5,-190.5,99])
 seen=set()
 for t in tt:
  k=tuple(sorted(tuple(round(v*1000)for v in p)for p in t));assert k not in seen,('duplicate triangle',lod,k);seen.add(k)
 cc={k:components(v)for k,v in per.items()};expect={body:1,face:1,metal:1,dark:5};assert {k:len(v)for k,v in cc.items()}==expect
 feet=[c for c in cc[dark]if near(c['bounds'][2],0)and near(c['bounds'][5],10)];assert len(feet)==4
 centers=sorted(((c['bounds'][0]+c['bounds'][3])/2,(c['bounds'][1]+c['bounds'][4])/2)for c in feet)
 assert all(close(x,y)for x,y in zip(centers,[(-124,-167.5),(-124,184.5),(124,-167.5),(124,184.5)]))
 assert near(centers[1][1]-centers[0][1],352)and near(centers[0][1]+197.5,30)
 checks=[]
 def ray(x,z,owner,y,front=True):
  k,h=at(per,x,z,front);assert k==owner and near(h,y),(lod,x,z,front,k,h,owner,y);checks.append({'xMm':x,'zMm':z,'front':front,'role':k,'firstYmm':h})
 for x,z in [(-137,50),(137,50),(50,13),(50,105)]:ray(x,z,body,-197.5)
 for x,z in [(-131,60),(131,60),(40,18),(40,100)]:ray(x,z,body,-187.5)
 for x,z in [(-80,55),(80,55),(80,90)]:ray(x,z,face,-196.5)
 ray(0,44,dark,-198.5);ray(5,44,metal,-200)
 for x in(-120,-100):ray(x,26.5,body,197.5 if lod=='far'else 196,False)
 ray(-80,27,body,197.5,False)
 out.append({'lod':lod,'sha256':H(raw),'bytes':len(raw),'triangles':len(tt),'draws':len(per),'referenceBoundsMm':b,'nominalShellBoundsMm':bounds(per[body]),'normalMinCosine':nm,'componentCounts':expect,'componentProof':{k:[{a:v for a,v in c.items()if a!='triangles'}for c in vv]for k,vv in cc.items()},'footCentersMm':centers,'footXRadiusEstimated':True,'keyProjectionEstimatedMm':2.5,'rearDetailShallowProxyFarOmitted':lod=='far','rays':checks,'coincidentContactScope':'feet contact shell at FL10; lock contacts drawer at Y-196.5; physically separate component interface, exact triangles no duplicates; no global coplanar clearance claim','pass':True})
print(json.dumps({'terminal':'CSJ36DR240W_RAW_CLOSED_OFF_REFERENCE_PASS_ONLY','assetId':ID,'nominalMm':[278,395,108],'modeledReferenceMm':[278,397.5,108],'scope':'actual raw model exact source nominal datum, estimated reference lock projection, face/feet and rear proxy. No physical support, load, opening, security, installation, electrical, use, source authority or registry admission','lods':out},indent=2))
