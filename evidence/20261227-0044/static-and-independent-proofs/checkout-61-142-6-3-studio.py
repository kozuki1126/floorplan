"""Fixed independent neutral studio from actual raw-verified Near only.
No Blender source geometry/material mutation, no render retake/auto exposure.
Run after raw PASS: blender -b -t1 -P studio_6114263.py -- RAW OUT
"""
import bpy,sys,hashlib,json
from pathlib import Path
from mathutils import Vector
raw,out=map(Path,sys.argv[sys.argv.index('--')+1:])
assert raw.is_dir() and not out.exists()
aid='storeexpress-61-142-6-3-dark-brown-wide-showcase-closed-reference'
p=raw/(aid+'-near.glb')
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
verified=json.loads((raw/'raw-verification.json').read_text())
assert verified['assetId']==aid and verified['status']=='RAW_STATIC_NOMINAL_REFERENCE_ONLY_PASS'
assert len(verified['results'])==3 and {x['lod']for x in verified['results']}=={'near','mid','far'} and all(x['result']=='PASS'for x in verified['results'])
expected=next(x for x in verified['results']if x['lod']=='near')['sha256']
assert sha(p)==expected
out.mkdir()
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(p))
s=bpy.context.scene;meshes=[o for o in s.objects if o.type=='MESH'];assert len(meshes)==5
def snapshot():
 rows=[]
 for obj in sorted(meshes,key=lambda o:o.name):
  g=obj.data;g.calc_loop_triangles();mats=[]
  for m in g.materials:
   bs=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
   mats.append([m.name,list(bs.inputs['Base Color'].default_value),bs.inputs['Metallic'].default_value,bs.inputs['Roughness'].default_value,bs.inputs['Alpha'].default_value])
  rows.append([obj.name,[list(v.co)for v in g.vertices],[list(t.vertices)for t in g.loop_triangles],[list(a)for a in obj.matrix_world],mats])
 return hashlib.sha256(json.dumps(rows,separators=(',',':')).encode()).hexdigest()
before=snapshot()
def aim(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.mesh.primitive_plane_add(size=8,location=(0,0,-.002));plane=bpy.context.object
m=bpy.data.materials.new('Neutral reference floor');m.diffuse_color=(.25,.26,.27,1);plane.data.materials.append(m)
s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=24;s.cycles.seed=42;s.cycles.use_denoising=False
s.render.threads_mode='FIXED';s.render.threads=1
s.render.resolution_x=s.render.resolution_y=600;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG'
s.view_settings.view_transform='AgX';s.view_settings.exposure=-.25
s.world=bpy.data.worlds.new('Neutral world');s.world.use_nodes=True;bg=s.world.node_tree.nodes.get('Background')
bg.inputs[0].default_value=(.31,.32,.34,1);bg.inputs[1].default_value=.32
lights=[((2,-2.5,3.4),260,1.8),((-2,-.9,2.5),170,1.6),((.6,2.5,2.8),230,1.7)]
for pos,power,size in lights:
 bpy.ops.object.light_add(type='AREA',location=pos);o=bpy.context.object;o.data.energy=power;o.data.size=size;aim(o,(0,0,.45))
bpy.ops.object.camera_add(location=(2,-3,2));cam=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=2.2;s.camera=cam
# Side review fixed independently of observed images. Staff left display, right lower worktop.
views=[('staff-oblique',(1.7,-3.2,1.8),(0,0,.45)),('customer-oblique',(-1.7,3.2,1.8),(0,0,.45)),('staff-orthographic',(0,-3.2,.45),(0,0,.45))]
r={'scope':'exact Near GLB, independent neutral studio, dark brown exact source SKU. Whole dark customer front photo unavailable; structural control only. No optical/material calibration/support/installation/operation/registry proof.',
 'inputSHA256':expected,'rawReceiptSHA256':sha(raw/'raw-verification.json'),'geometryMaterialSHA256':before,'resolution':[600,600],'samples':24,'seed':42,'threads':1,'denoise':False,'lights':lights,'worldStrength':.32,'exposure':-.25,'cameraScaleM':2.2,'views':[]}
(out/'studio-receipt.json').write_text(json.dumps(r,indent=2)+'\n')
for name,loc,target in views:
 cam.location=loc;aim(cam,target);bpy.context.view_layer.update();assert snapshot()==before
 f=out/(name+'.png');s.render.filepath=str(f);bpy.ops.render.render(write_still=True)
 assert f.exists() and snapshot()==before and sha(p)==expected
 r['views'].append({'name':name,'location':loc,'target':target,'pngSHA256':sha(f),'bytes':f.stat().st_size,'geometryMaterialExact':True,'inputExact':True})
 (out/'studio-receipt.json').write_text(json.dumps(r,indent=2)+'\n')
