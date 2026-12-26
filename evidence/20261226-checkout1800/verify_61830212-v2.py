#!/usr/bin/env python3
# Independent 61-830-21-2 raw GLB audit; no Blender imports. Geometry in Blender mm.
import json,struct,sys,math,os,hashlib
ID='storeexpress-61-830-21-2-white-smalltop-three-shelf-h1100-reference'
root=sys.argv[1]
MAT={'White_coated_wood','White_melamine','Dark_static_markers','Satin_hardware','White_adjuster'}
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def norm(a):return math.sqrt(dot(a,a))
def close(a,b,t=.001):return abs(a-b)<=t
def segment_t(a,b,tri):
 d=sub(b,a);p,q,r=tri;e1=sub(q,p);e2=sub(r,p);h=cross(d,e2);det=dot(e1,h)
 if abs(det)<1e-8:return None
 s=sub(a,p);u=dot(s,h)/det
 if u < -1e-8 or u>1.00000001:return None
 k=cross(s,e1);v=dot(d,k)/det
 if v < -1e-8 or u+v>1.00000001:return None
 t=dot(e2,k)/det
 return t if -1e-8<=t<=1.00000001 else None
def first(tris,a,b,axis):
 hits=[t for tri in tris if (t:=segment_t(a,b,tri)) is not None]
 assert hits,('missing hit',a,b)
 t=min(hits);return a[axis]+(b[axis]-a[axis])*t
def parse(path):
 raw=open(path,'rb').read();magic,ver,total=struct.unpack_from('<4sII',raw);assert(magic,ver,total)==(b'glTF',2,len(raw))
 pos=12;chunks={}
 while pos<len(raw):
  L,typ=struct.unpack_from('<II',raw,pos);pos+=8;assert typ not in chunks;chunks[typ]=raw[pos:pos+L];pos+=L
 assert pos==len(raw);j=json.loads(chunks[0x4E4F534A]);bin=chunks[0x004E4942]
 assert not j.get('images') and not j.get('textures') and not j.get('animations') and all('uri' not in b for b in j['buffers'])
 assert len(j['buffers'])==1 and j['buffers'][0]['byteLength']<=len(bin)
 ids=[]
 for nd in j['nodes']:
  assert 'matrix' not in nd and not nd.get('children')
  assert nd.get('translation',[0,0,0])==[0,0,0] and nd.get('rotation',[0,0,0,1])==[0,0,0,1] and nd.get('scale',[1,1,1])==[1,1,1]
  ids.append(nd['mesh'])
 assert sorted(ids)==list(range(len(j['meshes']))) and sorted(j['scenes'][j.get('scene',0)]['nodes'])==list(range(len(ids)))
 def accessor(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];assert 'sparse' not in a and v['buffer']==0
  fmt={5121:'B',5123:'H',5125:'I',5126:'f'}[a['componentType']];num={'SCALAR':1,'VEC3':3}[a['type']]
  size=struct.calcsize('<'+fmt*num);stride=v.get('byteStride',size);start=v.get('byteOffset',0)+a.get('byteOffset',0)
  assert start+(a['count']-1)*stride+size<=v.get('byteOffset',0)+v['byteLength']<=len(bin)
  return [struct.unpack_from('<'+fmt*num,bin,start+k*stride)for k in range(a['count'])]
 pts=[];tris=[];per={};draws=0;normal_min=1
 for mesh in j['meshes']:
  for p in mesh['primitives']:
   assert p.get('mode',4)==4;draws+=1
   material=j['materials'][p['material']];name=material['name'];assert name in MAT and name not in per
   assert material.get('alphaMode','OPAQUE')=='OPAQUE' and material.get('pbrMetallicRoughness',{}).get('baseColorFactor',[1,1,1,1])[-1]==1
   P=[(x*1000,-z*1000,y*1000)for x,y,z in accessor(p['attributes']['POSITION'])]
   N=[(x,-z,y)for x,y,z in accessor(p['attributes']['NORMAL'])]
   assert len(P)==len(N) and all(math.isfinite(x)for a in P+N for x in a)
   I=[x[0]for x in accessor(p['indices'])];assert len(I)%3==0 and all(0<=v<len(P)for v in I)
   per[name]=P;pts.extend(P)
   for k in range(0,len(I),3):
    a,b,c=(P[i] for i in I[k:k+3]);v=cross(sub(b,a),sub(c,a));length=norm(v);assert length>1e-5,('degenerate',name,a,b,c)
    for i in I[k:k+3]:
     normal=dot(v,N[i])/(length*norm(N[i]));normal_min=min(normal_min,normal);assert normal>.999,('normal reversal or unexpected smoothing',name,normal)
    tris.append((a,b,c))
 return raw,pts,tris,per,draws,normal_min
