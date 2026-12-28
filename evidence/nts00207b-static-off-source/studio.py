"""NTS00207B LE1 standalone OFF two fixed visual diagnostics, CPU1 only. Source actual raw pin.
blender -b -t 1 --factory-startup --python studio.py -- front|side NEAR.glb RAW.json OUT.png
"""
import bpy,sys,json,hashlib
from pathlib import Path
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
a=sys.argv[sys.argv.index('--')+1:];assert len(a)==4
view,glb,rec,out=a;assert view in ('front','side');glb,rec,out=map(Path,(glb,rec,out));assert not out.exists() and not out.with_suffix('.json').exists()
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();GS='76427f446716e12b3a681bd4731b093c8ce40b8eeee26d63b22f2ccae8b398a9';RS='9b02a862268f4f51bb82987e2dab74d4e54768041830584c791b7146e223d9cc'
assert sha(glb)==GS and sha(rec)==RS;r=json.loads(rec.read_text());assert r['terminal']=='PASS_RAW_NTS00207B_LE1_HORIZONTAL_OFF_HEAD_REFERENCE_ONLY_OPTICS_MOUNT_UNVERIFIED'
q=next(x for x in r['results']if x['lod']=='near');assert q['sha256']==GS and q['triangles']==2312 and q['draws']==5 and q['off']
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(glb));s=bpy.context.scene
objs=[o for o in s.objects if o.type=='MESH'];assert len(objs)==5 and not [o for o in s.objects if o.type=='LIGHT']
for o in objs:o.data.calc_loop_triangles()
assert sum(len(o.data.loop_triangles)for o in objs)==2312
mats={a.material.name:a.material for o in objs for a in o.material_slots}
assert set(mats)=={'black_diecast_shell_arm_approx','black_pbt_rotor_approx','black_pc_plug_approx','transparent_acrylic_off_proxy','inactive_lens_reflector_proxy'}
for n,m in mats.items():
 p=next(q for q in m.node_tree.nodes if q.type=='BSDF_PRINCIPLED');assert p.inputs['Emission Strength'].default_value==0 and not p.inputs['Emission Strength'].is_linked
def signature():
 return [(o.name,tuple(v for r in o.matrix_world for v in r),[(tuple(v.co),tuple(v.normal))for v in o.data.vertices],[tuple(p.vertices)for p in o.data.polygons],[m.material.name for m in o.material_slots]) for o in sorted(objs,key=lambda x:x.name)]
before=signature()
eye,target,scale,expected={'front':((-.30,-.21,.18),(-.0435,0.,.07225),.245,[120.91975252,102.98966053,120.91975252,92.17067842]),'side':((.11,-.31,.17),(-.0435,0.,.07225),.245,[102.12874186,143.84425818,102.12874186,111.92784214])}[view]
def point(o):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
cam=bpy.data.cameras.new('Fixed NTS OFF reference');co=bpy.data.objects.new('Fixed NTS OFF reference',cam);s.collection.objects.link(co);co.location=eye;point(co);cam.type='ORTHO';cam.ortho_scale=scale;s.camera=co
def area(name,loc,power,size):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.size=size;o=bpy.data.objects.new(name,d);s.collection.objects.link(o);o.location=loc;point(o)
area('External studio key',(-.19,-.22,.29),8,.25);area('External studio front fill',(-.28,.15,.01),5,.23);area('External studio rim',(.12,.18,.25),7,.22)
# Neutral world-only backdrop; no actual luminaire illumination and no ground-plane horizon artifact.
s.world=bpy.data.worlds.new('Neutral studio backdrop');s.world.use_nodes=True;bg=s.world.node_tree.nodes.get('Background');bg.inputs[0].default_value=(.35,.35,.35,1);bg.inputs[1].default_value=.4
s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=64;s.cycles.seed=207;s.cycles.use_denoising=False;s.cycles.use_adaptive_sampling=False
s.render.threads_mode='FIXED';s.render.threads=1;s.render.resolution_x=640;s.render.resolution_y=640;s.render.resolution_percentage=100
s.view_settings.view_transform='AgX';s.view_settings.look='None';s.view_settings.exposure=-.25;s.view_settings.gamma=1
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.filepath=str(out)
bpy.context.view_layer.update();points=[o.matrix_world@p.co for o in objs for p in o.data.vertices];assert points
v=[world_to_camera_view(s,co,p)for p in points];assert all(q.z>0 for q in v)
marg=[min(q.x for q in v)*640,(1-max(q.y for q in v))*640,(1-max(q.x for q in v))*640,min(q.y for q in v)*640]
assert min(marg)>=80 and max(abs(a-b)for a,b in zip(marg,expected))<.05,(marg,expected)
assert signature()==before;bpy.ops.render.render(write_still=True);assert out.exists() and sha(glb)==GS and sha(rec)==RS and signature()==before
out.with_suffix('.json').write_text(json.dumps(dict(terminal='NTS00207B_LE1_FIXED_OFF_STUDIO_VISUAL_REVIEW_REQUIRED',view=view,sourceGLBSHA256=GS,sourceRawReceiptSHA256=RS,imageSHA256=sha(out),sourceHeadLWH=[149,75,75],approximateEnvelopeLWH=[149,75,144.5],sourcePlugWidthMM=32,camera=eye,target=target,orthoScale=scale,resolution=[640,640],samples=64,seed=207,marginsPx=marg,projectionScope='full source',render='Cycles CPU1 AgX None -.25 denoise OFF; world-only neutral backdrop; external area lights '+('8/5/7W'),scope='Horizontal nominal OFF spot head reference; approximate arm, rotor, plug top and acrylic/lens profile. No emitted light, optics, aim, rail mount, actual installation, electrical or registry. Whole appearance review HOLD.'),indent=2)+'\n')
