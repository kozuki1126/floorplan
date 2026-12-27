"""Independent source-free GLB material contract; not color/appearance certification."""
import json,pathlib,sys,numpy as np
from verify import read,sha
ID='storeexpress-61-829-91-1-white-flat-open-w900-h900-reference'
EXPECTED={
 'White_coated_wood':([.81,.82,.80,1],.02,.60),
 'White_melamine':([.88,.88,.85,1],.02,.38),
 'Dark_static_markers':([.018,.020,.019,1],.05,.65),
 'Satin_hardware':([.50,.52,.53,1],.75,.32),
 'White_adjuster':([.65,.67,.63,1],.03,.58)}
R=pathlib.Path(sys.argv[1]);result={}
for lod in ['near','mid','far']:
 p=R/(ID+'-'+lod+'.glb');j,b=read(p)
 assert not j.get('images') and not j.get('textures'),'no catalog imagery or external material content'
 mats={m['name']:m for m in j['materials']};assert len(mats)==len(j['materials'])==5 and set(mats)==set(EXPECTED)
 for name,m in mats.items():
  target=EXPECTED[name];q=m['pbrMetallicRoughness']
  assert np.max(np.abs(np.asarray(q['baseColorFactor'])-target[0]))<=1e-6
  assert abs(q.get('metallicFactor',1)-target[1])<=1e-6 and abs(q.get('roughnessFactor',1)-target[2])<=1e-6
  assert m.get('alphaMode','OPAQUE')=='OPAQUE' and q['baseColorFactor'][3]==1
  assert not any('texture' in k.lower() for k in q)
  assert not any('texture'in k.lower() for k in m)
  assert not m.get('emissiveFactor') or max(m['emissiveFactor'])<=1e-6
  assert not m.get('extensions',{}),'unexpected PBR extension'
 result[lod]={'sha256':sha(p),'materials':mats,'noEmbeddedImagesOrTextures':True}
(R/'material-verification.json').write_text(json.dumps({'terminal':'W900_MATERIAL_PARAMETERS_ONLY_PASS','lods':result,'scope':'authored approximate white PBR parameters, not calibrated manufacturer finish, appearance or physical load'},indent=2)+'\n')
print('W900_MATERIAL_PARAMETERS_ONLY_PASS')
