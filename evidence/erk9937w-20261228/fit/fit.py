"""Pinned raw ERK nominal OFF geometry-only fit, no native write, no photometry or support."""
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

E=Path('/tmp/erk9937w-actual-20261228/near.glb')
R=Path('/tmp/erk9937w-verify-actual.log')
F=Path('/tmp/efg5670w-source/fit-receipt.json')
A=Path('/tmp/cafe-p0-ambient-EFG-actual/receipt.json')
assert sha(E)=='6a1a3b17f58f9e15a62322ff9dcf2438162c9b493a08a3f220554fd120fb5d1a'
assert sha(R)=='7a5381e0f876957959cb3a92e2425033eb74ca8bd12e7719f76dedec07d0c489'
assert sha(F)=='bda7fcaa5d80202346b465e2191a98a55e201da97cd87f74bdc9004302f8858d'
assert sha(A)=='c48d062c3e6b20bdb0e4646b9e3c532ed62347abaaa786aec1dee44647793e87'
rr=json.loads(R.read_text());assert rr['terminal']=='PASS_RAW_ERK9937W_NOMINAL_OFF_BODY_AND_UNVERIFIED_STRIP_REFERENCE_ONLY'
ff=json.loads(F.read_text());assert len(ff['references'])==6
aa=json.loads(A.read_text());assert aa['terminal']=='HOLD' and aa['failure']=='genuine ambient B HOLD; no C1'
sourceG,sourceRaw=g,raw
blob=E.read_bytes();n=struct.unpack_from('<I',blob,12)[0];g=json.loads(blob[20:20+n]);raw=blob[28+n:];ET=[];ER=[]
for q in g['nodes']:
 assert not any(k in q for k in ('matrix','rotation','translation','scale','children'))
 for p in g['meshes'][q['mesh']]['primitives']:
  v=acc(p['attributes']['POSITION']);ix=acc(p['indices']).reshape(-1,3);ET.extend(v[ix]);ER.extend([g['materials'][p['material']]['name']]*len(ix))
ET=np.array(ET,dtype=float);ER=np.array(ER,dtype=object);g,raw=sourceG,sourceRaw
assert len(ET)==80 and len(set(ER))==5
assert np.max(np.abs(ET.min((0,1))-[-.604,0,-.035]))<1e-6 and np.max(np.abs(ET.max((0,1))-[.604,.095,.035]))<1e-6
# Raw local glTF +Z is authored open -Y. Rotate 180 degrees about glTF Y so +Z points toward plan -Y (actual north/customer wall).
Rmat=np.diag([-1.,1.,-1.]);assert np.linalg.det(Rmat)==1
def hit(tri,roles,o,d,maxd):
 o=np.array(o);d=np.array(d);d=d/np.linalg.norm(d)
 e1=tri[:,1]-tri[:,0];e2=tri[:,2]-tri[:,0];h=np.cross(d,e2);det=np.einsum('ij,ij->i',e1,h)
 valid=abs(det)>1e-12;inv=np.zeros(len(tri));inv[valid]=1/det[valid];s=o-tri[:,0];u=inv*np.einsum('ij,ij->i',s,h);q=np.cross(s,e1);v=inv*(q@d);t=inv*np.einsum('ij,ij->i',e2,q)
 ids=np.flatnonzero(valid&(u>=-1e-8)&(v>=-1e-8)&(u+v<=1+1e-8)&(t>=0)&(t<=maxd))
 if not len(ids):return None
 i=ids[np.argmin(t[ids])];return dict(owner=roles[i],distanceMM=float(t[i]*1000),pointWorldM=(o+t[i]*d).tolist())
coords=[(1.7,4.195),(7.4,4.195)];rows=[]
old_boxes=[]
for q in side['references']:
 old_boxes.append((q['referenceId'],*(np.array(q['conservativeWholeBoundsMmFL'])/1000.)))
