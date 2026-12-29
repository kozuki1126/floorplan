import bpy,sys,pathlib,json,hashlib
from mathutils import Vector
P=pathlib.Path
bpy.ops.wm.read_factory_settings(use_empty=True)
p=P('/tmp/mugi-flow-cg')
def owner(o):
 while o:
  if 'selectableId' in o:return o['selectableId']
  o=o.parent
 return None
def bb(objs):
 v=[tuple(o.matrix_world@v.co) for o in objs if o.type=='MESH' for v in o.data.vertices];return [[min(q[i]for q in v),max(q[i]for q in v)]for i in range(3)]
bpy.ops.import_scene.gltf(filepath=str(p/'current-cg.glb'))
bpy.context.view_layer.update();src=list(bpy.context.scene.objects);g={}
for o in src:
 if o.type=='MESH':g.setdefault(owner(o)or'__arch__',[]).append(o)
for i,obs in g.items():
 print('ROW',i,len(obs),bb(obs))
print('ARCH')
for o in g['__arch__']:
 if o.parent and o.parent.parent is None or 'Ceiling' in o.name or 'Shell' in o.name:print(o.name, o.parent.name if o.parent else '', bb([o]))
paths=[next(P('/tmp/mbco4me-reuse/revision-raw').glob('*near.glb')), next((p/'mbkh/raw').glob('*near.glb')),next(P('/tmp/mbrc-mt18-ref/v2').glob('*near.glb'))]
for path in paths:
 pre=set(bpy.context.scene.objects);bpy.ops.import_scene.gltf(filepath=str(path));bpy.context.view_layer.update();obs=set(bpy.context.scene.objects)-pre;print('MODEL',path.name,bb(obs),[(o.name,o.type)for o in obs if o.parent not in obs])
