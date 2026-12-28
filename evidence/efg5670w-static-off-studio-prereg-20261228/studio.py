"""EFG5670W standalone OFF two fixed visual diagnostics, CPU1 only. Source actual raw pin.
blender -b -t 1 --factory-startup --python studio.py -- underside|collar NEAR.glb RAW.json OUT.png
"""
import bpy,sys,json,hashlib
from pathlib import Path
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
a=sys.argv[sys.argv.index('--')+1:];assert len(a)==4
view,glb,rec,out=a;assert view in ('underside','collar');glb,rec,out=map(Path,(glb,rec,out));assert not out.exists() and not out.with_suffix('.json').exists()
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();GS='81d3e041e68e80d0143fe8fa4e37727b322ca3ef8f880c5f8a625c57422bfec4';RS='8c51b458762059ec478c4def77c3d228999726266064de16532f9411069fd08d'
assert sha(glb)==GS and sha(rec)==RS;r=json.loads(rec.read_text());assert r['terminal']=='PASS_RAW_EFG5670W_NOMINAL_OFF_EXTERIOR_ONLY_NOT_LIGHTING_OR_ADOPTED'
q=next(x for x in r['results']if x['lod']=='near');assert q['sha256']==GS and q['triangles']==1440 and q['draws']==2 and q['off']
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(glb));s=bpy.context.scene
objs=[o for o in s.objects if o.type=='MESH'];assert len(objs)==2 and not [o for o in s.objects if o.type=='LIGHT']
for o in objs:o.data.calc_loop_triangles()
assert sum(len(o.data.loop_triangles)for o in objs)==1440
mats={a.material.name:a.material for o in objs for a in o.material_slots}
assert set(mats)=={'white_powder_body_approx','off_diffuser_approx'}
for n,m in mats.items():
 p=next(q for q in m.node_tree.nodes if q.type=='BSDF_PRINCIPLED');assert p.inputs['Emission Strength'].default_value==0 and not p.inputs['Emission Strength'].is_linked
def signature():
 return [(o.name,tuple(v for r in o.matrix_world for v in r),[(tuple(v.co),tuple(v.normal))for v in o.data.vertices],[tuple(p.vertices)for p in o.data.polygons],[m.material.name for m in o.material_slots]) for o in sorted(objs,key=lambda x:x.name)]
before=signature();target=(0.,0.,.0775)
eye,expected={'underside':((.28,-.46,-.10),[186.702517001873,86.165569725654,186.702517001873,83.661901102136]),'collar':((-.28,.46,.28),[186.702517001873,84.332580994932,186.702517001873,81.51756977773])}[view]
def point(o):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
cam=bpy.data.cameras.new('Fixed EFG OFF reference');co=bpy.data.objects.new('Fixed EFG OFF reference',cam);s.collection.objects.link(co);co.location=eye;point(co);cam.type='ORTHO';cam.ortho_scale=.24;s.camera=co
def area(name,loc,power,size):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.size=size;o=bpy.data.objects.new(name,d);s.collection.objects.link(o);o.location=loc;point(o)
area('External studio key',(.45,-.6,.55),8,.40);area('External studio underside fill',(-.48,-.44,-.32),5,.40);area('External studio rim',(.24,.5,.48),7,.48)
# Neutral world-only backdrop; no actual luminaire illumination and no ground-plane horizon artifact.
s.world=bpy.data.worlds.new('Neutral studio backdrop');s.world.use_nodes=True;bg=s.world.node_tree.nodes.get('Background');bg.inputs[0].default_value=(.35,.35,.35,1);bg.inputs[1].default_value=.4
s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=64;s.cycles.seed=5670;s.cycles.use_denoising=False;s.cycles.use_adaptive_sampling=False
s.render.threads_mode='FIXED';s.render.threads=1;s.render.resolution_x=640;s.render.resolution_y=640;s.render.resolution_percentage=100
s.view_settings.view_transform='AgX';s.view_settings.look='None';s.view_settings.exposure=-.25;s.view_settings.gamma=1
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.filepath=str(out)
bpy.context.view_layer.update();v=[world_to_camera_view(s,co,o.matrix_world@p.co) for o in objs for p in o.data.vertices];assert all(q.z>0 for q in v)
marg=[min(q.x for q in v)*640,(1-max(q.y for q in v))*640,(1-max(q.x for q in v))*640,min(q.y for q in v)*640]
assert min(marg)>=80 and max(abs(a-b)for a,b in zip(marg,expected))<.05,(marg,expected)
assert signature()==before;bpy.ops.render.render(write_still=True);assert out.exists() and sha(glb)==GS and sha(rec)==RS and signature()==before
out.with_suffix('.json').write_text(json.dumps(dict(terminal='EFG5670W_FIXED_OFF_STUDIO_VISUAL_REVIEW_REQUIRED',view=view,sourceGLBSHA256=GS,sourceRawReceiptSHA256=RS,imageSHA256=sha(out),sourceWDH=[100,100,155],camera=eye,target=target,orthoScale=.24,resolution=[640,640],samples=64,seed=5670,marginsPx=marg,render='Cycles CPU1 AgX None -.25 denoise OFF; world-only neutral backdrop; external area lights 8/5/7W',scope='OFF static nominal exterior. Approximate shell seam, inactive diffuser aperture/section and finish. No emitted product light, color calibration, mounting, physical/electric/photometric performance or registry.'),indent=2)+'\n')
