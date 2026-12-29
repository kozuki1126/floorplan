# Independent raw glTF verifier, static/unexecuted.
import json,struct,math,sys,hashlib
from pathlib import Path
P=Path(sys.argv[1]);ID='sanyoss-rcs512n-white-open-cart-in-reference';LIM={'near':12000,'mid':3000,'far':500}
def vsub(a,b):return tuple(x-y for x,y in zip(a,b))
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def norm(a):return math.sqrt(dot(a,a))
def bounds(v):return [[min(p[i]for p in v)for i in range(3)],[max(p[i]for p in v)for i in range(3)]]
def checkb(b,e):assert all(abs(a-z/1000)<.0001 for a,z in zip(b[0]+b[1],e[0]+e[1])),(b,e)
MATS={'white':(.82,.83,.81,.53,.03),'edge':(.065,.064,.060,.50,.02)}
def raw(p):
 b=p.read_bytes();magic,version,size=struct.unpack_from('<4sII',b);assert(magic,version,size)==(b'glTF',2,len(b));n,k=struct.unpack_from('<I4s',b,12);assert k==b'JSON';d=json.loads(b[20:20+n]);m,k=struct.unpack_from('<I4s',b,20+n);assert k==b'BIN\x00';data=b[28+n:28+n+m]
 def acc(i):
  a=d['accessors'][i];q=d['bufferViews'][a['bufferView']];f='<'+{5126:'f',5123:'H',5125:'I',5121:'B'}[a['componentType']]*{'SCALAR':1,'VEC3':3}[a['type']];p=q.get('byteOffset',0)+a.get('byteOffset',0);step=q.get('byteStride',struct.calcsize(f));return [struct.unpack_from(f,data,p+j*step)for j in range(a['count'])]
 xyz=lambda p:(p[0],-p[2],p[1]);roles={};normal_min=1;keys=set();draw=0;allTri=[];allPts=[]
 assert any(n.get('extras',{}).get('assetId')==ID and n['extras'].get('model')=='RCS-512N' and n['extras'].get('lod')==p.stem.split('-')[-1] for n in d['nodes'])
 for node in d['nodes']:
  if 'mesh'not in node:continue
  assert node.get('translation',[0,0,0])==[0,0,0] and node.get('rotation',[0,0,0,1])==[0,0,0,1] and node.get('scale',[1,1,1])==[1,1,1] and 'matrix'not in node
  name=node['extras']['referenceRole'];assert name not in roles
  t=[];v=[];counts={};role_edges={};volume=0
  for g in d['meshes'][node['mesh']]['primitives']:
   draw+=1;assert g.get('mode',4)==4
   mat=d['materials'][g['material']];key=mat['name'];assert key not in counts
   r,gg,bb,rough,metal=MATS[key];pb=mat['pbrMetallicRoughness']
   assert all(abs(a-b)<1e-5 for a,b in zip(pb['baseColorFactor'],[r,gg,bb,1])) and abs(pb['roughnessFactor']-rough)<1e-5 and abs(pb['metallicFactor']-metal)<1e-5 and mat.get('alphaMode','OPAQUE')=='OPAQUE'
   pp=[xyz(x)for x in acc(g['attributes']['POSITION'])];nn=[xyz(x)for x in acc(g['attributes']['NORMAL'])];idx=[x[0]for x in acc(g['indices'])];v.extend(pp)
   assert len(idx)%3==0 and min(idx)>=0 and max(idx)<len(pp) and all(math.isfinite(a)for q in pp+nn for a in q);counts[key]=len(idx)//3
   for i in range(0,len(idx),3):
    ids=idx[i:i+3];tri=tuple(pp[j]for j in ids);t.append(tri);face=cross(vsub(tri[1],tri[0]),vsub(tri[2],tri[0]));ln=norm(face);assert ln>1e-12
    for j in ids:
     score=dot(face,nn[j])/(ln*norm(nn[j]));normal_min=min(score,normal_min);assert score>.99
    vv=tuple(tuple(round(a,8)for a in x)for x in tri);k=tuple(sorted(vv));assert k not in keys;keys.add(k)
    for j in range(3):
     e=(vv[j],vv[(j+1)%3]);role_edges.setdefault(tuple(sorted(e)),[]).append(e)
    volume+=dot(tri[0],cross(tri[1],tri[2]))/6
  # Weld only coordinate-equivalent triangle borders: all parts are closed at
  # exterior material boundaries; multiple disjoint closed cabinet solids allowed.
  assert volume>0 and all(len(e)==2 and e[0]==e[1][::-1]for e in role_edges.values()),(name,'closed outward edge failure')
  roles[name]=(v,t,counts);allPts+=v;allTri+=t
 return d,roles,allPts,allTri,draw,normal_min
