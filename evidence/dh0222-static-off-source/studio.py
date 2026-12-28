"""DH0222 standalone OFF two fixed visual diagnostics, CPU1 only. Source actual raw pin.
blender -b -t 1 --factory-startup --python studio.py -- underside|section NEAR.glb RAW.json OUT.png
"""
import bpy,sys,json,hashlib
from pathlib import Path
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
a=sys.argv[sys.argv.index('--')+1:];assert len(a)==4
view,glb,rec,out=a;assert view in ('underside','section');glb,rec,out=map(Path,(glb,rec,out));assert not out.exists() and not out.with_suffix('.json').exists()
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();GS='9e87ed423f91666ebfadbfccd159be78916ce4d0c5d62eb68236b6695bcb2174';RS='4c3d976841881d4cc55bc3b2e68419601c009ee276aeaa385fd4235f0305c030'
assert sha(glb)==GS and sha(rec)==RS;r=json.loads(rec.read_text());assert r['terminal']=='PASS_RAW_DH0222_BARE_BLACK_NOMINAL_OFF_ONLY_MOUNT_ELECTRIC_UNVERIFIED'
q=next(x for x in r['results']if x['lod']=='near');assert q['sha256']==GS and q['triangles']==1980 and q['draws']==3 and q['off']
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(glb));s=bpy.context.scene
objs=[o for o in s.objects if o.type=='MESH'];assert len(objs)==3 and not [o for o in s.objects if o.type=='LIGHT']
for o in objs:o.data.calc_loop_triangles()
assert sum(len(o.data.loop_triangles)for o in objs)==1980
mats={a.material.name:a.material for o in objs for a in o.material_slots}
assert set(mats)=={'black_pvc_sheath_approx','steel_core_cutface_approx','copper_visible_strips_approx'}
for n,m in mats.items():
 p=next(q for q in m.node_tree.nodes if q.type=='BSDF_PRINCIPLED');assert p.inputs['Emission Strength'].default_value==0 and not p.inputs['Emission Strength'].is_linked
def signature():
 return [(o.name,tuple(v for r in o.matrix_world for v in r),[(tuple(v.co),tuple(v.normal))for v in o.data.vertices],[tuple(p.vertices)for p in o.data.polygons],[m.material.name for m in o.material_slots]) for o in sorted(objs,key=lambda x:x.name)]
before=signature()
eye,target,scale,expected={'underside':((1.1,-2.,-.8),(0.,0.,.0095),2.65,[159.69778667,206.6517215,159.69778667,206.67294117]),'section':((1.15,-.10,-.075),(1.,0.,.0095),.11,[360.18475762,161.02765363,360.18475762,161.43857183])}[view]
def point(o):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
cam=bpy.data.cameras.new('Fixed DH OFF reference');co=bpy.data.objects.new('Fixed DH OFF reference',cam);s.collection.objects.link(co);co.location=eye;point(co);cam.type='ORTHO';cam.ortho_scale=scale;s.camera=co
def area(name,loc,power,size):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.size=size;o=bpy.data.objects.new(name,d);s.collection.objects.link(o);o.location=loc;point(o)
if view=='underside':
 area('External studio key',(1.,-1.5,1.3),70,1.5);area('External studio underside fill',(-.6,-1.5,-1.),45,1.4);area('External studio rim',(.25,1.5,1.1),58,1.5)
else:
 area('External section key',(1.22,-.14,.12),2.5,.20);area('External section underside fill',(1.18,.10,-.13),1.8,.18);area('External section rim',(.92,.14,.10),2.2,.18)
# Neutral world-only backdrop; no actual luminaire illumination and no ground-plane horizon artifact.
s.world=bpy.data.worlds.new('Neutral studio backdrop');s.world.use_nodes=True;bg=s.world.node_tree.nodes.get('Background');bg.inputs[0].default_value=(.35,.35,.35,1);bg.inputs[1].default_value=.4
s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=64;s.cycles.seed=2202;s.cycles.use_denoising=False;s.cycles.use_adaptive_sampling=False
s.render.threads_mode='FIXED';s.render.threads=1;s.render.resolution_x=960;s.render.resolution_y=540;s.render.resolution_percentage=100
s.view_settings.view_transform='AgX';s.view_settings.look='None';s.view_settings.exposure=-.25;s.view_settings.gamma=1
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.filepath=str(out)
bpy.context.view_layer.update();points=[o.matrix_world@p.co for o in objs for p in o.data.vertices];assert points
# Section intentionally crops the length, never the +X source end face. Whole-model control remains underside.
vp=points if view=='underside' else [p for p in points if abs(p.x-1.)<1e-6]
assert vp
v=[world_to_camera_view(s,co,p)for p in vp];assert all(q.z>0 for q in v)
if view=='section':assert any(q.x<0 or q.x>1 or q.y<0 or q.y>1 for q in (world_to_camera_view(s,co,p)for p in points))
marg=[min(q.x for q in v)*960,(1-max(q.y for q in v))*540,(1-max(q.x for q in v))*960,min(q.y for q in v)*540]
assert min(marg)>=150 and max(abs(a-b)for a,b in zip(marg,expected))<.05,(marg,expected)
assert signature()==before;bpy.ops.render.render(write_still=True);assert out.exists() and sha(glb)==GS and sha(rec)==RS and signature()==before
out.with_suffix('.json').write_text(json.dumps(dict(terminal='DH0222_FIXED_OFF_STUDIO_VISUAL_REVIEW_REQUIRED',view=view,sourceGLBSHA256=GS,sourceRawReceiptSHA256=RS,imageSHA256=sha(out),sourceLWH=[2000,33,19],unmarkedBodyLWH=[2000,33,17],camera=eye,target=target,orthoScale=scale,resolution=[960,540],samples=64,seed=2202,marginsPx=marg,projectionScope='full source'if view=='underside'else 'source +X end vertices, intentional longitudinal crop',render='Cycles CPU1 AgX None -.25 denoise OFF; world-only neutral backdrop; external area lights '+('70/45/58W'if view=='underside'else '2.5/1.8/2.2W'),scope='Bare black non-energized nominal track reference; open channel and near section layer/contact/marker approx, no end cap or feed, exact profile/finish/physical attachment/electrical installation HOLD. No emitted light, actual installation, electrical or registry.'),indent=2)+'\n')
