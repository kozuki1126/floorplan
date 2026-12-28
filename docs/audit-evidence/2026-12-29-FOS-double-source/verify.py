#!/usr/bin/env python3
"""Independent raw GLB audit: source dims, role components, topology, rays.
Does not import generator or trust componentNames metadata. No physical mount claim."""
import sys,json,struct,hashlib,math,collections
from pathlib import Path
root=Path(sys.argv[1]); assert root.is_dir()
SKU='9999-8181rk1512'; E=0.025 # mm numerical storage allowance only
ROLES={'frame','panel','deck','bracket','rail'}
def box(a):return tuple(round(x,3) for x in a)
def bounds(v):return tuple(min(x[i] for x in v) for i in range(3))+tuple(max(x[i] for x in v) for i in range(3))
def near(a,b):return len(a)==len(b) and all(abs(x-y)<=E for x,y in zip(a,b))
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def cross(a,b):return(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def expected(lod):
 # source plate and provisional placement validation, independent dimensional arithmetic.
 exp={r:[] for r in ROLES}
 def add(role,x,y,z):exp[role].append((*[q[0] for q in (x,y,z)],*[q[1] for q in (x,y,z)]))
 for p in(-590,590):add('frame',(p-10,p+10),(-30,30),(0,1500))
 for p in(-560,560):
  add('frame',(p-9,p+9),(-28,28),(12,35));add('frame',(p-9,p+9),(-16,16),(36,52))
 add('frame',(-550,550),(-18,18),(54,65))
 for sign in(-1,1):
  spread=lambda a,b:tuple(sorted((sign*a,sign*b)))
  add('deck',(-595,595),spread(30,440),(80,100))
  add('frame',(-595,595),spread(432,440),(15,79.5))
  for z in(650,1200):
   add('deck',(-595,595),spread(30,390),(z-18,z))
   for px in(-540,540):add('bracket',(px-2,px+2),spread(35,380),(z-80,z-18.5))
  for z,front in((100,440),(650,390),(1200,390)):add('rail',(-590,590),spread(front-5,front),(z+.5,z+13))
  bands=[(100.5,1499.5)] if lod=='far' else [(100.5,299.5),(300.5,599.5),(600.5,899.5),(900.5,1199.5),(1200.5,1499.5)]
  for z in bands:add('panel',(-579,579),spread(20,24),z)
 return exp
def audit(lod):
 p=root/('fos-double-'+lod+'.glb'); raw=p.read_bytes();assert len(raw)<=1048576
 assert struct.unpack_from('<4sII',raw)==(b'glTF',2,len(raw))
 jn,jt=struct.unpack_from('<I4s',raw,12); assert jt==b'JSON'; g=json.loads(raw[20:20+jn]);bn,bt=struct.unpack_from('<I4s',raw,20+jn); assert bt==b'BIN\0' and 28+jn+bn==len(raw); buf=raw[28+jn:]
 assert len(g['buffers'])==1 and g['buffers'][0]['byteLength']<=len(buf) and not g.get('images') and not g.get('textures')
 assert len(g['materials'])==5
 def acc(i):
  a=g['accessors'][i];b=g['bufferViews'][a['bufferView']]
  assert b['buffer']==0 and not a.get('sparse') and not a.get('normalized')
  c={5126:'f',5123:'H',5125:'I',5121:'B'}[a['componentType']];n={'SCALAR':1,'VEC3':3}[a['type']]
  size=struct.calcsize(c)*n;stride=b.get('byteStride',size);off=b.get('byteOffset',0)+a.get('byteOffset',0)
  assert off+stride*(a['count']-1)+size<=b.get('byteOffset',0)+b['byteLength']
  return list(struct.unpack_from('<'+c*n,buf,off+k*stride) for k in range(a['count']))
 def vmap(v):return(v[0]*1000,-v[2]*1000,v[1]*1000)
 def nmap(v):return(v[0],-v[2],v[1])
 roots=[n for n in g['nodes'] if n.get('extras',{}).get('sku')==SKU]
 assert len(roots)==1 and roots[0]['extras']['lod']==lod
 assert len(g['meshes'])==5
 role_result={};allverts=[];role_tris={}
 for n in g['nodes']:
  for key,identity in [('translation',[0,0,0]),('rotation',[0,0,0,1]),('scale',[1,1,1])]:
   assert key not in n or (len(n[key])==len(identity) and all(abs(a-b)<1e-7 for a,b in zip(n[key],identity))),(n.get('name'),key,n[key])
  assert 'matrix' not in n
  if 'mesh' not in n:continue
  r=n.get('extras',{}).get('role');assert r in ROLES and r not in role_result
  assert n['extras']['sourceSKU']==SKU
  prim=g['meshes'][n['mesh']]['primitives'];assert len(prim)==1
  q=prim[0];assert q.get('mode',4)==4 and q.get('material') is not None
  v=list(map(vmap,acc(q['attributes']['POSITION'])));norm=list(map(nmap,acc(q['attributes']['NORMAL']))); idx=[x[0] for x in acc(q['indices'])]
  assert len(norm)==len(v) and len(idx)%3==0 and max(idx)<len(v)
  assert all(math.isfinite(x) for xyz in v+norm for x in xyz)
  assert all(abs(dot(x,x)-1)<.002 for x in norm)
  allverts.extend(v)
  # Raw triangles welded only by quantized coordinate, independent of authored components.
  vv=[tuple(round(x,3) for x in xyz) for xyz in v];adj=collections.defaultdict(set);edges=collections.Counter();seen=set();tris=[]
  for k in range(0,len(idx),3):
   i,j,l=idx[k:k+3]; t=(vv[i],vv[j],vv[l]);a,b,c=t;normal=cross(sub(b,a),sub(c,a));mag=math.sqrt(dot(normal,normal))
   assert mag>1e-5 and all(dot(normal,norm[h])/mag>.98 for h in(i,j,l)),(r,t,'normal/winding')
   key=tuple(sorted(t));assert key not in seen,(r,'duplicate',t);seen.add(key);tris.append(t)
   for aa,bb in ((a,b),(b,c),(c,a)):adj[aa].add(bb);adj[bb].add(aa);edges[(aa,bb)]+=1
  assert all(c==1 and edges[(b,a)]==1 for (a,b),c in list(edges.items())),(r,'open/nonmanifold')
  todo=set(adj); comps=[]
  while todo:
   st=[todo.pop()];comp=set(st)
   while st:
    for x in adj[st.pop()]:
     if x in todo:todo.remove(x);comp.add(x);st.append(x)
   cs=[t for t in tris if t[0] in comp]
   volume=sum(dot(a,cross(b,c)) for a,b,c in cs)/6
   assert volume>0
   comps.append(bounds(comp))
  ex=expected(lod)[r]; assert len(comps)==len(ex),(r,len(comps),len(ex))
  rem=list(comps)
  for b in ex:
   match=[c for c in rem if near(c,b)];assert len(match)==1,(r,b,rem)
   rem.remove(match[0])
  assert not rem
  role_result[r]={'components':len(comps),'triangles':len(tris),'boundsMm':bounds(v),'componentAabbsMm':sorted(comps)}
  role_tris[r]=tris
 assert set(role_result)==ROLES and near(bounds(allverts),(-600,-440,0,600,440,1500)),bounds(allverts)
 total=sum(x['triangles'] for x in role_result.values());assert total<={'near':12000,'mid':3000,'far':500}[lod]
 # vertical ray hits exactly the six authored deck planes at independent central points.
 def hits(px,py):
  zz=[]
  for a,b,c in role_tris['deck']:
   ux,uy=b[0]-a[0],b[1]-a[1];vx,vy=c[0]-a[0],c[1]-a[1];det=ux*vy-uy*vx
   if abs(det)<1e-7:continue
   qx,qy=px-a[0],py-a[1];u=(qx*vy-qy*vx)/det;v=(ux*qy-uy*qx)/det
   if u>=0 and v>=0 and u+v<=1:zz.append(round(a[2]+u*(b[2]-a[2])+v*(c[2]-a[2]),3))
  return sorted(set(zz))
 rays=[]
 for y in(-215,215):
  for x in(-350,0,350):
   h=hits(x,y);assert h==[80,100,632,650,1182,1200],(x,y,h);rays.append([x,y,h])
 for y in(-420,420):
  h=hits(123,y);assert h==[80,100],(y,h);rays.append([123,y,h])
 return {'sha256':hashlib.sha256(raw).hexdigest(),'bytes':len(raw),'triangles':total,'draws':5,'roles':role_result,'deckRays':rays,'scope':'raw static reference geometry only; dimensions nominal, no support validation'}
result={l:audit(l) for l in ('near','mid','far')}
receipt=root/'raw-independent-receipt.json';assert not receipt.exists()
receipt.write_text(json.dumps({'terminal':'FOS_DOUBLE_9999_8181rk1512_RAW_REFERENCE_PASS_ONLY','sourceSKU':SKU,'nominalMm':[1200,880,1500],'sourcePlateMm':{'upper':[1190,360],'base':[1190,410]},'estimatedLevelsFLmm':[100,650,1200],'lods':result},indent=2)+'\n')
print('RAW_REFERENCE_PASS_ONLY',[(k,v['triangles'],v['bytes']) for k,v in result.items()])
