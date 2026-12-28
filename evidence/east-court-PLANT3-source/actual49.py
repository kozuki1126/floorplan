"""Separate PLANT3 studio49 A0/B/A1 actual source/mesh only comparison; no native or combined edit."""
import argparse,json,hashlib,pathlib,sys,math,time,traceback,importlib.util,subprocess
import numpy as np
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from bpy_extras.object_utils import world_to_camera_view
D=pathlib.Path(__file__).parent;H=lambda p:hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()
a=argparse.ArgumentParser();a.add_argument('--mode',choices=['probe','render'],required=True);a.add_argument('--out',type=pathlib.Path,required=True);a.add_argument('--permit-sha256',required=True);a.add_argument('--probe-sha256');a=a.parse_args(sys.argv[sys.argv.index('--')+1:]);assert not a.out.exists()and H(D/'permit49.json')==a.permit_sha256
P=json.loads((D/'permit49.json').read_text());assert H(D/'importer.py')==P['importerSHA'] and H(__file__)==P['driverSHA'] and H(D/'camera49-static.json')==P['camera49SourceSHA']
C=json.loads((D/'camera49-static.json').read_text());assert all(C['gates'].values())and C['priorOldDetailHOLD_SHA']==H(D/'camera-static.json')
OLD=pathlib.Path('/tmp/east-court-PLANT1-source');HIST=pathlib.Path('/tmp/east-court-PLANT1-studio-render-actual');assert H(OLD/'importer.py')=='6b338fb8b292636ab774d60d9c63331c72bdc0dee23fba9cd544e16b05ee8e5c'
oldrec=json.loads((HIST/'receipt.json').read_text());assert oldrec['terminal']=='PLANT1_ISOLATED_STUDIO_IMAGES_CAPTURED_VISUAL_REVIEW_REQUIRED'and all(H(HIST/q['path'])==q['sha256']for q in oldrec['frames'])
a.out.mkdir();rp=a.out/'receipt.json';r={'terminal':'HOLD_PLANT3_49_PENDING','mode':a.mode,'qualityAdmission':False,'rendererAdmission':False,'videoAdmission':False,'nativeMutation':False,'sourceScope':'isolated fictional foliage mesh A0/B/A1; new detail49mm, original whole40mm, no combined scene/optical/site claim','frames':[]}
def save():rp.write_text(json.dumps(r,indent=2,ensure_ascii=False)+'\n')
save()
def load(path,name):
 sp=importlib.util.spec_from_file_location(name,path);m=importlib.util.module_from_spec(sp);sp.loader.exec_module(m);return m
