#!/usr/bin/env python3
"""P0 2s diagnostic immutable source frame batch (5 missing indices only). Source-only when generated, execution root grant. No video encoding/admission here."""
import argparse,collections,hashlib,importlib.util,json,math,os,pathlib,sys,time
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from bpy_extras.object_utils import world_to_camera_view
GLB='e77fedb4f4006d9e1fbc4d0bef5c45f73d8b9591c65eb5cfd9bb57f6ebc2aa9d'
RAW_RECEIPT='64999ffd7802966f5d3a69895be406c5424655f4b99f2b0eae72e8fddcf6e8a9'
NATIVE='6d79768dc06785927d97f591312f07176808b032731319db66b648f87de9b244'
CANON='641ed633a374cdc409e2581ef3ec1819cd9811e68464cd37e5dd1c2f96a3826d'
STATIC='f70e1ff5e0a7424aba3d8d6a6e2ccadd4b1f0707cda3f89af9ab59cc9e0edbec'
PLAN='4b27ecfe7e46f1ac684596af1e7c4946c526861c5e46a592fd240174da9bbd4c'
BIJECTION='5d2fc61470de5070459816ff57131965a540212354f1b905405e381432bae328'
PRIOR_IMPORT='bcd03af54ed47d1675869b4947c115ff4d72d6b8e04e7f64ea7f46d08cbe64fb'
IMPORT_FP='61846c945ec95bac3c77aa51f75034092d9007472aedec9801c9b172b6c8a4a5'
BASE='bb4bc13b0c6a9a15b17af6deff921c43b092b49e64e9fce793c17c4097966704'
LEDGER='32c3fd9daf0eff7a8b98fd445c8e380b083c8ac30766eee0e33a4797561c758a'
TARGET='fixture-fictional-cafe-service-redesign-bl005-reference'
BASELINE3='22d7bc6c0c85a1b1f3f78a98a76bb45d9ff9d61506114ab4192dc7705eb5a53a'
BATCHES={'B01':[1,2,3,4,5],'B02':[6,7,8,9,10],'B03':[11,12,13,14,15],'B04':[16,17,18,19,20],'B05':[21,22,24,25,26],'B06':[27,28,29,30,31],'B07':[32,33,34,35,36],'B08':[37,38,39,40,41],'B09':[42,43,44,45,46]}
def H(b):return hashlib.sha256(b).hexdigest()
def need(x,msg):
 if not x:raise ValueError(msg)
def read(p,expected):
 b=p.read_bytes();need(H(b)==expected,'SHA mismatch '+str(p));return b
