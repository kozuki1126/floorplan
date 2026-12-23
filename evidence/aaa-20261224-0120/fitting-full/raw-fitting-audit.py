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
root=next(i for i,node in enumerate(nodes) if node.get('extras',{}).get('importedAssetVerifiedPresetId')=='storeexpress-61-427-34-1-white-curtainless')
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
feet=[cast([x,-.02,z],[0,1,0])for x in(-.390,.390)for z in(-.390,.390)]
clear=[cast([0,y,.4375],[sx,0,0])for sx in(-1,1)for y in(.45,1.0,1.75)]
entries=[cast([x,y,.51],[0,0,-1])for x in(-.30,0,.30)for y in(.45,1.0,1.75)]
roofs=[cast([x,2.20,z],[0,-1,0])for x in(-.20,0,.20)for z in(-.25,0,.25)]
mv=tt[np.array(mats)=='Mirror metallic display proxy'].reshape(-1,3)*1000;cv=tt[np.array(mats)=='Neutral charcoal carpet stage'].reshape(-1,3)*1000
mirror=[cast([x,y,.0],[0,0,-1])for x in(-.20,0,.20)for y in(.65,1.2,1.75)]
checks={'fourFootContacts':all(v and abs(v['surfaceMm'][1])<.01 for v in feet),'sixClearEntry750Rays':all(v and abs(abs(v['surfaceMm'][0])-375)<.01 for v in clear),'nineEntryThroughRays':all(v and v['distanceMm']>900 for v in entries),'openRoofNineStage80Rays':all(v and abs(v['surfaceMm'][1]-80)<.01 and v['material'].startswith('Neutral charcoal') for v in roofs),'mirrorNominal500x1200x5':bool(np.max(abs(np.ptp(mv,axis=0)-[500,1200,5]))<.01),'stageNominal820x825Top80':bool(np.max(abs(np.ptp(cv,axis=0)-[820,4,825]))<.01 and abs(cv[:,1].max()-80)<.01),'nineMirrorFaceRays':all(v and abs(v['surfaceMm'][2]+420)<.01 and v['material'].startswith('Mirror metallic') for v in mirror)}
images=[]
for mi in usedMat:
 mat=j['materials'][mi];tex=mat.get('pbrMetallicRoughness',{}).get('baseColorTexture')
 if not tex:continue
 im=j['images'][j['textures'][tex['index']]['source']];v=j['bufferViews'][im['bufferView']];payload=b[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]
 dims=list(struct.unpack_from('>II',payload,16)) if payload.startswith(b'\x89PNG\r\n\x1a\n') else []
 images.append({'material':mat.get('name'),'pixels':dims,'bytes':len(payload),'sha256':hashlib.sha256(payload).hexdigest()})
checks['embeddedCarpetTexture']=len(images)==1 and images[0]['pixels']==[256,256]
result={'checks':checks,'feet':feet,'clear':clear,'entries':entries,'roofs':roofs,'mirrorExtentMm':np.ptp(mv,axis=0).tolist(),'stageCarpetExtentMm':np.ptp(cv,axis=0).tolist(),'mirrorRays':mirror,'images':images,'triangles':tri,'localSizeMm':size.tolist(),'floorExpectedMm':base,'worldMinMm':w.min(0).tolist(),'worldMaxMm':w.max(0).tolist(),'sha256':hashlib.sha256(raw).hexdigest(),'pass':bool(all(checks.values()) and tri==2428 and np.max(abs(size-np.array([870,2100,900])))<1 and abs(w[:,1].min()-base)<1 and abs(w[:,1].max()-(base+2100))<1 and abs(base)<1)}
Path('raw-fitting-audit.json').write_text(json.dumps(result,indent=2));print(result)