old=load(OLD/'importer.py','plant1_source');new=load(D/'importer.py','plant3_source')
def setup(key):
 m=old if key=='A'else new
 bpy.ops.wm.read_factory_settings(use_empty=True);scene=bpy.context.scene;objs=m.realize(scene);rec=m.verify(objs);assert all(rec['gates'].values()),rec['terminal'];geometry=m.digest(objs)
 # Exact PLANT1 historical studio settings and lights; no additional object.
 scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=64;scene.cycles.seed=17;scene.cycles.use_denoising=False;scene.cycles.use_adaptive_sampling=False;scene.render.threads_mode='FIXED';scene.render.threads=1;scene.render.resolution_x=640;scene.render.resolution_y=360;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB';scene.render.image_settings.color_depth='8';scene.view_settings.view_transform='AgX';scene.view_settings.look='None';scene.view_settings.exposure=0;scene.view_settings.gamma=1
 scene.world=bpy.data.worlds.new('PLANT1 neutral studio-only world');scene.world.use_nodes=True;bg=scene.world.node_tree.nodes['Background'];bg.inputs[0].default_value=(.65,.65,.65,1);bg.inputs[1].default_value=.55
 def light(n,loc,energy,size,aim):
  dat=bpy.data.lights.new(n,'AREA');dat.energy=energy;dat.shape='DISK';dat.size=size;ob=bpy.data.objects.new(n,dat);scene.collection.objects.link(ob);ob.location=loc;ob.rotation_euler=(Vector(aim)-ob.location).to_track_quat('-Z','Y').to_euler();return ob
 lights=[light('PLANT1 studio key',(8,-.5,6.5),2600,5,(11.65,-1.3,.4)),light('PLANT1 studio fill',(14,-2,4.8),1000,4,(11.65,-1.3,.4))]
 camd=bpy.data.cameras.new('PLANT1 private camera');cam=bpy.data.objects.new(camd.name,camd);scene.collection.objects.link(cam);scene.camera=cam;camd.sensor_fit='HORIZONTAL';camd.sensor_width=36;camd.clip_start=.05;camd.clip_end=100
 V=[];T=[];owners=[];close=[]
 for q in m.S['roles']:
  o=next(o for o in objs if o.name==q['role']);v=[o.matrix_world@z.co for z in o.data.vertices];idx=len(V);V+=v;T.extend(tuple(idx+i for i in t.vertices)for t in o.data.loop_triangles);owners.extend([o.name]*len(o.data.loop_triangles))
  for part in q['parts']:
   if part['tag'].startswith('plant0-'):close+=v[part['start']:part['start']+part['vertices']]
 tree=BVHTree.FromPolygons(V,T,all_triangles=True)
 def rig():
  return {'width':scene.render.resolution_x,'height':scene.render.resolution_y,'samples':scene.cycles.samples,'seed':scene.cycles.seed,'threads':scene.render.threads,'denoise':scene.cycles.use_denoising,'adaptive':scene.cycles.use_adaptive_sampling,'view':scene.view_settings.view_transform,'look':scene.view_settings.look,'exposure':scene.view_settings.exposure,'gamma':scene.view_settings.gamma,'world':[list(bg.inputs[0].default_value),bg.inputs[1].default_value],'lights':[{'name':o.name,'matrix':[[float(x)for x in row]for row in o.matrix_world],'energy':o.data.energy,'size':o.data.size,'shape':o.data.shape}for o in lights]}
 bpy.context.view_layer.update();fixed=rig()
 def guard():
  assert m.digest(objs)==geometry and rig()==fixed and sum(o.type=='MESH'for o in scene.objects)==4 and sum(o.type=='LIGHT'for o in scene.objects)==2
 def pose(k,doMask=False):
  q=C['poses'][k]['pose'];cam.location=q['eye'];cam.rotation_euler=(Vector(q['target'])-cam.location).to_track_quat('-Z','Y').to_euler();camd.lens=q['lens'];bpy.context.view_layer.update();vertices=V if k=='whole'else close;coords=np.array([tuple(world_to_camera_view(scene,cam,x))for x in vertices]);box=[coords[:,:2].min(0).tolist(),coords[:,:2].max(0).tolist()];drift=float(np.max(abs(np.array(box)-np.array(C['poses'][k][key]['box']))));assert drift<=2e-5 and np.min(coords[:,2])>.35 and all(.05<=v<=.95 for row in box for v in row)
  rec={'pose':q,'actualProjectionBounds':box,'maxProjectionDrift':drift,'minDepthM':float(coords[:,2].min())}
  if not doMask:return rec,None
  e=cam.location.copy();f=(Vector(q['target'])-e).normalized();right=f.cross(Vector((0,0,1))).normalized();u=right.cross(f).normalized();hf=18/q['lens'];vf=hf*9/16;arr=np.zeros((360,640),np.uint8);near=0
  for y in range(360):
   for x in range(640):
    d=(f+right*((x+.5)/320-1)*hf+u*(1-(y+.5)/180)*vf).normalized();p,n,i,t=tree.ray_cast(e,d,1000)
    if p is not None:
     near+=t<.35;name=owners[i];arr[y,x]=2 if 'leaf-'in name else(1 if name.endswith('stem')else 3)
  assert not near
  rec.update({'counts':{'leaf':int((arr==2).sum()),'stem':int((arr==1).sum()),'soil':int((arr==3).sum())},'nearHits':near});return rec,arr
 guard();return scene,rec,geometry,fixed,pose,guard