def mod(n,p,h):
 read(p,h);s=importlib.util.spec_from_file_location(n,p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def vec(v):return [float(x) for x in v]
def point(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def light(scene,name,loc,power,size,target):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=(1,1,1);o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;point(o,target);return o
def lightrecord(o):return {'name':o.name,'type':o.data.type,'location':vec(o.location),'rotation':vec(o.rotation_euler),'powerW':float(o.data.energy),'sizeM':float(o.data.size),'shape':o.data.shape,'color':vec(o.data.color)}
def plan_blender(p):return Vector((p[0]/1000-4.5,5.75-p[1]/1000,p[2]/1000))
def write_receipt(path,o):
 raw=(json.dumps(o,ensure_ascii=False,indent=2,allow_nan=False)+'\n').encode('utf-8');tmp=path.with_suffix('.json.tmp')
 with tmp.open('xb') as f:f.write(raw);f.flush();os.fsync(f.fileno())
 os.replace(tmp,path);fd=os.open(path.parent,os.O_RDONLY|os.O_DIRECTORY);os.fsync(fd);os.close(fd)
def main():
 ap=argparse.ArgumentParser()
 for k in ['glb','raw-receipt','native','static','plan','bijection','previous-probe','baseline-three-stills','base','ledger','out']:ap.add_argument('--'+k,type=pathlib.Path,required=True)
 ap.add_argument('--batch-id',required=True,choices=sorted(BATCHES))
 a=ap.parse_args(sys.argv[sys.argv.index('--')+1:]);FRAMES=BATCHES[a.batch_id]
 need(not a.out.exists(),'fresh output required')
 # Single fixed hero static source; never use either motion HOLD.
 st=json.loads(read(a.static,STATIC));s=st['summary'];rr=json.loads(read(a.raw_receipt,RAW_RECEIPT));read(a.glb,GLB);doc=json.loads(read(a.native,NATIVE));bij=json.loads(read(a.bijection,BIJECTION));prior=json.loads(read(a.previous_probe,PRIOR_IMPORT));p=json.loads(read(a.plan,PLAN));seed_receipt=json.loads(read(a.baseline_three_stills,BASELINE3))
 need(s['terminal']=='SOURCE_STATIC_24MM_STRAIGHT_2S_ALL_PREREG_GATES_PASS' and len(s['preregisteredGates'])==8 and all(s['preregisteredGates'].values()),'STATIC_STRAIGHT_2S_HOLD_NO_RENDER')
 need(s['glbSha']==GLB and s['receiptSha']==RAW_RECEIPT and s['sourceNativeSha']==NATIVE and s['canonicalSha']==CANON and s['triangles']==187098 and s['sourceNodes']==1223 and len(st['frames'])==48,'static source proof')
 need(rr['terminal']=='OFFLINE_NODE_SKIA_SOURCE_EXPORT_DIAGNOSTIC_ONLY' and rr['output']['fileSha']==GLB and rr['nativeSha']==NATIVE and rr['canonicalSha']==CANON and len(rr['fixtureRows'])==31 and len(rr['assetRoster'])==13 and rr['serializedEncoder']['maxActive']==1 and rr['serializedEncoder']['active']==0 and rr['serializedEncoder']['rejected']==0 and len(rr['cgEvidence']['removedPlanningRows'])==11 and not rr['cgEvidence']['includedCeilingIds'],'raw receipt')
 need(all(not rr[k] for k in ['rendererAdmission','videoAdmission','packageAdmission']) and s['camera']['focalLengthMm']==24 and s['camera']['durationS']==2 and s['camera']['fps']==24 and p['source']['sha256']==CANON and p['frameRate']==24 and len(p['shots'])==1 and p['shots'][0]['durationSeconds']==2 and p['shots'][0]['lens']['focalLengthMm']==24 and st['frames'][0]['eyePlanMmFL']==[3550,5700,1620] and st['frames'][0]['aimPlanMmFL']==[3550,4050,800],'source plan or admission mismatch')
 need(len(doc['fixtures'])==31 and len(doc['assets'])==13 and not doc['ceilings'] and not any(f['kind']=='pos' for f in doc['fixtures']) and len(doc['project']['planningReference']['gaps'])==4 and all(g['state']=='unplaced-reference' for g in doc['project']['planningReference']['gaps']),'native roster')
 need(bij['terminal']=='BLENDER_IMPORT_BIJECTIVE_SURFACE_REFERENCE_PASS_ONLY' and len(bij['gates'])==7 and all(bij['gates'].values()) and bij['glbSha']==GLB and bij['rawReceiptSha']==RAW_RECEIPT and bij['previousQuantizationHOLD']==PRIOR_IMPORT and bij['sourceImportedFingerprint']==IMPORT_FP and bij['rawTriangleCount']==187098 and bij['expectedDedupTriangles']==bij['actualTriangles']==bij['totalMatched']==187034 and bij['roleCount']==62 and bij['maxVertexErrorM']<=1e-6 and bij['unexpectedReversedOrientationCount']==0 and bij['knownOppositeDuplicateRepresentativeReversedCount']==32,'exact admitted geometric surface bijection, not raw/material parity')
 need(prior['terminal']=='HOLD_IMPORT_GEOMETRY_PROBE_MEASURED' and prior['importedFingerprint']==IMPORT_FP and prior['actualTriangles']==187034 and not prior['gates']['allRoleUnorderedSurfaceDigestsExact001mm'],'original quantization HOLD retained')
 need(seed_receipt['terminal']=='THREE_FIXED_2S_DIAGNOSTIC_STILLS_TECHNICAL_ONLY_VISUAL_REVIEW_PENDING' and seed_receipt['all48StaticActualTerminal']=='ACTUAL_BLENDER_SOURCE_CAMERA_BVH_ALL48_PASS_NO_VIDEO' and len(seed_receipt['all48BlenderBvhBeforeRender'])==48 and [x['frame'] for x in seed_receipt['frames']]==[0,23,47] and seed_receipt['source']['glbSHA']==GLB and seed_receipt['source']['nativeSHA']==NATIVE and seed_receipt['source']['canonicalSHA']==CANON and seed_receipt['source']['staticSHA']==STATIC and seed_receipt['source']['planSHA']==PLAN and seed_receipt['source']['importedFingerprintBefore']==IMPORT_FP and seed_receipt['source']['bijectionSHA']==BIJECTION,'exact seed technical receipt')
 need(bpy.app.version_string=='4.3.2','Blender exact source version')
 base=mod('reviewed_static_bvh',a.base,BASE);ledger=mod('reviewed_frame_ledger',a.ledger,LEDGER)
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(a.glb));scene=bpy.context.scene;bpy.context.view_layer.update();imported=list(scene.objects)
 need(not any(o.type in ['LIGHT','CAMERA'] for o in imported) and all(not o.hide_render for o in imported if o.type=='MESH'),'no source cameras/lights/hidden mesh')
 meshes=[o for o in imported if o.type=='MESH'];ids={base.object_role(o)['sourceId'] for o in meshes if base.object_role(o)['sourceProps'].get('importedAssetVerifiedSha256')}
 need(ids=={f['id'] for f in doc['fixtures']},'exact native fixture role IDs')
 for o in meshes:o.data.calc_loop_triangles()
 need(sum(len(o.data.loop_triangles) for o in meshes)==187034,'exact separately admitted imported count 187034; raw remains187098')
 role_counts={}
 lines=[]
 for o in meshes:
  role=base.object_role(o);k=role['role']+'|'+str(role['sourceId']);n=len(o.data.loop_triangles)
  if not n:lines.append((o.name,len(o.data.edges)));continue
  role_counts[k]=role_counts.get(k,0)+n
 expected_roles={x['role']:x['matched'] for x in bij['comparison']}
 need(role_counts==expected_roles and len(role_counts)==62 and len(lines)==3 and sum(x[1] for x in lines)==36,'all62 role imported triangle counts and original line-only inventory exact')
 need(all(x['pass'] and x['unmatchedExpected']==0 and x['unmatchedActual']==0 and x['maxVertexEuclideanErrorM']<=1e-6 for x in bij['comparison']),'all role exact bijections')
 target=[o for o in meshes if base.object_role(o)['sourceId']==TARGET];need(len(target)==5 and sum(len(o.data.loop_triangles) for o in target)==1832,'exact checkout mesh role')
 expected_sha='aa53d4ee19006db63b0d1ab9a1fcb8885e37ad247847f936833ec7d4a878e7f2';need(all(base.object_role(o)['sourceProps'].get('importedAssetVerifiedSha256')==expected_sha for o in target),'checkout authentic source role')
 initial=base.digest(imported);need(initial==IMPORT_FP,'actual repeat importer geometry/material fingerprint exact proven import');nmesh=len(meshes)
 # Independent Blender BVH from all imported triangle faces (no line/edge-only primitives).
 verts=[];tris=[];tri_roles=[];roles=[]
 for o in meshes:
  ri=len(roles);roles.append(base.object_role(o));offset=len(verts);verts.extend(tuple(o.matrix_world@v.co) for v in o.data.vertices)
  for tri in o.data.loop_triangles:tris.append(tuple(offset+i for i in tri.vertices));tri_roles.append(ri)
 need(len(tris)==187034,'actual Blender BVH admitted import surface triangle count exact')
 bvh=BVHTree.FromPolygons(verts,tris,all_triangles=True)
 def bvh_role(i):return roles[tri_roles[i]] if i is not None else None
 def bvh_hit(eye,ray,maxd):
  hit=bvh.ray_cast(eye,ray.normalized(),maxd)
  return None if hit[0] is None else {'pointM':vec(hit[0]),'distanceM':float(hit[3]),'role':bvh_role(hit[2])}
 # Identical existing W1 documented diagnostic three-area reference lighting; NOT real fitting/lux or authored lamps.
 scene.unit_settings.system='METRIC';scene.unit_settings.scale_length=1;scene.world=bpy.data.worlds.new('REFERENCE W1 three-area neutral world');scene.world.use_nodes=True
 bg=scene.world.node_tree.nodes['Background'];bg.inputs[0].default_value=(.65,.65,.65,1);bg.inputs[1].default_value=.45
 W,D,Ht=9.,11.5,2.8
 lights=[light(scene,'REFERENCE W1 exterior key',(W*.5,-D*.85,Ht*2.1),2600,8,(0,0,1)),light(scene,'REFERENCE W1 overhead fill',(-W*.35,D*.2,Ht*3),1800,9,(0,0,0)),light(scene,'REFERENCE W1 rear fill',(W*.4,D*.7,Ht*2),1100,7,(0,0,1))]
 fixed=[lightrecord(o) for o in lights]
 camdata=bpy.data.cameras.new('REFERENCE P0 24mm customer focal exact pose');cam=bpy.data.objects.new(camdata.name,camdata);scene.collection.objects.link(cam);scene.camera=cam
 camdata.type='PERSP';camdata.sensor_fit='HORIZONTAL';camdata.lens=24.;camdata.sensor_width=36.;camdata.sensor_height=20.25;camdata.clip_start=.05;camdata.clip_end=1000.;cam.rotation_mode='QUATERNION'
 scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=32;scene.cycles.seed=17;scene.cycles.use_denoising=False;scene.cycles.use_adaptive_sampling=False;scene.cycles.max_bounces=6;scene.cycles.diffuse_bounces=3;scene.cycles.glossy_bounces=3;scene.cycles.transmission_bounces=4
 scene.render.threads_mode='FIXED';scene.render.threads=1;scene.render.resolution_x=640;scene.render.resolution_y=360;scene.render.resolution_percentage=100;scene.render.pixel_aspect_x=1;scene.render.pixel_aspect_y=1
 scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB';scene.render.image_settings.color_depth='8';scene.render.film_transparent=False;scene.render.use_file_extension=True;scene.render.use_compositing=False;scene.render.use_sequencer=False
 scene.view_settings.view_transform='AgX';scene.view_settings.exposure=0;scene.view_settings.gamma=1
 need(base.digest(imported)==initial==IMPORT_FP and len([o for o in scene.objects if o.type=='MESH'])==nmesh and len([o for o in scene.objects if o.type=='LIGHT'])==3,'no physical geometry or material change')
 out={'terminal':'HOLD','scope':'immutable diagnostic batch, five explicit missing frames only; original quality HOLD; 32spp undenoised, no video or quality certification','rendererAdmission':False,'videoAdmission':False,'packageAdmission':False,'source':{'glbSHA':GLB,'nativeSHA':NATIVE,'canonicalSHA':CANON,'sourceReceiptSHA':RAW_RECEIPT,'staticSHA':STATIC,'planSHA':PLAN,'importedFingerprintBefore':initial,'fixtureCount':31,'triangles':187034,'rawTriangles':187098,'exactIndexDuplicateCount':64,'knownReversedRepresentativeCount':32,'priorQuantizationHoldSHA':PRIOR_IMPORT,'bijectionSHA':BIJECTION,'maxProvenVertexErrorM':bij['maxVertexErrorM'],'sourceRasterAppearanceEquivalence':False},'settings':{'resolution':[640,360],'samples':32,'denoise':False,'seed':17,'engine':'Cycles','threads':1,'lights':fixed,'worldStrength':.45,'worldColor':[.65,.65,.65],'tone':'AgX','sourceGeometryAdded':0,'actualImportedRoleCounts':role_counts,'frames':FRAMES},'frames':[]}
 need(scene.frame_current==1 and scene.cycles.seed==17,'same Cycles frame number and seed as original stills')
 orig=dict(seed_receipt['settings']);curr=dict(out['settings']);orig.pop('frames');curr.pop('frames');need(orig==curr,'exact baseline rendering settings (only frame selection differs)')
 out.update({'batchId':a.batch_id,'expectedFrameIndices':FRAMES,'driverSha256':H(pathlib.Path(__file__).read_bytes()),'baselineThreeStillsSha256':BASELINE3,'rendererProtocol':'p0-diagnostic-immutable-32spp-cpu1-frame1-seed17-v1','sceneFrameCurrent':int(scene.frame_current),'cyclesSeed':int(scene.cycles.seed),'blenderVersion':bpy.app.version_string})
 a.out.mkdir();write_receipt(a.out/'receipt.json',out)
 try:
  def plan_eye(t):
   ss=t*t*(3-2*t);return [3550,5700-300*ss,1620]
  def verify_frame(i):
   w=st['frames'][i];need(w['frame']==i and w['centerFirstHit']['sourceId']==TARGET and w['targetRayCount']>=3 and not w['nearFrustumHits'],'exact static frame')
   ee=plan_eye(i/48);need(max(abs(x-y) for x,y in zip(ee,w['eyePlanMmFL']))<=1e-6 and w['aimPlanMmFL']==[3550,4050,800],'exact source smoothstep pose')
   expected=plan_blender(ee);cam.location=expected;d=plan_blender(w['aimPlanMmFL'])-cam.location;cam.rotation_quaternion=d.to_track_quat('-Z','Y');bpy.context.view_layer.update()
   forward=cam.matrix_world.to_quaternion()@Vector((0,0,-1));up=cam.matrix_world.to_quaternion()@Vector((0,1,0));right=forward.cross(up).normalized()
   need((forward-d.normalized()).length<=2e-6 and (cam.matrix_world.translation-expected).length<=2e-6,'camera forward/world alignment')
   eye=cam.matrix_world.translation;hf=36/(2*24);vf=hf*9/16;n=bvh.find_nearest(eye);center=bvh_hit(eye,forward,100)
   need(n[0] is not None and n[3]>=.23 and abs(float(n[3])-w['nearestSurface']['distanceM'])<=2e-5,'actual Blender BVH nearest vs raw static')
   need(center and center['role']['sourceId']==TARGET and abs(center['distanceM']-w['centerFirstHit']['distanceM'])<=2e-5 and (Vector(center['pointM'])-plan_blender(w['centerFirstHit']['pointPlanMmFL'])).length<=2e-5,'actual Blender BVH center source/point vs raw static')
   near=[bvh_hit(eye,forward+right*(x*hf)+up*(y*vf),.35) for x,y in [(0,0),(-1,-1),(-1,1),(1,-1),(1,1)]]
   need(not any(near),'actual Blender BVH near five zero')
   grid=[];role_counts={};seq=[]
   for y in [-.66,0,.66]:
    for x in [-.8,-.4,0,.4,.8]:
     h=bvh_hit(eye,forward+right*(x*hf)+up*(y*vf),100)
     key='checkout' if h and h['role']['sourceId']==TARGET else (h['role']['role'] if h else 'miss')
     role_counts[key]=role_counts.get(key,0)+1;seq.append(key);grid.append({'uv':[x,y],'firstHit':h})
   need(seq==w['gridRoles'] and role_counts.get('checkout')==w['targetRayCount'] and w['targetRayCount']>=3,'actual Blender exact each of 15 grid role identities per frame')
   coords=[world_to_camera_view(scene,cam,o.matrix_world@v.co) for o in target for v in o.data.vertices];need(coords and min(v.z for v in coords)>.05,'near clip')
   lo=[min(v[k] for v in coords) for k in range(2)];hi=[max(v[k] for v in coords) for k in range(2)]
   bb=w['targetProjectedNdcBounds'];expected_bounds=[(v+1)/2 for v in bb]
   need(min(lo)>=.04 and max(hi)<=.96 and max(abs(x-y) for x,y in zip(lo+hi,expected_bounds))<=2e-5,'actual 4percent full target boundary and raw projection parity')
   return {'frame':i,'eyePlanMmFL':ee,'cameraLocation':vec(cam.location),'cameraQuatWXYZ':vec(cam.rotation_quaternion),'nearestDistanceM':float(n[3]),'center':center,'nearProbeCount':5,'nearHits':0,'gridRays':grid,'gridRoleCounts':role_counts,'projectedBBoxNormalized':[lo,hi]}
  # All actual 48 source-derived camera checks must pass before ANY render.
  out['all48BlenderBvhBeforeRender']=[]
  for i in range(48):
   out['all48BlenderBvhBeforeRender'].append(verify_frame(i))
  sums=collections.Counter()
  for x in out['all48BlenderBvhBeforeRender']:sums.update(x['gridRoleCounts'])
  need(dict(sums)==s['metrics']['sampledRayRoleCounts'] and out['all48BlenderBvhBeforeRender']==seed_receipt['all48BlenderBvhBeforeRender'],'exact repeat all48 actual camera/BVH proof and all720 role counts')
  maxstep=0.
  for i in range(80):
   p0=plan_blender(plan_eye(i/80));p1=plan_blender(plan_eye((i+1)/80));delta=p1-p0;step=delta.length;maxstep=max(maxstep,step);need(bvh_hit(p0,delta,step) is None,'actual 40Hz segment intersection')
  need(maxstep<=.05 and abs(maxstep-s['metrics']['maxSegmentM'])<=2e-6 and {'count':80,'hits':0,'maxStepM':maxstep}==seed_receipt['actualSegments'],'actual exact repeat 80 segment proof')
  need(base.digest(imported)==initial and [lightrecord(o) for o in lights]==fixed,'source immutable through all static actual checks')
  out['all48StaticActualTerminal']='ACTUAL_BLENDER_SOURCE_CAMERA_BVH_ALL48_PASS_NO_VIDEO';out['all48RoleCounts']=dict(sums);out['actualSegments']={'count':80,'hits':0,'maxStepM':maxstep};write_receipt(a.out/'receipt.json',out)
  for i in FRAMES:
   b=verify_frame(i);need(b==out['all48BlenderBvhBeforeRender'][i],'fixed sample actual preflight replay parity')
   need(base.digest(imported)==initial and [lightrecord(o) for o in lights]==fixed and scene.frame_current==1 and scene.cycles.seed==17,'before immutable source/seed/frame')
   fname='frame-%06d.png'%i;fp=a.out/fname;need(not fp.exists(),'frame path');scene.render.filepath=str(fp);t=time.monotonic();bpy.ops.render.render(write_still=True);elapsed=time.monotonic()-t;png=ledger.png_structure(fp.read_bytes(),640,360)
   need(base.digest(imported)==initial and [lightrecord(o) for o in lights]==fixed and H(a.glb.read_bytes())==GLB and scene.frame_current==1 and scene.cycles.seed==17,'after immutable source/seed/frame')
   out['frames'].append({'frame':i,'timeSecondsExact':{'numerator':i,'denominator':24},'sceneFrameCurrent':1,'cyclesSeed':17,'file':fname,'png':png,'elapsedSeconds':elapsed,'cameraLocation':b['cameraLocation'],'cameraQuatWXYZ':b['cameraQuatWXYZ'],'projectedBBoxNormalized':b['projectedBBoxNormalized'],'sourceStaticCenterHit':st['frames'][i]['centerFirstHit'],'sampleGridTargetHits':st['frames'][i]['targetRayCount'],'visualReview':'PENDING'});write_receipt(a.out/'receipt.json',out)
  need([x['frame'] for x in out['frames']]==FRAMES,'exact fixed frames');out['terminal']='DIAGNOSTIC_BATCH_TECHNICAL_PASS_ONLY'
 except Exception as e:out['failure']=str(e)
 write_receipt(a.out/'receipt.json',out);return 0 if out['terminal']=='DIAGNOSTIC_BATCH_TECHNICAL_PASS_ONLY' else 2
if __name__=='__main__':raise SystemExit(main())
