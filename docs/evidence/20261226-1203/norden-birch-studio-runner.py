"""Exact untextured NORDEN 804.238.83 studio two independent views.
No source or renderer geometry change, no new material. Blender CPU only.
"""
import sys,json,hashlib
from pathlib import Path
import bpy
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:];assert len(args)==2
raw=Path(args[0]).resolve();out=Path(args[1]).resolve();assert not out.exists();out.mkdir()
asset='ikea-norden-80423883-birch-one-leaf-reference';path=raw/(asset+'-near.glb')
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(path)=='2c04509039c776df1d9720a2ad638427ccf020f3a9325712ecf5189cd6b43423'
audit=json.loads((raw/'independent-raw-audit.json').read_text());assert audit['status']=='PASS_RAW_STATIC_REFERENCE_ONLY' and audit['rows'][0]['sha256']==sha(path)
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(path));sc=bpy.context.scene
sc.unit_settings.system='METRIC';sc.unit_settings.scale_length=1
meshes=[o for o in sc.objects if o.type=='MESH'];assert len(meshes)==5
def geometry():
 rows=[]
 for o in sorted(meshes,key=lambda x:x.name):
  g=o.data;g.calc_loop_triangles();rows.append({'name':o.name,'vertices':[list(v.co)for v in g.vertices],'indices':[list(t.vertices)for t in g.loop_triangles],'matrix':[list(a)for a in o.matrix_world],'materials':[m.name for m in g.materials]})
 return hashlib.sha256(json.dumps(rows,separators=(',',':')).encode()).hexdigest()
before=geometry();matread={}
for o in meshes:
 for mat in o.data.materials:
  bs=next(n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED');assert not any(bs.inputs[n].is_linked for n in ('Base Color','Roughness','Metallic','Normal'))
  matread[mat.name]={'baseColor':list(bs.inputs['Base Color'].default_value),'roughness':float(bs.inputs['Roughness'].default_value),'metallic':float(bs.inputs['Metallic'].default_value)}
assert set(matread)=={'solid_birch_panel_proxy','solid_birch_underframe_drawer_proxy','birch_plywood_side_proxy','fiberboard_bottom_proxy','hardware_neutral_proxy'}
def aim(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.mesh.primitive_plane_add(size=5,location=(0,0,-.002));plane=bpy.context.object
f=bpy.data.materials.new('Neutral reference studio floor');f.diffuse_color=(.23,.24,.25,1);plane.data.materials.append(f)
sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=32;sc.cycles.seed=42;sc.cycles.use_denoising=False;sc.render.threads_mode='FIXED';sc.render.threads=2
sc.render.resolution_x=sc.render.resolution_y=600;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG';sc.view_settings.view_transform='AgX';sc.view_settings.exposure=-.25
sc.world=bpy.data.worlds.new('Neutral light studio');sc.world.use_nodes=True;bg=sc.world.node_tree.nodes.get('Background');bg.inputs[0].default_value=(.31,.32,.34,1);bg.inputs[1].default_value=.32
lights=[((1.5,-2.0,2.3),180,1.4),((-1.2,-.4,1.5),100,1.3),((.5,2.0,1.9),140,1.2)]
for pos,power,size in lights:
 bpy.ops.object.light_add(type='AREA',location=pos);o=bpy.context.object;o.data.energy=power;o.data.size=size;aim(o,(0,0,.4))
bpy.ops.object.camera_add(location=(1.6,-2.1,1.35));cam=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=1.48;sc.camera=cam
views=[('open-front',(1.6,-2.1,1.35),(0,0,.36)),('folded-rear',(-1.5,2.1,.67),(0,0,.37))]
receipt={'scope':'actual independent Blender CPU reference, untextured color/shape proxy, not manufacturer optical/structural/install approval','inputSHA256':sha(path),'geometrySHA256':before,'sourceMaterialReadback':matread,'render':{'size':[600,600],'samples':32,'seed':42,'denoise':False,'threads':2,'worldStrength':.32,'lights':lights,'exposure':-.25,'cameraProjection':'orthographic','scale':1.48},'views':[]}
for key,loc,target in views:
 cam.location=loc;aim(cam,target);bpy.context.view_layer.update();assert geometry()==before
 png=out/(key+'.png');assert not png.exists();sc.render.filepath=str(png);bpy.ops.render.render(write_still=True)
 assert png.exists() and geometry()==before and sha(path)==receipt['inputSHA256']
 receipt['views'].append({'name':key,'cameraLocation':list(loc),'cameraTarget':list(target),'pngSHA256':sha(png),'bytes':png.stat().st_size,'geometryExact':True,'inputExact':True})
 (out/'studio-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
