"""Private isolated PLANT1 source probe / two illustrative studio frames, never combined east-court video."""
import argparse,json,hashlib,pathlib,sys,math,time,traceback,importlib.util
import numpy as np
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from bpy_extras.object_utils import world_to_camera_view
D=pathlib.Path(__file__).parent;H=lambda p:hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()
a=argparse.ArgumentParser();a.add_argument('--mode',choices=['probe','render'],required=True);a.add_argument('--out',type=pathlib.Path,required=True);a.add_argument('--permit-sha256',required=True);a.add_argument('--probe-sha256');a=a.parse_args(sys.argv[sys.argv.index('--')+1:]);assert not a.out.exists()and H(D/'studio-permit.json')==a.permit_sha256
P=json.loads((D/'studio-permit.json').read_text());assert H(D/'importer.py')==P['importerSHA'] and H(__file__)==P['driverSHA']
a.out.mkdir();rp=a.out/'receipt.json';r={'terminal':'HOLD_PLANT1_STUDIO_PENDING','mode':a.mode,'qualityAdmission':False,'rendererAdmission':False,'videoAdmission':False,'nativeMutation':False,'sourceScope':'isolated fictional plant form only, no flowers/species/product or site optical claim','frames':[]}
def save():rp.write_text(json.dumps(r,indent=2,ensure_ascii=False)+'\n')
save()
try:
 sp=importlib.util.spec_from_file_location('plants_exact_source',D/'importer.py');m=importlib.util.module_from_spec(sp);sp.loader.exec_module(m)
 bpy.ops.wm.read_factory_settings(use_empty=True);scene=bpy.context.scene;objs=m.realize(scene);rec=m.verify(objs);(a.out/'source-geometry.json').write_text(json.dumps(rec,indent=2,ensure_ascii=False)+'\n');assert all(rec['gates'].values()),rec['terminal']
 geometry=m.digest(objs);scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=64;scene.cycles.seed=17;scene.cycles.use_denoising=False;scene.cycles.use_adaptive_sampling=False;scene.render.threads_mode='FIXED';scene.render.threads=1;scene.render.resolution_x=640;scene.render.resolution_y=360;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB';scene.render.image_settings.color_depth='8';scene.view_settings.view_transform='AgX';scene.view_settings.look='None';scene.view_settings.exposure=0;scene.view_settings.gamma=1
 scene.world=bpy.data.worlds.new('PLANT1 neutral studio-only world');scene.world.use_nodes=True;bg=scene.world.node_tree.nodes['Background'];bg.inputs[0].default_value=(.65,.65,.65,1);bg.inputs[1].default_value=.55
 def light(n,loc,energy,size,aim):
  dat=bpy.data.lights.new(n,'AREA');dat.energy=energy;dat.shape='DISK';dat.size=size;ob=bpy.data.objects.new(n,dat);scene.collection.objects.link(ob);ob.location=loc;ob.rotation_euler=(Vector(aim)-ob.location).to_track_quat('-Z','Y').to_euler();return ob
 lights=[light('PLANT1 studio key',(8,-.5,6.5),2600,5,(11.65,-1.3,.4)),light('PLANT1 studio fill',(14,-2,4.8),1000,4,(11.65,-1.3,.4))]
 camd=bpy.data.cameras.new('PLANT1 private camera');cam=bpy.data.objects.new(camd.name,camd);scene.collection.objects.link(cam);scene.camera=cam;camd.sensor_fit='HORIZONTAL';camd.sensor_width=36;camd.clip_start=.05;camd.clip_end=100
 poses={'whole':{'eye':[1.2,2.5,4.8],'target':[11.65,-1.3,.3],'lens':40,'expectedBounds':[[.12821546,.27275105],[.83866199,.67695462]]},'detail':{'eye':[8.5,2.9,1.8],'target':[11.65,1.95,.5],'lens':50,'expectedBounds':[[.33910423,.12441128],[.65041406,.91566292]]}}
 V=[];T=[];owners=[];close=[]
 for q in m.S['roles']:
  o=next(o for o in objs if o.name==q['role']);v=[o.matrix_world@z.co for z in o.data.vertices];idx=len(V);V+=v;T.extend(tuple(idx+i for i in t.vertices)for t in o.data.loop_triangles);owners.extend([o.name]*len(o.data.loop_triangles))
  for part in q['parts']:
   if part['tag'].startswith('plant0-'):close+=v[part['start']:part['start']+part['vertices']]
 tree=BVHTree.FromPolygons(V,T,all_triangles=True)
 def pose(key):
  q=poses[key];cam.location=q['eye'];cam.rotation_euler=(Vector(q['target'])-cam.location).to_track_quat('-Z','Y').to_euler();camd.lens=q['lens'];bpy.context.view_layer.update()
  vertices=V if key=='whole'else close;coords=np.array([tuple(world_to_camera_view(scene,cam,x))for x in vertices]);box=[coords[:,:2].min(0).tolist(),coords[:,:2].max(0).tolist()];drift=float(np.max(abs(np.array(box)-np.array(q['expectedBounds']))));assert drift<=2e-5 and np.min(coords[:,2])>.35 and all(.05<=v<=.95 for row in box for v in row)
  # actual low raster first-hit witness, no hidden geometry / no image-selected mask.
  e=cam.location.copy();f=(Vector(q['target'])-e).normalized();right=f.cross(Vector((0,0,1))).normalized();u=right.cross(f).normalized();hf=18/q['lens'];vf=hf*9/16;hits={k.name:0 for k in objs};near=0
  for y in range(90):
   for x in range(160):
    d=(f+right*((x+.5)/80-1)*hf+u*(1-(y+.5)/45)*vf).normalized();p,n,i,t=tree.ray_cast(e,d,1000)
    if p is not None:hits[owners[i]]+=1;near+=t<.35
  assert not near and sum(v for k,v in hits.items()if 'leaf-'in k)>=100 and hits['court-east-plant1-soil']>=10
  return {'pose':q,'actualProjectionBounds':box,'maxProjectionDrift':drift,'minDepthM':float(coords[:,2].min()),'visibleRoleRayCounts160x90':hits,'nearHits':near}
 g={k:pose(k)for k in poses};G={'terminal':'PASS_PLANT1_STUDIO_CAMERA_SOURCE_ONLY','geometrySHA':geometry,'sourceGeometryReceiptSHA':H(a.out/'source-geometry.json'),'poses':g,'settings':{'width':640,'height':360,'samples':64,'seed':17,'threads':1,'denoise':False,'adaptive':False,'view':'AgX','look':'None','exposure':0,'gamma':1},'scope':'isolated illustration, no actual courtyard camera or quality claim'};(a.out/'studio-preflight.json').write_text(json.dumps(G,indent=2)+'\n')
 assert m.digest(objs)==geometry and sum(o.type=='MESH'for o in scene.objects)==4 and sum(o.type=='LIGHT'for o in scene.objects)==2
 r.update({'terminal':'PASS_PLANT1_ACTUAL_ISOLATED_PROBE_ONLY','geometrySHA':geometry,'sourceGeometrySHA':H(a.out/'source-geometry.json'),'studioPreflightSHA':H(a.out/'studio-preflight.json')});save()
 if a.mode=='render':
  old=pathlib.Path('/tmp/east-court-PLANT1-studio-probe-actual');assert a.probe_sha256 and H(old/'studio-preflight.json')==a.probe_sha256 and H(old/'studio-preflight.json')==H(a.out/'studio-preflight.json')and H(old/'source-geometry.json')==H(a.out/'source-geometry.json')
  r['terminal']='HOLD_PLANT1_STUDIO_RENDER_PENDING';save()
  for key in poses:
   assert pose(key)==g[key]and m.digest(objs)==geometry
   dest=a.out/(key+'.png');scene.render.filepath=str(dest);t0=time.monotonic();bpy.ops.render.render(write_still=True);assert m.digest(objs)==geometry and dest.is_file()
   r['frames'].append({'role':key,'path':dest.name,'sha256':H(dest),'seconds':time.monotonic()-t0,'geometrySHA':geometry,'camera':g[key]});save()
  r['terminal']='PLANT1_ISOLATED_STUDIO_IMAGES_CAPTURED_VISUAL_REVIEW_REQUIRED';save()
except Exception as ex:
 r.update({'terminal':'HOLD_PLANT1_ACTUAL_STUDIO_OR_SOURCE','issue':str(ex)});(a.out/'traceback.log').write_text(traceback.format_exc());save();raise
print(r['terminal'])
