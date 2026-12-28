"""Private W5 V4 slot48 benchmark, source-only; explicit probe then separate permit. Never writes ledger."""
import argparse,hashlib,json,os,pathlib,sys,time,traceback
import bpy
from mathutils import Vector,Quaternion
from mathutils.bvhtree import BVHTree
import numpy as np
P=pathlib.Path;D=P(__file__).resolve().parent
sys.path.insert(0,'/tmp/w5-v4-private-job-bridge-source')
sys.path.insert(0,'/tmp/w5-default-off-1303-private-stage/scripts')
import walkthrough_private_v4_job as j
import walkthrough_frame_ledger_v1 as l
SLOT=48
JOB='be74d646267d295da4d061410413b301d676fa14a8a7892b0332583aa48ff5fd'
FM='37db3985894b88eee0c1b15fea0fdaea192dccf515aa721af3499737e500190c'
ID='8e4f46e06c2f15baf59a83df851e4bfba58aa0148261717536419c99ee15f14f'
RIMG=P('/tmp/mugi-rimg-fixed-sales-v1.py')
RIMG_SHA='4d406705130af58990919d55fb27d65017afe76775d9ca159fca6dda58434899'
JOIN=P('/tmp/mugi-rimg-fixed-sales-joined-render-v1.json')
JOIN_SHA='865e95747b2a80262590551b995a64cca956bd70b4a278f56a83c8cd3ccaae3a'
R=P('/tmp/offline-cg-result-mugi-current1255-w5-1301-private')
PATHS={'archive':R/'worker/private-w5-diagnostic-only.zip','native':P('/tmp/mugi-bl039-link-v1.floorplan.json'),'originalSidecar':P('/tmp/w5-real-source-mugi-1301-private-prereg/mugi-bl039-3shot.floorplan-walkthrough.json'),'worker':R/'worker/receipt.json','supervisor':R/'supervisor.json'}
INPUT_PINS={'archive':'4731388b5216fdbea6ecd4a4b6afc2e5ccc48efc6c9e7953c5bd1e3b94ee83d7','native':'fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b','originalSidecar':'81a7b8c26ba5b27dfb5e5417809b80ce6e13de28bc2efa7abd05a93a4db2a877','worker':'2fefca6159cd8e8e41d88b6f46ae39a2bf852d06d409c8d1e15cb6f8af23d7c3','supervisor':'8a929647b9042d90f65e889d784fed783c27df40383d8312553714a6c8c6a5d5'}
SET={'profile':j.PROFILE,'width':1280,'height':720,'samples':96,'seed':17}
H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
def need(v,c):
 if not v:raise ValueError(c)
def frozen():
 inputs={k:l.safe_read(p,j.INPUTS[k])for k,p in PATHS.items()}
 q=j.preflight(inputs,INPUT_PINS,SET)
 need(q['jobFingerprintSha256']==JOB and q['frameManifestSha256']==FM and q['frames'][SLOT]['frameIdentitySha256']==ID,'job-slot')
 p=q['frames'][SLOT];need(p['slot']['shotId']=='sales' and p['slot']['localFrame']==0 and q['job']['resources']['logicalImages']==365,'exact-slot')
 raw=j.exact_zip(inputs['archive'])['scene.cg.glb'];need(l.hashed(raw)==q['job']['sceneSha256'],'archive-scene')
 return q,p,raw
def write(path,body):
 with path.open('x',encoding='utf-8')as f:json.dump(body,f,ensure_ascii=False,sort_keys=True,indent=2,allow_nan=False);f.write('\n')
