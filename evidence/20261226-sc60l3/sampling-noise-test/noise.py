"""SC60 fixed-camera sample-count-only noise experiment. No source/renderer changes."""
import bpy,sys,hashlib,json,time,math
from pathlib import Path
from mathutils import Vector
raw,out=map(Path,sys.argv[sys.argv.index('--')+1:]);assert not out.exists();out.mkdir()
assert bpy.app.version_string=='4.3.2'
p=raw/'nipponheater-sc60l3-closed-chassis610456622-reference-near.glb';qa=raw/'raw-verification.json'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(p)=='871b83f28a355e773923553998c3d05e785f46a781edd097b3301ae146582bd9' and sha(qa)=='6a40b9530fb8c1e370f11a6e0bcb01ce4cc220fc0f9d9a4a25156cc32e27fdec'
q=json.loads(qa.read_text());n=q['rows'][0];assert q['status']=='PASS_STATIC_CHASSIS_ONLY' and n['sha256']==sha(p) and n['triangles']==2756 and n['draws']==5 and n['trayCount']==n['trueOpenTrayCavityCount']==9 and n['wireRods']==135 and n['glassSolids']==3 and n['frontAndSideRays']==15 and n['sourceOpticalAndOperationalVerification'] is False
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(p))
s=bpy.context.scene;meshes=[o for o in s.objects if o.type=='MESH'];assert len(meshes)==5
def snapshot():
 rows=[]
 for o in sorted(meshes,key=lambda o:o.name):
  g=o.data;g.calc_loop_triangles();mats=[]
  for m in g.materials:
   bs=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
   mats.append([m.name,list(bs.inputs['Base Color'].default_value),bs.inputs['Metallic'].default_value,bs.inputs['Roughness'].default_value,bs.inputs['Alpha'].default_value])
  rows.append([o.name,[list(v.co)for v in g.vertices],[list(t.vertices)for t in g.loop_triangles],[list(a)for a in o.matrix_world],mats])
 return hashlib.sha256(json.dumps(rows,separators=(',',':')).encode()).hexdigest()
