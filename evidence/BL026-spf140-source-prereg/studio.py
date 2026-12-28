"""Single exact isolated SPF-140 D700/H850 body actual studio, explicit START only."""
import bpy,sys,json,hashlib
from pathlib import Path
from mathutils import Vector
a=sys.argv[sys.argv.index('--')+1:];assert len(a)==3
P=Path(a[0]);R=Path(a[1]);mode=a[2];assert mode in ('front-under','rear-top')
p=P/'spf140-d700-h850-near.glb';sha=lambda x:hashlib.sha256(x.read_bytes()).hexdigest()
proof=json.loads(R.read_text());assert proof['status']=='PASS_RAW_REFERENCE_GEOMETRY_ONLY' and sha(p)==proof['lods']['near']['sha256']
assert not (P/f'studio-{mode}.png').exists() and not (P/f'studio-{mode}.json').exists()
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False);bpy.ops.import_scene.gltf(filepath=str(p))
obs=[o for o in bpy.context.scene.objects if o.type=='MESH'];mats={m.name:m for o in obs for m in o.data.materials}
assert len(obs)==3 and set(mats)=={'body2B430','apron400430','drain430'}
readback={}
for k,m in mats.items():
 bs=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED');readback[k]={'rgb':list(bs.inputs['Base Color'].default_value)[:3],'metallic':float(bs.inputs['Metallic'].default_value),'roughness':float(bs.inputs['Roughness'].default_value)}
def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
# No floor/host or actual installed elevation. Floating isolated product studio, background only.
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=48;s.cycles.seed=0;s.cycles.use_denoising=False
s.render.threads_mode='FIXED';s.render.threads=1;s.render.resolution_x=640;s.render.resolution_y=640;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB';s.render.image_settings.color_depth='8'
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
s.world.use_nodes=True;s.world.node_tree.nodes.get('Background').inputs[0].default_value=(.24,.24,.24,1);s.world.node_tree.nodes.get('Background').inputs[1].default_value=.32
# Same product light locations for both views; no actual installed hood or heat/airflow simulation.
lights=[((-.8,-1.9,1.6),95,1.25),((1.65,-1.2,1.0),75,.85),((.1,.65,2.1),65,1.0),((0,-1.1,-.7),23,.65)]
for loc,power,size in lights:
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.data.energy=power;o.data.shape='RECTANGLE';o.data.size=size;o.data.size_y=size*1.35;aim(o,(0,0,.425))
loc=(1.45,-2.5,-.12) if mode=='front-under' else (1.5,2.6,1.6)
target=(0,0,.425);bpy.ops.object.camera_add(location=loc);o=bpy.context.object;o.data.type='ORTHO';o.data.ortho_scale=2.05;aim(o,target);s.camera=o
(P/f'studio-{mode}.json').write_text(json.dumps(dict(scope='isolated static unmachined hood body reference only; local origin not installation FL',source_sha256=sha(p),sourceWDH=[1400,700,850],sheetThickness=1,mode=mode,readback=readback,unmachinedRoof=True,openLowerAndSlope=True,noMountOrFilterDuct=True,render=dict(camera=loc,target=target,orthographicScale=2.05,resolution=[640,640],threads=1,samples=48,seed=0,denoise=False,lights=lights)),indent=2))
s.render.filepath=str(P/f'studio-{mode}.png');bpy.ops.render.render(write_still=True)
assert sha(p)==proof['lods']['near']['sha256']