def canon(x):return l.canonical(x)
def source_graph(scene):
 def val(x):
  if type(x) in (str,int,float,bool,type(None)):return x
  try:return [val(v)for v in x]
  except TypeError:return str(x)
 mesh=[];mats={};images={}
 for o in sorted(scene.objects,key=lambda x:x.name):
  if o.type!='MESH':continue
  m=o.data;m.calc_loop_triangles();h=hashlib.sha256()
  for v in m.vertices:h.update(canon(list(v.co)))
  for f in m.polygons:h.update(canon([list(f.vertices),int(f.material_index),bool(f.use_smooth)]))
  for uv in m.uv_layers:
   h.update(uv.name.encode())
   for u in uv.data:h.update(canon(list(u.uv)))
  mesh.append([o.name,list(x for r in o.matrix_world for x in r),bool(o.hide_render),h.hexdigest(),[s.material.name if s.material else None for s in o.material_slots]])
  for s in o.material_slots:
   a=s.material
   if not a or a.name in mats:continue
   row={'nodes':[],'links':[],'diffuse':list(a.diffuse_color),'surfaceRenderMethod':a.surface_render_method,'useNodes':bool(a.use_nodes)}
   if a.use_nodes:
    for n in a.node_tree.nodes:
     im=n.image if n.type=='TEX_IMAGE' else None
     if im:
      need(im.packed_file is not None,'unpacked-image')
      if im.name not in images:images[im.name]={'sha256':l.hashed(bytes(im.packed_file.data)),'size':list(im.size),'colorSpace':im.colorspace_settings.name,'alphaMode':im.alpha_mode}
     row['nodes'].append([n.name,n.bl_idname,[[i.name,val(i.default_value)]for i in n.inputs if hasattr(i,'default_value')],im.name if im else None])
    row['links']=[[a.from_node.name,a.from_socket.identifier,a.to_node.name,a.to_socket.identifier]for a in a.node_tree.links]
   mats[a.name]=row
 return l.hashed(canon({'meshes':mesh,'materials':mats,'images':images}))
def owner_rays(scene,owner,cam):
 verts=[];tris=[];owners=[]
 for o in sorted(scene.objects,key=lambda x:x.name):
  if o.type!='MESH':continue
  need(not o.hide_render,'hidden-source')
  m=o.data;m.calc_loop_triangles()
  if not m.loop_triangles:continue
  off=len(verts);verts.extend(tuple(o.matrix_world@v.co)for v in m.vertices)
  for t in m.loop_triangles:tris.append(tuple(off+k for k in t.vertices));owners.append(owner(o))
 need(len(tris)==102162,'source-triangle-count')
 b=BVHTree.FromPolygons(verts,tris,all_triangles=True);eye=cam.matrix_world.translation;rot=cam.matrix_world.to_quaternion()
 f=rot@Vector((0,0,-1));rt=rot@Vector((1,0,0));up=rot@Vector((0,1,0));t=36/(2*24);u=t*720/1280
 h=b.find_nearest(eye);near5=[b.ray_cast(eye,(f+rt*(x*t)+up*(y*u)).normalized(),.35)[0]is None for x,y in ((0,0),(-1,-1),(-1,1),(1,-1),(1,1))]
 need(h[0]is not None and h[3]>=.23 and all(near5),'slot-near-clear')
 names=sorted(set(owners)|{'world'});ids={k:i for i,k in enumerate(names)}
 mask=np.empty((720,1280),dtype='<i2')
 for y in range(720):
  for x in range(1280):
   ray=(f+rt*((2*(x+.5)/1280-1)*t)+up*((1-2*(y+.5)/720)*u)).normalized()
   k=b.ray_cast(eye,ray,100)[2];mask[y,x]=ids['world' if k is None else owners[k]]
 targets=['fixture-fictional-bakery-mugi-20261227-'+s for s in ('bread-b','bread-c','cash')]
 counts={n:int((mask==ids[n]).sum())for n in targets}
 need(all(v>=1600 for v in counts.values()),'slot-subject-pixels')
 return {'nearEyeM':float(h[3]),'near5':near5,'ownerNames':names,'subjectPixels':counts,'triangles':len(tris),'maskSha256':l.hashed(mask.tobytes()),'shape':[720,1280],'scope':'center primary rays only; not transmission/specular or pixel quality'},mask
