"""Strict independent static geometry and eventual actual GLB verifier.
No Blender dependency, no model output. Synthetic test is not actual Blender proof.
"""
import math,json,struct,hashlib,sys,collections,itertools
from pathlib import Path
from geometry import ASSET,SKU,FAMILY,TARGET,MATS,LODS,SOURCES,BASE_GUARD,geometry
PIN_COUNTS={'near':{'shell':264,'stand':100,'window':12,'detail':48,'trigger':12},'mid':{'shell':200,'stand':68,'window':12,'detail':48,'trigger':12},'far':{'shell':168,'stand':52,'window':12,'detail':48,'trigger':12}}
TRUE_BOUNDS=[[-38,38],[-35,35],[0,139.5]]
BODY_BOUNDS=[[-38,38],[-18.6,22.6],[19.5,139.5]]
STAND_XY_BOUNDS=[[-36,36],[-35,35]]
BLENDER_ROOT_NAME=ASSET
assert len(ASSET.encode())<=63
CAP={'near':12000,'mid':3000,'far':500}
def sha(b):return hashlib.sha256(b).hexdigest()
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def bnds(v):return [[min(p[k]for p in v),max(p[k]for p in v)]for k in range(3)]
def near(a,b,t=.001):return abs(a-b)<=t
def no_external(o):
 if isinstance(o,dict):return all(k not in {'uri','images','textures','extensions','extensionsUsed','extensionsRequired','sparse','animations','skins','cameras'}and no_external(v)for k,v in o.items())
 if isinstance(o,list):return all(no_external(v)for v in o)
 return True
def oriented(f):
 return min(tuple(f[i:]+f[:i])for i in range(3))
def triangle_nonzero(t):
 a,b,c=t;return math.sqrt(dot(cross(sub(b,a),sub(c,a)),cross(sub(b,a),sub(c,a))))>1e-6
def raw_partition_check(roles):
 def ray(axis,uv,limit=None):
  a,b=[k for k in range(3)if k!=axis];hits=[]
  for role,tris in roles.items():
   for p,q,r in tris:
    x,y=uv;ax,ay=p[a],p[b];bx,by=q[a],q[b];cx,cy=r[a],r[b]
    det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
    if abs(det)<1e-10:continue
    u=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/det
    v=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/det;w=1-u-v
    if min(u,v,w)>=-1e-8:
     z=u*p[axis]+v*q[axis]+w*r[axis]
     if limit is None or limit[0]<=z<=limit[1]:hits.append((z,role))
  return hits
 tests=[]
 def expect(name,axis,uv,choose,z,role,limit=None):
  hits=ray(axis,uv,limit);assert hits,(name,uv)
  h=choose(hits,key=lambda q:q[0]);assert near(h[0],z)and h[1]==role,(name,h,z,role)
  tests.append({'name':name,'rayAxis':axis,'uvMm':uv,'limitMm':limit,'hitMm':h[0],'role':h[1]})
 def clear(name,axis,uv,limit=None):
  assert not ray(axis,uv,limit),(name,uv)
  tests.append({'name':name,'rayAxis':axis,'uvMm':uv,'limitMm':limit,'empty':True})
 # Separate source body and stand nominal datums, no functional pose or fit.
 body=bnds([v for role,tri in roles.items()if role!='stand'for f in tri for v in f]);base=bnds([v for f in roles['stand']for v in f])
 assert all(near(a,b)for ar,br in zip(body,BODY_BOUNDS)for a,b in zip(ar,br))
 assert all(near(a,b)for ar,br in zip(base[:2],STAND_XY_BOUNDS)for a,b in zip(ar,br))
 expect('nominal_base_floor_FL0',2,(0,0),min,0,'stand')
 expect('base_width_min',0,(0,4),min,-36,'stand')
 expect('base_width_max',0,(0,4),max,36,'stand')
 expect('base_depth_front',1,(0,4),min,-35,'stand')
 expect('base_depth_rear',1,(0,4),max,35,'stand')
 expect('body_back_max_depth',1,(0,75),max,22.6,'shell')
 expect('body_front_border',1,(35,110),min,-18.6,'shell')
 expect('dark_recessed_reading_window',1,(0,110),min,-17.8,'window')
 expect('neighbor_body_front_border',1,(-35,110),min,-18.6,'shell')
 expect('blank_face_panel_no_logo',1,(10,72),min,-18.6,'shell')
 expect('lower_fascia',1,(10,32),min,-18.1,'shell')
 for i in range(4):expect('four_symbolic_speaker_slots',1,(-3,42.45+2.5*i),min,-18.6,'detail')
 expect('top_OFF_trigger',2,(0,-2),max,139.5,'trigger')
 for x in(-24,24):expect('paired_proxy_stand_support',0,(10,14),min if x<0 else max,-28 if x<0 else 28,'stand')
 return tests
