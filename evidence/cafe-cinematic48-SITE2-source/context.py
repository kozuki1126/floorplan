"""Future Blender adapter only, not executed by static source plan. Old EX1 geometry/material authoring exact."""
import pathlib,hashlib,json,types
P=pathlib.Path;D=P(__file__).parent;h=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
OLD=P('/tmp/E-MUGI-kitchen-front-native-design/exterior-prereg/exterior-site-context.py')
assert h(OLD)=='0fd766e8d49541d4162afb84f139d619d9c914b39ed76c8195fc826c4a00e08d'
LINEAGE=P('/tmp/cafe-xfx3-mode-aware-lineage-actual.json')
assert h(LINEAGE)=='abb902e2e126b289c3b0d088e43f3df307774e004caead10436d2702e95f3bb8'
l=json.loads(LINEAGE.read_text());assert l['meshNodeCount']==1086 and l['sourceTriangleMeshNodes']==1083 and l['sourceLineMeshNodes']==3 and l['actualTriangleCount']==191222 and l['importedFingerprint']=='32673ce4b56e8580a563ae0eaafa89a3cf5cf7852b99612ca4ee64afd22b12e1'
s=OLD.read_text();assert s.count('len(sourceBounds)==1104')==1;s=s.replace('len(sourceBounds)==1104','len(sourceBounds)==1086').replace('actual E KPA2 source mesh-bearing node count','actual current XFX3 source mode-aware mesh-bearing node count').replace('KPA2_EX1_','CINE48_SITE2_')
m=types.ModuleType('cinema48_context_adapter');exec(compile(s,str(OLD),'exec'),m.__dict__)
def realize(imported,base):
 import bpy
 descriptor=json.loads((D/'descriptor.json').read_text());static=json.loads((D/'static.json').read_text());assert static['terminal']=='PASS_CINEMATIC48_SITE2_STATIC_GEOMETRY_REFERENCE_ONLY' and h(D/'descriptor.json')=='f183dc3e9bd110ed9e5c8cde422421337640e9c43ea2373e3e1e42083a63ed5c' and h(D/'static.json')=='592f90f727e808f5e22de6bcc6bea725e4d671fa8e2c2af77f130797653654ed'
 frozen=base.digest(imported);assert frozen==l['importedFingerprint']
 objs,receipt=m.realize(imported,descriptor);assert len(objs)==6 and receipt['sourceAabbPairChecks']==6516 and all(abs(x)<.01 for x in receipt['signedSlabSupportAndApproachGapMm']) and sum(x['triangles']for x in receipt['actualContext'])==74 and base.digest(imported)==frozen
 return objs,receipt
