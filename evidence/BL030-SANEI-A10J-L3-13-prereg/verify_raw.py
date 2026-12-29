#!/usr/bin/env python3
"""Independent raw GLB parser/geometry-only source datum verifier. No generator or Blender import."""
import collections,hashlib,json,math,struct,sys
from pathlib import Path
P=Path(sys.argv[1]);ID='sanei-a10j-l3-13-x300-unmounted-static-reference'
EXPECTED={
'near':{'wall_seat':192,'connection_stub':192,'cast_body':768,'bonnet':48,'handle':512,'index_cap':192,'spout_union':48,'spout_pipe':1792,'outlet_rim':320},
'mid':{'wall_seat':96,'connection_stub':96,'cast_body':384,'bonnet':48,'handle':256,'index_cap':96,'spout_union':48,'spout_pipe':512,'outlet_rim':160},
'far':{'wall_seat':48,'connection_stub':48,'cast_body':192,'bonnet':48,'handle':160,'index_cap':48,'spout_union':48,'spout_pipe':160,'outlet_rim':80}}
def H(b):return hashlib.sha256(b).hexdigest()
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def cross(a,b):return(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def norm(a):return math.sqrt(dot(a,a))
def bounds(tt):return [min(v[k]for t in tt for v in t)for k in range(3)]+[max(v[k]for t in tt for v in t)for k in range(3)]
def eq(a,b,tol=.025):return len(a)==len(b)and all(abs(x-y)<=tol for x,y in zip(a,b))
def center(b,k):return (b[k]+b[k+3])/2
def components(tt):
 keys=[tuple(tuple(round(v*1000)for v in p)for p in t)for t in tt];E=collections.defaultdict(list);adj=collections.defaultdict(set)
 assert len(set(tuple(sorted(k))for k in keys))==len(keys)
 for j,k in enumerate(keys):
  assert len(set(k))==3
  for a,b in zip(k,k[1:]+k[:1]):E[tuple(sorted((a,b)))].append((j,a,b))
 for edge,L in E.items():
  assert len(L)==2 and L[0][1:]==L[1][1:][::-1],('nonmanifold/winding',edge,L)
  a,b=L[0][0],L[1][0];adj[a].add(b);adj[b].add(a)
 left=set(range(len(tt)));out=[]
 while left:
  q=[left.pop()];seen=[q[0]]
  while q:
   a=q.pop()
   for b in adj[a]&left:left.remove(b);q.append(b);seen.append(b)
  ts=[tt[i]for i in seen];bb=bounds(ts);o=tuple(bb[k]for k in range(3))
  vol=sum(dot(sub(t[0],o),cross(sub(t[1],o),sub(t[2],o)))/6 for t in ts)
  assert vol>1e-6;out.append({'triangleCount':len(ts),'boundsMm':bb,'signedVolumeMm3':vol})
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
def parse(lod):
 f=P/f'{ID}-{lod}.glb';raw=f.read_bytes();assert raw[:4]==b'glTF'and struct.unpack_from('<II',raw,4)==(2,len(raw))and len(raw)<=1048576
 n,t=struct.unpack_from('<II',raw,12);assert t==0x4e4f534a;j=json.loads(raw[20:20+n]);n2,t=struct.unpack_from('<II',raw,20+n);assert t==0x004e4942 and 28+n+n2==len(raw);buf=raw[28+n:]
 assert not j.get('images')and not j.get('textures')and not j.get('animations')and all('uri'not in b for b in j['buffers'])
 assert len(j['nodes'])==10 and len(j['meshes'])==9
 for nd in j['nodes']:assert not any(k in nd for k in ('matrix','translation','scale','rotation')),nd
 roots=j['scenes'][j.get('scene',0)]['nodes'];assert len(roots)==1
 e=j['nodes'][roots[0]]['extras'];ex={'assetId':ID,'sku':'A10J-L3-13','drawingReference':'A10J-L3-13X300','lod':lod,'wallDatumYmm':0,'connectionAxisZmm':95,'threadProjectionMm':14,'seatDiameterMm':46,'valveAxisYmm':45,'swivelAxisYmm':80,'outletAxisYmm':380,'outletLipZmm':0,'drawnTopZmm':153,'pipeCenterDistanceMm':300,'modeledEnvelopeMm':[56,403,153],'estimatedWidthAndOutletLip':True,'handleLiftSourceMm':5,'unmountedStaticNonFunctional':True};assert all(e[k]==v for k,v in ex.items())
 def acc(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];assert not a.get('sparse')and v['buffer']==0
  fmt={5121:'B',5123:'H',5125:'I',5126:'f'}[a['componentType']];k={'SCALAR':1,'VEC3':3}[a['type']];n=struct.calcsize('<'+fmt*k)
  off=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',n);assert off+(a['count']-1)*stride+n<=v.get('byteOffset',0)+v['byteLength']<=len(buf)
  return [struct.unpack_from('<'+fmt*k,buf,off+stride*i)for i in range(a['count'])]
 per={};mn=1
 for mesh in j['meshes']:
  assert len(mesh['primitives'])==1;q=mesh['primitives'][0];assert q.get('mode',4)==4
  mat=j['materials'][q['material']];name=mat['name'];assert name in EXPECTED[lod]and name not in per
  assert mat.get('alphaMode','OPAQUE')=='OPAQUE'and mat['pbrMetallicRoughness']['baseColorFactor'][-1]==1
  pp=[(1000*x,-1000*z,1000*y)for x,y,z in acc(q['attributes']['POSITION'])];nn=[(x,-z,y)for x,y,z in acc(q['attributes']['NORMAL'])];assert len(pp)==len(nn)and all(math.isfinite(x)for v in pp+nn for x in v)
  ids=[x[0]for x in acc(q['indices'])];assert len(ids)%3==0 and all(0<=i<len(pp)for i in ids);tris=[]
  for i in range(0,len(ids),3):
   a,b,c=ids[i:i+3];ff=(pp[a],pp[b],pp[c]);v=cross(sub(ff[1],ff[0]),sub(ff[2],ff[0]));L=norm(v);assert L>1e-5
   for k in (a,b,c):x=dot(v,nn[k])/(L*norm(nn[k]));mn=min(mn,x);assert x>.999,(lod,name,x)
   tris.append(ff)
  per[name]=tris
 assert {k:len(v)for k,v in per.items()}==EXPECTED[lod]
 return raw,per,mn
def verify(lod):
 raw,per,mn=parse(lod)
 bb={k:bounds(v)for k,v in per.items()};cc={k:components(v)for k,v in per.items()}
 assert {k:len(v)for k,v in cc.items()}=={k:(2 if k in ('cast_body','handle')else 1)for k in per}
 alltt=[t for v in per.values()for t in v];ext=bounds(alltt);assert eq(ext,[-28,-14,0,28,389,153])
 # Source wall seat and connection datums; estimated stem diameter not adjudicated.
 assert eq(bb['wall_seat'],[-23,0,72,23,2,118]);assert eq([bb['connection_stub'][1],bb['connection_stub'][4],center(bb['connection_stub'],2)],[-14,0,95])
 assert eq([center(bb['index_cap'],0),center(bb['index_cap'],1),bb['index_cap'][5]],[0,45,153])
 assert eq([center(bb['spout_union'],0),center(bb['spout_union'],1)],[0,80])
 assert eq(bb['outlet_rim'],[-9,371,0,9,389,4])
 assert eq([center(bb['outlet_rim'],1)-center(bb['spout_union'],1),bb['outlet_rim'][2],bb['index_cap'][5]],[300,0,153])
 rays=[]
 def ray(role,o,d,expected,tol=.025):
  t=first(per[role],o,d);rays.append({'role':role,'originMm':o,'direction':d,'firstMm':t,'expectedMm':expected})
  if expected is None:assert t is None,(role,o,t)
  else:assert t is not None and abs(t-expected)<=tol,(role,o,t,expected)
 # True circular seat OD46, positive and negative outer ray, nominal wall datum.
 ray('wall_seat',(22, -5,95),(0,1,0),5)
 ray('wall_seat',(24,-5,95),(0,1,0),None)
 ray('connection_stub',(0,-20,95),(0,1,0),6)
 # straight pipe center and OD16 are modeled reference geometry, not hydraulic bore.
 for y in (130,200,330):
  ray('spout_pipe',(0,y,0),(0,0,1),25)
  ray('spout_pipe',(0,y,60),(0,0,-1),19)
  ray('spout_pipe',(-20,y,33),(1,0,0),12)
  ray('spout_pipe',(20,y,33),(-1,0,0),12)
  ray('spout_pipe',(8.5,y,0),(0,0,1),None)
 # Lip center is deliberately a shallow visual recess, not through water conduit.
 ray('outlet_rim',(0,380,-5),(0,0,1),None)
 ray('outlet_rim',(7,380,-5),(0,0,1),5)
 ray('outlet_rim',(10,380,-5),(0,0,1),None)
 ray('spout_pipe',(0,380,-5),(0,0,1),7)
 ray('index_cap',(0,45,160),(0,0,-1),7)
 return {'lod':lod,'sha256':H(raw),'bytes':len(raw),'triangles':sum(map(len,per.values())),'draws':len(per),'boundsMm':ext,'normalMinCosine':mn,'roles':bb,'components':cc,'rays':rays,'scope':'Component manifold and direction checked independently; adjoining cast/sleeve/pipe shapes may intersect by design, no assembly/flow claim.'}
m=json.loads((P/'manifest.json').read_text());assert m['terminal']=='SANEI_A10J_L3_GENERATION_ONLY'
rows=[verify(l)for l in ('near','mid','far')]
for a,b in zip(rows,m['rows']):
 assert a['lod']==b['lod']and a['sha256']==b['glb']['sha256']and a['bytes']==b['glb']['bytes']and a['triangles']==b['triangles']and a['draws']==b['draws']
print(json.dumps({'terminal':'SANEI_A10J_L3_RAW_STATIC_DATUM_REFERENCE_PASS_ONLY','assetId':ID,'scope':'Source axis/drawing posture plus explicitly estimated envelope 56x403x153; no real mounted dimensions, fit, water operation, swing, pressure, load, sanitation, photo-likeness or registry claim.','lods':rows},indent=2))
