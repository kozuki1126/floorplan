import pathlib,zipfile,hashlib,struct,json
import numpy as np
root=pathlib.Path('/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo')
p=root/'assets/pilots/BL008-SAR350TVC-v0.1.0-candidate.zip'
H=lambda b:hashlib.sha256(b).hexdigest()
assert H(p.read_bytes())=='ba22bdedd962fba0aa6b4356731d1c029cf3502b7a00f04dfb41b88134335b05'
aid='panasonic-sar350tvc-open-three-shelf-glass-sides'
pins={'near':'69496f02330cc5f27808a25f33c0f9e914b7744b786f85cf754bbdee39b3696f','mid':'24b784788470c4a5c226bcaab391d379f6b1fefc38c58efbfafb0b25b57b144b','far':'07f7ffa89cecd5cca0cac37cf83a75b8a52585b3ef79fe452722c54d5ecf3eca'}
rows={}
with zipfile.ZipFile(p) as z:
 for lod,sha in pins.items():
  b=z.read('candidate/'+aid+'-'+lod+'.glb');assert H(b)==sha
  if lod in ('near','far'):assert H((root/'src/assets/builtin'/(aid+'-v0.1.0-'+lod+'.glb')).read_bytes())==sha
  s=struct.unpack_from('<I',b,12)[0];g=json.loads(b[20:20+s]);bb=b[28+s:];pr=g['meshes'][0]['primitives'][0];assert g['nodes'][0]['name']=='Batch body' and g['nodes'][0]['mesh']==0 and len(g['meshes'][0]['primitives'])==1 and pr['material']==0
  def acc(i):
   a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];c={'VEC3':3,'SCALAR':1}[a['type']];dt={5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']];return np.frombuffer(bb,dtype=dt,count=a['count']*c,offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,c)
  t=acc(pr['attributes']['POSITION'])[acc(pr['indices']).ravel()].reshape(-1,3,3)
  sel=np.where((np.min(t[:,:,1],axis=1)>=.25019)&(np.max(t[:,:,1],axis=1)<=.26001)&(np.min(t[:,:,2],axis=1)>=.29999)&(np.max(t[:,:,2],axis=1)<=.30001))[0];assert len(t)==252 and sel.tolist()==[38,164]
  faces=t[sel];normal=np.cross(faces[:,1]-faces[:,0],faces[:,2]-faces[:,0]);area=np.linalg.norm(normal,axis=1)/2;assert np.all(normal[:,2]>0) and abs(area.sum()-.008722)<1e-7
  assert g['materials'][0]['name']=='White baked painted steel body' and g['materials'][1]['name']=='Dark intake recess and OFF cues'
  rows[lod]=dict(sha256=sha,targetFaces=sel.tolist(),targetBoundsGltfM=[faces.reshape(-1,3).min(0).tolist(),faces.reshape(-1,3).max(0).tolist()],targetAreaM2=float(area.sum()),otherBodyTriangles=250,targetMaterialA=0,targetMaterialBReference=1,originalSourceBinarySHA=H(bb),originalSourceGeometryUntouched=True)
print(json.dumps(dict(terminal='PASS_STATIC_SAR350TVC_EXISTING_TWO_FRONT_FASCIA_FACE_SELECTOR_ONLY',scope='Existing archived and registered source read-only, no generated variant, no render, no installation or whole visual claim.',rows=rows),indent=2))