def area(poly):
 return .5*abs(sum(a[0]*b[1]-a[1]*b[0]for a,b in zip(poly,poly[1:]+poly[:1]))) if len(poly)>2 else 0
def clip_intersect(a,b):
 # Sutherland-Hodgman clipping of planar input triangles; positive area only.
 sign=1 if sum(v[0]*w[1]-v[1]*w[0]for v,w in zip(b,b[1:]+b[:1]))>=0 else -1
 poly=list(a)
 for p,q in zip(b,b[1:]+b[:1]):
  def side(x):return sign*((q[0]-p[0])*(x[1]-p[1])-(q[1]-p[1])*(x[0]-p[0]))
  if not poly:return 0
  out=[]
  for u,v in zip(poly[-1:]+poly[:-1],poly):
   du,dv=side(u),side(v);iu,iv=du>=-1e-8,dv>=-1e-8
   if iu!=iv:
    t=du/(du-dv);out.append((u[0]+t*(v[0]-u[0]),u[1]+t*(v[1]-u[1])))
   if iv:out.append(v)
  poly=out
 return area(poly)
def max_axis_coplanar_overlap(tris):
 groups={}
 for t in tris:
  n=cross(sub(t[1],t[0]),sub(t[2],t[0]));L=norm(n);ax=max(range(3),key=lambda k:abs(n[k]))
  if abs(n[ax])/L<.9999999 or max(p[ax]for p in t)-min(p[ax]for p in t)>.001:continue
  other=[i for i in range(3)if i!=ax];uv=[tuple(p[k]for k in other)for p in t]
  bb=[min(p[i]for p in uv)for i in (0,1)]+[max(p[i]for p in uv)for i in (0,1)]
  groups.setdefault((ax,round(t[0][ax],3)),[]).append((uv,bb))
 overlap=0
 for group in groups.values():
  group.sort(key=lambda g:g[1][0])
  for i,(a,x) in enumerate(group):
   for b,y in group[i+1:]:
    if y[0]>=x[2]-1e-7:break
    if min(x[3],y[3])-max(x[1],y[1])<=1e-7:continue
    overlap=max(overlap,clip_intersect(a,b))
 return overlap

def components(tris):
 # Geometry-only weld at 0.0001mm to recover shared position indices from
 # glTF's split flat-normal vertices. Pair every edge twice with opposite winding.
 coords=[];index={};faces=[]
 for tri in tris:
  f=[]
  for p in tri:
   key=tuple(round(x,4)for x in p)
   if key not in index:index[key]=len(coords);coords.append(p)
   f.append(index[key])
  assert len(set(f))==3
  faces.append(f)
 edges={};adj=[set()for _ in faces]
 for n,(a,b,c)in enumerate(faces):
  for u,v in [(a,b),(b,c),(c,a)]:edges.setdefault((min(u,v),max(u,v)),[]).append((n,u,v))
 for e,items in edges.items():
  assert len(items)==2,('nonmanifold edge',e,len(items))
  a,b=items;assert a[1]==b[2]and a[2]==b[1],('edge winding',e)
  adj[a[0]].add(b[0]);adj[b[0]].add(a[0])
 seen=set();out=[]
 for n in range(len(faces)):
  if n in seen:continue
  q=[n];seen.add(n);members=[]
  while q:
   i=q.pop();members.append(i)
   for j in adj[i]:
    if j not in seen:seen.add(j);q.append(j)
  vi={v for j in members for v in faces[j]}
  b=[[min(coords[v][i]for v in vi),max(coords[v][i]for v in vi)]for i in range(3)]
  anchor=coords[next(iter(vi))]
  volume=sum(dot(sub(coords[a],anchor),cross(sub(coords[b],anchor),sub(coords[c],anchor)))/6 for a,b,c in (faces[j]for j in members))
  assert volume>1e-6,('nonpositive component volume',b,volume)
  out.append((b,volume,len(members)))
 return out
