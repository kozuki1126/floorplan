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
assert len(args)==6 and args[0] in ('front-top','oblique')
arm=args[5];assert arm in ('A0','B','A1')
view=args[0];out=Path(args[1]);assert not out.exists()
g=P/f'{ID}-near.glb';proof=P/'raw-proof.json';manifest=P/'manifest.json'
pins={g:args[2],proof:args[3],manifest:args[4]}
assert args[2:5]==['351313d205f40fcb8f61fb1954d33b7340ec20e74ac3d3e4f1fff962d2636250','a7f00ba59ea278d51b7ebaae57cf34ae2dc45f29b6720a8191616d1259d23432','56c1578548de2266c5380e3a7b1d2ef584358bacaf7f7cbb4971488d67818b70']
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

# Only the 7 existing longitudinal central crest strips: source rounded resin body.
# No actual radius/geometry claim. World coordinates match generator mm.
profile=[(207,119),(213,160),(230,181),(251,195),(270,198),(294,194),(330,175),(370,137)]
ob=next(o for o in objs if o.name=='rear_body')
mesh=ob.data
def geom_signature():
 return hashlib.sha256(repr([(o.name,tuple(tuple(row)for row in o.matrix_world),tuple(tuple(v.co)for v in o.data.vertices),tuple(tuple(p.vertices)for p in o.data.polygons),tuple(m.name for m in o.data.materials))for o in sorted(objs,key=lambda o:o.name)]).encode()).hexdigest()
before=geom_signature()
def profile_index(v):
 w=ob.matrix_world@v.co
 if abs(abs(w.x)*1000-67.5)>.025:return None
 hit=[i for i,(y,z)in enumerate(profile)if abs(w.y*1000-y)<.025 and abs(w.z*1000-z)<.025]
 return hit[0] if len(hit)==1 else None
faces={};segs={}
for p in mesh.polygons:
 vv0=[mesh.vertices[i]for i in p.vertices]
 ids=[profile_index(v) for v in vv0]
 if None in ids or len(set(ids))!=2:continue
 k,j=sorted(set(ids))
 if j!=k+1 or len({round((ob.matrix_world@v.co).x,4)for v in vv0})<2:continue
 faces[p.index]=k;segs.setdefault(k,[]).append(p)
assert len(faces)==14 and set(segs)==set(range(7)) and all(len(ps)==2 for ps in segs.values())
oldnorm=[n.vector.copy() for n in mesh.corner_normals]
orig_smooth=[p.use_smooth for p in mesh.polygons]
seg_normal=[]
for k in range(7):
 ps=segs[k];n=ps[0].normal.normalized();assert n.dot(ps[1].normal.normalized())>.999999
 seg_normal.append(n)
smooth_norm=[seg_normal[0]]+[(seg_normal[k-1]+seg_normal[k]).normalized()for k in range(1,7)]+[seg_normal[-1]]
normals=[n.copy()for n in oldnorm];modified=[]
for p in mesh.polygons:
 if p.index not in faces:continue
 k=faces[p.index]
 for i in p.loop_indices:
  vi=mesh.loops[i].vertex_index;idp=profile_index(mesh.vertices[vi]);assert idp in (k,k+1)
  normals[i]=smooth_norm[idp]
  if (normals[i]-oldnorm[i]).length>1e-5:modified.append(i)
assert modified and len(modified)<42
if arm=='B':
 for p in mesh.polygons:
  if p.index in faces:p.use_smooth=True
 mesh.normals_split_custom_set(normals);mesh.update()
 assert all((mesh.corner_normals[i].vector-normals[i]).length<.002 for i in range(len(normals)))
 assert all(p.use_smooth==orig_smooth[p.index]for p in mesh.polygons if p.index not in faces)
assert geom_signature()==before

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