def static_one(lod):
 g=geometry(lod);allv=[];roles={};boxes=[];tot=collections.Counter()
 for name,m in g.items():
  assert len(m.tris)==PIN_COUNTS[lod][name];allv+=m.vertices
  assert all(all(math.isfinite(q)for q in p)for p in m.vertices)
  face_set=set();last=0;roletris=[]
  for p in m.parts:
   start=p['vertexStart'];n=p['vertexCount'];ts=[f for f in m.tris if min(f)>=start and max(f)<start+n]
   assert start==last and n>0 and len(ts)==p['triangles'];last=start+n
   assert bnds(m.vertices[start:start+n])==p['boundsMm'];boxes.append((name,p['name'],p['boundsMm']))
   edges=collections.Counter();vol=0
   for f in ts:
    t=[m.vertices[i]for i in f];assert len(set(f))==3 and triangle_nonzero(t)
    k=tuple(sorted(tuple(round(x,7)for x in q)for q in t));assert k not in face_set;face_set.add(k)
    for a,b in zip(f,f[1:]+f[:1]):edges[tuple(sorted((a,b)))]+=1
    vol+=dot(t[0],cross(t[1],t[2]))/6;roletris.append(t)
   assert all(n==2 for n in edges.values()) and vol>0,(lod,name,p['name'],vol)
   tot['closed_parts']+=1
  assert last==len(m.vertices) and len(roletris)==len(m.tris);roles[name]=roletris
 assert bnds(allv)==TRUE_BOUNDS
 for (ra,a,ba),(rb,b,bb) in itertools.combinations(boxes,2):
  assert any(x[1]<y[0]-1e-7 or y[1]<x[0]-1e-7 for x,y in zip(ba,bb)),(lod,ra,a,rb,b,ba,bb)
 assert sum(PIN_COUNTS[lod].values())<=CAP[lod]and len(g)==5
 return {'status':'PASS_SOURCE_GEOMETRY_ONLY','lod':lod,'triangles':sum(PIN_COUNTS[lod].values()),'draws':5,'closedParts':tot['closed_parts'],'boundsMm':bnds(allv),'partAabbOverlapCount':0,'rays':raw_partition_check(roles),'allAuthoritiesFalse':True}
def read_glb(b):
 assert len(b)<=1048576
 magic,v,size=struct.unpack_from('<4sII',b);assert magic==b'glTF'and v==2 and size==len(b)
 n,t=struct.unpack_from('<I4s',b,12);assert t==b'JSON'and n%4==0
 j=json.loads(b[20:20+n]);q,t=struct.unpack_from('<I4s',b,20+n);assert t==b'BIN\0'and q%4==0 and 28+n+q==len(b)
 assert j['asset']['version']=='2.0' and no_external(j)and j['buffers']==[{'byteLength':q}]
 return j,memoryview(b)[28+n:]
