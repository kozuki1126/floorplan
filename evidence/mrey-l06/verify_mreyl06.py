#!/usr/bin/env python3
import json,struct,sys,math,os,hashlib
from pathlib import Path
base=Path(__file__).parent;out=base/'output';m=json.loads((out/'actual-source-manifest.json').read_text());ID=m['assetId']
MAT={'Satin stainless cabinet guards','Bright stainless shutters lifts feet','Dark inactive trim and lift caps','Muted grey blue inactive panels'}
assert ID=='maruzen-mreyl06-drawn-lift1215'
assert m['source']['nominalBodyMm']==[600,600,800] and m['source']['drawnRaisedReferenceTopMm']==1215
assert m['source']['sourceDoorSwingFrontMm']==430 and m['status']=='GEOMETRY_CANDIDATE_NOT_REGISTERED'
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def norm(a):return math.sqrt(dot(a,a))
def close(a,b,t=.045):return abs(a-b)<=t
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
  assert 'matrix' not in nd
  assert nd.get('translation',[0,0,0])==[0,0,0] and nd.get('rotation',[0,0,0,1])==[0,0,0,1] and nd.get('scale',[1,1,1])==[1,1,1]
  if 'mesh' in nd:ids.append(nd['mesh'])
 assert sorted(ids)==list(range(len(j['meshes']))) and len(j['scenes'][j.get('scene',0)]['nodes'])==1
 def accessor(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];assert 'sparse' not in a and v['buffer']==0
  fmt={5121:'B',5123:'H',5125:'I',5126:'f'}[a['componentType']];num={'SCALAR':1,'VEC3':3}[a['type']]
  size=struct.calcsize('<'+fmt*num);stride=v.get('byteStride',size);start=v.get('byteOffset',0)+a.get('byteOffset',0)
  assert start+(a['count']-1)*stride+size<=v.get('byteOffset',0)+v['byteLength']<=len(bin)
  return [struct.unpack_from('<'+fmt*num,bin,start+k*stride)for k in range(a['count'])]
 pts=[];tris=[];per={};pertris={};draws=0;normal_min=1
 for mesh in j['meshes']:
  for p in mesh['primitives']:
   assert p.get('mode',4)==4;draws+=1
   material=j['materials'][p['material']];name=material['name'];assert name in MAT and name not in per
   assert material.get('alphaMode','OPAQUE')=='OPAQUE' and material.get('pbrMetallicRoughness',{}).get('baseColorFactor',[1,1,1,1])[-1]==1
   P=[(x*1000,-z*1000,y*1000)for x,y,z in accessor(p['attributes']['POSITION'])]
   N=[(x,-z,y)for x,y,z in accessor(p['attributes']['NORMAL'])]
   assert len(P)==len(N) and all(math.isfinite(x)for a in P+N for x in a)
   I=[x[0]for x in accessor(p['indices'])];assert len(I)%3==0 and all(0<=v<len(P)for v in I)
   per[name]=P;pertris[name]=[];pts.extend(P)
   for k in range(0,len(I),3):
    a,b,c=(P[i] for i in I[k:k+3]);v=cross(sub(b,a),sub(c,a));length=norm(v);assert length>1e-5,('degenerate',name,a,b,c)
    for i in I[k:k+3]:
     normal=dot(v,N[i])/(length*norm(N[i]));normal_min=min(normal_min,normal);assert normal>.999,('normal reversal or unexpected smoothing',name,normal)
    tris.append((a,b,c));pertris[name].append((a,b,c))
 return raw,pts,tris,per,pertris,draws,normal_min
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

def all_hits(tris,a,b,axis):
 hits=[t for tri in tris if (t:=segment_t(a,b,tri)) is not None]
 return [a[axis]+(b[axis]-a[axis])*t for t in hits]

def components(tris):
 # Exact connectivity rebuilt from raw position vertices. Triangulated surfaces
 # may duplicate positions per flat normal; merge by rounded micron only.
 parent=list(range(len(tris)));owners={}
 def find(i):
  while parent[i]!=i:parent[i]=parent[parent[i]];i=parent[i]
  return i
 for i,t in enumerate(tris):
  for v in t:
   key=tuple(round(x,3)for x in v)
   if key in owners:parent[find(i)]=find(owners[key])
   else:owners[key]=i
 group={}
 for i,t in enumerate(tris):group.setdefault(find(i),[]).extend(t)
 return [{'lo':[min(q[k]for q in v)for k in range(3)],'hi':[max(q[k]for q in v)for k in range(3)]}for v in group.values()]