# Freeze direct first-hit screen ownership in geometry-only camera coordinates.
# Pixel center rays, top-left indexing. No B pixel used to define target.
from bpy_extras.object_utils import world_to_camera_view
bpy.context.view_layer.update()
dg=bpy.context.evaluated_depsgraph_get()
q=c.rotation_euler.to_quaternion();scale=d.ortho_scale
corners=[world_to_camera_view(s,c,ob.matrix_world@mesh.vertices[vi].co)for p in mesh.polygons if p.index in faces for vi in p.vertices]
xs=[v.x*640 for v in corners];ys=[(1-v.y)*640 for v in corners]
x0=max(0,int(min(xs))-2);x1=min(639,int(max(xs))+2);y0=max(0,int(min(ys))-2);y1=min(639,int(max(ys))+2)
owners={}
for yy in range(y0,y1+1):
 for xx in range(x0,x1+1):
  start=c.location+q@Vector((((xx+.5)/640-.5)*scale,(.5-(yy+.5)/640)*scale,0))
  hit,loc0,n,fi,obj,matrix=s.ray_cast(dg,start,q@Vector((0,0,-1)))
  if hit and obj.name==ob.name and fi in faces:owners[yy*640+xx]=faces[fi]
assert len(owners)>300
dilated=set()
for idx in owners:
 yy,xx=divmod(idx,640)
 for dy in (-1,0,1):
  for dx in (-1,0,1):
   if 0<=yy+dy<640 and 0<=xx+dx<640:dilated.add((yy+dy)*640+xx+dx)
# Compare pairs crossing genuine two-crest-segment boundary at one pixel spacing,
# then use 2-pixel-away samples only where each side retains its same direct owner.
pairs={}
for idx,k in owners.items():
 yy,xx=divmod(idx,640)
 for step,sx,sy in ((1,1,0),(640,0,1)):
  if xx+sx>=640 or yy+sy>=640:continue
  j=idx+step;jk=owners.get(j)
  if jk is None or abs(k-jk)!=1:continue
  a=idx-step*2;b=j+step*2
  if not (0<=xx-2*sx<640 and 0<=xx+3*sx<640 and 0<=yy-2*sy<640 and 0<=yy+3*sy<640):continue
  if owners.get(a)==k and owners.get(b)==jk:pairs.setdefault(str(min(k,jk)),[]).append([a,b])
mask={'view':view,'targetFaceIndices':faces,'directOwnerPixels':len(owners),'maskPixels':sorted(dilated),'seamPairs':pairs,'basis':'A0 direct ray pixel centers + one 8-neighbour AA halo; identical recomputation all arms; no broad rectangle'}
(out/'source-mask.json').write_text(json.dumps(mask,sort_keys=True,separators=(',',':')))
assert geom_signature()==before

s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=48;s.cycles.seed=20261229;s.cycles.use_adaptive_sampling=False;s.cycles.use_denoising=False
s.render.threads_mode='FIXED';s.render.threads=1;s.render.resolution_x=640;s.render.resolution_y=640;s.render.resolution_percentage=100
s.view_settings.view_transform='AgX';s.view_settings.look='None';s.view_settings.exposure=0;s.view_settings.gamma=1
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB';s.render.image_settings.color_depth='8'
s.render.filepath=str(out/'studio.png');bpy.ops.render.render(write_still=True)
png=out/'studio.png';data=png.read_bytes();assert data[:8]==b'\x89PNG\r\n\x1a\n'and struct.unpack('>IIBB',data[16:26])==(640,640,8,2)
assert all(H(p)==h for p,h in pins.items())
(out/'receipt.json').write_text(json.dumps({'terminal':'FUJI_FS315_CREST_NORMALS_CAPTURE_ONLY_VISUAL_AUDIT_PENDING','arm':arm,'view':view,'geometrySignature':before,'sourceMaskSha256':H(out/'source-mask.json'),'editedNormalLoopCount':len(modified)if arm=='B'else 0,'inputs':{str(p):h for p,h in pins.items()},'sourceMeshes':10,'sourceTriangles':1916,'boundsM':bb,'camera':{'locationM':loc,'targetM':target,'orthoscaleM':.65},'cycles':{'device':'CPU','threads':1,'samples':48,'seed':20261229,'adaptive':False,'denoise':False},'resolution':[640,640],'renderOnlyGroundGapM':.0001,'material':'original Near material unchanged; isolated existing central crest shading normals B only','scope':'Independent fixed OFF/rest reference. Table tilt, housing, rest gap and controls approximated. No powered action, heater, bag, actual support, fit or electrical certification. No registry or native change.','png':{'bytes':len(data),'sha256':H(png)}},indent=2))
