#!/usr/bin/env python3
# Independent GLB-only check (does not import Blender/generator or count metadata as geometry).
import json,struct,sys,math,hashlib
from pathlib import Path
ID='galilei-mrn63rgbsps-open-no-cover-chassis1790900890-reference'
ROOT=Path(sys.argv[1])
W='White_exterior_coated_steel_proxy';M='Satin_edge_rail_proxy';G='Front_double_glass_single_proxy';D='Dark_skirt_control_wheel_proxy';I='White_display_liner_proxy'
MAT={W,M,G,D,I}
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
   alpha=material.get('pbrMetallicRoughness',{}).get('baseColorFactor',[1,1,1,1])[-1]
   if name==G:assert material.get('alphaMode')=='BLEND' and material.get('doubleSided') is True and abs(alpha-.07)<1e-6
   else:assert material.get('alphaMode','OPAQUE')=='OPAQUE' and alpha==1
   P=[(x*1000,-z*1000,y*1000)for x,y,z in accessor(p['attributes']['POSITION'])]
   N=[(x,-z,y)for x,y,z in accessor(p['attributes']['NORMAL'])]
   assert len(P)==len(N) and all(math.isfinite(x)for a in P+N for x in a)
   I=[x[0]for x in accessor(p['indices'])];assert len(I)%3==0 and all(0<=v<len(P)for v in I)
   per[name]=[];pts.extend(P)
   for k in range(0,len(I),3):
    a,b,c=(P[i] for i in I[k:k+3]);v=cross(sub(b,a),sub(c,a));length=norm(v);assert length>1e-5,('degenerate',name,a,b,c)
    for i in I[k:k+3]:
     normal=dot(v,N[i])/(length*norm(N[i]));normal_min=min(normal_min,normal);assert normal>.999,('normal reversal or unexpected smoothing',name,normal)
    tris.append((a,b,c));per[name].append((a,b,c))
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
  out.append((b,volume,len(members),[coords[v]for v in sorted(vi)],[tuple(coords[v]for v in faces[j])for j in members]))
 return out

def bounds(v):return [[min(p[i]for p in v),max(p[i]for p in v)]for i in range(3)]
def boxmatch(a,b,t=.002):return all(abs(x-y)<=t for p,q in zip(a,b)for x,y in zip(p,q))
def dim(b):return [q-p for p,q in b]
def same(a,b,t=.002):return all(abs(x-y)<=t for x,y in zip(a,b))
def unique(rows,pred,tag):
 r=[x for x in rows if pred(x)];assert len(r)==1,(tag,len(r),[x[0]for x in r]);return r[0]
def hit(tris,a,b,ax):
 ts=sorted({round(t,7)for tri in tris if(t:=segment_t(a,b,tri))is not None})
 return[a[ax]+(b[ax]-a[ax])*t for t in ts]