def make_probe():
 recs={};masks={};rig0=None
 for key in ['A','B']:
  scene,rec,geometry,rig,pose,guard=setup(key);recs[key]={'sourceGeometry':rec,'geometrySHA':geometry,'rig':rig,'poses':{}}
  if key=='A':
   assert geometry==oldrec['geometrySHA'] and rec==json.loads((HIST/'source-geometry.json').read_text());rig0=rig
  else:assert rig==rig0
  for k in ('whole','detail'):
   q,z=pose(k,True);recs[key]['poses'][k]=q;masks[key+'-'+k]=z;guard()
 g={};met={}
 for k in ('whole','detail'):
  x=recs['A']['poses'][k]['counts'];y=recs['B']['poses'][k]['counts'];ratio=y['leaf']/x['leaf'];share=y['leaf']/(y['leaf']+y['stem']);olds=x['leaf']/(x['leaf']+x['stem']);g[k+'LeafCoverage']=ratio>=1.6;g[k+'LeafShare']=share>=.75 and share>olds;met[k]={'leafRatio':ratio,'oldLeafShare':olds,'newLeafShare':share,'A':x,'B':y}
  same=(masks['A-'+k]==0)&(masks['B-'+k]==0);pure=same.copy()
  for dy in range(-2,3):
   for dx in range(-2,3):pure[2:-2,2:-2]&=same[2+dy:358+dy,2+dx:638+dx]
  pure[:2]=pure[-2:]=False;pure[:,:2]=pure[:,-2:]=False;masks['background-'+k]=pure;g[k+'BackgroundWitness']=int(pure.sum())>=100
 np.savez_compressed(a.out/'source-masks.npz',**masks)
 G={'terminal':'PASS_PLANT3_49_ACTUAL_SOURCE_AND_CAMERA_ONLY'if all(g.values())else'HOLD_PLANT3_49_SOURCE_COVERAGE','gates':g,'metrics':met,'records':recs,'maskSHA':H(a.out/'source-masks.npz'),'scope':'actual source first-hit role masks, exact old whole pose/new49mm detail both arms; no RGB-derived selection'}
 (a.out/'source-preflight.json').write_text(json.dumps(G,indent=2,ensure_ascii=False)+'\n');assert all(g.values()),G['terminal'];return G
try:
 G=make_probe();r.update({'terminal':G['terminal'],'sourcePreflightSHA':H(a.out/'source-preflight.json'),'sourceMasksSHA':G['maskSHA']});save()
 if a.mode=='render':
  prev=pathlib.Path('/tmp/east-court-PLANT3-studio49-probe-actual');assert a.probe_sha256 and H(prev/'source-preflight.json')==a.probe_sha256==H(a.out/'source-preflight.json')and H(prev/'source-masks.npz')==H(a.out/'source-masks.npz')
  def audit(stage):
   subprocess.run(['/opt/codex/runtimes/codex-primary-runtime/dependencies/python/bin/python',str(D/'audit49.py'),str(a.out),stage],check=True)
  for arm,key in [('A0','A'),('B','B'),('A1','A')]:
   scene,rec,geo,rig,pose,guard=setup(key);ref=G['records'][key];assert rec==ref['sourceGeometry'] and geo==ref['geometrySHA'] and rig==ref['rig']
   r['terminal']='HOLD_PLANT3_49_RENDER_PENDING';save()
   for k in ['whole','detail']:
    q,z=pose(k,False);assert q=={name:v for name,v in ref['poses'][k].items()if name not in ('counts','nearHits')};guard()
    dest=a.out/(arm+'-'+k+'.png');scene.render.filepath=str(dest);t0=time.monotonic();bpy.ops.render.render(write_still=True);guard();r['frames'].append({'arm':arm,'role':k,'path':dest.name,'sha256':H(dest),'seconds':time.monotonic()-t0,'geometrySHA':geo});save()
   audit(arm)
  r['terminal']='PASS_PLANT3_49_LOCAL_GEOMETRY_VISUAL_REVIEW_REQUIRED';save()
except Exception as ex:
 r.update({'terminal':'HOLD_PLANT3_49_ACTUAL_SOURCE_OR_RENDER','issue':str(ex)});(a.out/'traceback.log').write_text(traceback.format_exc());save();raise
print(r['terminal'])
