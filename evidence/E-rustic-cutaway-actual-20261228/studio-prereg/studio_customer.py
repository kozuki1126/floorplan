"""Future one fixed camera diagnostic only after raw gate/explicit grant; no source visual acceptance."""
import bpy,sys,json,hashlib
from pathlib import Path
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
args=sys.argv[sys.argv.index('--')+1:];assert len(args)==3
glb=Path(args[0]);receipt=Path(args[1]);out=Path(args[2]);assert not out.exists()
s0=json.loads(receipt.read_text());assert s0['terminal']=='PASS_RAW_RUSTIC_REFERENCE_GEOMETRY_AND_MATERIAL_SCOPE_ONLY_NOT_ADOPTED'
r=next(q for q in s0['records']if q['lod']=='near');assert r['candidateSHA']==hashlib.sha256(glb.read_bytes()).hexdigest() and r['triangles']==3624 and r['materials']==4 and r['embeddedTextureCount']==1
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(glb));s=bpy.context.scene
objs=[o for o in s.objects if o.type=='MESH'];assert len(objs)==4
tri=sum(sum(len(p.vertices)-2 for p in o.data.polygons)for o in objs);assert tri==3624
verts=[o.matrix_world@v.co for o in objs for v in o.data.vertices]
bounds=[(min(v[i]for v in verts),max(v[i]for v in verts))for i in range(3)]
assert all(abs(a-b)<.00005 for p,q in zip(bounds,((-0.6,.6),(-.3,.3),(0,.9)))for a,b in zip(p,q)),bounds
def aim(o,t):o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
cam=bpy.data.cameras.new('Source_customer_pose_hypothesis');c=bpy.data.objects.new('Source_customer_pose_hypothesis',cam);s.collection.objects.link(c)
c.location=(-.65,2.4,1.25);aim(c,(0,0,.45));cam.type='ORTHO';cam.ortho_scale=1.85;s.camera=c
def light(name,xyz,power,size,col):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=col
 o=bpy.data.objects.new(name,d);s.collection.objects.link(o);o.location=xyz;aim(o,(0,0,.45))
light('Fixed_key',(-1.4,1.9,2.1),380,1.4,(1,.98,.94));light('Fixed_fill',(1.7,1.,1.4),180,1.3,(.95,.97,1));light('Fixed_rim',(0,-1.6,2.0),245,1.3,(1,1,1))
m=bpy.data.materials.new('Studio_gray_not_fixture');m.use_nodes=True;m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.28,.28,.28,1)
bpy.ops.mesh.primitive_plane_add(size=150,location=(0,0,-.001));bpy.context.object.data.materials.append(m)
s.world=bpy.data.worlds.new('Studio_neutral');s.world.use_nodes=True;bg=s.world.node_tree.nodes.get('Background');bg.inputs['Color'].default_value=(.32,.32,.32,1);bg.inputs['Strength'].default_value=.30
s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=32;s.cycles.seed=6183031;s.cycles.use_adaptive_sampling=False;s.cycles.use_denoising=False
s.render.threads_mode='FIXED';s.render.threads=1;s.render.resolution_x=640;s.render.resolution_y=640;s.render.resolution_percentage=100
s.view_settings.view_transform='AgX';s.view_settings.look='None';s.view_settings.exposure=0;s.view_settings.gamma=1
s.render.image_settings.file_format='PNG';s.render.filepath=str(out)
bpy.context.view_layer.update();p=[world_to_camera_view(s,c,v)for v in verts];assert all(v.z>0 for v in p)
margins=[min(v.x for v in p)*640,(1-max(v.y for v in p))*640,(1-max(v.x for v in p))*640,min(v.y for v in p)*640];assert min(margins)>=64,margins
bpy.ops.render.render(write_still=True);assert out.exists() and r['candidateSHA']==hashlib.sha256(glb.read_bytes()).hexdigest()
out.with_suffix('.json').write_text(json.dumps(dict(scope='actual source-like customer-side visual diagnostic, no calibrated finish/normal registry',sourceGLB_SHA256=r['candidateSHA'],sourceTriangles=tri,sourceBoundsM=bounds,camera=[-.65,2.4,1.25],target=[0,0,.45],orthographicScale=1.85,marginPixels=margins,samples=32,seed=6183031,outputSHA256=hashlib.sha256(out.read_bytes()).hexdigest()),indent=2)+'\n')
