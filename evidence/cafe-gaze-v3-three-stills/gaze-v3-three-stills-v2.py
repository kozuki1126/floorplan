#!/usr/bin/env python3
"""Exact historical W5 source V3 gaze diagnostic: three fixed stills only.
Run only under root render grant. No video/audio, external process, hidden geometry or scene redesign.
"""
import argparse,hashlib,importlib.util,json,math,pathlib,sys,time,os
import bpy
from mathutils import Vector,Quaternion
from bpy_extras.object_utils import world_to_camera_view
W5='6d1ad9558e4e65a6e37d961ac97c493c8fa5d6fc9d616aa4c6980f1711cd5d87'
NATIVE='e95789f17a4b1c99762decba0dc460683cb89130fa88758569343e4a370fd2b7'
CANON='540e8848632bf3cd45e7df611b5dc7defd509e32ffb358ffab8bafac4586f098'
PLAN='83992e1768da6ca3ffbfb8ca145bbc9fdd0b0ee8cd8d75d4f5f031014bde0595'
POSE='d9d937e5342ff32f17db77073dba7977eb5b025366cd7d758c7b0cc960999c62'
FRAMES='19a4356c3fa7e9b7ec22b2f3216922c0cf3cfd9603109af1634cb0c4466e3c53'
STATIC_V3='203528f0385f52f54419ac8d1f7f0f251c7f864717e23ec3ad40b4c52f3158ae'
STATIC_W5='5479bc91933dedf77ede9cdf733d05fd1969e3d7aeb252077b278309f5711107'
BASE_SCRIPT='bb4bc13b0c6a9a15b17af6deff921c43b092b49e64e9fce793c17c4097966704'
MATH='276178e44df811f3e8e4c42ccee108d3e960d9ea4c5c728fa5351d6944585386'
PREFLIGHT='d32afe983880a79313fb9e4c327669595c0dd1528dfbdabd18408453720a2892'
LEDGER='32c3fd9daf0eff7a8b98fd445c8e380b083c8ac30766eee0e33a4797561c758a'
RAW_COMPARE='0d465b758ff95c753cdcb347a21fe59ce3a939f827803fa86162e3b23d9439b3'
W5_REPORT='35cd1fdce7f9d9287f0f662883019608368745c6351ae584f030296f98684700'
IMPORTED='e855d206fc50213c43b87a2cda0c8df4c705c928c1ae28a6b450030ff1c6754b'
INDICES=[250,281,305]
TARGETS={250:'fixture-fictional-cafe-morning-light-pickup-table-reference',281:None,305:'fixture-fictional-cafe-morning-light-display'}
def H(b):return hashlib.sha256(b).hexdigest()
def need(v,msg):
 if not v:raise ValueError(msg)
def read(p,h):
 b=p.read_bytes();need(H(b)==h,'SHA mismatch '+p.name);return b
