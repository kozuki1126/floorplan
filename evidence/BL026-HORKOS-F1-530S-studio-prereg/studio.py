#!/usr/bin/env python3
"""F1-530S exact raw Near GLB studio reference: unmounted, OFF, no product likeness or installation admission."""
import bpy, json, hashlib, sys
from pathlib import Path
from mathutils import Vector
from math import radians
P=Path('/tmp/horkos-f1-530s-v1')
ID='horkos-f1-530s-unmounted-rigid-reference'
def H(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def aim(o,p):o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
def area(name,loc,target,power,size):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size
 o=bpy.data.objects.new(name,d);bpy.context.scene.collection.objects.link(o);o.location=loc;aim(o,target)
args=sys.argv[sys.argv.index('--')+1:]
assert len(args)==2 and args[0] in ('front-cassette','rear-top')
view=args[0];out=Path(args[1]);assert not out.exists();out.mkdir(parents=False)
g=P/f'{ID}-near.glb';proof=P/'raw-proof.json';manifest=P/'manifest.json'
pin={g:'a0059cf5346a64586c7d101700d7fdc543c4f0224f739252e1ea914d89721dab',proof:'a4a4761daf80cb0b8be6dba443d8a05465f3ed5f5062cb30b42fa771a453535b',manifest:'7207b1163b97a9030407919f0377d4308f015a720f2bea9994c812d3fa4d48b2'}
assert all(H(p)==h for p,h in pin.items())
assert json.loads(proof.read_text())['terminal']=='HORKOS_F1_530S_RAW_RIGID_REFERENCE_ONLY_PASS'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(g))
s=bpy.context.scene;objs=[o for o in s.objects if o.type=='MESH'];assert len(objs)==12
for o in objs:o.data.calc_loop_triangles()
assert sum(len(o.data.loop_triangles) for o in objs)==1532
bounds=[o.matrix_world@v.co for o in objs for v in o.data.vertices]
bb=[[min(v[i] for v in bounds) for i in range(3)],[max(v[i] for v in bounds) for i in range(3)]]
assert all(abs(a-b)<.000025 for a,b in zip([bb[1][i]-bb[0][i] for i in range(3)],[.505,.270,.3551]))
# No shader overrides on product. Studio ground is separate, with an explicit 40mm gap below drain datum.
bpy.ops.mesh.primitive_plane_add(size=20,location=(0,0,-.04));ground=bpy.context.object;ground.name='Studio backdrop only - not mounting'
m=bpy.data.materials.new('Studio reference matte');m.use_nodes=True;m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.19,.195,.20,1);ground.data.materials.append(m)
if s.world is None:s.world=bpy.data.worlds.new('Studio reference world')
s.world.use_nodes=True;s.world.node_tree.nodes.get('Background').inputs[0].default_value=(.32,.32,.32,1);s.world.node_tree.nodes.get('Background').inputs[1].default_value=.32
target=(0,.135,.17755)
area('Reference broad key',(-.75,-.8,1.1),target,55,.8)
area('Reference broad fill',(.7,-.1,.6),target,30,.6)
area('Reference rear rim',(-.15,.8,1.0),target,45,.65)
loc={'front-cassette':(.78,-.95,.63),'rear-top':(-.7,1.03,.78)}[view]
d=bpy.data.cameras.new('Fixed study camera');c=bpy.data.objects.new('Fixed study camera',d);s.collection.objects.link(c);c.location=loc;aim(c,target);d.type='ORTHO';d.ortho_scale=.77;s.camera=c
s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=48;s.cycles.seed=20261229;s.cycles.use_adaptive_sampling=False;s.cycles.use_denoising=False
s.render.threads_mode='FIXED';s.render.threads=1;s.render.resolution_x=640;s.render.resolution_y=640;s.render.resolution_percentage=100
s.view_settings.view_transform='AgX';s.view_settings.look='None';s.view_settings.exposure=0;s.view_settings.gamma=1
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB';s.render.image_settings.color_depth='8'
s.render.filepath=str(out/'studio.png');bpy.ops.render.render(write_still=True)
png=out/'studio.png';assert png.exists()
assert all(H(p)==h for p,h in pin.items())
(out/'receipt.json').write_text(json.dumps({'terminal':'HORKOS_F1_530S_STUDIO_CAPTURE_ONLY_VISUAL_HOLD','view':view,'inputs':{str(p):h for p,h in pin.items()},'sourceMeshes':12,'sourceTriangles':1532,'boundsM':bb,'camera':{'locationM':loc,'targetM':target,'orthoscaleM':.77},'cycles':{'device':'CPU','threads':1,'samples':48,'seed':20261229,'adaptive':False,'denoise':False},'resolution':[640,640],'renderOnlyGroundGapM':.04,'material':'original raw SUS430 proxy unchanged; no measured reflectance','scope':'unmounted rigid static drawing-based reference, 60-degree cassette slope/bend/routing estimates, no exact single-panel photo, no installation/load/fire/flow/operation claim, no registry','png':{'bytes':png.stat().st_size,'sha256':H(png)}},indent=2))