def zhits(x,y,ts):
 result=[]
 for a,b,c in ts:
  den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
  if abs(den)<1e-14:continue
  u=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/den
  v=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/den
  if min(u,v,1-u-v)>=-1e-8:result.append(u*a[2]+v*b[2]+(1-u-v)*c[2])
 return result
def cross2(a,b,c):return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
def area(p):return abs(sum(p[i][0]*p[(i+1)%len(p)][1]-p[(i+1)%len(p)][0]*p[i][1] for i in range(len(p))))/2 if len(p)>2 else 0
def overlap(a,b):
 # Sutherland-Hodgman clip of triangle a against triangle b.
 if cross2(*b)<0:b=b[::-1]
 poly=list(a)
 for j in range(3):
  s,e=b[j],b[(j+1)%3];out=[]
  if not poly:return 0
  for i,x in enumerate(poly):
   y=poly[(i+1)%len(poly)];cx=cross2(s,e,x);cy=cross2(s,e,y);ix=cx>=-1e-11;iy=cy>=-1e-11
   if ix:out.append(x)
   if ix!=iy and abs(cx-cy)>1e-18:
    h=cx/(cx-cy);out.append(tuple(x[k]+h*(y[k]-x[k]) for k in range(2)))
  poly=out
 return area(poly)
def axis_overlap(ts):
 bins={}
 for i,t in enumerate(ts):
  for axis in range(3):
   if max(p[axis] for p in t)-min(p[axis] for p in t)<1e-7:
    k=(axis,round(t[0][axis],6));bins.setdefault(k,[]).append((i,tuple(tuple(p[j] for j in range(3) if j!=axis) for p in t)))
 maxa=0
 for arr in bins.values():
  for i,(aid,a) in enumerate(arr):
   for bid,b in arr[i+1:]:
    if any(max(p[k] for p in a)<=min(p[k] for p in b)+1e-9 or max(p[k] for p in b)<=min(p[k] for p in a)+1e-9 for k in range(2)):continue
    z=overlap(a,b);maxa=max(maxa,z);assert z<1e-9,("axis coplanar area mm2",z*1e6,aid,bid)
 return maxa*1e6
# Reuse vertical ray intersection on rotated coordinate system for front/back tests.
def yhits(x,z,ts):
 rotated=[tuple((a,c,b) for a,b,c in t) for t in ts]
 return zhits(x,z,rotated)


def xhits(y,z,t):return zhits(y,z,[tuple((b,c,a)for a,b,c in q)for q in t])
def has(h,a,tol=.0001):return any(abs(x-a)<tol for x in h)

