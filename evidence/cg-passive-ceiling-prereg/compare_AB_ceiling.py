"""Two-arm pre-A1 strict raw checkpoint. No A1 claim and no substituted arm."""
from pathlib import Path
import argparse,hashlib,json,struct
P=argparse.ArgumentParser();P.add_argument('--out',required=True,type=Path);a=P.parse_args()
A=a.out/'A0';B=a.out/'B'
def sha(p):
 with p.open('rb')as f:return hashlib.file_digest(f,'sha256').hexdigest()
for root in (A,B):
 r=json.loads((root/'report.json').read_bytes());assert r['arm']==root.name and r['terminal']=='PASS_PUBLIC_DOWNLOADS_RAW_COMPARE_PENDING' and r['checks'] and all(c['pass']for c in r['checks']) and not r['errors']
 for n,v in r['downloads'].items():assert sha(root/n)==v['sha256'] and (root/n).stat().st_size==v['bytes']
keys=['baseline.json','before.json','before.svg','before.dxf','before.fixtures.csv','before.zones.csv','before.specifications.csv','ordinary.glb','cg-legacy.glb','cg-omit.glb','ordinary-after.glb','after.json','after.svg','after.dxf','after.fixtures.csv','after.zones.csv','after.specifications.csv']
for n in keys:assert sha(A/n)==sha(B/n),n
assert sha(A/'cg-legacy.glb')=='6782ae7ed6a2d078a909d5c4643b121db113d3b051bd04253dc61006e9e5a663'
assert sha(A/'ordinary.glb')=='ecf4660910dd8819944d9b94ee08589304758d0c783dd23715d7ed2c3872a562'
assert sha(B/'cg-legacy-after.glb')==sha(A/'cg-legacy.glb')
assert sha(B/'cg-omit-after.glb')==sha(A/'cg-omit.glb')
def read(q):
 with q.open('rb')as f:
  magic,v,total=struct.unpack('<4sII',f.read(12));assert (magic,v,total)==(b'glTF',2,q.stat().st_size)
  n,t=struct.unpack('<II',f.read(8));assert t==0x4e4f534a;d=json.loads(f.read(n))
  n,t=struct.unpack('<II',f.read(8));assert t==0x004e4942 and f.tell()+n==total
  h=hashlib.sha256()
  for b in iter(lambda:f.read(1024*1024),b''):h.update(b)
  return d,h.hexdigest()
x,bx=read(A/'cg-legacy.glb');y,by=read(B/'cg-passive.glb');assert bx==by
cid='ceiling-fictional-cafe-morning-light-reference-v1'
ts=[(i,n)for i,n in enumerate(x['nodes'])if n.get('extras',{}).get('selectableType')=='ceiling'];assert len(ts)==1
ni,node=ts[0];assert node['extras']['selectableId']==cid and node['extras']['ceilingCutaway'] is True
mids={p['material']for p in x['meshes'][node['mesh']]['primitives']};assert len(mids)==1
mi=mids.pop();mat=x['materials'][mi];assert mat['extras']['materialDefinitionId']=='mat_ceiling_white' and mat['emissiveFactor']==[0.6583748172725346,0.5972017883558645,0.4969329950515914]
assert not mat.get('emissiveTexture') and 'KHR_materials_emissive_strength'not in mat.get('extensions',{})
assert [i for i,n in enumerate(x['nodes']) if 'mesh'in n and any(p.get('material')==mi for p in x['meshes'][n['mesh']]['primitives'])]==[ni]
assert y['materials'][mi].get('emissiveFactor',[0,0,0])==[0,0,0] and 'KHR_materials_emissive_strength'not in y['materials'][mi].get('extensions',{})
roots=[i for i,n in enumerate(y['nodes'])if 'cgExport'in n.get('extras',{})];assert len(roots)==1
assert y['nodes'][roots[0]]['extras']['cgExport'].pop('passiveCeiling')=={'policy':'passive-registered-white','changedCeilingIds':[cid],'untouchedCeilingIds':[]}
y['materials'][mi].pop('emissiveFactor',None);x['materials'][mi].pop('emissiveFactor')
assert x==y,'non-target raw JSON graph changed'
assert x['nodes'][roots[0]]['extras']['importedFixtureCount']==40
print(json.dumps({'status':'PASS_AB_RAW_PRE_A1_ONLY','A1':'not run yet','node':ni,'material':mi,'binSha256':bx,'passiveSha256':sha(B/'cg-passive.glb'),'exactCrossArmArtifacts':keys},indent=2))