for i,q in enumerate(ff['references']):
 x,z=np.array(q['planCenterMM'])/1000
 old_boxes.append((f'EFG{i+1}',np.array([x-.05,z-.05,2.585]),np.array([x+.05,z+.05,2.74])))
for x,z in coords:
 wx,wz=x-4.5,z-5.75;off=np.array([wx,2.645,wz]);asset=ET@Rmat.T+off
 a=asset.min((0,1));b=asset.max((0,1))
 assert np.max(np.abs(a-[wx-.604,2.645,wz-.035]))<1e-6 and np.max(np.abs(b-[wx+.604,2.74,wz+.035]))<1e-6
 # conservative source surface AABB intrusion count: any source triangle intersecting interior bounding box by per-axis separation. Flat surfaces included.
 hits=np.flatnonzero(np.all((hi>a+1e-6)&(lo<b-1e-6),axis=1));assert not len(hits),(x,z,[(int(i),owners[i])for i in hits[:20]])
 # Both original EFG and pendant envelopes remain unchanged.
 candlo=np.array([x-.604,z-.035,2.645]);candhi=np.array([x+.604,z+.035,2.74]);old=[]
 for id,p0,p1 in old_boxes:
  if np.all(np.minimum(candhi,p1)-np.maximum(candlo,p0)>1e-6):old.append(id)
 assert not old,old
 contact=[];orient=[]
 for dx in (-.5,0,.5):
  for dz in (-.025,0,.025):
   h=up(wx+dx,2.64,wz+dz,.11);assert h['owner']==cid and abs(h['hitFLmm']-2740)<.001,h;contact.append(h)
  # Local external -planY open side should first see the visible strip; +planY side shield blocks.
  for label,origin,direction,expected in [('towardOpenSide',(wx+dx,2.645+.06415,wz-.060),(0,0,1),'unverified_off_visible_strip_approx'),('towardRoomSide',(wx+dx,2.645+.06415,wz+.060),(0,0,-1),'white_room_side_shield_approx')]:
   h=hit(asset,ER,origin,direction,.14);assert h and h['owner']==expected,h;orient.append(dict(label=label,ray=h))
 # Nominal wall-facing geometry and source wall location, measured along plan-Y at FL2.5.
 wall=hit(T,owners,(wx,2.5,wz),(0,0,-1),1.0)
 assert wall and wall['owner']=='wall-fictional-cafe-service-redesign-kitchen-front' and abs(wall['distanceMM']-900)<.01,wall
 rows.append(dict(centerPlanMM=[round(x*1000),round(z*1000)],bboxPlanMmFL=[(candlo*1000).tolist(),(candhi*1000).tolist()],hostCeiling=cid,contactRays=contact,assetOrientationRays=orient,rawSceneInteriorAABBHits=0,oldOverlap=old,wallFaceGeometricRay=wall,wallOpeningDirectionPlanXY=[0,-1],glTFRelativeRotationYDegrees=180))
# Both candidate nominal envelopes disjoint. Actual target visibility is not claimed; separate BVH audit required before lighting.
assert rows[0]['bboxPlanMmFL'][1][0]<rows[1]['bboxPlanMmFL'][0][0]
print(json.dumps(dict(terminal='PASS_TWO_ERK_NOMINAL_OFF_GEOMETRY_ONLY_NO_SUPPORT_OR_LIGHTING',sourceGLB=sha(P),sourceProject=sha(J),sourceERK=sha(E),rawERKReceipt=sha(R),priorEFGFit=sha(F),priorAmbientHOLD=sha(A),priorPendant=sha(S),sourceTriangles=len(T),sourceLinePrimitives=len(lines),fixtureCount=len(D['fixtures']),rows=rows,scope='Nominal closed-envelope two body geometric fit and qualitative orientation only. No assembled FAD985LA exact geometry/optical aperture/illumination, support/load, mount/electric/installation/safety, native placement or source mutation. Existing ambient HOLD unchanged.'),indent=2))