def distinct(h):return sorted(set(round(x,6)for x in h))
def qa(R,v,t,lod):
 assert set(R)=={'worktop','frame','rear_panels'}
 checkb(bounds(v),[[-762.5,-300,0],[762.5,300,1200]])
 checkb(bounds(R['worktop'][0]),[[-762.5,-300,770],[762.5,250,800]])
 checkb(bounds(R['frame'][0]),[[-762.5,-300,0],[762.5,300,1200]])
 checkb(bounds(R['rear_panels'][0]),[[-727.49,274,60.01],[727.49,285,1179.99]])
 for x in (-.60,-.40,-.2,.2,.40,.60):
  for y in (-.25,-.10,.10,.20):
   h=distinct(zhits(x,y,t));assert h==[.77,.8],(lod,'open-bay vertical ray',x,y,h)
  for z in (.10,.30,.55,.90,1.05):
   h=distinct(yhits(x,z,t));assert h==[.274,.285],(lod,'open bay front and two rear panels',x,z,h)
 # Actual 3 distinct fore-running feet/3 uprights; check centreline and empty bay.
 for x in (-.745,0,.745):
  for y in (-.28,-.10,.10,.23):
   h=distinct(zhits(x,y,R['frame'][1]));assert h[:2]==[0,.045],(lod,'foot',x,y,h)
  h=distinct(zhits(x,.298,R['frame'][1]));assert h==[0,.045,.04501,1.2],(lod,'upright',x,h)
 for x in (-.45,.45):
  h=zhits(x,-.28,R['frame'][1]);assert h==[],(lod,'empty foot bay',x,h)
 # No solid top/underside cuboid or lower shelf: open-bay ray checks above.
 # 25mm slot indicators Near only, verify actual primitive role count and a
 # front ray at centre of an indicator (not actual mounting slot).
 assert set(R['frame'][2])==({'edge','white'}if lod=='near'else{'white'})
 expected_mark_count=3*2*sum(1 for z in range(75,1200,25)if not 600<=z<=825)
 assert R['frame'][2].get('edge',0)==(expected_mark_count*12 if lod=='near'else 0)
 for x in (-.737,.008,.753):
  for z in (.125,.15,.175):
   hits=distinct(yhits(x,z,R['frame'][1]))
   expect=[.2495,.25,.25001,.3]if lod=='near'else[.25001,.3]
   assert hits==expect,(lod,'actual estimated marks',x,z,hits)
 return {'sourceExactWDHMm':[1525,600,1200],'sourceTopDepthMm':550,'sourcePitchMm':25,'familyDiagramTopThicknessMm':30,'referenceTopFLMm':800,'referenceFootCount':3,'referenceUprightCount':3,'referenceRearPanels':2,'openBayRayPass':True,'nearSlotIndicatorCount':expected_mark_count if lod=='near'else 0,'sameStaticPoseAllLods':True,'scope':'Model only; marks and part dimensions approximate, no real cart operation, load, support, manufacturer setting or placement approval'}
res={}
for lod,lim in LIM.items():
 p=P/(ID+'-'+lod+'.glb');d,R,v,t,draw,nmin=raw(p);counts={k:x[2]for k,x in R.items()};assert draw<=5 and len(d['materials'])<=2 and len(t)<=lim and p.stat().st_size<=1024*1024
 assert all(not key in d for key in ('images','textures','animations'))
 meta=json.loads((P/(ID+'-'+lod+'.json')).read_text());assert counts==meta['trianglesReference'] and draw==meta['drawsReference'] and meta['sourceExactMm']==[1525,600,1200] and meta['sourceTopDepth']==550 and meta['sourcePitch']==25 and meta['sourceTopThicknessFamily']==30 and meta['referenceTopFL']==800 and meta['sameStaticPoseAllLods'] and meta['model']=='RCS-512N'
 result=qa(R,v,t,lod);maxa=axis_overlap(t);assert maxa<=.05
 res[lod]={'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'bytes':p.stat().st_size,'triangles':len(t),'draws':draw,'materials':counts,'normalDotMinimum':nmin,'exactDuplicateTriangles':0,'closedByCoordinateWeldPerRole':True,'axisCoplanarMaxMm2':maxa,**result}
receipt={'id':ID,'status':'RAW_GEOMETRY_PASS_ONLY','result':res,'scope':'Independent RCS-512N open under-top reference; source exact outer, no cart, capacity, operator, installation, hygiene, access, stable support, price, JIS or app adoption assurance; no BL029 fulfillment'}
(P/'raw-verification-receipt.json').write_text(json.dumps(receipt,indent=2));print(json.dumps(receipt,indent=2))
