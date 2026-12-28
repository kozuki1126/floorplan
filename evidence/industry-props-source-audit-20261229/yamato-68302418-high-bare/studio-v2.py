#!/usr/bin/env python3
"""Actual 2-view studio diagnostic only after independent raw gate PASS.
Usage: blender -b --factory-startup -t 1 --python studio.py -- <raw_dir> <fresh_render_dir>
No geometry regeneration, existing near.blend is opened. Neutral studio plane/light/camera only.
"""
import bpy,math,pathlib,json,sys,hashlib
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:];root=pathlib.Path(args[0]);out=pathlib.Path(args[1])
if out.exists():raise SystemExit('fresh output')
proof=json.loads((root/'raw-verification.json').read_text())
if proof['terminal']!='BARE_HIGH_STAND_RAW_NOMINAL_REFERENCE_PASS_ONLY':raise SystemExit('raw HOLD')
near=next(x for x in proof['rows'] if x['lod']=='near')
if hashlib.sha256((root/'yamato-68302418-high-bare-near.glb').read_bytes()).hexdigest()!=near['sha256']:raise SystemExit('raw drift')
out.mkdir()
# Import the exact independently verified GLB, not a separate approximate mesh.
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(root/'yamato-68302418-high-bare-near.glb'))
objs=[o for o in bpy.context.scene.objects if o.type=='MESH']
if len(objs)!=1:raise SystemExit('asset roster')
asset=objs[0]
coords=[asset.matrix_world@v.co for v in asset.data.vertices]
mn=[min(p[i] for p in coords) for i in range(3)];mx=[max(p[i] for p in coords) for i in range(3)]
if any(abs(a-b)>.0001 for a,b in zip(mn+mx,[-.258,-.1895,0,.258,.1895,.546])):raise SystemExit('Blender reimport exact bbox')
sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=48;sc.cycles.use_denoising=False;sc.render.threads_mode='FIXED';sc.render.threads=1
sc.render.resolution_x=640;sc.render.resolution_y=640;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG'
sc.world=bpy.data.worlds.new('neutral studio');sc.world.use_nodes=True;sc.world.node_tree.nodes.get('Background').inputs['Color'].default_value=(.18,.18,.18,1);sc.world.node_tree.nodes.get('Background').inputs['Strength'].default_value=.35
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.0003));plane=bpy.context.object;plane.name='STUDIO_ONLY_ground'
m=bpy.data.materials.new('studio neutral');m.use_nodes=True;m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.28,.28,.28,1);m.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.58;plane.data.materials.append(m)
def aim(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def light(name,pos,w,size):
 d=bpy.data.lights.new(name,'AREA');d.energy=w;d.shape='DISK';d.size=size;o=bpy.data.objects.new(name,d);sc.collection.objects.link(o);o.location=pos;aim(o,(0,0,.28))
light('soft key',(-1.2,-1.7,2.2),180,1.2)
light('neutral fill',(1.4,-.2,1.3),105,.95)
light('rim',(0,1.5,1.8),180,1.1)
d=bpy.data.cameras.new('fixed studio');d.type='ORTHO';d.ortho_scale=.85;o=bpy.data.objects.new('fixed studio',d);sc.collection.objects.link(o);sc.camera=o
rows=[]
for name,pos in [('front',(0,-1.55,.68)),('oblique',(1.08,-1.48,1.04))]:
 o.location=pos;aim(o,(0,0,.27));p=out/(name+'.png');sc.render.filepath=str(p);bpy.ops.render.render(write_still=True);raw=p.read_bytes();rows.append({'name':name,'camera':list(pos),'sha256':hashlib.sha256(raw).hexdigest(),'bytes':len(raw)})
(out/'receipt.json').write_text(json.dumps({'terminal':'BARE_HIGH_STAND_STUDIO_DIAGNOSTIC_ONLY_VISUAL_REVIEW_REQUIRED','sourceGLBSHA':near['sha256'],'reimportMinM':mn,'reimportMaxM':mx,'sourceGeometryUnchanged':True,'samples':48,'size':[640,640],'renderer':'Cycles CPU1','nativeDenoising':False,'captureScope':'raw noisy studio diagnostic; prior native OIDN unavailable HOLD retained','rows':rows,'physicalAdmission':False},indent=2)+'\n')
