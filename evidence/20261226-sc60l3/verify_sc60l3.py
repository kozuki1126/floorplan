#!/usr/bin/env python3
# Independent GLB-only check (does not import Blender/generator or count metadata as geometry).
import json,struct,sys,math,hashlib
from pathlib import Path
ID='nipponheater-sc60l3-closed-chassis610456622-reference'
ROOT=Path(sys.argv[1])
S='SUS430_exterior_proxy';G='Clear_wrap_glass_proxy';D='Dark_off_controls_proxy';T='SUS_tray_shelf_proxy';F='Rubber_feet_proxy'
MAT={S,G,D,T,F}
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
   if name==G:assert material.get('alphaMode')=='BLEND' and material.get('doubleSided') is True and abs(alpha-.045)<1e-6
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

def bounds(v):
 return [[min(p[i]for p in v),max(p[i]for p in v)]for i in range(3)]
def boxmatch(b,w,t=.002):
 return all(abs(a-k)<=t for u,v in zip(b,w)for a,k in zip(u,v))
def dims(b):return [x[1]-x[0]for x in b]
def same(a,b,t=.002):return all(abs(x-y)<=t for x,y in zip(a,b))
def unique(rows,pred,tag):
 hit=[r for r in rows if pred(r)];assert len(hit)==1,(tag,len(hit),[r[0]for r in hit]);return hit[0]
def local(v,k):
 dep=(380,286,286)[k];a=math.pi/45;s=math.sin(a);c=math.cos(a)
 front=193-dep*c;z0=60.2+380*s+k*168-dep*s
 return [(x,(y-front)*c+(z-z0)*s,-(y-front)*s+(z-z0)*c)for x,y,z in v]
def point_at(x,y,h,k):
 dep=(380,286,286)[k];a=math.pi/45;s=math.sin(a);c=math.cos(a)
 front=193-dep*c;z0=60.2+380*s+k*168-dep*s
 return (x,front+y*c-h*s,z0+y*s+h*c)
def axis_intersection(a,b):
 return math.prod(max(0,min(x[1],y[1])-max(x[0],y[0]))for x,y in zip(a,b))
def rays(tris,a,b):
 return [t for tri in tris if(t:=segment_t(a,b,tri)) is not None]