before=snapshot();assert before=='0bd1f52f09ea20286110c77cd321d155aec9592c9baec2ac009fafc4919abaa1'
def aim(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.mesh.primitive_plane_add(size=4,location=(0,0,-.002));plane=bpy.context.object
m=bpy.data.materials.new('Neutral reference floor');m.diffuse_color=(.23,.24,.25,1);plane.data.materials.append(m)
s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.use_denoising=False;s.cycles.use_adaptive_sampling=False;s.cycles.use_animated_seed=False
s.render.threads_mode='FIXED';s.render.threads=1;s.render.resolution_x=s.render.resolution_y=600;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.image_settings.color_depth='8';s.render.use_stamp=False;s.view_settings.view_transform='AgX';s.view_settings.exposure=-.25
s.world=bpy.data.worlds.new('Neutral world');s.world.use_nodes=True;bg=s.world.node_tree.nodes.get('Background');bg.inputs[0].default_value=(.31,.32,.34,1);bg.inputs[1].default_value=.32
lights=[((1.1,-1.35,1.8),85,1.0),((-1.1,-.5,1.4),55,.9),((.3,1.35,1.5),80,1.0)]
for pos,power,size in lights:
 bpy.ops.object.light_add(type='AREA',location=pos);o=bpy.context.object;o.data.energy=power;o.data.size=size;aim(o,(0,0,.31))
bpy.ops.object.camera_add(location=(1.15,-1.7,1.0));cam=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=1.08;aim(cam,(0,0,.31));s.camera=cam;bpy.context.view_layer.update()
# Frozen pixel ROIs from prior actual customer-oblique, source geometry admission below.
ROI={'flatMetal':[280,125,320,145],'glassTray':[230,200,280,220],'background':[20,20,48,48]}
EDGES=[[[160,100],[185,100]],[[140,110],[165,110]],[[119,120],[144,120]],[[110,130],[130,130]]]
r={'scope':'sampling noise only; source shape/material/optical/installation/full visual/normal app unchanged and unverified','sourceVisualHOLD':True,'normalRegistry':False,'rawSHA256':sha(p),'rawAuditSHA256':sha(qa),'geomMaterialSHA256':before,'camera':{'location':[1.15,-1.7,1.0],'target':[0,0,.31],'orthoScale':1.08},'lights':lights,'worldStrength':.32,'exposure':-.25,'resolution':[600,600],'adaptiveSampling':False,'denoise':False,'threads':1,'roiXYXY':ROI,'edgeSamplePairs':EDGES,'frames':[],'status':'RUNNING'}
def persist():(out/'noise-receipt.json').write_text(json.dumps(r,indent=2)+'\n')
def point_roles(x,y):
 vs=cam.data.view_frame(scene=s);lx=min(v.x for v in vs)+(x+.5)/600*(max(v.x for v in vs)-min(v.x for v in vs));ly=max(v.y for v in vs)-(y+.5)/600*(max(v.y for v in vs)-min(v.y for v in vs))
 o=cam.matrix_world@Vector((lx,ly,0));d=cam.matrix_world.to_quaternion()@Vector((0,0,-1));roles=[]
 for k in range(7):
  hit,pos,n,idx,obj,mat=s.ray_cast(bpy.context.evaluated_depsgraph_get(),o,d,distance=5)
  if not hit:roles.append(('world',list(n)));break
  role='floor' if obj==plane else obj.data.materials[0].name if obj in meshes else 'unexpected'
  roles.append((role,list(n)))
  if role!='Clear_wrap_glass_proxy':break
  o=pos+d*.00005
 return roles
try:
 def samples(rect):
  x0,y0,x1,y1=rect;return [point_roles(x,y)for y in range(y0,y1)for x in range(x0,x1)]
 flat=samples(ROI['flatMetal']);glass=samples(ROI['glassTray']);background=samples(ROI['background'])
 flatgood=sum(q[0][0]=='SUS430_exterior_proxy'and q[0][1][2]>.99 for q in flat)
 glassgood=sum(q[0][0]=='Clear_wrap_glass_proxy'for q in glass);behind=sum(any(v[0]=='SUS_tray_shelf_proxy'for v in q[1:])for q in glass)
 bkgood=sum(q[0][0]in('world','floor')for q in background)
 ed=[]
 for a,b in EDGES:
  ar=[point_roles(a[0]+dx,a[1]+dy)[0][0]for dy in (-1,0,1)for dx in (-1,0,1)]
  br=[point_roles(b[0]+dx,b[1]+dy)[0][0]for dy in (-1,0,1)for dx in (-1,0,1)]
  ed.append({'outsideRoles':ar,'insideRoles':br})
 r['sourceRoiAdmission']={'flatMetalSamples':len(flat),'flatTopOpaqueHits':flatgood,'glassTraySamples':len(glass),'glassFirstHits':glassgood,'trayBehindHits':behind,'backgroundSamples':len(background),'backgroundNonAssetHits':bkgood,'edgePairs':ed};persist()
 assert flatgood==len(flat) and glassgood>=.8*len(glass) and behind>=.1*len(glass) and bkgood==len(background) and all(all(x in ('world','floor')for x in e['outsideRoles'])and all(x=='SUS430_exterior_proxy'for x in e['insideRoles'])for e in ed),'strict source ROI preflight HOLD'
 def settings():
  return [snapshot(),list(cam.location),list(cam.rotation_euler),cam.data.ortho_scale,s.render.engine,s.cycles.device,s.cycles.use_denoising,s.cycles.use_adaptive_sampling,s.render.threads,s.render.resolution_x,s.render.resolution_y,s.view_settings.view_transform,s.view_settings.exposure,list(bg.inputs[0].default_value),bg.inputs[1].default_value,[(list(o.location),list(o.rotation_euler),o.data.energy,o.data.size) for o in s.objects if o.type=='LIGHT']]
 fixed=settings()
 for tag,count,seed in [('A0-42',24,42),('A0-43',24,43),('B-42',96,42),('B-43',96,43),('A1-42',24,42)]:
  assert settings()==fixed and sha(p)==r['rawSHA256'] and sha(qa)==r['rawAuditSHA256']
  s.cycles.samples=count;s.cycles.seed=seed;f=out/(tag+'.png');s.render.filepath=str(f);start=time.monotonic();bpy.ops.render.render(write_still=True)
  assert f.exists() and settings()==fixed and sha(p)==r['rawSHA256'] and sha(qa)==r['rawAuditSHA256']
  r['frames'].append({'tag':tag,'samples':count,'seed':seed,'sha256':sha(f),'seconds':time.monotonic()-start,'settingsExact':True,'sourceExact':True});persist()
 r['status']='COMPLETE_PENDING_NOISE_AUDIT';persist()
except Exception as e:r['status']='HOLD';r['error']=repr(e);persist();raise