def config(scene,frame):
 c=scene.camera;d=c.data;s=scene.cycles
 lights=[[o.name,list(o.location),list(o.rotation_euler),o.data.energy,o.data.shape,o.data.size,o.data.size_y,list(o.data.color)]for o in sorted(scene.objects,key=lambda x:x.name)if o.type=='LIGHT']
 bg=scene.world.node_tree.nodes['Background']
 return {'slotPose':frame['pose'],'actualCamera':{'location':list(c.matrix_world.translation),'quaternion':list(c.matrix_world.to_quaternion()),'lens':d.lens,'sensorWidth':d.sensor_width,'sensorHeight':d.sensor_height,'near':d.clip_start,'far':d.clip_end,'sensorFit':d.sensor_fit},'rig':lights,'world':[list(bg.inputs[0].default_value),bg.inputs[1].default_value],'engine':scene.render.engine,'device':s.device,'samples':s.samples,'seed':s.seed,'adaptive':s.use_adaptive_sampling,'denoise':s.use_denoising,'bounces':[s.max_bounces,s.diffuse_bounces,s.glossy_bounces,s.transmission_bounces],'threads':scene.render.threads,'size':[scene.render.resolution_x,scene.render.resolution_y],'percentage':scene.render.resolution_percentage,'aspect':[scene.render.pixel_aspect_x,scene.render.pixel_aspect_y],'display':[scene.view_settings.view_transform,scene.view_settings.look,scene.view_settings.exposure,scene.view_settings.gamma],'output':[scene.render.image_settings.file_format,scene.render.image_settings.color_mode,scene.render.image_settings.color_depth],'compositing':scene.render.use_compositing,'sequencer':scene.render.use_sequencer,'filmTransparent':scene.render.film_transparent,'lightingScope':'existing 3 neutral lights plus 12 source-bound 36 illustrative analytic proxies; authored native lights OFF; no physical lux claim; no CG bread props'}
def setup_slot(scene,frame):
 p=frame['pose'];co=scene.camera;d=co.data;co.location=p['blenderEyeM'];co.rotation_mode='QUATERNION';co.rotation_quaternion=Quaternion(p['blenderQuaternionWXYZ'])
 d.sensor_height=p['lens']['sensorHeightEquivalentMm'];scene.render.resolution_x=1280;scene.render.resolution_y=720;scene.render.pixel_aspect_x=scene.render.pixel_aspect_y=1;scene.cycles.samples=96;scene.render.use_compositing=False;scene.render.use_sequencer=False
 bpy.context.view_layer.update();r=co.matrix_world.to_quaternion()
 need((co.location-Vector(p['blenderEyeM'])).length<=2e-6 and (r@Vector((0,0,-1))-Vector(p['blenderForward'])).length<=2e-6 and (r@Vector((0,1,0))-Vector(p['blenderUp'])).length<=2e-6,'slot-camera-pose')
 need(d.lens==24 and d.sensor_width==36 and d.sensor_fit=='HORIZONTAL' and abs(d.clip_start-.05)<1e-7,'slot-lens')
