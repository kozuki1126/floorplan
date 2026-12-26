"""Run only in authorized isolated Blender CPU1 slot. One fixed image per SKU.
No app source, raw GLB, material, registry, existing proof or source image edit.
Use verify_catalog_thumb.py --preflight beforehand; do not retry a failed SKU.
"""
import bpy,sys,json,math,hashlib
from pathlib import Path
from mathutils import Vector
root,pins,out=map(lambda p:Path(p).resolve(),sys.argv[sys.argv.index('--')+1:])
assert root.is_dir() and pins.is_file() and not out.exists()
spec=json.loads(pins.read_text());r=spec['recipe'];assert len(spec['items'])==3
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
for k,v in spec['sourcePins'].items():assert sha(root/k)==v,k
for item in spec['items']:
 p=root/item['nearPath'];assert p.stat().st_size==item['nearBytes'] and sha(p)==item['nearSHA'],item['id']
out.mkdir()
receipt={'status':'RUNNING','pinsSHA256':sha(pins),'scope':spec['scope'],'blenderVersion':bpy.app.version_string,'recipe':r,'items':[]}
def save():
 (out/'render-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
save()
def aim(obj,t):obj.rotation_euler=(Vector(t)-obj.location).to_track_quat('-Z','Y').to_euler()
def snapshot(meshes):
 rows=[]
 for o in sorted(meshes,key=lambda x:x.name):
  g=o.data;g.calc_loop_triangles()
  mats=[]
  for m in g.materials:
   assert m.use_nodes and not any(n.type=='TEX_IMAGE' for n in m.node_tree.nodes),m.name
   bs=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
   # Preserve every scalar and vector default input, plus wiring and render flags.
   inputs=[]
   for i in bs.inputs:
    if not hasattr(i,'default_value'):continue
    v=i.default_value
    inputs.append([i.identifier,list(v) if hasattr(v,'__len__') else v])
   mats.append([m.name,inputs,[(l.from_node.name,l.from_socket.identifier,l.to_node.name,l.to_socket.identifier) for l in m.node_tree.links],list(m.diffuse_color),m.use_backface_culling])
  rows.append([o.name,[list(v.co) for v in g.vertices],[list(t.vertices) for t in g.loop_triangles],[list(a) for a in o.matrix_world],
   [list(v.normal) for v in g.vertices],[int(p.material_index) for p in g.polygons],mats])
 return hashlib.sha256(json.dumps(rows,separators=(',',':')).encode()).hexdigest()
try:
 for item in spec['items']:
  p=root/item['nearPath']
  bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(p))
  s=bpy.context.scene;bpy.context.view_layer.update()
  meshes=[o for o in s.objects if o.type=='MESH']
  for o in meshes:o.data.calc_loop_triangles()
  assert len(meshes)==item['materials'] and sum(len(o.data.loop_triangles) for o in meshes)==item['tri']
  before=snapshot(meshes)
  points=[o.matrix_world@v.co for o in meshes for v in o.data.vertices]
  mn=[min(v[i] for v in points) for i in range(3)];mx=[max(v[i] for v in points) for i in range(3)]
  bounds=[1000*(mx[i]-mn[i]) for i in range(3)]
  assert max(abs(a-b) for a,b in zip(bounds,item['closedMm']))<.01 and abs(mn[2]*1000)<.01,(item['id'],bounds)
  az,el=map(math.radians,(r['azimuthDeg'],r['elevationDeg']))
  direction=Vector((math.sin(az)*math.cos(el),-math.cos(az)*math.cos(el),math.sin(el)))
  right=Vector((0,0,1)).cross(direction).normalized();up=direction.cross(right).normalized()
  xx=[v.dot(right) for v in points];yy=[v.dot(up) for v in points]
  w,h=max(xx)-min(xx),max(yy)-min(yy)
  # Camera center calculated in the orthogonal projection plane; do not transform any source mesh.
  depth=sum((mn[i]+mx[i])/2*direction[i] for i in range(3))
  target=right*((min(xx)+max(xx))/2)+up*((min(yy)+max(yy))/2)+direction*depth
  loc=target+direction*5
  bpy.ops.object.camera_add(location=loc);cam=bpy.context.object
  cam.data.type='ORTHO';cam.data.ortho_scale=max(w,h)/r['projectedMaxSpanFraction'];cam.data.clip_start=.01;cam.data.clip_end=50;aim(cam,target);s.camera=cam
  s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=r['samples'];s.cycles.seed=r['seed'];s.cycles.use_denoising=r['denoise']
  s.render.threads_mode='FIXED';s.render.threads=r['threads'];s.render.resolution_x=s.render.resolution_y=r['sourceRawResolution'];s.render.resolution_percentage=100
  s.render.film_transparent=True;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.image_settings.color_depth='8';s.render.image_settings.compression=15
  s.render.use_stamp=False;s.view_settings.view_transform=r['viewTransform'];s.view_settings.exposure=r['exposure']
  s.world=bpy.data.worlds.new('Catalog neutral reference world');s.world.use_nodes=True
  bg=s.world.node_tree.nodes.get('Background');bg.inputs[0].default_value=r['worldColor'];bg.inputs[1].default_value=r['worldStrength']
  for pos,power,size in r['lights']:
   bpy.ops.object.light_add(type='AREA',location=pos);o=bpy.context.object;o.data.energy=power;o.data.size=size;aim(o,((mn[0]+mx[0])/2,(mn[1]+mx[1])/2,(mn[2]+mx[2])/2))
  # No floor/props/source photos; actual alpha from the exact static asset alone.
  bpy.context.view_layer.update()
  assert [o.name for o in s.objects if o.type=='MESH']==[o.name for o in meshes]
  assert snapshot(meshes)==before and sha(p)==item['nearSHA']
  f=out/(item['id']+'.raw.png');s.render.filepath=str(f);bpy.ops.render.render(write_still=True)
  assert f.is_file() and snapshot(meshes)==before and sha(p)==item['nearSHA']
  receipt['items'].append({'id':item['id'],'nearSHA':sha(p),'geometryMaterialSHA256':before,'geometryMaterialUnchanged':True,'meshCount':len(meshes),'triangles':item['tri'],
   'worldBoundsMm':bounds,'floorMm':mn[2]*1000,'cameraPosition':list(loc),'cameraTarget':list(target),'cameraRight':list(right),'cameraUp':list(up),'orthoScale':cam.data.ortho_scale,
   'projectedSpanM':[w,h],'rawPNG':f.name,'rawSHA256':sha(f),'rawBytes':f.stat().st_size,'face':item['face']})
  save()
 receipt['status']='RENDER_COMPLETE_NOT_ADMISSION';save()
except Exception as e:
 receipt['status']='HOLD_RENDER_FAILURE';receipt['error']=str(e);save();raise
