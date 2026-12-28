"""Independent raw GLB verifier: no bpy/import or production/physical admission."""
import sys,pathlib,json,struct,hashlib,math,collections
R=pathlib.Path(sys.argv[1])
gen=json.loads((R/'generation.json').read_text())
assert gen['terminal']=='SEED180S_CLOSED_EMPTY_FRAME_V2_GEOMETRY_REFERENCE_ONLY'
assert gen['generatorSha256']=='26829f22565efe4d7ff3475aee3324297403c6a4ea9476dc37c3c48ad58f05a1'
assert gen['staticReferenceEnvelopeMm']==[1800,780,900] and gen['sourceHeightsMm']==[700,900] and gen['heightDatumsVerified'] is False
assert gen['doorFrameCgEstimateMm']==36 and gen['doorPanelRecessCgEstimateMm']==6 and gen['farDoorGeometryUnchanged'] is True
assert gen['boxOuterMm']==[240,360,80] and gen['boxCount']==14 and all(gen[k] is False for k in ('registration','nativeAdmission','physicalAdmission'))
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def cross(a,b):return(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def bounds(P):return [(min(p[i] for p in P),max(p[i] for p in P)) for i in range(3)]
def exact(B,expected,tol=.001):
 assert all(abs(a-b)<=tol for aa,bb in zip(B,expected) for a,b in zip(aa,bb)),(B,expected)
names=['SEED_closed_cabinet_and_panels','SEED_14_open_boxes','SEED_caster_forks_reference','SEED_four_casters_reference']
mats=['SEED_natural_brown_wood_estimate','SEED_box_light_wood_estimate','SEED_caster_metal_estimate','SEED_caster_dark_rubber_estimate']
def parse(f,idxs):
 b=f.read_bytes();assert struct.unpack_from('<4sII',b)==(b'glTF',2,len(b))
 n,tag=struct.unpack_from('<I4s',b,12);assert tag==b'JSON'
 j=json.loads(b[20:20+n]);nb,tag=struct.unpack_from('<I4s',b,20+n)
 assert tag==b'BIN\0' and 28+n+nb==len(b)
 data=b[28+n:];assert len(j['buffers'])==1 and 'uri' not in j['buffers'][0]
 used=j['buffers'][0]['byteLength'];assert 0<=len(data)-used<=3 and not any(data[used:])
 assert not j.get('textures') and not j.get('images') and not j.get('animations')
 assert len(j['nodes'])==len(j['meshes'])==len(j['materials'])==len(idxs)
 assert set(j['scenes'][j.get('scene',0)]['nodes'])==set(range(len(idxs)))
 assert set(m['name'] for m in j['materials'])=={mats[k] for k in idxs}
 assert all(not any(m.get('emissiveFactor',[0,0,0])) and 'emissiveTexture' not in m and m.get('alphaMode','OPAQUE')=='OPAQUE' for m in j['materials'])
 def read(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];assert v.get('buffer',0)==0 and not a.get('sparse') and not a.get('normalized')
  start=v.get('byteOffset',0)+a.get('byteOffset',0);fmt={5126:'f',5121:'B',5123:'H',5125:'I'}[a['componentType']]
  k={'SCALAR':1,'VEC3':3}[a['type']];w=struct.calcsize('<'+fmt*k);stride=v.get('byteStride',w)
  assert stride>=w and start>=v.get('byteOffset',0) and start+max(0,a['count']-1)*stride+w<=v.get('byteOffset',0)+v['byteLength']<=used
  return [struct.unpack_from('<'+fmt*k,data,start+i*stride) for i in range(a['count'])]
 rows={};allP=[]
 for node in j['nodes']:
  name=node['name'];assert name in [names[k] for k in idxs] and name not in rows
  assert node.get('translation',[0,0,0])==[0,0,0] and node.get('rotation',[0,0,0,1])==[0,0,0,1] and node.get('scale',[1,1,1])==[1,1,1] and 'matrix' not in node and not node.get('children')
  ps=j['meshes'][node['mesh']]['primitives'];assert len(ps)==1
  pr=ps[0];assert pr.get('mode',4)==4 and j['materials'][pr['material']]['name']==mats[names.index(name)]
  PP=read(pr['attributes']['POSITION']);N=read(pr['attributes']['NORMAL']);I=[v[0] for v in read(pr['indices'])]
  assert len(PP)==len(N) and all(math.isfinite(z) for v in PP+N for z in v) and all(abs(dot(n,n)-1)<.005 for n in N) and len(I)%3==0 and all(0<=i<len(PP) for i in I)
  # Blender source axes in mm, inverse actual glTF Y-up conversion.
  P=[(v[0]*1000,-v[2]*1000,v[1]*1000) for v in PP];allP+=P
  T=[tuple(P[k] for k in I[i:i+3]) for i in range(0,len(I),3)]
  weld=lambda p:tuple(round(x,3) for x in p) # 1µm welded positions
  E=collections.Counter();D=collections.Counter();F=set();adj=collections.defaultdict(set);tri_by_vertex=collections.defaultdict(list)
  for ti,t in enumerate(T):
   a,b,c=t;nn=cross(sub(b,a),sub(c,a));assert dot(nn,nn)>1e-4,(name,ti) # exact1e-16 m^4
   v=[weld(p) for p in t];face=tuple(sorted(v));assert len(set(v))==3 and face not in F;F.add(face)
   for z in v:tri_by_vertex[z].append(ti)
   for i in range(3):
    a,b=v[i],v[(i+1)%3];E[tuple(sorted((a,b)))]+=1;D[(a,b)]+=1;adj[a].add(b);adj[b].add(a)
  assert all(c==2 for c in E.values()) and all(D[e]==D[(e[1],e[0])]==1 for e in D)
  seen=set();comp=[]
  for vv in adj:
   if vv in seen:continue
   todo=[vv];seen.add(vv);ids=set()
   while todo:
    a=todo.pop();ids.update(tri_by_vertex[a])
    for b in adj[a]:
     if b not in seen:seen.add(b);todo.append(b)
   ts=[T[i] for i in sorted(ids)]; vol=sum(dot(a,cross(b,c))/6 for a,b,c in ts);assert vol>0,(name,vol)
   comp.append({'tris':ts,'bounds':bounds([p for t in ts for p in t]),'volumeMm3':vol})
  rows[name]={'triangles':len(T),'components':comp,'bounds':bounds(P)}
 return rows,allP
# Independently reconstruct declared estimated tilt and box transform, not
# from generator geometry receipt. Read physical mesh coordinates.
ang=math.atan2(200,780);C=math.cos(ang);S=math.sin(ang);z0=900-362*S-80*C;y0=40*S
def inv(p):
 x,y,z=p;y-=y0;z-=z0
 return x,y*C+z*S,-y*S+z*C
def ray(T,x,y):
 h=[]
 for a,b,c in T:
  dr=(0,0,-1);o=(x,y,120);e1=sub(b,a);e2=sub(c,a);v=cross(dr,e2);det=dot(e1,v)
  if abs(det)<1e-10:continue
  s=sub(o,a);u=dot(s,v)/det;q=cross(s,e1);w=dot(dr,q)/det;t=dot(e2,q)/det
  if -1e-8<=u<=1+1e-8 and -1e-8<=w and u+w<=1+1e-8 and t>0:h.append(120-t)
 return max(h) if h else None
out=[]
for lod,idxs,cap in [('near',(0,1,2,3),4000),('mid',(0,1,2,3),1800),('far',(0,1,3),500)]:
 g=next(x for x in gen['rows'] if x['lod']==lod)
 f=R/('aichi-seed180s-naturalbrown-closed-empty-reference-'+lod+'.glb')
 assert g['sha256']==sha(f) and g['bytes']==f.stat().st_size<=1048576
 rows,P=parse(f,idxs);tri=sum(x['triangles'] for x in rows.values());assert tri==g['triangles']<=cap and len(rows)==g['draws']<=4
 exact(bounds(P),[(-900,900),(-390,390),(0,900)])
 assert len(rows[names[0]]['components'])==3 and len(rows[names[3]]['components'])==4
 assert len(rows[names[2]]['components'])==4 if 2 in idxs else names[2] not in rows
 assert all(abs(x['bounds'][2][0])<=.001 for x in rows[names[3]]['components'])
 # Cabinet shell support plane h=0, all cabinet vertices at or below it;
 # door face is separate closed reference and not asserted to have working rails.
 assert max(inv(p)[2] for comp in rows[names[0]]['components'] for t in comp['tris'] for p in t)<=.001
 cabinet=rows[names[0]]['components'];door=sorted([x for x in cabinet if x['bounds'][1][1]<-375],key=lambda x:x['bounds'][0][0]);assert len(door)==2
 exact(door[0]['bounds'],[(-826,-2),(-390,-376),(105,565)]);exact(door[1]['bounds'],[(2,826),(-388,-376),(105,565)])
 assert len([x for x in cabinet if x not in door])==1
 body=next(x for x in cabinet if x not in door)
 top=[inv(p)[2] for t in body['tris'] for p in t if p[2]>600];assert top and max(abs(x) for x in top)<.001
 assert len(rows[names[1]]['components'])==14
 boxes=[];centers=set();measured=[]
 for comp in rows[names[1]]['components']:
  tt=[tuple(inv(p) for p in t) for t in comp['tris']];bb=bounds([p for t in tt for p in t])
  x=(bb[0][0]+bb[0][1])/2;u=(bb[1][0]+bb[1][1])/2
  center=(round(x),round(u));assert abs(x-center[0])<.001 and abs(u-center[1])<.001 and center not in centers;centers.add(center)
  exact(bb,[(x-120,x+120),(u-180,u+180),(0,80)],.1)
  # True empty cavity: center plus four well-inside rays hit bottom at 8mm;
  # rim probes hit top80mm. Both independent of winding and node metadata.
  probes=[ray(tt,x+dx,u+du) for dx,du in [(0,0),(-80,0),(80,0),(0,-100),(0,100),(-115,0),(115,0),(0,-175),(0,175)]]
  assert all(a is not None and abs(a-b)<.1 for a,b in zip(probes,[8]*5+[80]*4)),(lod,center,probes)
  measured.append(bb)
  boxes.append({'centerSlopeMm':center,'intrinsicOuterMm':[bb[i][1]-bb[i][0] for i in range(3)],'rayHeightMm':probes})
 assert centers=={(i*244,j) for i in range(-3,4) for j in (-182,182)}
 # OBB separation in shared slope frame: 4mm gaps each axis, verified
 # individually from raw bounds, no cross-box overlap.
 assert 244-240==364-360==4
 for i,a in enumerate(measured):
  for b in measured[i+1:]:
   assert min(a[0][1],b[0][1])-max(a[0][0],b[0][0])<=-3.9 or min(a[1][1],b[1][1])-max(a[1][0],b[1][0])<=-3.9
 out.append({'lod':lod,'triangles':tri,'draws':len(rows),'materials':len(rows),'sha256':sha(f),'bytes':f.stat().st_size,'boundsMm':bounds(P),'roleComponentCounts':{n:len(x['components']) for n,x in rows.items()},'boxes':boxes})
assert out[0]['triangles']>out[1]['triangles']>out[2]['triangles']
print(json.dumps({'terminal':'SEED180S_CLOSED_EMPTY_FRAME_V2_RAW_GEOMETRY_REFERENCE_PASS_ONLY','verifierSha256':sha(pathlib.Path(__file__)),'generatorSha256':gen['generatorSha256'],'heightDatumsVerified':False,'woodMaterialMeasured':False,'sourceScope':'published nominal envelope / 14 box outer sizes; estimated sloping section, closed cabinet, wheel and wood profiles. Static box/body planar contact is visual only; no load, real mount, installation, capacity or native placement/registration.','rows':out},indent=2))
