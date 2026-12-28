"""SAR-V660K standalone OFF two fixed visual diagnostics, CPU1 only. Source actual raw pin.
blender -b -t 1 --factory-startup --python studio.py -- front|oblique NEAR.glb RAW.json OUT.png
"""
import bpy,sys,json,hashlib
from pathlib import Path
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
a=sys.argv[sys.argv.index('--')+1:];assert len(a)==4
view,glb,rec,out=a;assert view in ('front','oblique');glb,rec,out=map(Path,(glb,rec,out));assert not out.exists() and not out.with_suffix('.json').exists()
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();GS='c6319f8f308f9bb9d8c1b6ff427b16ec5f8e3eb190a244e28fc1193fb4d2b615';RS='08bfa66e6da4d9b6e555552432b6e1fedb0dfeb07d17b885f3d50c64a0432463'
assert sha(glb)==GS and sha(rec)==RS;r=json.loads(rec.read_text());assert r['terminal']=='PASS_RAW_SAR_V660K_NOMINAL_D650_DRAWING_D670_OFF_EMPTY_REFERENCE_ONLY_NOT_ADOPTED'
q=next(x for x in r['results']if x['lod']=='near');assert q['sha256']==GS and q['triangles']==4332 and q['draws']==5 and q['off']
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(glb));s=bpy.context.scene
objs=[o for o in s.objects if o.type=='MESH'];assert len(objs)==5 and not [o for o in s.objects if o.type=='LIGHT']
for o in objs:o.data.calc_loop_triangles()
assert sum(len(o.data.loop_triangles)for o in objs)==4332
mats={a.material.name:a.material for o in objs for a in o.material_slots}
assert set(mats)=={'white_cabinet_approx','white_shelf_approx','grey_trim_support_approx','dark_vent_and_display_approx','side_transparency_proxy'}
for n,m in mats.items():
 p=next(q for q in m.node_tree.nodes if q.type=='BSDF_PRINCIPLED');assert p.inputs['Emission Strength'].default_value==0 and not p.inputs['Emission Strength'].is_linked
 assert abs(p.inputs['Alpha'].default_value-(.27 if n=='side_transparency_proxy'else 1.))<1e-6 and not p.inputs['Alpha'].is_linked
def signature():
 return [(o.name,tuple(v for r in o.matrix_world for v in r),[(tuple(v.co),tuple(v.normal))for v in o.data.vertices],[tuple(p.vertices)for p in o.data.polygons],[m.material.name for m in o.material_slots]) for o in sorted(objs,key=lambda x:x.name)]
before=signature();target=(0.,-.01,.825)
eye,expected={'front':((0.,-3.6,1.65),[103.44489796,108.43806546,103.44489796,112.0888223]),'oblique':((2.1,-3.6,1.8),[88.81138102,79.19394591,88.81138102,83.52511875])}[view]
def point(o):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
cam=bpy.data.cameras.new('Fixed SAR OFF reference');co=bpy.data.objects.new('Fixed SAR OFF reference',cam);s.collection.objects.link(co);co.location=eye;point(co);cam.type='ORTHO';cam.ortho_scale=2.45;s.camera=co
def area(name,loc,power,size):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.size=size;o=bpy.data.objects.new(name,d);s.collection.objects.link(o);o.location=loc;point(o)
area('External studio key',(1.4,-2.5,3.0),95,2.0);area('External studio fill',(-1.8,-2.,1.4),50,1.8);area('External studio rim',(.9,2.2,2.5),75,2.0)
# Neutral world-only backdrop; no actual luminaire illumination and no ground-plane horizon artifact.
s.world=bpy.data.worlds.new('Neutral studio backdrop');s.world.use_nodes=True;bg=s.world.node_tree.nodes.get('Background');bg.inputs[0].default_value=(.35,.35,.35,1);bg.inputs[1].default_value=.4
s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=64;s.cycles.seed=660;s.cycles.use_denoising=False;s.cycles.use_adaptive_sampling=False
s.render.threads_mode='FIXED';s.render.threads=1;s.render.resolution_x=768;s.render.resolution_y=768;s.render.resolution_percentage=100
s.view_settings.view_transform='AgX';s.view_settings.look='None';s.view_settings.exposure=-.25;s.view_settings.gamma=1
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.filepath=str(out)
bpy.context.view_layer.update();v=[world_to_camera_view(s,co,o.matrix_world@p.co) for o in objs for p in o.data.vertices];assert all(q.z>0 for q in v)
marg=[min(q.x for q in v)*768,(1-max(q.y for q in v))*768,(1-max(q.x for q in v))*768,min(q.y for q in v)*768]
assert min(marg)>=76.8 and max(abs(a-b)for a,b in zip(marg,expected))<.05,(marg,expected)
assert signature()==before;bpy.ops.render.render(write_still=True);assert out.exists() and sha(glb)==GS and sha(rec)==RS and signature()==before
out.with_suffix('.json').write_text(json.dumps(dict(terminal='SAR-V660K_FIXED_OFF_STUDIO_VISUAL_REVIEW_REQUIRED',view=view,sourceGLBSHA256=GS,sourceRawReceiptSHA256=RS,imageSHA256=sha(out),sourceNominalWDH=[1790,650,1650],sourceDrawingModelWDH=[1790,670,1650],camera=eye,target=target,orthoScale=2.45,resolution=[768,768],samples=64,seed=660,marginsPx=marg,render='Cycles CPU1 AgX None -.25 denoise OFF; world-only neutral backdrop; external area lights 95/50/75W',scope='OFF empty source reference. Ten upper shelf pieces, deck, two vent regions, canopy; side transparent appearance proxy, exact glass/vent/section/finish HOLD. No color calibration, cooling/electrical/operation, load, actual support, hygiene, installation, registry or fulfillment.'),indent=2)+'\n')
