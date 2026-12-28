"""SCD222U WHT upright OFF source-reference studio; exact raw verifier prerequisite."""
import bpy,sys,pathlib,json,hashlib
from mathutils import Vector
raw,out=map(pathlib.Path,sys.argv[sys.argv.index('--')+1:sys.argv.index('--')+3])
if out.exists():raise SystemExit('fresh studio output only')
receipt=json.loads((raw/'raw-verification.json').read_text())
assert receipt['terminal']=='SCD222U_UPRIGHT_OFF_RAW_REFERENCE_PASS_ONLY'
f=raw/'star-scd222u-wht-upright-off-near.glb'
assert hashlib.sha256(f.read_bytes()).hexdigest()==receipt['rows'][0]['sha256']
out.mkdir(parents=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=str(f))
objs=[o for o in bpy.context.scene.objects if o.type=='MESH'];assert len(objs)==3
pts=[o.matrix_world@v.co for o in objs for v in o.data.vertices]
a=[(min(v[i] for v in pts),max(v[i] for v in pts)) for i in range(3)]
assert all(abs(x-y)<.0001 for b,c in zip(a,[(-.0705,.0705),(-.03,.03),(0,.079)]) for x,y in zip(b,c))
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=48;s.cycles.use_denoising=False
s.render.threads_mode='FIXED';s.render.threads=1;s.render.resolution_x=640;s.render.resolution_y=640;s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB'
s.view_settings.view_transform='AgX';s.view_settings.exposure=0
s.world=bpy.data.worlds.new('Neutral studio');s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.20,.21,.22,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.6
def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
def light(n,loc,power,size):
 d=bpy.data.lights.new(n,'AREA');d.energy=power;d.shape='DISK';d.size=size
 o=bpy.data.objects.new(n,d);s.collection.objects.link(o);o.location=loc;aim(o,(0,0,.04))
light('key',(-.22,.27,.32),3.5,.16);light('fill',(.26,.20,.17),1.4,.2);light('rear',(.06,-.24,.25),2.5,.15)
d=bpy.data.cameras.new('diagnostic');d.type='ORTHO';d.ortho_scale=.208
cam=bpy.data.objects.new('diagnostic',d);s.collection.objects.link(cam);s.camera=cam
rows=[]
for name,loc in [('front-oblique',(.14,.43,.19)),('rear-oblique',(-.19,-.42,.23))]:
 cam.location=loc;aim(cam,(0,0,.04));p=out/(name+'.png');s.render.filepath=str(p);bpy.ops.render.render(write_still=True)
 assert p.is_file()
 rows.append(dict(name=name,camera=loc,target=[0,0,.04],bytes=p.stat().st_size,sha256=hashlib.sha256(p.read_bytes()).hexdigest()))
(out/'receipt.json').write_text(json.dumps({'terminal':'SCD222U_WHT_OFF_STUDIO_TECHNICAL_ONLY','rawGlbSHA':receipt['rows'][0]['sha256'],
 'resolution':[640,640],'samples':48,'threads':1,'denoise':False,'images':rows,
 'scope':'same source upright blank OFF; no text, logo, emission, cable, actual support or payment function; independent whole appearance review pending'},indent=2)+'\n')
