"""Isolated SC60 rod cross-section only, fixed source-bound middle tray crop. Not whole appearance."""
import bpy,sys,json,hashlib,math,time,shutil
from pathlib import Path
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
A,B,O,PRIOR=map(Path,sys.argv[sys.argv.index('--')+1:]);O.mkdir(exist_ok=False);assert bpy.app.version_string=='4.3.2';H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();ID='nipponheater-sc60l3-closed-chassis610456622-reference';Ga=A/(ID+'-near.glb');Gb=B/(ID+'-near.glb');assert H(Ga)=='871b83f28a355e773923553998c3d05e785f46a781edd097b3301ae146582bd9' and H(Gb)=='bf65474622ffc3f756b16bf67ce08df2f25071f0022d2e20adb2e7f01e3dfb65';qa=json.loads((B/'rod8-delta-audit.json').read_text());assert qa['status']=='PASS_LOCAL_ROD_GEOMETRY_ONLY' and qa['records']['near']['materialsExact'];parts=json.loads((A/'near-parts.json').read_text())['parts'];rods=[p for p in parts if p['role'].startswith('tier-1-mesh-1-')];assert len(rods)==15;tray=next(p for p in parts if p['role']=='tier-1-tray-1');RES=480;SCALE=.27;OLD_CAM=Vector((1.15,-1.7,1.0));OLD_TARGET=Vector((0,0,.31));TARGET=Vector((0,.044,.264));DELTA=TARGET-OLD_TARGET;LIGHTS=[((1.1,-1.35,1.8),85,1.0),((-1.1,-.5,1.4),55,.9),((.3,1.35,1.5),80,1.0)]
R={'scope':'fixed source-bound middle-center tray crop only; 96spp same baseline light; no whole scene, optical, diameter, thermal, load, app or installation certification','priorLightingHOLD':True,'sourceVisualHOLD':True,'normalRegistry':False,'rawHashes':[H(Ga),H(Gb)],'cameraScale':SCALE,'cameraTarget':list(TARGET),'resolution':RES,'samples':96,'seed':42,'status':'RUNNING','frames':[]}
def persist():(O/'receipt.json').write_text(json.dumps(R,indent=2)+'\n')
def aim(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def setup(p):
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(p));s=bpy.context.scene;meshes=[o for o in s.objects if o.type=='MESH'];assert len(meshes)==5
 mat=[]
 for o in sorted(meshes,key=lambda a:a.name):
  m=o.data.materials[0];bs=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED');mat.append([m.name,list(bs.inputs['Base Color'].default_value),bs.inputs['Metallic'].default_value,bs.inputs['Roughness'].default_value,bs.inputs['Alpha'].default_value])
 bpy.ops.mesh.primitive_plane_add(size=4,location=(0,0,-.002));plane=bpy.context.object;m=bpy.data.materials.new('Neutral reference floor');m.diffuse_color=(.23,.24,.25,1);plane.data.materials.append(m)
 s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.use_denoising=False;s.cycles.use_adaptive_sampling=False;s.cycles.use_animated_seed=False;s.cycles.samples=96;s.cycles.seed=42
 s.render.threads_mode='FIXED';s.render.threads=1;s.render.resolution_x=s.render.resolution_y=RES;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.image_settings.color_depth='8';s.render.use_stamp=False;s.view_settings.view_transform='AgX';s.view_settings.exposure=-.25
 s.world=bpy.data.worlds.new('Neutral world');s.world.use_nodes=True;bg=s.world.node_tree.nodes.get('Background');bg.inputs[0].default_value=(.31,.32,.34,1);bg.inputs[1].default_value=.32
 for pos,power,size in LIGHTS:
  bpy.ops.object.light_add(type='AREA',location=pos);o=bpy.context.object;o.data.energy=power;o.data.size=size;aim(o,(0,0,.31))
 bpy.ops.object.camera_add(location=OLD_CAM+DELTA);cam=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=SCALE;aim(cam,TARGET);s.camera=cam;bpy.context.view_layer.update()
 return s,cam,meshes,plane,mat