def audit(lod):
 near=lod=='near';far=lod=='far';p=ROOT/f'{ID}-{lod}.glb'
 raw,pts,tris,per,draws,mincos=parse(p)
 assert len(raw)<=1048576 and len(tris)<={'near':12000,'mid':3000,'far':500}[lod] and draws==5 and set(per)==MAT
 bb=bounds(pts);assert boxmatch(bb,[[-895,895],[-450,450],[0,890]],.001),bb
 assert len({tuple(sorted(tuple(round(x,4)for x in p)for p in t))for t in tris})==len(tris)
 C={m:components(v)for m,v in per.items()}
 overlap=max_axis_coplanar_overlap(tris);assert overlap<.01,overlap
 # Front and rear source levels and solid white face independent geometry.
 face=unique(C[W],lambda r:boxmatch(r[0],[[-855,855],[-450,-418],[320.2,715]]),'front face')
 lip=unique(C[M],lambda r:boxmatch(r[0],[[-855,855],[-450,-438],[805.4,820]]),'front lip')
 cap=unique(C[W],lambda r:boxmatch(r[0],[[-855,855],[255,450],[876,890]]),'rear cap')
 assert len(C[G])==1 and boxmatch(C[G][0][0],[[-855,855],[-448,-439],[715.2,805.2]])
 assert close(dim(C[G][0][0])[2],90)
 for x in (-700,0,700):
  assert same(hit(per[G],(x,-460,760),(x,-390,760),1),[-448,-439]),('front glass',x)
  assert same(hit(face[4],(x,-460,600),(x,-390,600),1),[-450,-418]),('opaque fascia',x)
 # Opaque sloping side panels: check x interval and actual sloped profile ray.
 for x in (-1,1):
  for y in (-250,0,250):
   a=(x*910,y,600);b=(x*850,y,600);h=hit(per[W],a,b,0)
   assert len(h)==2 and same(h,[x*895,x*855.2]),('opaque side',x,y,h)
 # The one open-top display deck has exact usable W1710 × D730. Heights
 # above source absolute datum are inferred; no cover or shelf geometry.
 deck=unique(C[I],lambda r:boxmatch(r[0],[[-855,855],[-400,330],[480,485]]),'display deck')
 assert same(dim(deck[0]),[1710,730,5])
 for x in (-700,0,700):
  for y in (-300,-100,100,200):
   h=hit(tris,(x,y,1000),(x,y,440),2)
   assert h and 484.999<=h[0]<=486.701,('open-top blocked',x,y,h[:3])
 # Skirt reference outside source boundaries, grouped by true raw Dark solids
 # below case body but above caster; decorative grille source count inferred.
 skirt=[r for r in C[D]if r[0][2][0]>=49.999 and r[0][2][1]<=320.001]
 sb=bounds([p for r in skirt for p in r[3]]);assert boxmatch(sb,[[-703,703],[-333,345],[50,320]],.001),sb
 assert same(dim(sb),[1406,678,270])
 v0,v1,z0,z1=-20,400,86,273;cols,rows=(18,11)if near else(9,6)
 if far:
  assert len(skirt)==4
  assert same(hit(per[D],(100,-345,170),(100,-320,170),1),[-333,-327])
 else:
  # Real gaps in dark skirt front geometry, behind is declared nonfunctional dark screen.
  n_grid=(rows+1)+rows*(cols+1);assert len(skirt)==8+n_grid
  for j in (0,cols//2,cols-1):
   for k in (0,rows//2,rows-1):
    x=v0+(j+.5)*(v1-v0)/cols;z=z0+(k+.5)*(z1-z0)/rows
    assert same(hit(per[D],(x,-345,z),(x,-320,z),1),[-324,-322]),('grille blocked',x,z)
  for k in (0,rows//2,rows):
   z=z0+k*(z1-z0)/rows;x=100
   assert same(hit(per[D],(x,-345,z),(x,-320,z),1),[-333,-327,-324,-322]),('grille rail',x,z)
 # Caster wheel actual diameter and source centers, not support verification.
 wheels=[r for r in C[D]if r[0][2][0]<=.001];assert len(wheels)==4
 for x in (-640,640):
  for y in (-181,284):
   r=unique(wheels,lambda r:boxmatch(r[0],[[x-11,x+11],[y-37.5,y+37.5],[0,75]]),'wheel')
   assert same(dim(r[0]),[22,75,75])
 # Opening panel count, no night-cover mesh or extra glass. Broad source
 # presence via independent census; no invented actual max envelope.
 assert len(C[W])==6, len(C[W])
 assert len(C[I])==(4 if far else 4+(40 if near else 16)),len(C[I])
 assert len(C[M])==(13 if far else 15),len(C[M])
 assert len(C[D])==len(skirt)+4+1+(0 if far else 2),len(C[D])
 data=json.loads((ROOT/f'{lod}-parts.json').read_text())
 assert data['sha256']==hashlib.sha256(raw).hexdigest() and data['triangles']==len(tris) and data['actualMaximumFixedEnvelopeMm'] is None
 assert data['sourceBodyConnectionPermitted'] is False and data['normalAssetRegistered'] is False and data['fulfillsDemand'] is False
 return {'lod':lod,'bytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest(),'triangles':len(tris),'draws':draws,'nominalChassisBoundsMm':bb,'actualMaximumFixedEnvelopeMm':None,'normalMinCosine':mincos,'closedPositiveComponents':{m:len(c)for m,c in C.items()},'maxAxisCoplanarOverlapMm2':overlap,'frontGlassHeightMm':90,'frontGlassAndFasciaRays':6,'sideOpaqueRays':6,'openTopRays':12,'deckWidthDepthMm':[1710,730],'sourceInteriorHeightMm':220,'deckFLInferredMm':485,'sourceFrontLipFLMm':820,'sourceRearCapDepthMm':195,'skirtWDH':[1406,678,270],'sourceCasterDiameterMm':75,'sourceCasterCenterPitchMm':[1280,465],'casterCount':4,'frontGrilleGapRays':0 if far else 9,'sourceBodyConnectionPermitted':False,'sourceRearExhaustSpaceMinimumMm':50,'actualInstallationOrCoolingVerified':False,'result':'PASS_STATIC_CHASSIS_ONLY'}
rows=[]
for lod in ('near','mid','far'):
 r=audit(lod);rows.append(r);print(json.dumps(r,ensure_ascii=False))
(ROOT/'raw-verification.json').write_text(json.dumps({'status':'PASS_STATIC_CHASSIS_ONLY','rows':rows,'actualMaximumFixedEnvelopeMm':None,'normalAssetRegistered':False,'fulfillsDemand':False},indent=2)+'\n')
