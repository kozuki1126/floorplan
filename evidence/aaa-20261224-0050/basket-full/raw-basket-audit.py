import numpy as np,struct,json,hashlib,sys
from pathlib import Path
p=Path(sys.argv[1] if len(sys.argv)>1 else 'export.glb');raw=p.read_bytes();n=struct.unpack_from('<I',raw,12)[0];j=json.loads(raw[20:20+n]);b=raw[20+n+8:]
typ={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}
def acc(i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];dt=np.dtype(typ[a['componentType']]);nc={'SCALAR':1,'VEC3':3}[a['type']];off=v.get('byteOffset',0)+a.get('byteOffset',0)
 return np.ndarray((a['count'],nc),dtype=dt,buffer=b,offset=off,strides=(v.get('byteStride',dt.itemsize*nc),dt.itemsize)).copy()
nodes=j['nodes'];parents={child:i for i,node in enumerate(nodes) for child in node.get('children',[])}
def local(n):
 if 'matrix'in n:return np.array(n['matrix']).reshape(4,4).T
 assert not n.get('rotation') and not n.get('translation') and not n.get('scale'),n
 return np.eye(4)
def world(i):
 m=local(nodes[i]);return world(parents[i])@m if i in parents else m
root=next(i for i,node in enumerate(nodes) if node.get('extras',{}).get('importedAssetVerifiedPresetId')=='yamato-sl20-red-darkgray-folded')
sel=nodes[root]['extras']['selectableId'];meshids=[i for i,node in enumerate(nodes) if node.get('extras',{}).get('selectableId')==sel and 'mesh' in node]
pts=[];localpts=[];mats=[];usedMat=set();tri=0;darkFrontArea=0.;darkBackArea=0.;darkMaterials=[]
for i in meshids:
 for prim in j['meshes'][nodes[i]['mesh']]['primitives']:
  xyz=acc(prim['attributes']['POSITION']).astype(float);ind=acc(prim['indices']).ravel() if 'indices'in prim else np.arange(len(xyz));xyz=xyz[ind];tri+=len(xyz)//3
  wp=(world(i)@np.c_[xyz,np.ones(len(xyz))].T).T[:,:3]
  lp=(np.linalg.inv(world(root))@np.c_[wp,np.ones(len(wp))].T).T[:,:3]
  pts.append(wp*1000);localpts.append(lp*1000)
  name=j['materials'][prim['material']].get('name','') if 'material'in prim else ''
  mats.extend([name]*len(lp.reshape(-1,3,3)))
  if 'material' in prim:usedMat.add(prim['material'])
  if 'control' in name.lower() or 'window' in name.lower():
   darkMaterials.append(name);ts=lp.reshape(-1,3,3);mid=ts.mean(axis=1);normal=np.cross(ts[:,1]-ts[:,0],ts[:,2]-ts[:,0])
   darkFrontArea+=float(np.abs(normal[mid[:,2]<-.20,2]).sum()/2);darkBackArea+=float(np.abs(normal[mid[:,2]>.20,2]).sum()/2)
w=np.concatenate(pts);l=np.concatenate(localpts);size=l.max(0)-l.min(0);base=nodes[root]['extras']['importedAssetWorldBaseElevationMm']
tt=l.reshape(-1,3,3)/1000
tt=tt*np.array([-1,1,-1])
e1=tt[:,1]-tt[:,0];e2=tt[:,2]-tt[:,0]
def cast(o,d):
 o=np.array(o);d=np.array(d);p=np.cross(d,e2);det=(e1*p).sum(1);ok=abs(det)>1e-12
 inv=np.divide(1,det,out=np.zeros_like(det),where=ok);v=o-tt[:,0];u=(v*p).sum(1)*inv;q=np.cross(v,e1);w=(d*q).sum(1)*inv;r=(e2*q).sum(1)*inv
 good=ok&(u>=-1e-6)&(w>=-1e-6)&(u+w<=1+1e-6)&(r>1e-7)
 if not good.any():return None
 i=np.where(good)[0][r[good].argmin()];return {'surfaceMm':((o+r[i]*d)*1000).tolist(),'material':mats[i]}
lod="near"
feet=[cast([0,-.02,z],[0,1,0])for z in(-.135,.135)]+[cast([x,-.02,0],[0,1,0])for x in(-.210,.210)]
nx={'near':11,'mid':8,'far':8}[lod];ns={'near':8,'mid':6,'far':5}[lod];ny=3 if lod!='far' else 2
longholes=[];shortholes=[]
for j in range(ny):
 y=.012+.215*(j+.5)/ny;hw=.215+.038*(y-.012)/.215;hd=.140+.038*(y-.012)/.215
 for i in range(nx):
  x=(2*(i+.5)/nx-1)*(hw-.015)
  for sz in(-1,1):longholes.append(cast([x,y,sz*.24],[0,0,-sz]))
 for i in range(ns):
  z=(2*(i+.5)/ns-1)*(hd-.015)
  for sx in(-1,1):shortholes.append(cast([sx*.31,y,z],[-sx,0,0]))
bx={'near':10,'mid':8,'far':6}[lod];by={'near':7,'mid':5,'far':4}[lod]
floorholes=[cast([(2*(i+.5)/bx-1)*.207,.18,(2*(j+.5)/by-1)*.132],[0,-1,0])for i in range(bx)for j in range(by)]
handles=[cast([x,.27,z],[0,-1,0])for x in(-.213,.213)for z in(-.10,0,.10)]
handleGap=[cast([0,.27,z],[0,-1,0])for z in(-.158,.158)]
checks={'twoSeparateHandleHingeGaps':all(v is None or not v['material'].startswith('Dark gray') for v in handleGap),'fourBottomRimContacts':all(v and abs(v['surfaceMm'][1])<.01 for v in feet),'allLongSideSlotCenterRaysOpen':all(v is None for v in longholes),'allShortSideSlotCenterRaysOpen':all(v is None for v in shortholes),'allBottomGridCenterRaysOpen':all(v is None for v in floorholes),'twoFoldedHandleSixRays':all(v and 237<v['surfaceMm'][1]<240 and v['material'].startswith('Dark gray') for v in handles)}
result={'checks':checks,'feet':feet,'sideHoleCount':len(longholes)+len(shortholes),'sideHitCount':sum(v is not None for v in longholes+shortholes),'bottomHoleCount':len(floorholes),'bottomHitCount':sum(v is not None for v in floorholes),'handles':handles,'handleGap':handleGap,'triangles':tri,'localSizeMm':size.tolist(),'floorExpectedMm':base,'worldMinMm':w.min(0).tolist(),'worldMaxMm':w.max(0).tolist(),'sha256':hashlib.sha256(raw).hexdigest(),'pass':bool(all(checks.values()) and tri==8956 and np.max(abs(size-np.array([510,240,360])))<1 and abs(w[:,1].min()-base)<1 and abs(w[:,1].max()-(base+240))<1 and abs(base-850)<1)}
Path('raw-basket-audit.json').write_text(json.dumps(result,indent=2));print(result)
