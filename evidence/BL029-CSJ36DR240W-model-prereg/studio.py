#!/usr/bin/env python3
"""Exact source model studio only, CPU1 isolated; no physical surface or actual installation claim."""
import bpy,sys,json,hashlib,struct
from pathlib import Path
from mathutils import Vector
P=Path(sys.argv[sys.argv.index('--')+1]);proof=Path(sys.argv[sys.argv.index('--')+2]);mode=sys.argv[sys.argv.index('--')+3]
assert mode in ('front-top','rear-top')
ID='citizen-csj36dr240w-closed-off-reference';glb=P/f'{ID}-near.glb';H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
r=json.loads(proof.read_bytes());assert r['terminal']=='CSJ36DR240W_RAW_CLOSED_OFF_REFERENCE_PASS_ONLY'and r['assetId']==ID
row=next(x for x in r['lods']if x['lod']=='near');assert row['sha256']==H(glb)and row['triangles']==1092 and row['draws']==4
dst=P/f'studio-{mode}.png';receipt=P/f'studio-{mode}.json';assert not dst.exists()and not receipt.exists()
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(glb));s=bpy.context.scene
meshes=[o for o in s.objects if o.type=='MESH'];assert len(meshes)==4
bpy.context.view_layer.update()
for o in meshes:o.data.calc_loop_triangles()
assert sum(len(o.data.loop_triangles)for o in meshes)==1092
p=[o.matrix_world@v.co for o in meshes for v in o.data.vertices]
bb=[min(v[k]for v in p)*1000 for k in range(3)]+[max(v[k]for v in p)*1000 for k in range(3)]
assert max(abs(a-b)for a,b in zip(bb,[-139,-200,0,139,197.5,108]))<.05,(mode,bb)
mats={m.name:m for o in meshes for m in o.data.materials}
assert set(mats)=={'white_coated_shell_proxy','white_closed_drawer_face_proxy','silver_center_lock_proxy','dark_rubber_and_lock_proxy'}
read={}
for k,m in mats.items():
 bs=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED');read[k]={'rgb':list(bs.inputs['Base Color'].default_value)[:3],'metallic':float(bs.inputs['Metallic'].default_value),'roughness':float(bs.inputs['Roughness'].default_value),'alpha':float(bs.inputs['Alpha'].default_value)};assert read[k]['alpha']==1
# Explicit neutral studio-only ground (not authored installation host or included in model).
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.003));floor=bpy.context.object;floor.name='CG_ONLY_neutral_studio_backdrop';m=bpy.data.materials.new('CG_ONLY_studio_backdrop');m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(.12,.135,.14,1);bs.inputs['Roughness'].default_value=.7;floor.data.materials.append(m)
def aim(o,t):o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
target=(0,-.00125,.054)
loc=(.55,-.88,.51)if mode=='front-top'else(-.55,.88,.51)
bpy.ops.object.camera_add(location=loc);cam=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=.64;aim(cam,target);s.camera=cam
lights=[((-.55,-.65,.85),25,.45),((.75,-.2,.55),16,.40),((0,.75,.85),30,.45)]
for pos,power,sz in lights:
 bpy.ops.object.light_add(type='AREA',location=pos);o=bpy.context.object;o.data.energy=power;o.data.shape='RECTANGLE';o.data.size=sz;o.data.size_y=sz*1.25;aim(o,target)
if s.world is None:s.world=bpy.data.worlds.new('CG_ONLY_neutral_studio_world')
s.world.use_nodes=True;bg=s.world.node_tree.nodes.get('Background');bg.inputs[0].default_value=(.18,.18,.18,1);bg.inputs[1].default_value=.30
s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=48;s.cycles.seed=17;s.cycles.use_adaptive_sampling=False;s.cycles.use_denoising=False
s.render.threads_mode='FIXED';s.render.threads=1;s.render.resolution_x=s.render.resolution_y=640;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB';s.render.image_settings.color_depth='8';s.render.film_transparent=False
s.view_settings.view_transform='AgX';s.view_settings.look='None';s.view_settings.exposure=0;s.view_settings.gamma=1
s.render.filepath=str(dst);bpy.ops.render.render(write_still=True)
img=dst.read_bytes();assert img[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack_from('>II',img,16)==(640,640)and img[24:26]==bytes([8,2]) and H(glb)==row['sha256']
receipt.write_text(json.dumps({'terminal':'CSJ36DR240W_ACTUAL_STUDIO_CAPTURE_ONLY_VISUAL_REVIEW_PENDING','scope':'analytic model closed empty OFF, nominal shell 278x395x108 including rubber feet, estimated 2.5mm lock projection beyond body; no mounting or physical occupied assurance. Neutral studio ground/light not actual support/electrical/installation data','rawSha':H(glb),'actualImportedTriangles':1092,'actualImportedBoundsMm':bb,'materialReadback':read,'mode':mode,'imageSha256':H(dst),'imageBytes':len(img),'profile':{'camera':loc,'target':target,'ortho':.64,'resolution':[640,640],'samples':48,'seed':17,'threads':1,'denoise':False,'adaptive':False,'lights':lights},'reviewCriteria':'white cabinet proportions, genuine closed drawer perimeter recess, centered lock, dark low feet/contact, rear slot and hole recess visual proxy, no added money/keys/operation. Source white rear only detail photo, no whole quality claim'},indent=2))
