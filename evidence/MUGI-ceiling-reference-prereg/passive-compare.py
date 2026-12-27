"""Exact source B legacy/passive material-only comparison, no geometry delta."""
from pathlib import Path
import hashlib,json,sys,struct
L,P=map(Path,sys.argv[1:]);H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();cid='ceiling-fictional-bakery-mugi-reference-v1'
def read(p):
 b=p.read_bytes();magic,ver,total=struct.unpack_from('<4sII',b);assert (magic,ver,total)==(b'glTF',2,len(b));n,t=struct.unpack_from('<II',b,12);assert t==0x4e4f534a;j=json.loads(b[20:20+n]);ln,k=struct.unpack_from('<II',b,20+n);assert k==0x004e4942 and 28+n+ln==len(b);return j,b[28+n:]
a,ab=read(L);b,bb=read(P);assert ab==bb
matches=[(i,n)for i,n in enumerate(a['nodes'])if n.get('extras',{}).get('selectableType')=='ceiling'];assert len(matches)==1 and matches[0][1]['extras']['selectableId']==cid
node,n=matches[0];assert n['extras']['ceilingCutaway'] is True
mids={x['material']for x in a['meshes'][n['mesh']]['primitives']};assert len(mids)==1;mid=mids.pop();m=a['materials'][mid];assert m['extras']['materialDefinitionId']=='mat_ceiling_white'and m['emissiveFactor']==[0.6583748172725346,0.5972017883558645,0.4969329950515914]and not m.get('emissiveTexture')and 'KHR_materials_emissive_strength'not in m.get('extensions',{})
assert [i for i,x in enumerate(a['nodes'])if 'mesh'in x and any(q.get('material')==mid for q in a['meshes'][x['mesh']]['primitives'])]==[node]
assert b['materials'][mid].get('emissiveFactor',[0,0,0])==[0,0,0] and 'KHR_materials_emissive_strength'not in b['materials'][mid].get('extensions',{})
roots=[i for i,x in enumerate(b['nodes'])if 'cgExport'in x.get('extras',{})];assert len(roots)==1
expected={'policy':'passive-registered-white','changedCeilingIds':[cid],'untouchedCeilingIds':[]};assert b['nodes'][roots[0]]['extras']['cgExport'].pop('passiveCeiling')==expected
b['materials'][mid].pop('emissiveFactor',None);a['materials'][mid].pop('emissiveFactor');assert a==b
print(json.dumps({'terminal':'MUGI_NEW_CEILING_PASSIVE_MATERIAL_ONLY_EXACT','legacySHA':H(L),'passiveSHA':H(P),'binSHA':hashlib.sha256(ab).hexdigest(),'sourceCeilingId':cid,'node':node,'material':mid,'evidence':expected},indent=2))
