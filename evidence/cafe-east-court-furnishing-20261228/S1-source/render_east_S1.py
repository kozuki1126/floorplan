#!/usr/bin/env python3
"""East S1 independent fixed customer service composition; two fresh same-current-B captures, no intervention."""
import argparse,hashlib,importlib.util,json,math,struct,sys,time
from pathlib import Path
sys.dont_write_bytecode=True
import bpy
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
P=Path;D=P('/tmp')
ANCHOR_METHOD='65832538d64e3474906edf1dc831fbc6867c4ea9feaaf21b6dd70d5b895bcb35'
ANCHOR='f24281933b0e34011be9e88fd9eba1f74fb3c834babc3edf6e7a214ae09cb2d1'
ROUTE='8c127fc6986f62f135b8986b044ead7320ef26b4c5c2b239c3311976a8559d05'
GEOMETRY='e56a37d256564375ad0d171c7e07b2896b81a72c73de7a5972b8c05124547a70'
PRIOR_STILL='7d9b65c29ac143deed1c65dc4300bfcb4d18aacda3455a5d9147f10ae58ce143'
BINARY='0dfe9af0f3e67643ecf15327fa5e14e7315f61d1a81afdcafe76a71b1918e2b4'
NATIVE='a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c'
RAW='dbdc485f8c71ca4479fb4d0d4e828ca508bcd778f9abd0ab7777acaa555f5f30'
PRIVATE='b2168f37c7bf1c4d7509d5229d41a9a4211d892108d60567c23634ae119a2755'
PROFILE={'width':640,'height':360,'samples':32,'threads':1,'device':'CPU','seed':17,'denoise':False,'persistentData':False,'lensMm':30,'eyePlanMmFL':[4550,8700,1620],'targetPlanMmFL':[5100,3750,1050],'sensorWidthMm':36,'arms':['A0-current-East-B','A1-current-East-B'],'fixed14ReferenceLights':True}
FLAGS={'rendererAdmission':False,'videoAdmission':False,'packageAdmission':False,'qualityAdmission':False,'opticalTransmissionAdmission':False,'audio':'none','video':'none'}
def sha(b):return hashlib.sha256(b).hexdigest()
def need(v,m):
 if not v:raise ValueError(m)
def exact(p,h):
 b=P(p).read_bytes();need(sha(b)==h,'pin '+str(p));return b
