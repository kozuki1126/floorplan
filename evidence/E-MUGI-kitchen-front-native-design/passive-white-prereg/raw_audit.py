#!/usr/bin/env python3
"""Independent actual gate, run only after source-only candidate is approved."""
import argparse,hashlib,json,struct
from pathlib import Path
P=argparse.ArgumentParser()
for name in ('A0','B','A1','B_legacy','ordinary_A0','ordinary_B','ordinary_A1','project_A0','project_B','project_A1'):
    P.add_argument(name,type=Path)
a=P.parse_args()
E='f0651b954cf332577229a14ef039c3f2b4b0f08271a2751ce82e10889d8b6541'
source='28d550e18ba202a99c0064eac0415dd5b1c18ec9110626aea927bb61039ecbdc'
cid='ceiling-fictional-cafe-morning-light-reference-v1'
def digest(p):
    with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def read(p):
    with p.open('rb') as f:
        magic,ver,total=struct.unpack('<4sII',f.read(12));assert (magic,ver,total)==(b'glTF',2,p.stat().st_size)
        n,t=struct.unpack('<II',f.read(8));assert t==0x4e4f534a
        j=json.loads(f.read(n))
        n,t=struct.unpack('<II',f.read(8));assert t==0x004e4942 and f.tell()+n==total
        h=hashlib.sha256()
        for b in iter(lambda:f.read(1024*1024),b''):h.update(b)
        return j,h.hexdigest()
# Current controls run in fresh independent browser sessions, exact source import each.
assert digest(a.A0)==digest(a.B_legacy)==digest(a.A1)==E,'historical E legacy or fresh A0/A1 byte HOLD'
assert digest(a.ordinary_A0)==digest(a.ordinary_B)==digest(a.ordinary_A1)=='f1aae038942c38b2d374b2c582e44b4fcd3067ef8f459aeeeb43d925cc2cdc41','ordinary byte HOLD'
assert digest(a.project_A0)==digest(a.project_B)==digest(a.project_A1)==source,'source identity HOLD (source fixture file lineage required)'
A,ab=read(a.A0);B,bb=read(a.B);assert ab==bb,'BIN byte HOLD'
target=[(i,n) for i,n in enumerate(A['nodes']) if n.get('extras',{}).get('selectableType')=='ceiling']
assert len(target)==1 and target[0][1]['extras']['selectableId']==cid
node,record=target[0];assert record['extras']['ceilingCutaway'] is True
primitives=A['meshes'][record['mesh']]['primitives'];mids={p['material'] for p in primitives};assert len(mids)==1
mid=mids.pop();material=A['materials'][mid];assert material['extras']['materialDefinitionId']=='mat_ceiling_white'
assert material['emissiveFactor']==[0.6583748172725346,0.5972017883558645,0.4969329950515914]
assert not material.get('emissiveTexture') and 'KHR_materials_emissive_strength' not in material.get('extensions',{})
owners=[i for i,n in enumerate(A['nodes']) if 'mesh' in n and any(p.get('material')==mid for p in A['meshes'][n['mesh']]['primitives'])]
assert owners==[node], 'target material owner HOLD'
# GLTFExporter canonical black removes emissiveFactor (default [0,0,0]).
assert B['materials'][mid].get('emissiveFactor',[0,0,0])==[0,0,0]
assert 'KHR_materials_emissive_strength' not in B['materials'][mid].get('extensions',{})
expected={'policy':'passive-registered-white','changedCeilingIds':[cid],'untouchedCeilingIds':[]}
roots=[i for i,n in enumerate(B['nodes']) if 'cgExport' in n.get('extras',{})]
assert len(roots)==1 and B['nodes'][roots[0]]['extras']['cgExport'].pop('passiveCeiling')==expected
# Only two explicitly declared semantic edits, exact everything else including numbers,
# array order, source IDs, binary geometry/image bytes, other emitters and extensions.
B['materials'][mid].pop('emissiveFactor',None);A['materials'][mid].pop('emissiveFactor')
assert A==B,'non-target JSON graph modification HOLD'
assert any(n.get('extras',{}).get('selectableId')=='wall-fictional-cafe-E-kitchen-front-authored' for n in A['nodes']), 'KPA2 authored wall missing'
assert any(n.get('extras',{}).get('selectableId')=='opening-fictional-cafe-E-kitchen-clear-passage' for n in A['nodes']), 'KPA2 authored opening missing'
print(json.dumps({'status':'PASS_RAW_PASSIVE_CEILING_ONLY','legacySha256':E,'passiveSha256':digest(a.B),'ordinarySha256':digest(a.ordinary_B),'sourceSha256':source,'binSha256':ab,'node':node,'material':mid,'fixtureCount':A['nodes'][roots[0]]['extras']['importedFixtureCount'],'evidence':expected},indent=2))
