"""Independent new target-only ceiling geometry/material proof, no actual render."""
import pathlib,sys,json,numpy as np
from verify import read,sha,walk,scene_roots,bbox,tris,matrix,assert_near
P=pathlib.Path(__file__).resolve().parent
project,glb,out=map(pathlib.Path,sys.argv[1:]);d=json.loads(project.read_text())
assert sha(project) in {'6ecfe2f4bc02e9c2ccdaa4c9dc61aa6be6993cf356b8298d6a0e5c1d5685a602','8f59e0b0ec55312fae2c43b0e269faa9b831c7ae7cfa2aaa3f55208d99db36c3','530069e45e531c78c892612228c96b62b2c8bdaeee57dfeccb0e3ae9bbfb59d1','56557e6d7ec132e4b7744a74bdb7d9809b0d6b497296b19385f3abde2b19d8e7','c620934407d40e2fb8a1a50345a115cf5d7edff507323480f6f88d1027e8e275'}
c=d['ceilings'][0];assert len(d['ceilings'])==1 and d['viewSettings']['layers']['ceilings'] is True
assert c=={'id':'ceiling-fictional-cafe-morning-light-reference-v1','name':'主天井（架空意匠参考・FL2740）','levelId':'level_ground','x':0,'y':0,'width':9,'depth':11.5,'elevation':2.74,'thickness':.06,'materialId':'mat_ceiling_white','locked':False}
srcmat=next(m for m in d['materials']if m['id']==c['materialId']);assert srcmat['baseColor']=='#f5f3ed' and srcmat['roughness']==.92 and srcmat['metalness']==0 and srcmat['opacity']==1
j,b=read(glb);matches=[(i,n,m)for i,n,m,pa in walk(j,scene_roots(j))if n.get('extras',{}).get('selectableType')=='ceiling']
assert len(matches)==1
i,n,world=matches[0];e=n['extras'];assert e['selectableId']==c['id'] and e['ceilingCutaway'] is True
assert n['name']=='Ceiling_主天井_架空意匠参考_FL2740_' and not n.get('children') and 'mesh'in n
t,material_rows,mesh_count=tris(j,b,[i],world@np.linalg.inv(matrix(n)));assert mesh_count==1 and len(t)==12
lo,hi=bbox(t);assert_near(lo,[-4.5,2.74,-5.75],1e-6,'ceiling bbox min');assert_near(hi,[4.5,2.80,5.75],1e-6,'ceiling bbox max')
corner_set=set(tuple(x)for x in np.rint(t.reshape(-1,3)*1000).astype(int));expected={(x,y,z)for x in [-4500,4500]for y in [2740,2800]for z in [-5750,5750]}
assert corner_set==expected
norm=np.cross(t[:,1,:]-t[:,0,:],t[:,2,:]-t[:,0,:]);length=np.linalg.norm(norm,axis=1);assert np.min(length)>0;norm/=length[:,None]
assert np.all(np.max(np.abs(norm),axis=1)>.999999)
faces={}
for ax in range(3):
 for sign in [-1,1]:
  ix=np.where(norm[:,ax]*sign>.999999)[0];assert len(ix)==2
  expect=hi[ax]if sign>0 else lo[ax]
  assert np.max(np.abs(t[ix,:,ax]-expect))<1e-6
  faces[f'{ax}:{sign}']=float((length[ix]/2).sum())
# Source material must be 1 genuine opaque ceiling material with source role and expected base/emission.
prims=j['meshes'][n['mesh']]['primitives'];matids={p['material']for p in prims};assert len(matids)==1
mat=j['materials'][next(iter(matids))];props=mat['pbrMetallicRoughness'];ext=mat.get('extras',{})
assert mat['name']==srcmat['name'] and ext.get('materialDefinitionId')==c['materialId']
def lin(n):
 v=n/255;return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
def rgb(h):return [lin(int(h[k:k+2],16))for k in (1,3,5)]
assert_near(props.get('baseColorFactor',[1,1,1,1]),[*rgb(srcmat['baseColor']),1],1e-6,'source ceiling baseColorFactor')
assert props.get('metallicFactor',1)==0 and props.get('roughnessFactor',1)==1
assert mat.get('alphaMode','OPAQUE')=='OPAQUE' and mat.get('doubleSided') is True
assert ext.get('architecturalMicroSurface')=='eggshell'
assert 'baseColorTexture' in props and 'metallicRoughnessTexture' in props and 'normalTexture' in mat
# Three r185 MeshStandardMaterial default emissiveIntensity=1.0; source Math.max(default,0.1)
# therefore emits factor #d4cbbb linear and strength1 (no emissive-strength extension).
assert_near(mat.get('emissiveFactor',[0,0,0]),rgb('#d4cbbb'),1e-6,'source soffit self-fill')
assert mat.get('extensions',{}).get('KHR_materials_emissive_strength',{}).get('emissiveStrength',1)==1
out.write_text(json.dumps({'terminal':'ONE_SOURCE_AUTHORED_CEILING_RAW_PASS_ONLY','projectSha256':sha(project),'glbSha256':sha(glb),'ceilingId':c['id'],'node':n['name'],'triangles':len(t),'cornerCount':len(corner_set),'bboxMeters':[lo.tolist(),hi.tolist()],'faceAreasM2':faces,'sourceMaterial':srcmat,'exportMaterial':mat,'scope':'synthetic ceiling finish only, no structural/installation/fire/MEP/photometric approval; pre-existing source soffit emissive fill is not real light'},ensure_ascii=False,indent=2)+'\n')
print('ONE_SOURCE_AUTHORED_CEILING_RAW_PASS_ONLY')
