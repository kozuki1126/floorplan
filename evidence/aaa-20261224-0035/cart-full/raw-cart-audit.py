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
root=next(i for i,node in enumerate(nodes) if node.get('extras',{}).get('importedAssetVerifiedPresetId')=='yamato-pvn901ec100')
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
feet=[cast([x,-.02,z],[0,1,0])for x in(-.2445,.2445)for z in(-.1865,.1865)]
wheel=tt[np.array(mats)=='Dark static wheel tread'].reshape(-1,3)
wheelGroups=[]
for sx in(-1,1):
 for sz in(-1,1):
  a=wheel[(wheel[:,0]*sx>0)&(wheel[:,2]*sz>0)]*1000
  wheelGroups.append({'side':[sx,sz],'extentMm':np.ptp(a,axis=0).tolist(),'pass':bool(np.max(abs(np.ptp(a,axis=0)-[32,100,100]))<.01)})
upper=[cast([x,.78,z],[0,-1,0])for x in(-.178,.178)for z in(-.20,.0,.15)]
lower=[cast([x,.25,z],[0,-1,0])for x in(-.178,.178)for z in(-.15,0,.13)]
empties=[cast([0,.78,z],[0,-1,0])for z in(-.145,.0,.105)]
handle=[cast([x,.98,.2705],[0,-1,0])for x in(-.19,0,.19)]
rearArms=[cast([x,.25,.172],[0,-1,0])for x in(-.192,.192)]
frontArms=[cast([x,.21,-.1865],[0,-1,0])for x in(-.192,.192)]
checks={'lowerRearArms':all(v and 223<v['surfaceMm'][1]<228 and v['material'].startswith('Silver powder') for v in rearArms),'lowerFrontArms':all(v and 175<v['surfaceMm'][1]<202 and v['material'].startswith('Silver powder') for v in frontArms),'fourWheelContacts':all(v and abs(v['surfaceMm'][1])<.01 for v in feet),'nominal100x32FourWheels':all(v['pass']for v in wheelGroups),'sixUpperSupportRays':all(v and abs(v['surfaceMm'][1]-751)<.05 and v['material'].startswith('Silver powder') for v in upper),'sixLowerSupportRays':all(v and abs(v['surfaceMm'][1]-226)<.05 and v['material'].startswith('Silver powder') for v in lower),'threeActualEmptyOpenings':all(v is None or v['surfaceMm'][1]<400 for v in empties),'handle951ThreeRays':all(v and abs(v['surfaceMm'][1]-951)<.01 and v['material'].startswith('Dark molded') for v in handle)}
result={'checks':checks,'feet':feet,'wheelGroups':wheelGroups,'upper':upper,'lower':lower,'empties':empties,'handle':handle,'rearArms':rearArms,'frontArms':frontArms,'triangles':tri,'localSizeMm':size.tolist(),'floorExpectedMm':base,'worldMinMm':w.min(0).tolist(),'worldMaxMm':w.max(0).tolist(),'sha256':hashlib.sha256(raw).hexdigest(),'pass':bool(all(checks.values()) and tri==3128 and np.max(abs(size-np.array([521,951,571])))<1 and abs(w[:,1].min()-base)<1 and abs(w[:,1].max()-(base+951))<1 and abs(base)<1)}
Path('raw-cart-audit.json').write_text(json.dumps(result,indent=2));print(result)