def stable(x):return [float(v)for v in x]
def canonical(x):return json.dumps(x,sort_keys=True,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode()
def atomic(p,v):
 raw=json.dumps(v,ensure_ascii=False,indent=2,allow_nan=False).encode()+b'\n';tmp=p.with_suffix('.json.tmp')
 with tmp.open('wb')as f:f.write(raw);f.flush();os.fsync(f.fileno())
 os.replace(tmp,p)
def module(name,path,h):
 read(path,h);s=importlib.util.spec_from_file_location(name,path);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def point(obj,target):obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
def light(scene,name,loc,power,size,target):
 ld=bpy.data.lights.new(name,'AREA');ld.energy=power;ld.shape='DISK';ld.size=size;ld.color=(1,1,1)
 o=bpy.data.objects.new(name,ld);scene.collection.objects.link(o);o.location=loc;point(o,target)
 return o
def serial_light(o):return {'name':o.name,'type':o.data.type,'locationM':stable(o.location),'rotationEulerRad':stable(o.rotation_euler),'powerW':float(o.data.energy),'shape':o.data.shape,'sizeM':float(o.data.size),'colorLinear':stable(o.data.color)}
def target_projection(scene,cam,imported,base,ident):
 if ident is None:return None
 points=[];names=[];behind=0
 for o in imported:
  if o.type!='MESH'or base.object_role(o)['sourceId']!=ident:continue
  names.append(o.name)
  for v in o.data.vertices:
   q=world_to_camera_view(scene,cam,o.matrix_world@v.co)
   if q.z<=cam.data.clip_start:behind+=1
   else:points.append((float(q.x),float(q.y),float(q.z)))
 need(names and points,'target source mesh projection unavailable')
 mn=[min(v[i]for v in points)for i in range(3)];mx=[max(v[i]for v in points)for i in range(3)]
 return {'sourceId':ident,'meshObjects':len(names),'verticesProjected':len(points),'verticesAtOrBehindNearClip':behind,'normalizedBBoxBottomLeft':[mn[:2],mx[:2]],'projectedSizePx':[(mx[0]-mn[0])*640,(mx[1]-mn[1])*360],'fullyInsideImage':behind==0 and min(mn[:2])>=0 and max(mx[:2])<=1,'insideFourPercentMargin':behind==0 and min(mn[:2])>=.04 and max(mx[:2])<=.96,'scope':'geometry projection only, not actual visible pixel mask or readability'}
def main():
 p=argparse.ArgumentParser();p.add_argument('--lineage',type=pathlib.Path,required=True);p.add_argument('--math-dir',type=pathlib.Path,required=True);p.add_argument('--input-dir',type=pathlib.Path,required=True);p.add_argument('--w5-directory',type=pathlib.Path,required=True);p.add_argument('--candidate',type=pathlib.Path,required=True);p.add_argument('--out',type=pathlib.Path,required=True);a=p.parse_args(sys.argv[sys.argv.index('--')+1:])
 need(not a.out.exists(),'fresh output directory required')
 out={'terminal':'HOLD','scope':'B-only three fixed diagnostic stills from historical W5 direct, no final quality/production/video/package/job admission','rendererAdmission':False,'videoAdmission':False,'packageAdmission':False,'audio':'none','video':'none','frames':[]}
 try:
  need(bpy.app.version_string=='4.3.2','Blender version differs from exact source static importer')
  base=module('reviewed_static_bvh',a.lineage/'static-bvh-probe.py',BASE_SCRIPT)
  for n,h in [('walkthrough_camera_math_v1.py',MATH),('walkthrough_package_preflight_v1.py',PREFLIGHT),('walkthrough_frame_ledger_v1.py',LEDGER)]:read(a.math_dir/n,h)
  sys.path.insert(0,str(a.math_dir));import walkthrough_camera_math_v1 as cm;import walkthrough_frame_ledger_v1 as ledger
  baseline=json.loads(read(a.lineage/'W5-static-bvh.json',STATIC_W5));v3=json.loads(read(a.lineage/'cafe-gaze-installed-reference-v3-static.json',STATIC_V3));rawcomp=json.loads(read(a.lineage/'raw-static-comparison.json',RAW_COMPARE));old=json.loads(read(a.lineage/'W5-320-actual-report.json',W5_REPORT))
  need(baseline['terminal']=='STATIC_GEOMETRY_CAMERA_PROBES_PASS_ONLY'and baseline['importedFingerprintBefore']==IMPORTED and v3['terminal']=='GAZE_STATIC_TARGET_GATES_PASS_ONLY'and all(v3['gates'].values())and v3['glbSHA']==W5 and v3['candidateSHA']==PLAN and v3['candidatePoseSetSHA']==POSE and v3['importedFingerprintBefore']==IMPORTED and v3['interiorUnclassifiedCount']==52,'static source gates')
  need(rawcomp['terminal']=='RAW_GEOMETRY_EXACT_EXCEPT_DISCLOSED_PLANNING_ROWS'and rawcomp['W5']['sha256']==W5 and len(rawcomp['sourceFixtureIds'])==30 and old['terminal']=='HOLD'and old['arms']['B']['directEvidence']['include-registered']['sha256']==W5,'raw lineage and old package HOLD')
  glb=a.w5_directory/'direct-include-registered.glb';read(glb,W5)
  nr=read(a.input_dir/'cafe.floorplan.json',NATIVE);cr=read(a.input_dir/'cafe-canonical-source.json',CANON);side=read(a.candidate,PLAN)
  mathr=cm.audit(nr,cr,side,NATIVE,CANON,PLAN)
  need(mathr['terminal']=='SOURCE_CAMERA_MATH_PASS_NO_PACKAGE_ADMISSION'and mathr['poseSetSha256']==POSE and mathr['framesSha256']==FRAMES and mathr['identity']['frameCount']==312,'exact source pose set')
  doc=json.loads(nr);project=doc['project'];need(project['frontage']==9 and project['depth']==11.5 and project['ceilingHeight']==2.8 and not doc['ceilings']and len(doc['fixtures'])==30,'native original constraints')
  expectedids={f['id']for f in doc['fixtures']}
  need(expectedids==set(rawcomp['sourceFixtureIds']),'native source fixture roster')
  gaps=project['planningReference']['gaps'];need(any(g['key']=='counter'and g['state']=='unplaced-reference'for g in gaps),'order source gap')
  bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(glb));scene=bpy.context.scene;bpy.context.view_layer.update();imported=list(scene.objects)
  need(any(o.type=='MESH'for o in imported)and not any(o.type in {'LIGHT','CAMERA'}for o in imported)and all(not o.hide_render for o in imported if o.type=='MESH'),'unchanged import roster')
  initial=base.digest(imported);need(initial==IMPORTED,'same W5 source imported fingerprint')
  imported_mesh=[o for o in imported if o.type=='MESH'];nmesh=len(imported_mesh)
  sourceids={base.object_role(o)['sourceId']for o in imported_mesh if base.object_role(o)['sourceProps'].get('importedAssetVerifiedSha256')}
  need(sourceids==expectedids,'imported native fixture IDs')
  for o in imported_mesh:o.data.calc_loop_triangles()
  need(sum(len(o.data.loop_triangles)for o in imported_mesh)==186954,'same imported triangles')
  scene.unit_settings.system='METRIC';scene.unit_settings.scale_length=1
  # Fixed diagnostic light preset derived from documented W1 3-area recipe.
  # This is new B-only rendering on historical W5 without planning rows;
  # not exact W1 image recreation, no authored lights/proxy ceiling added.
  scene.world=bpy.data.worlds.new('REFERENCE W1 three-area neutral world');scene.world.use_nodes=True
  bg=scene.world.node_tree.nodes['Background'];bg.inputs[0].default_value=(.65,.65,.65,1);bg.inputs[1].default_value=.45
  W,D,Ht=9.,11.5,2.8
  lights=[light(scene,'REFERENCE W1 exterior key',(W*.5,-D*.85,Ht*2.1),2600,8,(0,0,1)),light(scene,'REFERENCE W1 overhead fill',(-W*.35,D*.2,Ht*3),1800,9,(0,0,0)),light(scene,'REFERENCE W1 rear fill',(W*.4,D*.7,Ht*1.1),1100,7,(0,0,1))]
  # W1 documented common historical rig: rear W*.4,D*.7,Ht*2,
  # exact correction to formula below is set by declared preset, not outcome.
  # Override initialization above before any rendering so only fixed 2*Ht is used.
  lights[2].location=(W*.4,D*.7,Ht*2);point(lights[2],(0,0,1))
  frozen_lights=[serial_light(o)for o in lights]
  need([(x['name'],x['powerW'],x['sizeM'],x['shape'])for x in frozen_lights]==[('REFERENCE W1 exterior key',2600.0,8.0,'DISK'),('REFERENCE W1 overhead fill',1800.0,9.0,'DISK'),('REFERENCE W1 rear fill',1100.0,7.0,'DISK')],'preregistered light literal mismatch before rendering')
  camdata=bpy.data.cameras.new('REFERENCE V3 exact source pose');cam=bpy.data.objects.new('REFERENCE V3 exact source pose',camdata);scene.collection.objects.link(cam);scene.camera=cam
  camdata.type='PERSP';camdata.sensor_fit='HORIZONTAL';camdata.lens=26.;camdata.sensor_width=36.;camdata.sensor_height=20.25;camdata.clip_start=.05;camdata.clip_end=1000.;cam.rotation_mode='QUATERNION'
  scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=16;scene.cycles.seed=17;scene.cycles.use_denoising=False;scene.cycles.use_adaptive_sampling=False;scene.cycles.max_bounces=6;scene.cycles.diffuse_bounces=3;scene.cycles.glossy_bounces=3;scene.cycles.transmission_bounces=4
  scene.render.threads_mode='FIXED';scene.render.threads=1;scene.render.resolution_x=640;scene.render.resolution_y=360;scene.render.resolution_percentage=100;scene.render.pixel_aspect_x=1;scene.render.pixel_aspect_y=1
  scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB';scene.render.image_settings.color_depth='8';scene.render.film_transparent=False;scene.render.use_file_extension=True;scene.render.use_compositing=False;scene.render.use_sequencer=False
  scene.view_settings.view_transform='AgX';scene.view_settings.exposure=0;scene.view_settings.gamma=1
  need(len([o for o in scene.objects if o.type=='MESH'])==nmesh and len([o for o in scene.objects if o.type=='LIGHT'])==3 and base.digest(imported)==initial,'no geometry/material/hidden source change')
  out.update({'source':{'nativeSHA':NATIVE,'canonicalSHA':CANON,'glbSHA':W5,'gazeSidecarSHA':PLAN,'poseSetSHA':POSE,'framesSHA':FRAMES,'staticV3SHA':STATIC_V3,'importedFingerprintBefore':initial,'triangles':186954,'fixtureCount':30,'oldW5PackageHOLD':True},'nativeLimitations':['架空原本・天井未登録','提供・会計カウンター/POS未配置','受取参考台は営業カウンターではない','厨房・商品展示・保冷用途の実運用未確認','敷地/実照度/電気/衛生/荷重/施工/扉動作/避難未確認','静的カメラプローブは実人通行・実画面遮蔽認証ではない'],'unplacedPlanningGaps':[{k:g[k]for k in ('key','label','state')}for g in gaps],'settings':{'engine':'Cycles','device':'CPU','threads':1,'resolution':[640,360],'samples':16,'seed':17,'denoise':False,'adaptive':False,'maxBounces':6,'diffuseBounces':3,'glossyBounces':3,'transmissionBounces':4,'viewTransform':scene.view_settings.view_transform,'look':scene.view_settings.look,'exposure':scene.view_settings.exposure,'gamma':scene.view_settings.gamma,'lightingPreset':'W1-documented-3-area-neutral-fixed-reference-v1; no interior proxy/CEIL/W2/C1','worldColor':[.65,.65,.65],'worldStrength':.45,'lights':frozen_lights,'sourceGeometryAdditionCount':0,'cameraClipEndM':1000},'expectedFrames':INDICES,'visualReview':'PENDING; all three technical frames are only diagnostics; no video until separate independent review'})
  a.out.mkdir(parents=True);atomic(a.out/'receipt.json',out)
  for index in INDICES:
   pose=mathr['frames'][index];witness=v3['current24fps']['allFrameWitnesses'][index];target=TARGETS[index]
   need(pose['index']==index and pose['shotId']=='interior'and pose['lens']['focalLengthMm']==26 and pose['lens']['nearClipM']==.05 and witness['nearFrustumHitCount']==0,'exact source frame')
   if target:need(witness['firstForwardHit']['role']['sourceId']==target,'static target identity')
   cam.location=pose['blenderEyeM'];cam.rotation_quaternion=Quaternion(pose['blenderQuaternionWXYZ']);bpy.context.view_layer.update()
   forward=cam.matrix_world.to_quaternion()@Vector((0,0,-1));up=cam.matrix_world.to_quaternion()@Vector((0,1,0))
   need((cam.matrix_world.translation-Vector(pose['blenderEyeM'])).length<=2e-6 and (forward-Vector(pose['blenderForward'])).length<=2e-6 and (up-Vector(pose['blenderUp'])).length<=2e-6,'actual camera transform')
   h=math.degrees(2*math.atan(camdata.sensor_width/(2*camdata.lens)));v=math.degrees(2*math.atan((camdata.sensor_width*360/640)/(2*camdata.lens)))
   need(abs(h-pose['lens']['horizontalFovDeg'])<1e-8 and abs(v-pose['lens']['verticalFovDeg'])<1e-8,'camera FOV')
   projection=target_projection(scene,cam,imported,base,target)
   need(base.digest(imported)==initial and [serial_light(o)for o in lights]==frozen_lights and len([o for o in scene.objects if o.type=='MESH'])==nmesh,'source before frame')
   filename='frame-%06d.png'%index;pathout=a.out/filename;need(not pathout.exists(),'frame exists');scene.render.filepath=str(pathout)
   start=time.monotonic();bpy.ops.render.render(write_still=True);elapsed=time.monotonic()-start
   data=pathout.read_bytes();png=ledger.png_structure(data,640,360)
   need(base.digest(imported)==initial and H(glb.read_bytes())==W5 and [serial_light(o)for o in lights]==frozen_lights and len([o for o in scene.objects if o.type=='MESH'])==nmesh,'source after frame')
   out['frames'].append({'index':index,'timeSecondsExact':pose['timeSecondsExact'],'file':filename,'png':png,'elapsedSeconds':elapsed,'cameraPose':pose,'actualCamera':{'locationM':stable(cam.matrix_world.translation),'quaternionWXYZ':stable(cam.rotation_quaternion),'horizontalFovDeg':h,'verticalFovDeg':v},'staticFirstHit':witness['firstForwardHit'],'targetProjection':projection,'importedFingerprintAfter':initial,'visualReview':'PENDING'})
   atomic(a.out/'receipt.json',out)
  need([f['index']for f in out['frames']]==INDICES,'exact frame set')
  out['terminal']='THREE_FIXED_DIAGNOSTIC_STILLS_TECHNICAL_ONLY_VISUAL_REVIEW_PENDING';out['source']['importedFingerprintAfter']=base.digest(imported);need(out['source']['importedFingerprintAfter']==initial,'final fingerprint')
 except Exception as e:out['failure']=str(e)
 if not a.out.exists():a.out.mkdir()
 atomic(a.out/'receipt.json',out)
 print('STILL_TERMINAL',out['terminal'],a.out)
 return 0 if out['terminal']=='THREE_FIXED_DIAGNOSTIC_STILLS_TECHNICAL_ONLY_VISUAL_REVIEW_PENDING'else 2
if __name__=='__main__':raise SystemExit(main())
