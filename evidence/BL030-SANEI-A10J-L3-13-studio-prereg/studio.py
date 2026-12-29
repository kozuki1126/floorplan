#!/usr/bin/env python3
"""SANEI A10J-L3-13 x300 static presentation studio. Actual raw-admitted inputs only; no geometry/material changes."""
import bpy,json,sys,hashlib,struct,re
from pathlib import Path
from mathutils import Vector
ID='sanei-a10j-l3-13-x300-unmounted-static-reference'
P=Path('/tmp/sanei-a10j-l3-13-v1')
def H(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def aim(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def area(name,loc,target,power,size):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size
 o=bpy.data.objects.new(name,d);bpy.context.scene.collection.objects.link(o);o.location=loc;aim(o,target)
args=sys.argv[sys.argv.index('--')+1:]
assert len(args)==5 and args[0] in ('front-side','oblique')
view=args[0];out=Path(args[1]);assert not out.exists()
g=P/f'{ID}-near.glb';proof=P/'raw-proof.json';manifest=P/'manifest.json'
pins={g:args[2],proof:args[3],manifest:args[4]}
assert all(re.fullmatch('[0-9a-f]{64}',h)and H(p)==h for p,h in pins.items())
r=json.loads(proof.read_text());m=json.loads(manifest.read_text())
assert r['terminal']=='SANEI_A10J_L3_RAW_STATIC_DATUM_REFERENCE_PASS_ONLY'and r['assetId']==ID
assert m['terminal']=='SANEI_A10J_L3_GENERATION_ONLY'and m['assetId']==ID
for row,original,lod,tri in zip(r['lods'],m['rows'],('near','mid','far'),(4064,1696,832)):
 assert row['lod']==original['lod']==lod and row['triangles']==original['triangles']==tri and row['draws']==original['draws']==9
 f=P/f'{ID}-{lod}.glb';assert H(f)==row['sha256']==original['glb']['sha256']
 assert all(abs(a-b)<.025 for a,b in zip(row['boundsMm'],[-28,-14,0,28,389,153]))
assert len(r['lods'])==len(m['rows'])==3
out.mkdir()
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(g))
s=bpy.context.scene;objs=[o for o in s.objects if o.type=='MESH'];assert len(objs)==9
for o in objs:o.data.calc_loop_triangles()
assert sum(len(o.data.loop_triangles)for o in objs)==4064
bpy.context.view_layer.update()
vv=[o.matrix_world@v.co for o in objs for v in o.data.vertices]
bb=[[min(v[i]for v in vv)for i in range(3)],[max(v[i]for v in vv)for i in range(3)]]
assert all(abs(a-b)<.000025 for a,b in zip(bb[0]+bb[1],[-.028,-.014,0,.028,.389,.153]))
# Render-only neutral matte background isolated below the lowest outlet lip. Not a mounting wall or sink.
bpy.ops.mesh.primitive_plane_add(size=20,location=(0,0,-.045));ground=bpy.context.object;ground.name='Studio backdrop only - unmounted reference'
mat=bpy.data.materials.new('Studio neutral matte');mat.use_nodes=True;mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.18,.185,.19,1);ground.data.materials.append(mat)
if s.world is None:s.world=bpy.data.worlds.new('Studio neutral world')
s.world.use_nodes=True;s.world.node_tree.nodes.get('Background').inputs[0].default_value=(.32,.32,.32,1);s.world.node_tree.nodes.get('Background').inputs[1].default_value=.32
target=(0,.1875,.0765)
# Three broad reference emitters, uncalibrated studio illumination, not actual water-utility environment.
area('Reference broad key',(.6,.05,.8),target,40,.58)
area('Reference broad fill',(-.65,.45,.4),target,26,.45)
area('Reference rear rim',(.2,-.5,.5),target,30,.5)
loc={'front-side':(.92,.22,.31),'oblique':(.84,.60,.53)}[view]
d=bpy.data.cameras.new('Fixed study camera');c=bpy.data.objects.new('Fixed study camera',d);s.collection.objects.link(c);c.location=loc;aim(c,target);d.type='ORTHO';d.ortho_scale=.56;s.camera=c
s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=48;s.cycles.seed=20261229;s.cycles.use_adaptive_sampling=False;s.cycles.use_denoising=False
s.render.threads_mode='FIXED';s.render.threads=1;s.render.resolution_x=640;s.render.resolution_y=640;s.render.resolution_percentage=100
s.view_settings.view_transform='AgX';s.view_settings.look='None';s.view_settings.exposure=0;s.view_settings.gamma=1
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB';s.render.image_settings.color_depth='8'
s.render.filepath=str(out/'studio.png');bpy.ops.render.render(write_still=True)
png=out/'studio.png';data=png.read_bytes();assert data[:8]==b'\x89PNG\r\n\x1a\n'and struct.unpack('>IIBB',data[16:26])==(640,640,8,2)
assert all(H(p)==h for p,h in pins.items())
(out/'receipt.json').write_text(json.dumps({'terminal':'SANEI_A10J_L3_STUDIO_CAPTURE_ONLY_VISUAL_AUDIT_PENDING','view':view,'inputs':{str(p):h for p,h in pins.items()},'sourceMeshes':9,'sourceTriangles':4064,'boundsM':bb,'camera':{'locationM':loc,'targetM':target,'orthoscaleM':.56},'cycles':{'device':'CPU','threads':1,'samples':48,'seed':20261229,'adaptive':False,'denoise':False},'resolution':[640,640],'renderOnlyGroundGapM':.045,'material':'original Near material unchanged; uncalibrated chrome-like proxy','scope':'Independent static illustrated shape, no real installed/operating envelope or fit/flow/pressure certification. Width, collar radius and bends estimated; actual full-open and swing unknown. No registry or native change.','png':{'bytes':len(data),'sha256':H(png)}},indent=2))
