#!/usr/bin/env python3
"""V2 exact observed importer-name correction only; V1 first HOLD retained."""
import pathlib,hashlib,ast
P=pathlib.Path;H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
prev=P('/tmp/mugi-glass-closure-roughness-driver-v1.py');rd=P('/tmp/mugi-glass-closure-importer-readback-v1.py')
assert H(prev)=='82bae8d8986d6cfe0c45b0395874af11fd1032acc456964fff22191a8d45056a'
assert H(rd)=='9399ac499ed34cbb2bb6b44ffd073ad74cc35495020b4f183083dd2aada57ebb'
def compose(p,end):
 t=p.read_text();assert t.count(end)==1
 env={};exec(compile(t.replace(end,'composed=s'),str(p),'exec'),env);return env['composed']
s=compose(prev,"exec(compile(s,str(old),'exec'),{'__name__':'__main__','__file__':str(old)})")
readback=compose(rd,"exec(compile(s,str(env['old']),'exec'),{'__name__':'__main__','__file__':str(env['old'])})")
start="mat=target.material_slots[0].material\n# Original strict failure stays preserved:"
stop="(out/'importer-readback.json').write_text"
assert readback.count(start)==readback.count(stop)==1
diag=readback[readback.index(start):readback.index(stop)]
marker="mat=target.material_slots[0].material;assert mat.name=='透明ガラス' and mat.use_nodes and mat.node_tree is not None"
assert s.count(marker)==1
s=s.replace(marker,diag+r"""
# Compare the full fresh graph/bindings/readback with the exact real diagnostic. No regex or tolerance.
pinnedReadback=pathlib.Path('/tmp/mugi-glass-closure-importer-readback-actual-v1/importer-readback.json')
assert H(pinnedReadback)=='c87541e4e57c0c98292257bf2bac0d9dd25d8c686ba3bc5403ffbeaefa697f6a'
expectedReadback=json.loads(pinnedReadback.read_text())
assert json.loads(json.dumps(r,ensure_ascii=False))==expectedReadback,'fresh exact importer diagnostic differs'
assert r['originalPreflightConjuncts']=={'originalNameExact':False,'useNodes':True,'nodeTreePresent':True,'uniqueTargetObjectSlot':True,'uniqueTargetMeshMaterialSlot':True,'uniquePrincipled':True,'uniqueRoughnessSocket':True,'roughnessUnlinked':True,'roughnessF32Source012':True}
assert r['targetMatName']=='透明ガラス.002' and r['materialUsersRNA']==1
assert [(q['rawMaterial'],q['rawMesh'],q['rawNode'],q['actualSlots'][0]['actualMaterialName'])for q in bindings]==[(180,186,197,'透明ガラス'),(182,191,205,'透明ガラス.001'),(200,815,837,'透明ガラス.002')]
allMats=[bpy.data.objects[q['actualObjectName']].material_slots[0].material for q in bindings]
assert len({m.as_pointer()for m in allMats})==3 and all(m is not None for m in allMats) and allMats[2]==mat
assert all(bpy.data.objects[q['actualObjectName']] in imported and q['actualSlotCount']==1 for q in bindings)
proof['exactImporterReadbackV2']={'sha256':H(pinnedReadback),'freshReadback':json.loads(json.dumps(r,ensure_ascii=False)),'threeDisjointMaterialPointers':True}
mat=target.material_slots[0].material;assert mat.name=='透明ガラス.002' and mat.use_nodes and mat.node_tree is not None
""")
ast.parse(s)
exec(compile(s,str(prev),'exec'),{'__name__':'__main__','__file__':'/tmp/mugi-xfx-crop-convergence-v2-prereg/studio.py'})
