"""Independent grid boundary audit of a *pure plan output* (not GLB/renderer evidence).
Input JSON: exact plan object returned by planRegisteredShellOwnership; write results to stdout.
Default oracle is synthetic old full upper witness for A-t120/B-t300.
"""
import argparse,json,hashlib,itertools,collections
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('plan',type=Path);p.add_argument('--thickness-mm',type=int,choices=[120,300],required=True);p.add_argument('--upper-cut',action='store_true');a=p.parse_args()
r=json.loads(a.plan.read_text());assert r['state']=='planned-reference-only' and r['scope']=='static-owner-plan-old-shell-witness-unverified'
t=a.thickness_mm*10
assert r['datumTicks']==12345 and r['aperture']==[20000,36000,0,21000] and r['sourceHeightTicks']==26000 and r['referenceHeightTicks']==35000 and r['sourceThicknessTicks']==t
assert r['frame']['start']=={'x':8,'y':12} and r['frame']['tangent']=={'x':-1,'y':0} and r['frame']['outwardNormal']=={'x':0,'y':1}
cells=r['cells'];assert len({c['id']for c in cells})==len(cells)
boxes=[(c['rect'][0],c['rect'][1],c['rect'][2],c['rect'][3],*c['normalTicks'])for c in cells]
assert all(all(type(v)is int for v in b)and all(b[i]<b[i+1]for i in (0,2,4))for b in boxes)
def volume(b):return (b[1]-b[0])*(b[3]-b[2])*(b[5]-b[4])
def overlap(a,b):return all(min(a[i+1],b[i+1])>max(a[i],b[i])for i in(0,2,4))
assert all(not overlap(a,b)for i,a in enumerate(boxes)for b in boxes[i+1:])
roles=collections.Counter()
for c,b in zip(cells,boxes):
 roles[c['role']]+=volume(b)
 if c['role']=='authored-wall':assert c['wallId']=='front-wall-authored' and c['openingId']=='front-passage-authored' and b[4:]==(-t//2,t//2)
 else:assert 'wallId' not in c and 'openingId' not in c and b[4:]==(-800,800)
assert roles['authored-wall']==(220800000000 if t==1200 else 552000000000)
assert roles['generated-upper-reference']==(273600000000 if a.upper_cut else 288000000000)
assert not any(overlap(b,(20000,36000,0,21000,-max(t//2,800),max(t//2,800)))for b in boxes)
coords=[sorted({v for b in boxes for v in b[2*d:2*d+2]})for d in range(3)]
dims=tuple(len(c)-1 for c in coords);assert dims[0]*dims[1]*dims[2]<=400000
occupied={}
for i in itertools.product(*(range(n)for n in dims)):
 mid=tuple((coords[d][x]+coords[d][x+1])/2 for d,x in enumerate(i))
 owners=[j for j,b in enumerate(boxes)if all(b[d*2]<mid[d]<b[d*2+1]for d in range(3))]
 assert len(owners)<=1
 if owners:occupied[i]=owners[0]
assert sum((coords[0][i[0]+1]-coords[0][i[0]])*(coords[1][i[1]+1]-coords[1][i[1]])*(coords[2][i[2]+1]-coords[2][i[2]])for i in occupied)==sum(roles.values())
# Exposed boundary faces only; each grid face has at most one emitter. Orientation: +axis cyclic tangents.
faces=set();edges=collections.Counter();signed6=0;surface=0
def det(a,b,c):return a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0])
for i in occupied:
 for d in range(3):
  for sign in(-1,1):
   nb=list(i);nb[d]+=sign
   if tuple(nb)in occupied:continue
   u=(d+1)%3;v=(d+2)%3
   fixed=coords[d][i[d]+(sign>0)];uu=coords[u][i[u]:i[u]+2];vv=coords[v][i[v]:i[v]+2]
   verts=[]
   for x,y in ((0,0),(1,0),(1,1),(0,1)):
    p=[0,0,0];p[d]=fixed;p[u]=uu[x];p[v]=vv[y];verts.append(tuple(p))
   if sign<0:verts.reverse()
   key=tuple(sorted(verts));assert key not in faces;faces.add(key)
   surface+=(uu[1]-uu[0])*(vv[1]-vv[0])
   for j in range(4):edges[tuple(sorted((verts[j],verts[(j+1)%4])))]+=1
   signed6+=det(verts[0],verts[1],verts[2])+det(verts[0],verts[2],verts[3])
assert all(v==2 for v in edges.values()),'nonmanifold grid boundary edge'
assert signed6==6*sum(roles.values()),'signed boundary volume mismatch'
print(json.dumps({'state':'PURE_PLAN_GRID_BOUNDARY_AUDIT_PASS_NOT_GLB','sourceSha256':hashlib.sha256(a.plan.read_bytes()).hexdigest(),'sourceThicknessMm':a.thickness_mm,'scope':'synthetic old-domain witness; no physical/structural certification','positiveVolumeTicks3':dict(roles),'combinedBoundaryFaceCount':len(faces),'boundaryEdgeCount':len(edges),'gridSurfaceTicks2':surface,'signedVolumeTicks3':signed6//6,'negativeApertureClear':True,'noDuplicateGridFaces':True,'allGridBoundaryEdgesIncidence2':True},ensure_ascii=False,indent=2))
