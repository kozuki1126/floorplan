"""Actual studio diagnostic from verified S-200/BW1 near GLB, no native scene."""
import bpy,sys,pathlib,json,hashlib,math
from mathutils import Vector
argv=sys.argv[sys.argv.index('--')+1:]
raw,out=map(pathlib.Path,argv[:2])
prior,comparison=map(pathlib.Path,argv[2:4])
assert hashlib.sha256(prior.read_bytes()).hexdigest()=='31abcf9eee72d75366f85a1d145857ce412e1137a370247a6f9a84cfe7e13f69'
a=json.loads(prior.read_text());c=json.loads(comparison.read_text())
assert a['terminal']=='S200_BODY_HIGH_OBLIQUE_DIAGNOSTIC_ONLY'
assert a['inputGlbSHA']=='3a3d09e4918af6d58490133b811716339cfdfc9e05b8a37e41700a44269ed4a5'
assert a['images'][0]['camera']==[.65,.75,2.9] and a['images'][0]['target']==[0,0,.27]
assert a['samples']==48 and a['resolution']==[800,800] and a['denoise']==False
assert c['terminal']=='S200_CIRCULAR_DRAIN_LOCAL_RAW_REFERENCE_PASS_ONLY'
assert c['rows'][0]['A0RawSha']==a['inputGlbSHA'] and len(c['rows'])==3
if out.exists():raise SystemExit('fresh studio output required')
receipt=json.loads((raw/'raw-verification.json').read_text())
assert receipt['terminal']=='S200_BODY_STATIC_RAW_REFERENCE_PASS_ONLY'
f=raw/'lixil-s200-bw1-body-near.glb'
assert hashlib.sha256(f.read_bytes()).hexdigest()==receipt['rows'][0]['sha256']==c['rows'][0]['BRawSha']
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
for name,loc in [('B-high-oblique-circle',(0.65,0.75,2.9))]:
 cam.location=loc;aim(cam,(0,0,.27))
 p=out/(name+'.png');scene.render.filepath=str(p);bpy.ops.render.render(write_still=True)
 assert p.is_file()
 rows.append({'name':name,'file':p.name,'size':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'camera':loc,'target':[0,0,.27]})
(out/'receipt.json').write_text(json.dumps({'terminal':'S200_BODY_CIRCLE_V2_HIGH_OBLIQUE_DIAGNOSTIC_ONLY','inputGlbSHA':receipt['rows'][0]['sha256'],'samples':48,'resolution':[800,800],'cpuThreads':1,'denoise':False,'world':'neutral; bare isolated body (no floor/support geometry)','sourceScope':'B only; A historical exact same camera/light/settings, only four modeled drain ring angular distributions changed, adjacent triangles/shading affected. Prior whole appearance HOLD retained. No physical/native/installation/adoption','priorHighObliqueReceiptSHA':hashlib.sha256(prior.read_bytes()).hexdigest(),'rawComparisonSHA':hashlib.sha256(comparison.read_bytes()).hexdigest(),'images':rows},indent=2)+'\n')
