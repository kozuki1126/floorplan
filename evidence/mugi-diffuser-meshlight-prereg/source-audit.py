"""Exact native GLB source roles and angular emitting-area calculation; no Blender."""
import json,struct,hashlib,math
from pathlib import Path
import numpy as np
G=Path('/tmp/mugi-xfx-reference-actual/B/cg-passive.glb');S=Path('/tmp/mugi-xfx-reference-prereg/source-proof.json');R=Path('/tmp/mugi-xfx-presentation-actual/receipt.json')
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
assert H(G)=='b3ff51d1d05c8f04f1559daf1c99e697373e34ef67d6ab5007385090fbcf72b6'
with G.open('rb')as f:
 magic,ver,size=struct.unpack('<4sII',f.read(12));assert magic==b'glTF'and ver==2
 n,k=struct.unpack('<II',f.read(8));j=json.loads(f.read(n));n,k=struct.unpack('<II',f.read(8));raw=f.read(n)
p=json.loads(S.read_text());r=json.loads(R.read_text());assert p['manufacturerNominalReference']['eachCCTK']==5000 and p['manufacturerNominalReference']['eachLumens']==5200
mat=j['materials'][266];assert mat['name']=='Milky polycarbonate inactive diffuser' and 'emissiveFactor' not in mat and 'extensions'not in mat and mat['pbrMetallicRoughness']['roughnessFactor']>.44
users=[]
for i,n in enumerate(j['nodes']):
 if 'mesh'in n and any(q.get('material')==266 for q in j['meshes'][n['mesh']]['primitives']):
  assert n['mesh']==1007 and n['extras']['selectableId'].startswith('fixture-fictional-bakery-mugi-xfx-')
  users.append({'node':i,'owner':n['extras']['selectableId']})
assert len(users)==12 and {x['owner']for x in users}=={x['id']for x in p['rows']}
q=j['meshes'][1007]['primitives'][0];assert q['material']==266 and q['mode']==4
def acc(i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];dt={5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']];nc={'VEC3':3,'SCALAR':1}[a['type']];ofs=v.get('byteOffset',0)+a.get('byteOffset',0);assert v.get('byteStride',np.dtype(dt).itemsize*nc)==np.dtype(dt).itemsize*nc
 return np.frombuffer(raw,dtype=dt,count=a['count']*nc,offset=ofs).reshape(-1,nc)
v=acc(q['attributes']['POSITION']).astype(float);idx=acc(q['indices']).ravel().reshape(-1,3);t=v[idx];cr=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);ar=np.linalg.norm(cr,axis=1)/2;normal=cr/np.linalg.norm(cr,axis=1)[:,None];use=-normal[:,1]>.5
assert len(idx)==212 and int(use.sum())==112 and np.isfinite(normal).all()
# Native front correction rotates around GLTF Y only, so vertical normals remain exact.
parents={c:i for i,n in enumerate(j['nodes'])for c in n.get('children',[])}
for u in users:
 i=u['node'];M=np.eye(4)
 while True:
  n=j['nodes'][i];assert not any(k in n for k in ('translation','rotation','scale'))
  if 'matrix'in n: M=np.array(n['matrix']).reshape(4,4,order='F')@M
  if i not in parents:break
  i=parents[i]
 assert np.max(abs(M[:3,:3]@np.array([0,1,0])-np.array([0,1,0])))<1e-12 and np.max(abs(M[:3,:3].T@M[:3,:3]-np.eye(3)))<1e-12
 u['worldGLTFCenter']=M[:3,3].tolist()
A=float(ar[use].sum());P=36.;oldArea=1.210*.076
lights=next(x for x in r['arms']if x['arm']=='B')['sceneLights'];proxy=[x for x in lights if x['name'].startswith('PRESENTATION_ONLY__')]
assert len(proxy)==12 and all(x['energy']==36 and x['shape']=='RECTANGLE'and abs(x['size']-1.210)<1e-6 and abs(x['sizeY']-.076)<1e-6 and x['color']==[1,1,1]for x in proxy)
result={'terminal':'PASS_STATIC_DIFFUSER_SOURCE_ROLE_AND_RADIANCE_MODEL_ONLY','sourceGLBSHA':H(G),'sourceProofSHA':H(S),'priorActualReceiptSHA':H(R),'rawMaterialIndex':266,'material':mat,'users':users,'sourceMesh':1007,'triangleCountEach':212,'emittingTrianglesEach':112,'emittingTriangleIndices':np.flatnonzero(use).tolist(),'emittingAreaM2Each':A,'fullDiffuserAreaM2Each':float(ar.sum()),'downwardPredicate':'outward world geometric normal dot down >0.5, front side only','oldAnalyticAreaM2':oldArea,'oldProxyPowerW':P,'oldAnalyticRadianceNominal':P/(math.pi*oldArea),'candidateMeshRadianceNominal':P/(math.pi*A),'nominalTotalProxyPower':12*P,'manufacturerReference':p['manufacturerNominalReference'],'scope':'equivalent illustrative renderer flux model, not measured photometry, electrical watts, manufacturer SPD, IES or real lux; source native fixtures remain OFF'}
print(json.dumps(result,indent=2))
