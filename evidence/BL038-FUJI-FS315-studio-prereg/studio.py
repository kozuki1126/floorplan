#!/usr/bin/env python3
"""FUJI FS-315 OFF rest static presentation studio. Actual raw-admitted inputs only; no geometry/material changes."""
import bpy,json,sys,hashlib,struct,re
from pathlib import Path
from mathutils import Vector
ID='fujiimpulse-fs315-off-rest-reference'
P=Path('/tmp/fs315-v1')
def H(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def aim(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def area(name,loc,target,power,size):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size
 o=bpy.data.objects.new(name,d);bpy.context.scene.collection.objects.link(o);o.location=loc;aim(o,target)
args=sys.argv[sys.argv.index('--')+1:]
assert len(args)==5 and args[0] in ('front-top','oblique')
view=args[0];out=Path(args[1]);assert not out.exists()
g=P/f'{ID}-near.glb';proof=P/'raw-proof.json';manifest=P/'manifest.json'
pins={g:args[2],proof:args[3],manifest:args[4]}
assert args[2:]==['351313d205f40fcb8f61fb1954d33b7340ec20e74ac3d3e4f1fff962d2636250','a7f00ba59ea278d51b7ebaae57cf34ae2dc45f29b6720a8191616d1259d23432','56c1578548de2266c5380e3a7b1d2ef584358bacaf7f7cbb4971488d67818b70']
assert all(re.fullmatch('[0-9a-f]{64}',h)and H(p)==h for p,h in pins.items())
r=json.loads(proof.read_text());m=json.loads(manifest.read_text())
assert r['terminal']=='FUJI_FS315_RAW_OFF_REST_REFERENCE_PASS_ONLY'and r['assetId']==ID
assert m['terminal']=='FUJI_FS315_GENERATION_ONLY'and m['assetId']==ID
for row,original,lod,tri in zip(r['lods'],m['rows'],('near','mid','far'),(1916,1100,764)):
 assert row['lod']==original['lod']==lod and row['triangles']==original['triangles']==tri and row['draws']==original['draws']==10
 f=P/f'{ID}-{lod}.glb';assert H(f)==row['sha256']==original['glb']['sha256']
 assert all(abs(a-b)<.025 for a,b in zip(row['boundsMm'],[-182.5,0,0,182.5,376,198]))
assert len(r['lods'])==len(m['rows'])==3
out.mkdir()
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(g))
s=bpy.context.scene;objs=[o for o in s.objects if o.type=='MESH'];assert len(objs)==10
for o in objs:o.data.calc_loop_triangles()
assert sum(len(o.data.loop_triangles)for o in objs)==1916
bpy.context.view_layer.update()
vv=[o.matrix_world@v.co for o in objs for v in o.data.vertices]
bb=[[min(v[i]for v in vv)for i in range(3)],[max(v[i]for v in vv)for i in range(3)]]
assert all(abs(a-b)<.000025 for a,b in zip(bb[0]+bb[1],[-.1825,0,0,.1825,.376,.198]))
# Render-only neutral matte ground 0.1 mm below modeled contact; not an approved worktable.
bpy.ops.mesh.primitive_plane_add(size=20,location=(0,0,-.0001));ground=bpy.context.object;ground.name='Studio backdrop only - tabletop datum reference'
mat=bpy.data.materials.new('Studio neutral matte');mat.use_nodes=True;mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.18,.185,.19,1);ground.data.materials.append(mat)
if s.world is None:s.world=bpy.data.worlds.new('Studio neutral world')
s.world.use_nodes=True;s.world.node_tree.nodes.get('Background').inputs[0].default_value=(.32,.32,.32,1);s.world.node_tree.nodes.get('Background').inputs[1].default_value=.32
target=(0,.188,.099)
# Three broad reference emitters, uncalibrated studio illumination, not actual water-utility environment.
area('Reference broad key',(.6,-.48,.8),target,45,.58)
area('Reference broad fill',(-.65,-.45,.4),target,22,.45)
area('Reference rear rim',(.2,.75,.5),target,30,.5)
loc={'front-top':(.16,-.90,.58),'oblique':(.79,-.68,.53)}[view]
d=bpy.data.cameras.new('Fixed study camera');c=bpy.data.objects.new('Fixed study camera',d);s.collection.objects.link(c);c.location=loc;aim(c,target);d.type='ORTHO';d.ortho_scale=.65;s.camera=c
s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=48;s.cycles.seed=20261229;s.cycles.use_adaptive_sampling=False;s.cycles.use_denoising=False
s.render.threads_mode='FIXED';s.render.threads=1;s.render.resolution_x=640;s.render.resolution_y=640;s.render.resolution_percentage=100
s.view_settings.view_transform='AgX';s.view_settings.look='None';s.view_settings.exposure=0;s.view_settings.gamma=1
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB';s.render.image_settings.color_depth='8'
s.render.filepath=str(out/'studio.png');bpy.ops.render.render(write_still=True)
png=out/'studio.png';data=png.read_bytes();assert data[:8]==b'\x89PNG\r\n\x1a\n'and struct.unpack('>IIBB',data[16:26])==(640,640,8,2)
assert all(H(p)==h for p,h in pins.items())
(out/'receipt.json').write_text(json.dumps({'terminal':'FUJI_FS315_STUDIO_CAPTURE_ONLY_VISUAL_AUDIT_PENDING','view':view,'inputs':{str(p):h for p,h in pins.items()},'sourceMeshes':10,'sourceTriangles':1916,'boundsM':bb,'camera':{'locationM':loc,'targetM':target,'orthoscaleM':.65},'cycles':{'device':'CPU','threads':1,'samples':48,'seed':20261229,'adaptive':False,'denoise':False},'resolution':[640,640],'renderOnlyGroundGapM':.0001,'material':'original Near material unchanged; uncalibrated cream and dark plastic/metal appearance proxy','scope':'Independent fixed OFF/rest reference. Table tilt, housing, rest gap and controls approximated. No powered action, heater, bag, actual support, fit or electrical certification. No registry or native change.','png':{'bytes':len(data),'sha256':H(png)}},indent=2))
