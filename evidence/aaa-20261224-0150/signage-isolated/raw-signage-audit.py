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
root=next(i for i,node in enumerate(nodes) if node.get('extras',{}).get('importedAssetVerifiedPresetId')=='first-comabo-cm691-yellow-open')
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
 i=np.where(good)[0][r[good].argmin()];return {'distanceMm':float(r[i]*1000),'surfaceMm':((o+r[i]*d)*1000).tolist(),'material':mats[i]}
feet=[cast([x,-.02,z],[0,1,0])for x in(-.100,.100)for z in(-.181,.181)]
k=.165/.887;norm=(1+k*k)**.5;up=np.array([0,1/norm,-k/norm]);normal=np.array([0,k/norm,1/norm])
scr=tt[np.array(mats)=='Dark powered-off LCD glass'].reshape(-1,3);ext=[np.ptp(scr[:,0])*1000,np.ptp(scr@up)*1000,np.ptp(scr@normal)*1000]
zhi=.775;zlo=zhi-.408/norm;zc=(zhi+zlo)/2;center=np.array([0,zc,.190-k*zc-.008])
face=[cast(center+up*y+np.array([x,0,0])+normal*.130,-normal)for x in(-.095,0,.095)for y in(-.17,0,.17)]
handle=[cast([x,.835,.25],[0,0,-1])for x in(-.035,0,.035)]
footnotches=[cast([x,.018,.25],[0,0,-1])for x in(-.03,0,.03)]
frame=[cast([x,.55,.25],[0,0,-1])for x in(-.145,.145)]
basePlate=cast([0,.09,0],[0,-1,0])
checks={'fourGroundContactSamples':all(v and abs(v['surfaceMm'][1])<.01 for v in feet),'nominalScreen228x408InSlopedPlane':bool(np.max(abs(np.array(ext)-[228,408,4]))<.01),'nineActualScreenFaceRays':all(v and v['material'].startswith('Dark powered-off') for v in face),'threeCarryOpeningRays':all(v is None for v in handle),'threeBottomFootNotchRays':all(v is None for v in footnotches),'bothMoldedFrontFrameSides':all(v and v['material'].startswith('Yellow molded') for v in frame),'bottomStabilizerPlate':basePlate is not None and basePlate['material'].startswith('Dark gray')}
result={'checks':checks,'feet':feet,'screenExtentLocalMm':ext,'faceRays':face,'handleRays':handle,'footNotches':footnotches,'frameRays':frame,'base':basePlate,'triangles':tri,'localSizeMm':size.tolist(),'floorExpectedMm':base,'worldMinMm':w.min(0).tolist(),'worldMaxMm':w.max(0).tolist(),'sha256':hashlib.sha256(raw).hexdigest(),'pass':bool(all(checks.values()) and tri==2116 and np.max(abs(size-np.array([330,887,380])))<1 and abs(w[:,1].min()-base)<1 and abs(w[:,1].max()-(base+887))<1 and abs(base)<1)}
Path('raw-signage-audit.json').write_text(json.dumps(result,indent=2));print(result)