# Expected geometry independently re-stated here, not taken from generated extras.
results=[]
for lod,cap in [('near',12000),('mid',3000),('far',500)]:
 path=out/f'{ID}-{lod}.glb';raw,pts,tris,per,pertris,draws,normal_min=parse(path)
 assert len(raw)<=1048576 and len(tris)<=cap and draws==4 and len(per)==4
 assert m['actualGeneration'][len(results)]['sha256']==hashlib.sha256(raw).hexdigest()
 mn=[min(q[i]for q in pts)for i in range(3)];mx=[max(q[i]for q in pts)for i in range(3)]
 assert all(close(a,b)for a,b in zip(mn,[-300,-300,0])) and all(close(a,b)for a,b in zip(mx,[300,300,1215])),(lod,mn,mx)
 steel=pertris['Satin stainless cabinet guards'];trim=pertris['Bright stainless shutters lifts feet'];dark=pertris['Dark inactive trim and lift caps']
 for x in [-300,300]:
  assert any(close(a,x) and close(b,-299.6) and close(c,800) for a,b,c in per['Satin stainless cabinet guards']), (lod,'source nominal shoulder vertex',x)
 side=[first(steel,(x,0,900),(x,0,790),2)for x in [-250,250]]
 bg=first(steel,(0,297,1000),(0,297,900),2)
 assert all(close(v,855)for v in side)and close(bg,950),(lod,side,bg)
 # The central shutter plate height is estimated: verify model geometry, not source dimension.
 plate=[first(trim,(0,y,861),(0,y,850),2)for y in [-210,0,210]]
 assert all(close(v,855)for v in plate)
 plateComps=[q for q in components(trim)if all(close(a,b)for a,b in zip(q['lo'],[-190,-230,855])) and all(close(a,b)for a,b in zip(q['hi'],[190,240,855]))]
 assert len(plateComps)==1,('closed cover source tank plan footprint only',lod)
 sh=[];ringHeights=[];caps=[]
 for x in [-100,100]:
  for y in [-150,0,150]:
   h=1215 if x>0 and y==-150 else 1055;rh=936 if h==1215 else 867
   for dx,dy in [(-20,5),(0,12),(20,5)]:
    sh.append(first(trim,(x+dx,y+dy,860),(x+dx,y+dy,850),2))
   ringHeights.append(first(trim,(x,y+69,rh+1),(x,y+69,rh-6),2))
   cx=265 if x>0 else -265
   caps.append(first(dark,(cx,y,1220),(cx,y,855),2))
   assert close(caps[-1],h)and close(ringHeights[-1],rh),(lod,caps,ringHeights)
 assert all(close(v,856.5)for v in sh)and caps.count(max(caps))==1
 capComps=[q for q in components(dark)if q['hi'][2]>1054.9 and q['hi'][0]-q['lo'][0]<30]
 assert len(capComps)==6,(lod,capComps)
 ringComps=[q for q in components(trim) if close(q['hi'][0]-q['lo'][0],144) and close(q['hi'][1]-q['lo'][1],144) and any(close(q['hi'][2],z)for z in [867,936])]
 assert len(ringComps)==6,(lod,ringComps)
 shutterComps=[q for q in components(trim) if close(q['hi'][0]-q['lo'][0],132) and close(q['hi'][1]-q['lo'][1],132) and close(q['hi'][2],856.5)]
 assert len(shutterComps)==6,(lod,shutterComps)
 panel=components(pertris['Muted grey blue inactive panels'])
 assert len(panel)==2 and all(close(q['lo'][1],-299.75)for q in panel)
 # Front closed panel and four feet, no source door swing mesh.
 assert close(first(steel,(0,-305,450),(0,-285,450),1),-298.9)
 feet=[];legWidths=[]
 for x in [-170,170]:
  for y in [-195,185]:
   feet.append(first(tris,(x,y,-1),(x,y,151),2))
   a=first(trim,(x-25,y,100),(x+25,y,100),0);b=first(trim,(x+25,y,100),(x-25,y,100),0)
   legWidths.append(b-a)
 assert all(close(v,0)for v in feet)and all(close(v,30)for v in legWidths)
 # Supply tube source diameter measured across straight lower segment.
 left=first(trim,(-15,257,900),(15,257,900),0)
 right=first(trim,(15,257,900),(-15,257,900),0)
 assert close(right-left,9.5),(lod,left,right)
 # Independent outward winding of straight source diameter tube, using face
 # centroid relative to its actual axis. Raw NORMAL vectors alone would not
 # catch fully reversed mesh surfaces.
 outward=[]
 for a,b,c in trim:
  if min(p[2]for p in [a,b,c])>=855.29 and max(p[2]for p in [a,b,c])<=1020 and all(abs(p[0])<5 and abs(p[1]-257)<5 for p in [a,b,c]):
   if min(p[2]for p in [a,b,c])<900<max(p[2]for p in [a,b,c]):
    n=cross(sub(b,a),sub(c,a));rad=(sum(p[0]for p in [a,b,c])/3,sum(p[1]-257 for p in [a,b,c])/3,0)
    cos=dot(rad,n)/(norm(rad)*norm(n));outward.append(cos)
 assert len(outward)>=8 and min(outward)>.85,(lod,'tube outward',outward)
 coplanar=max_axis_coplanar_overlap(tris);assert coplanar<.01,(lod,'axis overlap',coplanar)
 results.append({'lod':lod,'sha256':hashlib.sha256(raw).hexdigest(),'bytes':len(raw),'triangles':len(tris),'draws':draws,'boundsMm':[mn,mx],'normalMinCosine':normal_min,'maxAxisCoplanarOverlapMm2':coplanar,'nominalShoulderMm':800,'liftBaseMm':side,'backTopMm':bg,'estimatedClosedCoverMm':plate,'closedShutterRaysMm':sh,'closedShutterComponents':len(shutterComps),'ringTopMm':ringHeights,'ringComponents':len(ringComps),'capTopMm':caps,'capComponents':len(capComps),'highLiftCount':1,'controlStripCount':len(panel),'footContactMm':feet,'footPitchMm':[340,380],'legSectionMm':legWidths,'sourceTubeDiameterMm':right-left,'tubeNormalMinimum':min(outward),'pass':True});print(json.dumps(results[-1]))
(out/'raw-verification.json').write_text(json.dumps({'status':'PASS','scope':'Raw candidate geometry only. Closed dry fixed one-raised drawn-reference, no baskets/utility/operation/support/load/installation/registration or exact occupied maximum. Tank plan marked but interior not represented. Nominal shoulder800 and back950, drawn lift1215, estimated cover855 are separate. Door swing430 source-only.', 'results':results},indent=2))
