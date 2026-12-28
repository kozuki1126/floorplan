"""Fixed source-reference studio diagnostic; raw gate prerequisite; no registration."""
import bpy,sys,pathlib,json,hashlib
from mathutils import Vector
raw,out=map(pathlib.Path,sys.argv[sys.argv.index('--')+1:sys.argv.index('--')+3])
if out.exists():raise SystemExit('fresh output required')
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
receipt=json.loads((raw/'raw-verification.json').read_text())
assert receipt['terminal']=='SEED180S_CLOSED_EMPTY_FRAME_V2_RAW_GEOMETRY_REFERENCE_PASS_ONLY'
assert receipt['generatorSha256']=='26829f22565efe4d7ff3475aee3324297403c6a4ea9476dc37c3c48ad58f05a1'
p=raw/'aichi-seed180s-naturalbrown-closed-empty-reference-near.glb'
assert sha(p)==receipt['rows'][0]['sha256']
out.mkdir(parents=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=str(p))
objs=[o for o in bpy.context.scene.objects if o.type=='MESH'];assert len(objs)==4
points=[o.matrix_world@v.co for o in objs for v in o.data.vertices]
bounds=[(min(v[i] for v in points),max(v[i] for v in points)) for i in range(3)]
assert all(abs(x-y)<=.000001 for a,b in zip(bounds,[(-.9,.9),(-.39,.39),(0,.9)]) for x,y in zip(a,b))
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=48;s.cycles.use_denoising=False
s.render.threads_mode='FIXED';s.render.threads=1;s.cycles.seed=17
s.render.resolution_x=640;s.render.resolution_y=640;s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB'
s.view_settings.view_transform='AgX';s.view_settings.exposure=0
s.world=bpy.data.worlds.new('SEED neutral studio only');s.world.use_nodes=True
s.world.node_tree.nodes['Background'].inputs[0].default_value=(.20,.21,.22,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.6
# Explicit studio-only ground; absent from raw model and not an installation.
bpy.ops.mesh.primitive_plane_add(size=10,location=(0,0,-.001))
floor=bpy.context.object;floor.name='Studio-only-neutral-ground'
mat=bpy.data.materials.new('Neutral studio ground');mat.use_nodes=True
bs=mat.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(.30,.30,.30,1);bs.inputs['Roughness'].default_value=.85
floor.data.materials.append(mat)
target=(0,0,.45)
def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
def light(n,loc,power,size):
 d=bpy.data.lights.new(n,'AREA');d.energy=power;d.shape='DISK';d.size=size
 o=bpy.data.objects.new(n,d);s.collection.objects.link(o);o.location=loc;aim(o,target)
light('key',(-2.0,-2.4,3.2),500,2.0);light('fill',(2.4,-1.2,2.1),210,2.0);light('rear',(0,2.1,2.8),320,1.8)
d=bpy.data.cameras.new('diagnostic');d.type='ORTHO';d.ortho_scale=2.55
cam=bpy.data.objects.new('diagnostic',d);s.collection.objects.link(cam);s.camera=cam
rows=[]
for name,loc in [('front-oblique',(1.5,-3.8,1.95)),('high-oblique',(-.9,-2.6,3.6))]:
 cam.location=loc;aim(cam,target);f=out/(name+'.png');s.render.filepath=str(f)
 bpy.ops.render.render(write_still=True);assert f.is_file() and f.stat().st_size>0
 rows.append({'name':name,'cameraM':loc,'targetM':target,'bytes':f.stat().st_size,'sha256':sha(f)})
(out/'receipt.json').write_text(json.dumps({'terminal':'SEED180S_FRAME_V2_STUDIO_TECHNICAL_ONLY_VISUAL_REVIEW_PENDING','studioSha256':sha(pathlib.Path(__file__)),'rawVerifierReceiptSha256':sha(raw/'raw-verification.json'),'rawGlbSha256':sha(p),'sourceBoundsM':bounds,'resolution':[640,640],'samples':48,'threads':1,'denoise':False,'seed':17,'orthoScaleM':2.55,'studioOnlyFloorZ':-.001,'images':rows,'scope':'source-derived nominal sizes; estimated slope/wood/closed doors/casters. No actual capacity/load/mount/installation/operation/fixture registration/placement. Look for all 14 true cavities and source silhouette, not a solid cap; whole appearance separately HOLD or review.'},indent=2)+'\n')