def audit(lod):
 far=lod=='far';near=lod=='near';p=ROOT/f'{ID}-{lod}.glb'
 raw,pts,tris,per,draws,mincos=parse(p)
 assert len(raw)<=1048576 and len(tris)<={'near':12000,'mid':3000,'far':500}[lod]
 assert draws==5 and set(per)==MAT
 bb=bounds(pts);assert boxmatch(bb,[[-305,305],[-228,228],[0,622]],.001),bb
 # Distinct positive closed solids every material; no duplicate raw triangles.
 assert len({tuple(sorted(tuple(round(x,4)for x in p)for p in t))for t in tris})==len(tris)
 C={m:components(v)for m,v in per.items()}
 assert max_axis_coplanar_overlap(tris)<.01
 # Four feet exact combined extent not pitch; positive FL contact independent.
 assert len(C[F])==4
 fb=bounds([p for r in C[F]for p in r[3]])
 assert boxmatch(fb,[[-304,304],[-200,200],[0,18]],.001),fb
 for r in C[F]:assert same(dims(r[0]),[30,30,18]) and close(r[0][2][0],0)
 # Three distinct glass solids, one continuous front wrap, two separate rear panes.
 assert len(C[G])==3
 wrap=unique(C[G],lambda r:r[0][1][0]<-200,'wrap')
 assert boxmatch(wrap[0],[[-300.5,300.5],[-223,118],[60.2,593.8]],.002)
 rearL=unique(C[G],lambda r:r[0][1][0]>208 and r[0][0][0]<-200,'left rear')
 rearR=unique(C[G],lambda r:r[0][1][0]>218 and r[0][0][0]>-2,'right rear')
 assert boxmatch(rearL[0],[[-284.8,.8],[210.4,214.6],[71.2,581.8]],.002)
 assert boxmatch(rearR[0],[[-.8,284.8],[220.4,224.6],[71.2,581.8]],.002)
 # Customer-side and side glass continuity rays. At three Z values, 3 front rays
 # and both side rays; exact two thin shell crossings (diagonal duplicates dedup).
 dedup=lambda ts: sorted({round(t,6)for t in ts})
 for z in (130,300,490):
  for x in (-200,0,200):
   assert len(dedup(rays(wrap[4],(x,-240,z),(x,180,z))))==2,('front wrap',x,z)
  for x in (-1,1):
   assert len(dedup(rays(wrap[4],(x*310,40,z),(0,40,z))))==2,('side wrap',x,z)
 # Rear closures exact split+track and see-through center-overlap area.
 for x in (-150,150):
  hit=dedup(rays(per[G],(x,230,325),(x,140,325)))
  assert len(hit)==2,('rear pane ray',x,hit)
 assert len(dedup(rays(per[G],(0,230,325),(0,140,325))))==4
 # Three independently recoverable shelf solids in respective inclined source
 # coordinate; all other tray/wire parts are measured independently, not marker names.
 localrows={}
 trays=[];wire_lower=[];wire_upper=[]
 for k,dep in enumerate((380,286,286)):
  r=unique(C[T],lambda r:boxmatch(bounds(local(r[3],k)),[[-279.5,279.5],[0,dep],[0,12]]),'shelf '+str(k))
  localrows[k]=r;assert close(r[1],559*dep*12,3),('plate volume',r[1])
  # Nine tray shells with exact nominal plan width/depth and vertical16.
  for j,x in enumerate((-178,0,178)):
   x0=x-87.5;x1=x+87.5;y0=8;y1=268;z0=12.2
   r=unique(C[T],lambda r:boxmatch(bounds(local(r[3],k)),[[x0,x1],[y0,y1],[z0,z0+16]]),f'tray {k}:{j}')
   trays.append(r)
   if far:
    assert close(r[1],175*260*16,3),('far tray proxy',r[1]);continue
   # Real cavity: center ray from top to inside floor must not meet lip/top at H16.
   a=point_at(x,138,32,k);b=point_at(x,138,10,k)
   hit=dedup(rays(r[4],a,b));assert hit,('no tray cavity floor',k,j)
   h=32+(10-32)*hit[0];assert abs(h-(z0+1.4))<.002,('tray cavity blocked',k,j,h)
   # Reconstruct wire grid: separate bars entirely inside true cavity + two Z
   # bands that do not intersect. Exact per-tray plan extent and count.
   nr=10 if near else 4;nc=5 if near else 2
   for n in range(nr):
    yy=y0+8+n*244/(nr-1);expected=[[x0+4,x1-4],[yy-.8,yy+.8],[z0+2,z0+3.6]]
    q=unique(C[T],lambda q:boxmatch(bounds(local(q[3],k)),expected),'lower wire');wire_lower.append(q)
   for n in range(nc):
    xx=x0+12+n*151/(nc-1);expected=[[xx-.8,xx+.8],[y0+4,y1-4],[z0+3.8,z0+5.4]]
    q=unique(C[T],lambda q:boxmatch(bounds(local(q[3],k)),expected),'upper wire');wire_upper.append(q)
  # Verify all interior tier vertices lie inside conservative glass clearance and
  # do not intersect side steel/rear door; this is static model self-collision only.
  for row in [localrows[k],*trays[3*k:3*k+3]]:
   assert all(abs(x)<=280 and y<=205 and z>60 for x,y,z in row[3])
 assert len(trays)==9 and len({id(r)for r in trays})==9
 nr=0 if far else 90 if near else 36;nc=0 if far else 45 if near else 18
 assert len(wire_lower)==nr and len(wire_upper)==nc
 assert len(C[T])==3+9+nr+nc
 assert len({id(q)for q in wire_lower+wire_upper+trays+list(localrows.values())})==len(C[T])
 # Plate/Tray/mesh self overlap: each tray separate x; both grid rod planes
 # disjoint; each rod inside shell cavity by bounds, not AABB-overlap inference.
 for k in range(3):
  plate=bounds(local(localrows[k][3],k))
  tr=[bounds(local(r[3],k))for r in trays[3*k:3*k+3]]
  assert all(axis_intersection(plate,b)<1e-5 for b in tr)
  assert all(axis_intersection(a,b)<1e-5 for i,a in enumerate(tr)for b in tr[i+1:])
 # LED and rear control static counts from geometry.
 assert len(C[D])==(3 if far else 15)
 unique(C[D],lambda r:boxmatch(r[0],[[-265,-221],[226,228],[31,48]]),'display OFF')
 for x0,x1 in [(201,219),(223,241)]:unique(C[D],lambda r:boxmatch(r[0],[[x0,x1],[226,228],[29,44]]),'switch OFF')
 unique(C[S],lambda r:boxmatch(r[0],[[-269,269],[-107,-96],[582,593.8]]),'canopy LED')
 for k in (1,2):unique(C[S],lambda r:boxmatch(bounds(local(r[3],k)),[[-269,269],[15,26],[-12,-.2]]),'tier LED')
 # Expected steel component census (base/roof, two side panels, two frames,
 # 3 LEDs, near/mid 3 removable-stop proxies); no holder or cord geometry.
 assert len(C[S])==(9 if far else 12),len(C[S])
 assert len(C[F])==4
 # Keep actual max (incl source accessory/holder/cord) unknown, verify raw receipt scope.
 data=json.loads((ROOT/f'{lod}-parts.json').read_text())
 assert data['sha256']==hashlib.sha256(raw).hexdigest() and data['triangles']==len(tris) and data['actualMaximumFixedEnvelopeMm'] is None and data['normalAssetRegistered'] is False
 return {'lod':lod,'bytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest(),'triangles':len(tris),'draws':draws,'modelChassisBoundsMm':bb,'actualMaximumFixedEnvelopeMm':None,'normalMinCosine':mincos,'closedPositiveComponents':{m:len(c)for m,c in C.items()},'maxAxisCoplanarOverlapMm2':max_axis_coplanar_overlap(tris),'feetOuterExtentMm':[608,400],'glassSolids':3,'frontAndSideRays':15,'rearClosedRayCounts':[2,4,2],'tierWidthsMm':[559]*3,'tierLocalDepthsMm':[380,286,286],'trayCount':9,'trueOpenTrayCavityCount':0 if far else 9,'wireRods':nr+nc,'sourceOpticalAndOperationalVerification':False,'result':'PASS_STATIC_CHASSIS_ONLY'}
rows=[]
for lod in ('near','mid','far'):
 r=audit(lod);rows.append(r);print(json.dumps(r,ensure_ascii=False))
(ROOT/'raw-verification.json').write_text(json.dumps({'status':'PASS_STATIC_CHASSIS_ONLY','rows':rows,'actualMaximumFixedEnvelopeMm':None,'normalAssetRegistered':False,'fulfillsDemand':False},indent=2)+'\n')