def main():
 ap=argparse.ArgumentParser();ap.add_argument('mode',choices=('probe','render'));ap.add_argument('out',type=P);ap.add_argument('--probe',type=P);ap.add_argument('--probe-sha');ap.add_argument('--permit',type=P);ap.add_argument('--permit-sha');a=ap.parse_args(sys.argv[sys.argv.index('--')+1:])
 need(a.out.parent==P('/tmp')and a.out.name=='w5-v4-slot48-'+a.mode+'-actual' and not a.out.exists()and not a.out.is_symlink(),'fresh-private-output');a.out.mkdir()
 rec={'terminal':'HOLD_PRIVATE_V4_SLOT48_ACTUAL','mode':a.mode,'jobFingerprintSha256':JOB,'frameManifestSha256':FM,'frameIdentitySha256':ID,**j.FLAGS}
 try:
  q,frame,raw=frozen();rec['slot']=frame
  if a.mode=='probe':need(a.probe is a.probe_sha is a.permit is a.permit_sha is None,'probe-no-permit')
  else:
   need(H(a.probe)==a.probe_sha and H(a.permit)==a.permit_sha,'actual-permit-pins');old=json.loads(a.probe.read_bytes())
   expected={'schema':'floorplan-private-v4-one-frame-local-permit-v1','action':'capture-one-private-benchmark-not-ledger','jobFingerprintSha256':JOB,'frameManifestSha256':FM,'frameIdentitySha256':ID,'probeSha256':a.probe_sha,'driverSha256':H(__file__),'blenderBinarySha256':H(bpy.app.binary_path),'configurationSha256':old['configurationSha256']}
   need(old['terminal']=='PASS_PRIVATE_V4_SLOT48_ACTUAL_SOURCE_PROBE_ONLY'and canon(json.loads(a.permit.read_bytes()))==canon(expected),'actual-permit')
  need(bpy.app.version_string=='4.3.2' and H(RIMG)==RIMG_SHA and H(JOIN)==JOIN_SHA,'renderer-source-pin')
  # Exact old source setup; old A0 raw and 640px first-hit proof must replay BEFORE new camera/profile.
  ns={'__name__':'private_exact_rimg','__file__':str(RIMG)};src=RIMG.read_text();marker="args=sys.argv[sys.argv.index('--')+1:]";need(src.count(marker)==1,'rimg-prefix')
  exec(compile(src.split(marker)[0],str(RIMG),'exec'),ns)
  path=a.out/'source-from-package.glb';path.write_bytes(raw);need(H(path)==ns['PINS']['A0'],'source-from-zip')
  ns['A']=path;scene,meta=ns['load']('A0');need(meta==json.loads(JOIN.read_bytes())['meta'],'historical-640-source-replay')
  before=source_graph(scene);ns['setup'](scene);setup_slot(scene,frame)
  need(source_graph(scene)==before,'source-graph-after-setup')
  owner,mask=owner_rays(scene,ns['owner'],scene.camera);mask.tofile(a.out/'owner-mask-i16le.bin')
  cfg=config(scene,frame);ch=l.hashed(canon(cfg))
  need(cfg['size']==[1280,720] and cfg['samples']==96 and cfg['seed']==17 and cfg['threads']==1 and len(cfg['rig'])==15 and not cfg['adaptive']and not cfg['denoise'],'actual-configuration')
  proof={'jobFingerprintSha256':JOB,'frameManifestSha256':FM,'frameIdentitySha256':ID,'sourceSha256':H(path),'blenderVersion':bpy.app.version_string,'blenderBinarySha256':H(bpy.app.binary_path),'historical640Meta':meta,'sourceGraphSha256':before,'owner':owner,'configuration':cfg,'configurationSha256':ch}
  rec.update(proof)
  if a.mode=='probe':rec['terminal']='PASS_PRIVATE_V4_SLOT48_ACTUAL_SOURCE_PROBE_ONLY'
  else:
   need(all(canon(old.get(k))==canon(v)for k,v in proof.items()),'actual-probe-replay')
   rec['probeSha256']=a.probe_sha;rec['permitSha256']=a.permit_sha;png=a.out/'candidate-slot-000048.png';scene.render.filepath=str(png)
   start=time.monotonic();bpy.ops.render.render(write_still=True);rec['elapsedSec']=time.monotonic()-start
   need(source_graph(scene)==before and canon(config(scene,frame))==canon(cfg) and H(path)==q['job']['sceneSha256'],'actual-post-render-source')
   q2,frame2,raw2=frozen();need(canon(frame2)==canon(frame)and q2['jobFingerprintSha256']==JOB and raw2==raw,'actual-input-replay')
   p=l.png_structure(l.safe_read(png,l.PNG_MAX),1280,720);rec['candidate']={'path':png.name,**p};rec['terminal']='CAPTURED_PRIVATE_V4_SLOT48_BENCHMARK_PENDING_INDEPENDENT_REVIEW'
  rec['scope']='private benchmark staging only; no actual frame ledger entry, no video, no quality/admission; native source unchanged'
 except Exception as e:
  rec['issue']=repr(e);(a.out/'traceback.log').write_text(traceback.format_exc())
 write(a.out/'receipt.json',rec);print(rec['terminal']);return 2 if rec['terminal'].startswith('HOLD')else 0
if __name__=='__main__':raise SystemExit(main())