def module(p,h):
 exact(p,h);s=importlib.util.spec_from_file_location('exact_'+p.stem,p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def permit_data(driver):
 return {'schema':'east-court-S1-same-current-B-still-cpu1-permit-v1','action':'render-S1-A0-A1-same-current-East-B','rendererDriverSha256':driver,'geometryReceiptSHA256':GEOMETRY,'combinedPreflightSHA256':ROUTE,'current14AnchorReceiptSHA256':ANCHOR,'anchorMethodSHA256':ANCHOR_METHOD,'priorActualContextStillSHA256':PRIOR_STILL,'sourceNativeSHA256':NATIVE,'sourceRawSHA256':RAW,'sourcePrivateSHA256':PRIVATE,'blenderBinarySHA256':BINARY,'profile':PROFILE}
def png_chunks(b):
 need(b[:8]==b'\x89PNG\r\n\x1a\n','PNG signature');i=8;rows=[]
 while i<len(b):
  n,k=struct.unpack_from('>I4s',b,i);rows.append((k,b[i+8:i+8+n]));i+=12+n
 need(i==len(b),'PNG chunk bounds');return rows
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--permit',type=P,required=True);ap.add_argument('--out',type=P,required=True);ap.add_argument('--expected-permit-sha',required=True)
 a=ap.parse_args(sys.argv[sys.argv.index('--')+1:]);need(a.out.parent==D and a.out.resolve()==a.out and not a.out.exists(),'fresh private output')
 need(bpy.app.version_string=='4.3.2'and sha(P(bpy.app.binary_path).read_bytes())==BINARY,'binary')
 permit=json.loads(exact(a.permit,a.expected_permit_sha));need(permit==permit_data(sha(P(__file__).read_bytes())),'explicit new root permit')
 geom=json.loads(exact(D/'east-S1-geometry-v1.json',GEOMETRY));need(geom['terminal']=='PASS_EAST_S1_FIXED_CAMERA_GEOMETRY_ONLY'and not geom['sourceApronMaterialTrialEligible']and geom['sourceRawSha']==RAW and geom['sourceNativeSha']==NATIVE and geom['cameraEyePlanMm']==PROFILE['eyePlanMmFL']and geom['targetPlanMm']==PROFILE['targetPlanMmFL']and geom['lensMm']==30 and geom['nearestCameraSurfaceM']>=.175,'exact S1 raw source gate')
 need([(q['node'],q['triangle'],q['markerFirst'])for q in geom['witnesses'][:2]]==[(1150,107,True),(940,3,True)],'mandatory source role witnesses')
 anchor=json.loads(exact(D/'east-court-light-anchors-v1.json',ANCHOR));old=json.loads(exact(D/'east-court-context-stills-v1/receipt.json',PRIOR_STILL))
 need(anchor['terminal']=='EAST_COURT_CURRENT_14_LIGHT_ANCHORS_PASS_ONLY'and anchor['A1Exact']and anchor['sideAnchorsAllPass']and anchor['nonSideAnchorsAllPass'],'current source actual anchors')
 need(old['terminal']=='EAST_COURT_CONTEXT_STILL_COMPARISON_CAPTURED_VISUAL_REVIEW_PENDING' and old['A0A1DecodedRgbExact'] and old['privatePrecisionA1Exact'],'prior context actual receipt')
 h=module(D/'gate_east_light_anchors.py',ANCHOR_METHOD)
 a.out.mkdir();rp=a.out/'receipt.json';report={'terminal':'HOLD_EAST_S1_STILL_CAPTURE','scope':'same current East B fictional source/court, only new fixed camera; two independent actual captures; no visual comparison claim','profile':PROFILE,'permitSha256':a.expected_permit_sha,'geometryReceiptSHA256':GEOMETRY,'combinedPreflightSHA256':ROUTE,'anchorReceiptSHA256':ANCHOR,'priorActualContextStillSHA256':PRIOR_STILL,'sourceApronMaterialTrialEligible':False,'frames':[],**FLAGS}
 def put():
  tmp=rp.with_suffix('.tmp');need(not tmp.exists(),'receipt temporary')
  with tmp.open('x')as f:json.dump(report,f,indent=2,allow_nan=False);f.write('\n')
  tmp.replace(rp)
 put();decoded={};rawpng={};snap0=None
 try:
  for arm in PROFILE['arms']:
   restore=None
   try:
    g,route,base,j,mapping,imported,restore,fp0=h.prepare()
    current,adj,light,pf,prior,hb,pane=h.anchor_check(g,route,base,j,mapping,imported)
    need(current=={k:v for k,v in anchor.items()if k!='A1Exact'},'fresh exact anchor evidence')
    ctx=g.module(D/'realize_east_context.py',g.CONTEXT_METHOD)
    oldsite,newsite,ctxr=ctx.realize(imported,base,D/'cafe-cinematic48-SITE3-source/descriptor.json',D/'cafe-cinematic48-SITE3-render-actual/context-geometry.json',D/'east-court-context-source-v1.json')
    need(ctxr==route['context'],'fresh context exact')
    for o in newsite:o.hide_render=False
    bpy.context.view_layer.update()
    tree,roles,tri,mcount=g.geometry(imported+oldsite+newsite,base,pane);need((tri,mcount)==(190800,987),'actual current full context triangle roster')
    eye=adj.V(PROFILE['eyePlanMmFL']);target=adj.V(PROFILE['targetPlanMmFL'])
    near=base.hit_summary(tree.find_nearest(eye),roles);need(near and near['distanceM']>=.175,'actual fixed S1 camera geometry clearance only')
    # Actual restored source identity from complete native+context BVH: unchanged 1um marker rule.
    marker=[]
    for w in geom['witnesses'][:2]:
     p=adj.V(w['pointPlanMm']);d=p-eye;length=d.length;first=base.hit_summary(tree.ray_cast(eye,d.normalized(),length+1e-6),roles)
     expected=mapping[w['node']]
     need(first and first['role']['object']==expected.name and first['role']['sourceId']==w['owner']and abs(first['distanceM']-length)<=1e-6,'actual restored S1 fixed marker '+w['owner'])
     marker.append({'sourceNodeIndex':w['node'],'sourceOwner':w['owner'],'role':w['role'],'rawTriangle':w['triangle'],'expectedDistanceM':length,'actualHit':first})
    scene=bpy.context.scene;need(not any(o.type in ('LIGHT','CAMERA')for o in scene.objects),'no hidden native lights')
    scene.world=bpy.data.worlds.new('REFERENCE W1 neutral world');scene.world.use_nodes=True;bg=scene.world.node_tree.nodes['Background'];bg.inputs[0].default_value=(.65,.65,.65,1);bg.inputs[1].default_value=.45
    lights=[adj.oldlight(scene,'REFERENCE W1 exterior key',(4.5,-9.775,5.88),2600,8,(0,0,1)),adj.oldlight(scene,'REFERENCE W1 overhead fill',(-3.15,2.3,8.4),1800,9,(0,0,0)),adj.oldlight(scene,'REFERENCE W1 rear fill',(3.6,8.05,5.6),1100,7,(0,0,1))]
    proxies=[adj.proxy(scene,i,c)for i,c in zip(adj.IDS,(1500,4500,7500))];fixed=[adj.oldrecord(z)for z in lights];pr=[adj.proxyrecord(z)for z in proxies]
    need(fixed==prior['settings']['oldW1Lights']and pr==prior['analyticProxies'],'historical six exact')
    added=[light.new_light(scene,q,adj)for q in pf['newVirtualLights']];rig=[light.light_row(z,q,adj)for z,q in zip(added,pf['newVirtualLights'])]
    need(rig==hb['referenceLights']and len(rig)==8,'historical eight exact')
    rigdata={'world':[.65,.65,.65,.45],'oldW1Lights':fixed,'kitchenProxies':pr,'eightVirtual':rig};need(rigdata==old['referenceRig'],'prior East B exact 14 light rig')
    adj.configure(scene);scene.render.use_persistent_data=False
    cd=bpy.data.cameras.new('EAST S1 fixed current B');cam=bpy.data.objects.new(cd.name,cd);scene.collection.objects.link(cam);scene.camera=cam
    cd.type='PERSP';cd.sensor_fit='HORIZONTAL';cd.lens=30;cd.sensor_width=36;cd.sensor_height=36*360/640;cd.clip_start=.05;cd.clip_end=1000;cam.location=eye;cam.rotation_mode='QUATERNION';cam.rotation_quaternion=(target-eye).to_track_quat('-Z','Y');bpy.context.view_layer.update()
    for r,w in zip(marker,geom['witnesses'][:2]):
     p=adj.V(w['pointPlanMm']);xy=world_to_camera_view(scene,cam,p)
     px=[float(xy.x*640),float((1-xy.y)*360)]
     need(xy.z>0 and all(abs(x-y)<=.001 for x,y in zip(px,w['pixelXY'])),'actual camera projection exact '+w['owner']);r['actualSourcePixelXY']=px
    fp=base.digest(imported);fpOld=base.digest(oldsite);fpNew=base.digest(newsite);supp=light.supplemental(imported+oldsite+newsite)
    def config():
     return (scene.render.engine,scene.cycles.device,scene.cycles.samples,scene.cycles.seed,scene.cycles.use_denoising,scene.cycles.use_adaptive_sampling,scene.cycles.max_bounces,scene.cycles.diffuse_bounces,scene.cycles.glossy_bounces,scene.cycles.transmission_bounces,scene.render.threads_mode,scene.render.threads,scene.render.resolution_x,scene.render.resolution_y,scene.render.resolution_percentage,scene.render.pixel_aspect_x,scene.render.pixel_aspect_y,scene.render.image_settings.file_format,scene.render.image_settings.color_mode,scene.render.image_settings.color_depth,scene.render.use_motion_blur,scene.render.use_persistent_data,scene.view_settings.view_transform,scene.view_settings.look,scene.view_settings.exposure,scene.view_settings.gamma)
    settings=config();need(list(settings)==old['settingsTuple'],'prior current East B fixed renderer settings exact')
    matcamera=tuple(map(tuple,cam.matrix_world));lens=(cam.data.lens,cam.data.sensor_width,cam.data.sensor_height,cam.data.clip_start,cam.data.sensor_fit)
    def guard():
     need(config()==settings and scene.camera==cam and tuple(map(tuple,cam.matrix_world))==matcamera and (cam.data.lens,cam.data.sensor_width,cam.data.sensor_height,cam.data.clip_start,cam.data.sensor_fit)==lens,'settings camera')
     need(base.digest(imported)==fp==route['context']['sourceFingerprint']==old['sourceFingerprint']and base.digest(oldsite)==fpOld==route['context']['oldContextFingerprint']==old['priorContextFingerprint']and base.digest(newsite)==fpNew==route['context']['newContextFingerprint']==old['newContextFingerprint'],'source and current B context exact')
     need(light.supplemental(imported+oldsite+newsite)==supp and max(abs(x-y)for x,y in zip(bg.inputs[0].default_value,(.65,.65,.65,1)))<=1e-6 and abs(bg.inputs[1].default_value-.45)<=1e-6,'source material world exact')
     need([adj.oldrecord(z)for z in lights]==fixed and [adj.proxyrecord(z)for z in proxies]==pr and [light.light_row(z,q,adj)for z,q in zip(added,pf['newVirtualLights'])]==rig and sum(z.type=='LIGHT'for z in scene.objects)==14 and sum(z.type=='MESH'for z in scene.objects)==987 and all(not o.hide_render for o in newsite),'rig and B context visible')
    guard()
    snapshot={'sourceFingerprint':fp,'priorContextFingerprint':fpOld,'newContextFingerprint':fpNew,'materialSupplementalFingerprint':supp,'referenceRig':rigdata,'settingsTuple':list(settings),'cameraMatrix':matcamera,'cameraLens':lens,'nearestCamera':near,'actualFixedMarkerWitnesses':marker,'triangleCount':tri,'primitiveMeshCount':mcount}
    if snap0 is None:snap0=snapshot;report['snapshot']=snapshot;report['stage']='A0_BEFORE_RENDER';put()
    else:need(snapshot==snap0,'fresh A1 exact scene/camera/rig/geometry pre-render')
    path=a.out/(arm+'.png');need(not path.exists(),'fresh PNG');scene.render.filepath=str(path);t=time.monotonic();bpy.ops.render.render(write_still=True);duration=time.monotonic()-t;guard()
    raw=path.read_bytes();rgb=adj.decode_rgb(raw);need(len(rgb)==640*360*3,'RGB8 decoded');decoded[arm]=rgb;rawpng[arm]=raw
    report['frames'].append({'arm':arm,'file':path.name,'pngSha256':sha(raw),'decodedRgbSha256':sha(rgb),'idatSha256':sha(b''.join(v for k,v in png_chunks(raw)if k==b'IDAT')),'bytes':len(raw),'durationSecondsObserved':duration,'privateSourcePrecisionRollbackExact':False})
   finally:
    if restore is not None:
     restore();need(base.digest(imported)==fp0,'exact private precision rollback '+arm)
     if report['frames'] and report['frames'][-1]['arm']==arm:report['frames'][-1]['privateSourcePrecisionRollbackExact']=True
   put()
  A,A1=PROFILE['arms'];need(decoded[A]==decoded[A1],'same-source fresh A0/A1 decoded RGB must be exact')
  aa=png_chunks(rawpng[A]);bb=png_chunks(rawpng[A1]);need([k for k,v in aa]==[k for k,v in bb],'PNG chunk roster')
  allowed={b'Date',b'RenderTime',b'cycles.ViewLayer.total_time',b'cycles.ViewLayer.render_time',b'cycles.ViewLayer.synchronization_time'};changed=[]
  for (k,x),(_,y) in zip(aa,bb):
   if x!=y:
    need(k==b'tEXt'and x.split(b'\x00',1)[0]==y.split(b'\x00',1)[0]and x.split(b'\x00',1)[0]in allowed,'non-provenance PNG chunk drift')
    changed.append(x.split(b'\x00',1)[0].decode())
  need(report['frames'][0]['idatSha256']==report['frames'][1]['idatSha256']and all(r['privateSourcePrecisionRollbackExact']for r in report['frames']),'IDAT and private rollback exact')
  exact(D/'cafe-east-court-v1.floorplan.json',NATIVE);exact(D/'offline-cg-result-east-court-b-v1/worker/offline-diagnostic.glb',RAW);exact(D/'east-court-directed-private-v1/private-import-only.glb',PRIVATE)
  report.update(stage='AFTER_CAPTURE',terminal='PASS_EAST_S1_SAME_CURRENT_B_FIXED_COMPOSITION_CAPTURE_ONLY',A0A1DecodedRGBExact=True,A0A1IDATExact=True,onlyProvenanceTextDifferences=changed,sourceFilesUnchanged=True,visualReview='PENDING; new camera composition only. No comparison/operation/photometry/optical/AAA claims.')
 except Exception as e:
  report['terminal']='HOLD_EAST_S1_STILL_CAPTURE';report['error']=repr(e)
 put();print(report['terminal']);return 0 if report['terminal']=='PASS_EAST_S1_SAME_CURRENT_B_FIXED_COMPOSITION_CAPTURE_ONLY'else 2
if __name__=='__main__':raise SystemExit(main())