def parse_actual(b,lod):
 j,bin=read_glb(b);g=geometry(lod);roles={};nodes=j['nodes'];root=nodes[-1]
 assert j['scene']==0 and len(j['scenes'])==1 and j['scenes'][0]['nodes']==[len(nodes)-1]
 assert len(nodes)==6 and len(j['meshes'])==5 and len(j['materials'])==5
 assert root['name']==BLENDER_ROOT_NAME and root['extras']['assetId']==ASSET and root['extras']['model']==SKU and root['extras']['lod']==lod and root['extras']['pose']=='upright-off-detached-cable-static' and root['extras']['sourceTiltForwardDeg']==60 and root['extras']['sourceTiltBackwardDeg']==15 and root['extras']['sourceCableLengthMm']==2100 and root['extras']['functionalOptics'] is False and root['extras']['physicalSupport']==False and root['extras']['nativeAdmission'] is False
 assert root['children']==list(range(5))and 'mesh'not in root
 assert all(not any(k in n for k in ('matrix','translation','rotation','scale'))for n in nodes)
 assert set(n['name']for n in nodes[:-1])==set(g)
 for v in j['bufferViews']:
  assert v['buffer']==0 and v.get('byteOffset',0)>=0 and v['byteLength']>0 and v.get('byteOffset',0)+v['byteLength']<=len(bin) and 'byteStride'not in v
 def get(i,typ,allowed):
  a=j['accessors'][i];bv=j['bufferViews'][a['bufferView']];c=a['componentType'];assert a['type']==typ and c in allowed and a['count']>0 and not a.get('normalized',False)
  fmt={5126:'f',5123:'H',5125:'I'}[c];arity=3 if typ=='VEC3'else 1;size=struct.calcsize('<'+fmt)*arity
  off=a.get('byteOffset',0);start=bv.get('byteOffset',0)+off
  assert off>=0 and off+a['count']*size<=bv['byteLength']
  return [struct.unpack_from('<'+fmt*arity,bin,start+size*k)for k in range(a['count'])],a
 for node in nodes[:-1]:
  name=node['name'];assert node['extras']['referenceRole']==name and 'children'not in node
  m=j['meshes'][node['mesh']];assert m['name']==name and len(m['primitives'])==1
  p=m['primitives'][0];mat=j['materials'][p['material']];assert mat['name']==name and (p.get('mode',4)==4) and set(p['attributes'])=={'POSITION','NORMAL'}
  expected=MATS[name];c=mat['pbrMetallicRoughness'];assert all(abs(a-b)<1e-6 for a,b in zip(c['baseColorFactor'],(*expected[0],1))) and abs(c.get('metallicFactor',1)-expected[2])<1e-6 and abs(c.get('roughnessFactor',1)-expected[1])<1e-6
  assert not any(k in mat for k in ['emissiveFactor','emissiveTexture'])or mat.get('emissiveFactor')==[0,0,0]
  pos,pa=get(p['attributes']['POSITION'],'VEC3',{5126});normal,_=get(p['attributes']['NORMAL'],'VEC3',{5126});ix,_=get(p['indices'],'SCALAR',{5123,5125})
  assert len(normal)==len(pos)and all(all(math.isfinite(x)for x in n)and abs(dot(n,n)-1)<.001 for n in normal)
  assert bnds(pos)==[[pa['min'][i],pa['max'][i]]for i in range(3)]
  xyz=[(x*1000,-z*1000,y*1000)for x,y,z in pos];assert all(all(math.isfinite(x)for x in p)for p in xyz)
  ii=[x[0]for x in ix];assert len(ii)==PIN_COUNTS[lod][name]*3 and max(ii)<len(xyz)
  # Flat source faces: check decoded normals agree with actual triangle winding.
  for k in range(0,len(ii),3):
   pa0,pb0,pc0=(pos[i]for i in ii[k:k+3]);n=cross(sub(pb0,pa0),sub(pc0,pa0));magnitude=math.sqrt(dot(n,n));assert magnitude>0
   n=tuple(x/magnitude for x in n)
   assert all(dot(n,normal[i])>=.99 for i in ii[k:k+3]),(name,'decoded normal orientation')
  # Independently map decoded vertex positions to unique exact source points, <=0.001mm.
  src=g[name];unique=list(dict.fromkeys(src.vertices));mapped=[]
  for q in xyz:
   hit=[i for i,p in enumerate(unique)if max(abs(a-b)for a,b in zip(q,p))<=.001];assert len(hit)==1,(name,q,hit);mapped.append(hit[0])
  mp={p:i for i,p in enumerate(unique)}
  source_faces=collections.Counter(oriented([mp[src.vertices[i]]for i in f])for f in src.tris)
  actual_faces=collections.Counter(oriented([mapped[i]for i in ii[k:k+3]])for k in range(0,len(ii),3))
  assert actual_faces==source_faces,(name,'source triangle/winding difference')
  triangles=[tuple(xyz[i]for i in ii[k:k+3])for k in range(0,len(ii),3)]
  assert all(triangle_nonzero(t)for t in triangles);roles[name]=triangles
 allv=[p for ts in roles.values()for t in ts for p in t];a=bnds(allv)
 assert all(near(i,j)for x,y in zip(a,TRUE_BOUNDS)for i,j in zip(x,y))
 return {'status':'PASS_ACTUAL_RAW_NOMINAL_REFERENCE_ONLY','lod':lod,'bytes':len(b),'sha256':sha(b),'actualBoundsMm':a,'triangles':{k:len(v)for k,v in roles.items()},'draws':5,'sourceTriangleWindingExactAt0p001Mm':True,'noExternalResources':True,'rays':raw_partition_check(roles),'actualFit':None,'visualAdmission':False,'nativeAdmission':False}
if __name__=='__main__':
 if len(sys.argv)==1:print(json.dumps({'status':'PASS_SOURCE_ONLY_NO_BLENDER','rows':[static_one(l)for l in LODS]},indent=2))
 else:
  root=Path(sys.argv[1]);assert len(sys.argv)==2
  actual={l:(root/(ASSET+'-'+l+'.glb')).read_bytes()for l in LODS}
  expected_names={ASSET+'.blend'}|{ASSET+'-'+l+suffix for l in LODS for suffix in ('.glb','.json')}
  assert {p.name for p in root.iterdir()}==expected_names and (root/(ASSET+'.blend')).stat().st_size>0
  for l in LODS:
   metadata=json.loads((root/(ASSET+'-'+l+'.json')).read_text())
   expected={'sku':SKU,'family':FAMILY,'assetId':ASSET,'lod':l,'sources':SOURCES,**BASE_GUARD,'roles':{k:{'triangles':len(v.tris),'parts':v.parts}for k,v in geometry(l).items()}}
   assert metadata==json.loads(json.dumps(expected)),(l,'generated metadata mismatch')
  rows=[parse_actual(actual[l],l)for l in LODS]
  print(json.dumps({'status':'PASS_ALL_3_LOD_RAW_NOMINAL_REFERENCE_ONLY','rows':rows,'actualFit':None,'physicalSupport':False,'priceAdmission':False,'nativeAdmission':False},indent=2))
