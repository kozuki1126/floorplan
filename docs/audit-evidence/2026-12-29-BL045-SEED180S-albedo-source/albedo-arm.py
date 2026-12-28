"""SEED V1 cabinet albedo A0/B/A1; source-ray masks first; actual CG-only."""
import bpy,sys,pathlib,json,hashlib,math,struct
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:];assert len(args)==3
raw,out=map(pathlib.Path,args[:2]);arm=args[2];assert arm in ('A0','B','A1')
if out.exists():raise SystemExit('fresh output required')
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
p=raw/'aichi-seed180s-naturalbrown-closed-empty-reference-near.glb'
historical='940028285960950a8e828e5e4ba37b63e3ad7fc7b7d53791643a3795c230dbf6'
if arm=='B':
 rp=raw/'receipt.json';receipt=json.loads(rp.read_text())
 assert receipt['terminal']=='SEED180S_CABINET_ALBEDO_CG_ONLY_BYTE_PRESERVATION_PASS' and receipt['sourceRawReceiptSha256']=='ced495255b9bf940db3737479074bc516cdd24ddf238991cf15733a65deed567'
 assert receipt['candidateScriptSha256']=='75d5544cd9c0a12508765a123b2d84cd73772fb4c399177910eeb823df7b768a' and receipt['candidateLinearBaseColor']==[.2665,.15275,.06825,1]
 near=next(x for x in receipt['rows'] if x['lod']=='near');assert near['sourceSha256']==historical and near['derivedSha256']==sha(p) and near['allBinChunkByteExact'] and near['allJsonExceptOneLiteralByteExact']
else:
 rp=raw/'raw-verification.json';receipt=json.loads(rp.read_text())
 assert sha(rp)=='ced495255b9bf940db3737479074bc516cdd24ddf238991cf15733a65deed567' and receipt['terminal']=='SEED180S_CLOSED_EMPTY_RAW_GEOMETRY_REFERENCE_PASS_ONLY' and sha(p)==historical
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
views=[('front-oblique',(1.5,-3.8,1.95)),('high-oblique',(-.9,-2.6,3.6))]
# Fixed source-local probes: no image-driven coordinate selection.
theta=math.atan2(200,780);C=math.cos(theta);S=math.sin(theta);Z0=900-362*S-80*C;Y0=40*S
def boxpoint(x,u,h):return (x/1000,(Y0+u*C-h*S)/1000,(Z0+u*S+h*C)/1000)
sites=[]
for x,y in [(-.414,-.390),(.414,-.388)]:
 for z in (.205,.335,.465):sites.append({'id':f'cabinet-{x}-{z}','class':'cabinet','role':'SEED_closed_cabinet_and_panels','point':(x,y,z),'radius':4,'plane':y})
for x in (-488,0,488):
 for u in (-182,182):sites.append({'id':f'box-{x}-{u}','class':'box','role':'SEED_14_open_boxes','point':boxpoint(x,u,8),'radius':2,'plane':8})
for i,xy in enumerate(((-1.02,-.65),(1.0,-.65))):sites.append({'id':f'ground-{i}','class':'ground','role':'Studio-only-neutral-ground','point':(*xy,-.001),'radius':4,'plane':-.001})
def masks(name,loc):
 cam.location=loc;aim(cam,target);bpy.context.view_layer.update()
 M=cam.matrix_world;direction=(M.to_quaternion()@Vector((0,0,-1))).normalized();deps=bpy.context.evaluated_depsgraph_get()
 result=[];used=set()
 for spec in sites:
  ndc=world_to_camera_view(s,cam,Vector(spec['point']))
  px=int(math.floor(ndc.x*640));py=int(math.floor((1-ndc.y)*640));r=spec['radius']
  if not (r<=px<640-r and r<=py<640-r):
   result.append(dict(spec,center=[px,py],pixels=0,validPixels=0,eligible=False,reason='out-of-frame'));continue
  valid=0;roles={};maxPlaneErr=0.;overlap=False
  for y in range(py-r,py+r+1):
   for x in range(px-r,px+r+1):
    overlap|=(x,y) in used;used.add((x,y))
    o=M@Vector((((x+.5)/640-.5)*2.55,(.5-(y+.5)/640)*2.55,0))
    hit,p,n,fi,obj,_=s.ray_cast(deps,o,direction,distance=20)
    role=obj.name if hit else 'MISS';roles[role]=roles.get(role,0)+1
    if role!=spec['role']:continue
    if spec['class']=='cabinet':err=abs(p.y-spec['plane'])*1000;normalOK=n.y<-.999
    elif spec['class']=='box':
     yy=p.y*1000-Y0;zz=p.z*1000-Z0;hh=-yy*S+zz*C;err=abs(hh-8);normalOK=n.dot(Vector((0,-S,C)))>.999
    else:err=abs(p.z+.001)*1000;normalOK=n.z>.999
    maxPlaneErr=max(maxPlaneErr,err)
    if err<=.1 and normalOK:valid+=1
  total=(2*r+1)**2
  result.append(dict(spec,center=[px,py],pixels=total,validPixels=valid,roleCounts=roles,maxPlaneErrorMm=round(maxPlaneErr,6),overlap=overlap,eligible=valid==total and not overlap))
 return {'name':name,'cameraM':loc,'sites':result,'pass':all(x['eligible'] for x in result)}
# Source-math admission before ANY render in each arm. Preserve mask HOLD.
maskrows=[masks(n,l) for n,l in views]
mp=out/'source-masks.json';mp.write_text(json.dumps({'terminal':'SEED_ALBEDO_SOURCE_MASKS_PASS' if all(x['pass'] for x in maskrows) else 'SEED_ALBEDO_SOURCE_MASKS_HOLD','views':maskrows},indent=2)+'\n')
assert all(x['pass'] for x in maskrows),'source-role/plane preflight HOLD; no render'
rows=[]
for name,loc in views:
 cam.location=loc;aim(cam,target);f=out/(name+'.png');s.render.filepath=str(f)
 bpy.ops.render.render(write_still=True);assert f.is_file() and f.stat().st_size>0
 rows.append({'name':name,'cameraM':loc,'targetM':target,'bytes':f.stat().st_size,'sha256':sha(f)})
(out/'receipt.json').write_text(json.dumps({'terminal':'SEED_ALBEDO_ARM_TECHNICAL_ONLY','arm':arm,'masksSha256':sha(mp),'studioSha256':sha(pathlib.Path(__file__)),'inputReceiptSha256':sha(rp),'rawGlbSha256':sha(p),'sourceBoundsM':bounds,'resolution':[640,640],'samples':48,'threads':1,'denoise':False,'seed':17,'orthoScaleM':2.55,'studioOnlyFloorZ':-.001,'images':rows,'scope':'V1 geometry only, fixed same-camera source-bound material diagnostic, source ray masks exact plane/role. No measured maker albedo, texture or grain, finish, physical or placement admission.'},indent=2)+'\n')
