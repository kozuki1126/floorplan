#!/usr/bin/env python3
# Independent 61-142-6-3 raw GLB audit; no Blender imports. Geometry in Blender mm.
import json,struct,sys,math,os,hashlib
ID='storeexpress-61-142-6-3-dark-brown-wide-showcase-closed-reference'
root=sys.argv[1]
MAT={'Dark_brown_coated_wood','Dark_brown_melamine','Dark_brown_inner_shelves','Glass_clear_visual_proxy','Satin_metal_reference'}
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
   factor=material.get('pbrMetallicRoughness',{}).get('baseColorFactor',[1,1,1,1])
   if name=='Glass_clear_visual_proxy':
    assert material.get('alphaMode')=='BLEND' and abs(factor[-1]-.23)<.001
   else:assert material.get('alphaMode','OPAQUE')=='OPAQUE' and factor[-1]==1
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
 assert all(close(a,b)for a,b in zip(mn,[-837.5,-300,0])) and all(close(a,b)for a,b in zip(mx,[837.5,300,900])),(lod,mn,mx)
 parts=components(tris);max_intersection=0
 for i,(a,_,_) in enumerate(parts):
  for b,_,_ in parts[i+1:]:
   overlap=[max(0,min(x[1],y[1])-max(x[0],y[0]))for x,y in zip(a,b)]
   vol=math.prod(overlap);max_intersection=max(max_intersection,vol)
   assert min(overlap)<.001,('component AABB positive interior overlap',a,b,overlap)
 assert max_intersection<1e-6
 # Measured display interior source geometry (not occupied or operation).
 x,y,z=-600,0,800
 xl=first(tris,(x,y,z),(-900,y,z),0);xr=first(tris,(x,y,z),(900,y,z),0)
 yl=first(tris,(x,y,z),(x,-310,z),1);yr=first(tris,(x,y,z),(x,310,z),1)
 zl=first(tris,(x,y,z),(x,y,600),2);zr=first(tris,(x,y,z),(x,y,910),2)
 display=[xr-xl,yr-yl,zr-zl]
 assert all(close(a,b)for a,b in zip(display,[680,535,191])),(lod,'display cavity',display)
 top=first(tris,(-600,0,910),(-600,0,800),2);under=first(tris,(-600,0,800),(-600,0,910),2)
 assert close(top-under,5)and close(top,900)
 glass=per['Glass_clear_visual_proxy']
 assert len(glass)>0 and len([b for b,_,_ in parts if bounds_exact(b,[[-814.3,-134.7],[-299.8,299.8],[895,900]])])==1
 match(parts,[[-814.3,-134.7],[295,300],[704.2,894.8]])
 # Two independent opaque sliding door leaves; positions/depth estimate, count from manual.
 match(parts,[[-814.3,-464.5],[-262.8,-240],[704.2,894.8]])
 match(parts,[[-484.5,-134.7],[-286,-263],[704.2,894.8]])
 # Measured separate drawer clear W400/D380/H75. The cavity is open above in
 # this closed-drawer approximation. Its side height is measured independently.
 x,y,z=588,-80,670
 xl=first(tris,(x,y,z),(340,y,z),0);xr=first(tris,(x,y,z),(840,y,z),0)
 yl=first(tris,(x,y,z),(x,-310,z),1);yr=first(tris,(x,y,z),(x,250,z),1)
 bottom=first(tris,(x,y,z),(x,y,600),2)
 side=match(parts,[[376,388],[-281.8,121.8],[630.2,705]])[0]
 cavity=[xr-xl,yr-yl,side[2][1]-bottom]
 assert all(close(a,b)for a,b in zip(cavity,[400,380,75])),(lod,'drawer cavity',cavity)
 match(parts,[[363.5,812.5],[-298,-282],[602,726.8]])
 # Exactly three shelves t23 (two adjustable and one fixed), absolute heights reference only.
 shelves=[b for b,_,_ in parts if b[0][1]-b[0][0]>400 and b[1][1]-b[1][0]>500 and close(b[2][1]-b[2][0],23) and 100<b[2][0]<600]
 assert len(shelves)==3,(lod,'shelves',shelves)
 for expected in [[[-814.3,-134.7],[-297.8,276.8],[370,393]],[[-111.3,338.3],[-297.8,276.8],[470,493]],[[361.7,814.3],[-297.8,276.8],[370,393]]]:match(parts,expected)
 # Customer glass right when viewed from +Y; staff display left, center storage,
 # register right. Independent rays show reference surfaces not generic cube.
 assert close(first(tris,(-600,310,800),(-600,-310,800),1),300)
 assert close(first(tris,(0,310,800),(0,-310,800),1),300)
 assert close(first(tris,(588,310,800),(588,-310,800),1),300)
 for x,zs in [(-600,[200,500]),(0,[200,600]),(588,[200,550])]:
  for z in zs:assert close(first(tris,(x,-310,z),(x,310,z),1),277)
 assert close(first(tris,(588,0,910),(588,0,700),2),750)
 assert close(first(tris,(0,0,910),(0,0,700),2),900)
 assert len([b for b,_,_ in parts if close(b[2][0],0)])==4
 markers=[b for b,_,_ in parts if close(b[0][1]-b[0][0],.12)and close(b[1][1]-b[1][0],2.8)and close(b[2][1]-b[2][0],2.8)]
 assert len(markers)==(0 if lod=='far' else 24)
 if lod!='far':
  for xc in [-814.42,-134.58,361.58,814.42]:
   for y in [-230,230]:
    for z in [330,390,450]:
     assert len([b for b in markers if all(close(sum(b[i])/2,v) for i,v in enumerate([xc,y,z]))])==1
 overlap=max_axis_coplanar_overlap(tris);assert overlap<.01,(lod,'axis coplanar overlap mm2',overlap)
 rec={'lod':lod,'bytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest(),'triangles':len(tris),'draws':draws,'boundsMm':[mn,mx],'normalMinCosine':normal_min,'closedPositiveComponents':len(parts),'maxComponentAabbIntersectionMm3':max_intersection,'maxAxisCoplanarOverlapMm2':overlap,
 'displayClearMm':display,'topGlassTMeasuredMm':top-under,'drawerClearMm':cavity,'shelfCount':len(shelves),'shelfBoardT':23,'slidingLeaves':2,'drawerCount':1,'staticFeetEstimated':4,'pitchMarkers':len(markers),'result':'PASS'}
 results.append(rec);print(json.dumps(rec,ensure_ascii=False))
open(os.path.join(root,'raw-verification.json'),'w').write(json.dumps({'assetId':ID,'sourceDossierGitBlob':'37d1737c64ae03bd7b66329ccb1fbc786d174f3c','status':'RAW_STATIC_NOMINAL_REFERENCE_ONLY_PASS','results':results,
 'limitations':'Exact source nominal envelope and selected clear dimensions, source part counts. Absolute shelf pose, shell thickness, plinth/feet, glass front and optics, sliding/drawer hardware, register FL and color independently estimated. No actual max, move/lock/operation/load/electrical/food hygiene/installation/support/normal registry/fulfillment certification.'},indent=2))
