"""Actual studio diagnostic from verified S-200/BW1 near GLB, no native scene."""
import bpy,sys,pathlib,json,hashlib,math
from mathutils import Vector
argv=sys.argv[sys.argv.index('--')+1:]
raw,out=map(pathlib.Path,argv[:2])
if out.exists():raise SystemExit('fresh studio output required')
receipt=json.loads((raw/'raw-verification.json').read_text())
assert receipt['terminal']=='S200_BODY_STATIC_RAW_REFERENCE_PASS_ONLY'
f=raw/'lixil-s200-bw1-body-near.glb'
assert hashlib.sha256(f.read_bytes()).hexdigest()==receipt['rows'][0]['sha256']
out.mkdir(parents=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=str(f))
objs=[o for o in bpy.context.scene.objects if o.type=='MESH']
assert len(objs)==1
ob=objs[0];pts=[ob.matrix_world@v.co for v in ob.data.vertices]
a=[(min(v[i] for v in pts),max(v[i] for v in pts)) for i in range(3)]
assert all(abs(x-y)<.0001 for b,c in zip(a,[(-.28,.28),(-.23,.23),(0,.53)]) for x,y in zip(b,c))
scene=bpy.context.scene
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=48;scene.cycles.use_denoising=False
scene.render.threads_mode='FIXED';scene.render.threads=1
scene.render.resolution_x=800;scene.render.resolution_y=800;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB'
scene.view_settings.view_transform='AgX';scene.view_settings.exposure=0
scene.world=bpy.data.worlds.new('Neutral diagnostic world');scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.19,.20,.21,1)
scene.world.node_tree.nodes['Background'].inputs[1].default_value=.65
def aim(o,pt):o.rotation_euler=(Vector(pt)-o.location).to_track_quat('-Z','Y').to_euler()
def light(name,loc,power,size):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size
 o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;aim(o,(0,0,.27))
light('key',(-1.2,1.2,1.8),110,1.2)
light('fill',(1.2,1.0,.9),45,1)
light('back',(.0,-1.1,1.5),75,.8)
d=bpy.data.cameras.new('body camera');d.type='ORTHO';d.ortho_scale=.87
cam=bpy.data.objects.new('body camera',d);scene.collection.objects.link(cam);scene.camera=cam
rows=[]
for name,loc in [('front',(0,1.8,.91)),('oblique',(1.15,1.5,1.2))]:
 cam.location=loc;aim(cam,(0,0,.27))
 p=out/(name+'.png');scene.render.filepath=str(p);bpy.ops.render.render(write_still=True)
 assert p.is_file()
 rows.append({'name':name,'file':p.name,'size':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'camera':loc,'target':[0,0,.27]})
(out/'receipt.json').write_text(json.dumps({'terminal':'S200_BODY_STUDIO_TECHNICAL_ONLY','inputGlbSHA':receipt['rows'][0]['sha256'],'samples':48,'resolution':[800,800],'cpuThreads':1,'denoise':False,'world':'neutral; bare isolated body (no floor/support geometry)','sourceScope':'no faucet/trap/cover, no install/admission, inferred shape/appearance; visual review pending','images':rows},indent=2)+'\n')