def bounds_exact(a,b):return all(close(v,w)for x,y in zip(a,b)for v,w in zip(x,y))
def match(parts,b):
 p=[x for x in parts if bounds_exact(x[0],b)]
 assert len(p)==1,('component expected exactly1',b,len(p))
 return p[0]
results=[]
for lod,cap in [('near',12000),('mid',3000),('far',500)]:
 path=os.path.join(root,ID+'-'+lod+'.glb');raw,pts,tris,per,draws,normal_min=parse(path)
 assert len(raw)<=1048576 and len(tris)<=cap and draws==5 and len(per)==5
 mn=[min(p[i]for p in pts)for i in range(3)];mx=[max(p[i]for p in pts)for i in range(3)]
 assert all(close(a,b)for a,b in zip(mn,[-900,-300,0])) and all(close(a,b)for a,b in zip(mx,[900,300,1100])),(lod,mn,mx)
 parts=components(tris);max_intersection=0
 for i,(a,_,_) in enumerate(parts):
  for b,_,_ in parts[i+1:]:
   overlap=[max(0,min(x[1],y[1])-max(x[0],y[0]))for x,y in zip(a,b)]
   vol=math.prod(overlap);max_intersection=max(max_intersection,vol)
   assert min(overlap)<.001,('component AABB positive interior overlap',a,b,overlap)
 assert max_intersection<1e-6,('component positive AABB overlap mm3',max_intersection)
 # Two tops, source external and thickness; lower FL900 family inferred only.
 main=[first(tris,(x,-200,1200),(x,-200,800),2)for x in [-600,0,600]]
 upper=[first(tris,(x,200,1200),(x,200,800),2)for x in [-600,0,600]]
 assert all(close(v,900)for v in main) and all(close(v,1100)for v in upper)
 assert close(first(tris,(0,200,901),(0,200,1200),2),1070)
 a=first(tris,(0,-310,1085),(0,310,1085),1);b=first(tris,(0,310,1085),(0,-310,1085),1);assert close(a,100)and close(b,300)
 assert close(first(tris,(0,-200,860),(0,-200,950),2),870)
 # Exactly two asymmetric full clear lateral bays. Ray above bottom and away
 # from shelf boards. Height measured in the small staff-edge seam outside shelves.
 bays=[]
 for x,lo,hi in [(-300,-878,278),(594,310,878)]:
  xl=first(tris,(x,0,200),(-910,0,200),0);xr=first(tris,(x,0,200),(910,0,200),0)
  bottom=first(tris,(x,-299,200),(x,-299,0),2);top=first(tris,(x,-299,200),(x,-299,900),2)
  rear=first(tris,(x,-310,200),(x,310,200),1)
  assert close(xl,lo)and close(xr,hi)and close(bottom,90)and close(top,738)and close(rear,279),(lod,'bay',xl,xr,bottom,top,rear)
  bays.append([xr-xl,rear+300,top-bottom])
 assert all(close(v,w)for a,b in zip(bays,[[1156,579,648],[568,579,648]])for v,w in zip(a,b))
 # Three real shelves: independent welded closed components, matching source
 # T20 and separate widths, then thickness rays and front-to-back open cavity.
 expected_shelves=[[[-877.8,277.8],[-297.8,278.8],[310,330]],
                   [[-877.8,277.8],[-297.8,278.8],[550,570]],
                   [[310.2,877.8],[-297.8,278.8],[430,450]]]
 for b in expected_shelves:match(parts,b)
 shelf_like=[b for b,_,_ in parts if b[2][0]>90 and b[2][1]<738 and b[0][1]-b[0][0]>500 and b[1][1]-b[1][0]>500 and close(b[2][1]-b[2][0],20)]
 assert len(shelf_like)==3
 shelf_planes=[]
 for x,z0,z1 in [(-400,310,330),(-400,550,570),(594,430,450)]:
  a=first(tris,(x,0,z0-30),(x,0,z1+30),2);b=first(tris,(x,0,z1+30),(x,0,z0-30),2)
  assert close(a,z0)and close(b,z1);shelf_planes.append([a,b])
 open_rays=[]
 for x,zs in [(-600,[200,420,650]),(-100,[200,420,650]),(500,[200,600]),(700,[200,600])]:
  for z in zs:open_rays.append(first(tris,(x,-310,z),(x,310,z),1))
 assert all(close(v,279)for v in open_rays)
 customer=[first(tris,(x,310,z),(x,-310,z),1)for x in [-600,0,600]for z in [200,500,800]]
 assert all(close(v,300)for v in customer)
 # Three closed fronts with actual seams. No lower middle partition in wide bay.
 for x0,x1 in [(-876.5,-301.5),(-298.5,276.5),(311.5,876.5)]:match(parts,[[x0,x1],[-298,-280],[760,868.5]])
 drawers=[first(tris,(x,-310,810),(x,310,810),1)for x in [-600,0,600]]
 assert all(close(v,-298)for v in drawers)
 seam=[first(tris,(x,-310,810),(x,310,810),1)for x in [-300,294]]
 assert all(v>-297 for v in seam),('drawers have no separated seams',seam)
 # Right lock only, geometry and location estimate.
 lock=[p for p in per['Satin_hardware']if -300<p[1]<-298 and 800<p[2]<830]
 assert lock and min(p[0]for p in lock)>587 and max(p[0]for p in lock)<601
 assert len([b for b,_,_ in parts if b[1][0]<-298 and b[2][0]>800 and b[2][1]<830 and b[0][0]>580])==2 # rim and core
 feet=per['White_adjuster'];assert all(any(close(z,0)and abs(a-x)<16 and abs(b-y)<16 for a,b,z in feet)for x in [-840,0,840]for y in [-237,237])
 assert len([b for b,_,_ in parts if close(b[2][0],0)])==6
 # Plinth silhouette exact nominal dimensions as assembly (ground anchor).
 skirts=[b for b,_,_ in parts if close(b[2][0],4)and close(b[2][1],70)]
 assert len(skirts)==4
 assert all(close(v,w)for v,w in zip([min(b[0][0]for b in skirts),max(b[0][1]for b in skirts),min(b[1][0]for b in skirts),max(b[1][1]for b in skirts)],[-891,891,-279.5,279.5]))
 grommet=[p for p in per['Dark_static_markers']if 90<p[2]<92 and 210<p[1]<240 and p[0]>680]
 assert grommet and min(p[0]for p in grommet)>687 and max(p[0]for p in grommet)<713
 # Near/Mid marks physically separate and repeat at 60mm pitch; Far omits markers.
 markerparts=[b for b,_,_ in parts if .08<b[0][1]-b[0][0]<.1 and close(b[1][1]-b[1][0],3.2)and close(b[2][1]-b[2][0],3.2)]
 assert len(markerparts)==(0 if lod=='far' else 72),(lod,'marker count',len(markerparts))
 if lod!='far':
  for xc in [-877.925,277.925,310.075,877.925]:
   for y in [-245,225]:
    for j in range(9):
     found=[b for b in markerparts if close(sum(b[0])/2,xc)and close(sum(b[1])/2,y)and close(sum(b[2])/2,130+j*60)]
     assert len(found)==1,(lod,xc,y,j)
 overlap=max_axis_coplanar_overlap(tris);assert overlap<.01,(lod,'axis coplanar overlap mm2',overlap)
 records={'lod':lod,'bytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest(),'triangles':len(tris),'draws':draws,'boundsMm':[mn,mx],'normalMinCosine':normal_min,'closedPositiveComponents':len(parts),'maxComponentAabbIntersectionMm3':max_intersection,'maxAxisCoplanarOverlapMm2':overlap,'twoTopRaysMm':[main,upper],'staffTopFLInferenceMm':900,'smallTopDSourceMm':200,'bayClearMm':bays,'shelfBoardPlanesMm':shelf_planes,'shelfCountLeftRight':[2,1],'staffOpenDepthRays':len(open_rays),'customerSolidRays':len(customer),'closedDrawerFrontCount':3,'rightLockOnly':True,'footContactCountEstimated':6,'rightStaticGrommet':1,'pitchMarkers':len(markerparts),'result':'PASS'}
 results.append(records);print(json.dumps(records,ensure_ascii=False))
open(os.path.join(root,'raw-verification.json'),'w').write(json.dumps({'assetId':ID,'sourceDossierGitBlob':'255f97f113a0edb949bc837c608742f2e8830e93','status':'RAW_STATIC_REFERENCE_ONLY_PASS','results':results,'limitations':'Source nominal envelope, storage geometry and static shelf/drawer count. Staff FL900, absolute shelf/feet/lock/finish/assembly dimensions approximate; exact W1800 manual not verified; no physical support, movement, load, quantity, price, installation, safety, real maximum or native registration claim.'},indent=2))