# Classify geometric ray hits against old declared rod bounds, not image values.
def contains(part,pos,tol=.15):return all(lo-tol<=v*1000<=hi+tol for v,(lo,hi)in zip(pos,part['boundsMm']))
def classify(s,cam,meshes,plane,x,y):
 v=cam.data.view_frame(scene=s);lx=min(i.x for i in v)+(x+.5)/RES*(max(i.x for i in v)-min(i.x for i in v));ly=max(i.y for i in v)-(y+.5)/RES*(max(i.y for i in v)-min(i.y for i in v));o=cam.matrix_world@Vector((lx,ly,0));d=cam.matrix_world.to_quaternion()@Vector((0,0,-1));glass=0
 for k in range(7):
  hit,pos,n,idx,obj,mat=s.ray_cast(bpy.context.evaluated_depsgraph_get(),o,d,distance=5)
  if not hit:return None
  role='floor'if obj==plane else obj.data.materials[0].name if obj in meshes else 'unexpected'
  if role=='Clear_wrap_glass_proxy':glass+=1;o=pos+d*.00005;continue
  if not glass:return None
  if role=='SUS_tray_shelf_proxy':
   matches=[p['role']for p in rods if contains(p,pos)]
   if len(matches)==1:return matches[0]
   if not matches and contains(tray,pos):return 'gap'
  if role=='SUS430_exterior_proxy':return 'stop-control'
  return None
 return None
try:
 maps={};mats=[]
 # deterministic geometric projection: classify bounded pixel grid every 2 px, for both sources, before any image.
 for label,p in [('A0',Ga),('B',Gb)]:
  s,c,meshes,plane,mat=setup(p);mats.append(mat);M={}
  for y in range(8,RES-8,2):
   for x in range(8,RES-8,2):
    k=classify(s,c,meshes,plane,x,y)
    if k:M[(x,y)]=k
  maps[label]=M
 assert mats[0]==mats[1];P=[];controls=[];M=maps['A0'];N=maps['B']; common={p:k for p,k in M.items()if N.get(p)==k}
 for rod in rods:
  name=rod['role'];rpoints=sorted((p for p,k in common.items()if k==name),key=lambda p:(p[1],p[0]));pairs=[]
  for x,y in rpoints:
   opts=[((dx*dx+dy*dy),x+dx,y+dy)for dx in range(-12,13,2)for dy in range(-12,13,2)if 16<=dx*dx+dy*dy<=144 and common.get((x+dx,y+dy))=='gap']
   if opts:
    _,gx,gy=min(opts);pairs.append([[x,y],[gx,gy]])
  # At most 8 evenly spaced deterministic pairs per admitted rod; no brightness selection.
  if len(pairs)>=8:P.append({'rod':name,'pairs':[pairs[min(len(pairs)-1,math.floor(i*len(pairs)/8))]for i in range(8)]})
 for key in ['gap','stop-control']:
  pts=sorted((p for p,k in common.items()if k==key),key=lambda p:(p[1],p[0]));controls.append({'role':key,'points':[pts[min(len(pts)-1,i*len(pts)//48)]for i in range(48)]if len(pts)>=48 else pts})
 R['sourcePairs']=P;R['controls']=controls;R['sharedSourcePixels']={k:sum(v==k for v in common.values())for k in sorted(set(common.values()))};R['materialsExact']=True;persist();assert len(P)>=8 and all(len(q['points'])>=24 for q in controls),'ray admission HOLD'
 old=json.loads((PRIOR/'receipt.json').read_text());assert old['status']=='RUNNING' and old['frames'] and 1<=len(old['frames'])<3;assert [f['tag']for f in old['frames']]==['A0','B','A1'][:len(old['frames'])];assert all(old[k]==R[k] for k in ['rawHashes','cameraScale','cameraTarget','resolution','samples','seed','sourcePairs','controls','sharedSourcePixels','materialsExact']);R['resumedFrom']={'receiptSHA':H(PRIOR/'receipt.json'),'frames':len(old['frames']),'cause':'prior execution time bound ended before all render frames; exact same geometric admission and sample settings, no retry completed frames'}
 for f in old['frames']:
  a=PRIOR/(f['tag']+'.png');b=O/a.name;assert H(a)==f['sha256'];shutil.copyfile(a,b);assert H(b)==f['sha256'];R['frames'].append(f)
 persist()
 for tag,p in [('A0',Ga),('B',Gb),('A1',Ga)][len(R['frames']):]:
  s,c,meshes,plane,mat=setup(p);assert mat==mats[0];s.render.filepath=str(O/(tag+'.png'));t=time.monotonic();bpy.ops.render.render(write_still=True);f=O/(tag+'.png');assert f.exists();R['frames'].append({'tag':tag,'sha256':H(f),'sourceSha':H(p),'seconds':time.monotonic()-t,'materialsExact':True});persist()
 R['status']='COMPLETE_DETAIL_COMPARE_PENDING';persist()
except Exception as e:R['status']='HOLD';R['failure']=repr(e);persist();raise
