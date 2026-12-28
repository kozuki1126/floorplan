"""Static six nominal ceiling reservation arithmetic and source-native host geometry only.
No placement/native writes/light simulation/support/load/fire/electric claims.
"""
from pathlib import Path
import json,hashlib,struct,math,numpy as np
P=Path('/tmp/offline-cg-result-xfx3-off-passive-v1/worker/offline-diagnostic.glb')
J=Path('/tmp/cafe-p0-ceil1-xfx3-native-source/cafe-P0-CEIL1-XFX3-off-reference.floorplan.json')
S=Path('/tmp/cafe-p0-dining-pendant-source/cafe-p0-dining-pendant.cg-reference.json')
sha=lambda x:hashlib.sha256(x.read_bytes()).hexdigest()
assert sha(P)=='88ba7c09f2f5820cac7f1ffb84ff758eb904099a9132c6bcd7a6124c9d8defc0'
assert sha(J)=='c6a7a620c9a3081c91dd5becc7720b82d54da035b1cfee9a50133730572029e8'
assert sha(S)=='45cafd845d46ebccc956009be81b8fdc87f366f3b3a14377ec0a4c2df65b21d0'
D=json.loads(J.read_text());side=json.loads(S.read_text());assert len(D['fixtures'])==34 and len(D['ceilings'])==1 and len(side['references'])==4
ceiling=D['ceilings'][0];cid=ceiling['id'];assert cid=='ceiling-fictional-cafe-P0-service-reference-v1' and ceiling['elevation']==2.74 and ceiling['thickness']==.06 and [ceiling['x'],ceiling['y'],ceiling['width'],ceiling['depth']]==[0,0,9,11.5]
b=P.read_bytes();n=struct.unpack_from('<I',b,12)[0];g=json.loads(b[20:20+n]);raw=b[28+n:]
def acc(i):
 a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];dt=np.dtype({5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[a['componentType']]);k={'SCALAR':1,'VEC3':3}[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);return np.ndarray((a['count'],k),dtype=dt,buffer=raw,offset=o,strides=(v.get('byteStride',dt.itemsize*k),dt.itemsize)).copy()
def matrix(q):
 if 'matrix'in q:return np.array(q['matrix']).reshape(4,4).T
 a=np.eye(4);x,y,z,w=q.get('rotation',[0,0,0,1]);a[:3,:3]=np.array([[1-2*y*y-2*z*z,2*x*y-2*z*w,2*x*z+2*y*w],[2*x*y+2*z*w,1-2*x*x-2*z*z,2*y*z-2*x*w],[2*x*z-2*y*w,2*y*z+2*x*w,1-2*x*x-2*y*y]])@np.diag(q.get('scale',[1,1,1]));a[:3,3]=q.get('translation',[0,0,0]);return a
T=[];owners=[];lines=[]
def walk(i,M,owner=None):
 q=g['nodes'][i];M=M@matrix(q);owner=q.get('extras',{}).get('selectableId',owner)
 if 'mesh'in q:
  for pr in g['meshes'][q['mesh']]['primitives']:
   if pr.get('mode',4)!=4:
    assert pr.get('mode')==1;lines.append(dict(node=i,mesh=q['mesh'],mode=1));continue
   p=acc(pr['attributes']['POSITION']);ix=acc(pr['indices']).reshape(-1,3)if 'indices'in pr else np.arange(len(p)).reshape(-1,3);v=(np.c_[p,np.ones(len(p))]@M.T)[:,:3]
   T.extend(v[ix]);owners.extend([owner]*len(ix))
 for k in q.get('children',[]):walk(k,M,owner)
for i in g['scenes'][0]['nodes']:walk(i,np.eye(4))
T=np.array(T);owners=np.array(owners,dtype=object);lo=T.min(1);hi=T.max(1)
assert (owners==cid).sum()==12
ct=T[owners==cid];assert abs(ct[:,:,1].min()-2.74)<1e-6 and abs(ct[:,:,1].max()-2.8)<1e-6
def up(x,y,z,maxdist):
 # exact vertical rays through XZ triangle projection; positive Y direction
 a=T[:,0];c=T[:,2];bb=T[:,1];den=(bb[:,2]-c[:,2])*(a[:,0]-c[:,0])+(c[:,0]-bb[:,0])*(a[:,2]-c[:,2]);valid=np.abs(den)>1e-14
 u=np.zeros(len(T));v=np.zeros(len(T));u[valid]=((bb[valid,2]-c[valid,2])*(x-c[valid,0])+(c[valid,0]-bb[valid,0])*(z-c[valid,2]))/den[valid];v[valid]=((c[valid,2]-a[valid,2])*(x-c[valid,0])+(a[valid,0]-c[valid,0])*(z-c[valid,2]))/den[valid]
 yy=u*a[:,1]+v*bb[:,1]+(1-u-v)*c[:,1];ii=np.flatnonzero(valid&(u>=-1e-8)&(v>=-1e-8)&(u+v<=1+1e-8)&(yy>=y)&(yy<=y+maxdist))
 assert len(ii)>0,(x,y,z,maxdist)
 i=ii[np.argmin(yy[ii])];return dict(triangle=int(i),owner=owners[i],hitFLmm=float(yy[i]*1000))
# Staggered dining edges, not a native lighting plan.
coords=[(3.45,6.00),(3.45,8.20),(3.45,10.40),(6.60,5.10),(6.60,7.45),(6.60,9.80)]
rows=[]
for x,z in coords:
 # plan to glTF world centered in native footprint
 wx,wz=x-4.5,z-5.75
 a=np.array([wx-.05,2.585,wz-.05]);b=np.array([wx+.05,2.74,wz+.05])
 assert x-.05>=0 and x+.05<=9 and z-.05>3.25 and z+.05<=11.5
 # Strict positive-volume interaction of raw source triangles bounding boxes within candidate interior below ceiling contact.
 # Triangle AABB overlap is conservative, not structural fixture adequacy.
 hit=np.flatnonzero(np.all((hi>a+1e-6)&(lo<b-1e-6),axis=1))
 assert len(hit)==0,(x,z,[(int(i),owners[i])for i in hit[:20]])
 rays=[]
 for dx,dz in [(0,0)]+[(.04*math.cos(t*math.pi/4),.04*math.sin(t*math.pi/4))for t in range(8)]:
  r=up(wx+dx,2.58,wz+dz,.18);assert r['owner']==cid and abs(r['hitFLmm']-2740)<.001,(x,z,r)
  rays.append(r)
 # Original four unregistered decorative pendant reference conservative whole box; no product pose changes.
 pend=[]
 for q in side['references']:
  p0,p1=np.array(q['conservativeWholeBoundsMmFL'])/1000.
  if all(min(v,w)-max(u,t)>0 for u,v,t,w in zip([x-.05,z-.05,2.585],[x+.05,z+.05,2.74],p0,p1)):pend.append(q['referenceId'])
 assert not pend
 rows.append(dict(planCenterMM=[round(x*1000),round(z*1000)],bottomFLmm=2585,topFLmm=2740,hostCeilingID=cid,sourceTriangleAABBOccupiedInteriorHits=0,sourceVerticalCeilingContactRays=rays,oldPendantOverlap=[]))
zones=[z for z in D['zones'] if z['kind']=='dining']
assert len(zones)==2
zones+=[dict(name='authored central aisle reference, not native corridor/safety',x=4.15,y=5.7,width=1.75,depth=4.8)]
cov=[]
for z in zones:
 nx,ny=math.ceil(z['width']/.25),math.ceil(z['depth']/.25)
 pts=[(z['x']+(i+.5)*z['width']/nx,z['y']+(j+.5)*z['depth']/ny)for i in range(nx)for j in range(ny)]
 ds=[min(math.hypot(x-u,y-v)for u,v in coords)for x,y in pts]
 for fl in (0,.75):
  for ang in (65,83):
   r=(2.585-fl)*math.tan(math.radians(ang/2));count=sum(v<=r for v in ds)
   cov.append(dict(zone=z['name'],planeFLmm=int(fl*1000),angleFullDegrees=ang,nominalCircleRadiusMM=r*1000,gridPoints=len(ds),insideOneCircle=count,ratio=count/len(ds)))
table=[]
for z in [q for q in D['fixtures'] if q['id'].endswith('-t') and 'seat' in q['id']]:
 pts=[(z['x']+(i+.5)*z['width']/3,z['y']+(j+.5)*z['depth']/3)for i in range(3)for j in range(3)]
 ds=[min(math.hypot(x-u,y-v) for u,v in coords) for x,y in pts]
 table.append(dict(tableId=z['id'],points=9,withinHalfAngle65=sum(v<=(2.585-.75)*math.tan(math.radians(65/2))for v in ds),withinBeam83=sum(v<=(2.585-.75)*math.tan(math.radians(83/2))for v in ds)))
print(json.dumps(dict(terminal='PASS_NOMINAL_CEILING_REFERENCE_GEOMETRY_AND_CIRCLE_ARITHMETIC_ONLY_NOT_NATIVE_OR_LIGHTING',sourceGLB=sha(P),sourceProject=sha(J),priorPendantReference=sha(S),sourceTriangles=len(T),sourceLinePrimitives=len(lines),sourceCeilingTriangles=12,references=rows,coverageArithmetic=cov,tableArithmetic=table,scope='6 geometry-only nominal rectangles/circle comparison, no photometry/actual lumens/lux/installation/support/electric/safety/placement; source original unchanged'),ensure_ascii=False,indent=2))
