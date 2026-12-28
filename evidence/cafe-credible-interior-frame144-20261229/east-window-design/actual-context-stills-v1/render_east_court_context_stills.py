#!/usr/bin/env python3
"""One fixed frame144 A0/B/A1 context-only low-resolution actual reference capture. No video."""
import argparse,hashlib,importlib.util,json,math,sys,time
from pathlib import Path
sys.dont_write_bytecode=True
import bpy,numpy as np
from mathutils import Vector
P=Path;D=P('/tmp')
ANCHOR_METHOD='65832538d64e3474906edf1dc831fbc6867c4ea9feaaf21b6dd70d5b895bcb35'
ROUTE='8c127fc6986f62f135b8986b044ead7320ef26b4c5c2b239c3311976a8559d05'
BINARY='0dfe9af0f3e67643ecf15327fa5e14e7315f61d1a81afdcafe76a71b1918e2b4'
PROFILE={'frameIndex':144,'width':640,'height':360,'samples':32,'threads':1,'device':'CPU','seed':17,'denoise':False,'persistentData':False,'arms':['A0-prior-site','B-new-court','A1-prior-site'],'fixed14ReferenceLights':True}
FLAGS={'rendererAdmission':False,'videoAdmission':False,'packageAdmission':False,'qualityAdmission':False,'opticalTransmissionAdmission':False,'audio':'none','video':'none'}
def sha(b):return hashlib.sha256(b).hexdigest()
def need(v,m):
 if not v:raise ValueError(m)
def exact(p,h):
 b=P(p).read_bytes();need(sha(b)==h,'pin '+str(p));return b
def module(p,h):
 exact(p,h);s=importlib.util.spec_from_file_location('exact_'+p.stem,p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def permit_data(anchor_sha,driver_sha):
 return {'schema':'east-court-context-only-still-cpu1-permit-v1','action':'render-context-only-A0-B-A1-fixed-frame144','rendererDriverSha256':driver_sha,'combinedPreflightSHA256':ROUTE,'current14AnchorReceiptSHA256':anchor_sha,'anchorMethodSHA256':ANCHOR_METHOD,'blenderBinarySHA256':BINARY,'profile':PROFILE}
def rgb_patch(rgb,x,y):
 a=np.frombuffer(rgb,dtype=np.uint8).reshape(360,640,3);return a[y-1:y+2,x-1:x+2].astype(np.int16)
def lowres_masks(route,p,nA,rA,nB,rB,base):
 eye=Vector(p['blenderEyeM']);f=Vector(p['blenderForward']).normalized();u=Vector(p['blenderUp']).normalized();r=f.cross(u).normalized()
 hf=math.tan(math.radians(p['lens']['horizontalFovDeg'])/2);vf=math.tan(math.radians(p['lens']['verticalFovDeg'])/2)
 def ray_sample(x,y,tree,roles):
  d=(f+r*((x+.5)/320-1)*hf+u*(1-(y+.5)/180)*vf).normalized()
  h=base.hit_summary(tree.ray_cast(eye,d,100),roles);id=h['role'].get('nativePaneSourceId')if h else None;second=None;third=None
  if id:
   h2=base.hit_summary(tree.ray_cast(Vector(h['pointM'])+d*2e-5,d,100-h['distanceM']),roles);second=h2
   if h2 and h2['role'].get('nativePaneSourceId')==id and h2['distanceM']>2e-5:
    third=base.hit_summary(tree.ray_cast(Vector(h2['pointM'])+d*2e-5,d,100-h['distanceM']-h2['distanceM']),roles)
  return {'first':h,'exit':second,'next':third,'pane':id,'nextRole':third['role']['sourceId']if third and third['role']['role']=='fictional-context'else None}
 rows=[]
 for q in route['straightOpticsPreflight']['qualified']:
  x,y=(q['center'][0]//2,q['center'][1]//2);samples=[]
  for yy in range(y-1,y+2):
   for xx in range(x-1,x+2):
    a=ray_sample(xx,yy,nA,rA);b=ray_sample(xx,yy,nB,rB)
    ok=a['pane']==b['pane']==q['pane']and a['first']==b['first']and a['exit']==b['exit']and b['nextRole']==q['contextRole']and a['nextRole'] not in ('court-east-low-wall-v1','court-east-screen-v1','court-east-gravel-base-v1')
    samples.append({'xy':[xx,yy],'A0':a,'B':b,'eligible':bool(ok)})
  rows.append({'center':[x,y],'historical1280Center':q['center'],'nativePane':q['pane'],'contextRole':q['contextRole'],'eligible':all(z['eligible']for z in samples),'samples':samples})
 eligible=[q for q in rows if q['eligible']]
 need(len(rows)==6 and len({q['nativePane']for q in eligible})>=2 and len({q['contextRole']for q in eligible})>=2,'pre-render lowres actual role observability')
 return rows
def main():
 ap=argparse.ArgumentParser()
 for k in ('anchor-receipt','permit','out'):ap.add_argument('--'+k,type=P,required=True)
 for k in ('expected-anchor-sha','expected-permit-sha'):ap.add_argument('--'+k,required=True)
 a=ap.parse_args(sys.argv[sys.argv.index('--')+1:]);need(a.out.parent==D and a.out.resolve()==a.out and not a.out.exists(),'fresh private output')
 need(bpy.app.version_string=='4.3.2'and sha(P(bpy.app.binary_path).read_bytes())==BINARY,'binary')
 anchor=json.loads(exact(a.anchor_receipt,a.expected_anchor_sha));need(anchor['terminal']=='EAST_COURT_CURRENT_14_LIGHT_ANCHORS_PASS_ONLY'and anchor['A1Exact']and anchor['sideAnchorsAllPass']and anchor['nonSideAnchorsAllPass'],'current source actual anchor PASS')
 permit=json.loads(exact(a.permit,a.expected_permit_sha));need(permit==permit_data(a.expected_anchor_sha,sha(P(__file__).read_bytes())),'explicit permit')
 h=module(D/'gate_east_light_anchors.py',ANCHOR_METHOD)
 a.out.mkdir();rp=a.out/'receipt.json';report={'terminal':'HOLD_EAST_COURT_STILL_CAPTURE','scope':'private fictional scene context-only comparison, no photometric or production claim','profile':PROFILE,'anchorReceiptSha256':a.expected_anchor_sha,'permitSha256':a.expected_permit_sha,'combinedPreflightSha256':ROUTE,'frames':[],**FLAGS}
 def put():
  tmp=rp.with_suffix('.tmp');need(not tmp.exists(),'receipt temporary')
  with tmp.open('x')as f:json.dump(report,f,indent=2,allow_nan=False);f.write('\n')
  tmp.replace(rp)
 put();restore=None
 try:
  g,route,base,j,mapping,imported,restore,fp0=h.prepare();current,adj,light,pf,prior,hb,pane=h.anchor_check(g,route,base,j,mapping,imported)
  need(current=={k:v for k,v in anchor.items()if k!='A1Exact'},'fresh exact same anchor evidence')
  ctx=g.module(D/'realize_east_context.py',g.CONTEXT_METHOD)
  oldsite,newsite,ctxr=ctx.realize(imported,base,D/'cafe-cinematic48-SITE3-source/descriptor.json',D/'cafe-cinematic48-SITE3-render-actual/context-geometry.json',D/'east-court-context-source-v1.json')
  need(ctxr==route['context'],'fresh context actual exact')
  treeA,roleA,ta,oa=g.geometry(imported+oldsite,base,pane);treeB,roleB,tb,ob=g.geometry(imported+oldsite+newsite,base,pane);need((ta,tb,oa,ob)==(190080,190800,984,987),'fresh scene triangle roster')
  scripts=P('/workspace/scratch/ccdb7c42ce26/east-court-native-proof-1239-private/scripts')
  for n,pin in g.PINS.items():exact(scripts/n,pin)
  sys.path.insert(0,str(scripts));import walkthrough_camera_math_v1 as c
  poses=c.audit(exact(D/'cafe-east-court-v1.floorplan.json',g.NATIVE),exact(D/'cafe-east-court-native-proof-v1/canonical-native.json',g.CANON),exact(D/'cafe-east-court-v1-cinematic-11s.floorplan-walkthrough.json',g.SIDE),g.NATIVE,g.CANON,g.SIDE)
  need(poses['poseSetSha256']==route['cameraSource']['poseSetSha256']and poses['framesSha256']==route['cameraSource']['framesSha256'],'fresh exact new pose math')
  pose=poses['frames'][144];need(pose==hb['pose'],'fixed prior geometric composition current source')
  masks=lowres_masks(route,pose,treeA,roleA,treeB,roleB,base);report['fixedPreRenderLowresMasks']=masks
  # Six historical + eight historical virtual CG lights, all actual source anchors independently rechecked.
  scene=bpy.context.scene;need(not any(o.type in ('LIGHT','CAMERA')for o in scene.objects),'no hidden native lights')
  scene.world=bpy.data.worlds.new('REFERENCE W1 neutral world');scene.world.use_nodes=True;bg=scene.world.node_tree.nodes['Background'];bg.inputs[0].default_value=(.65,.65,.65,1);bg.inputs[1].default_value=.45
  lights=[adj.oldlight(scene,'REFERENCE W1 exterior key',(4.5,-9.775,5.88),2600,8,(0,0,1)),adj.oldlight(scene,'REFERENCE W1 overhead fill',(-3.15,2.3,8.4),1800,9,(0,0,0)),adj.oldlight(scene,'REFERENCE W1 rear fill',(3.6,8.05,5.6),1100,7,(0,0,1))]
  proxies=[adj.proxy(scene,i,c)for i,c in zip(adj.IDS,(1500,4500,7500))];fixed=[adj.oldrecord(z)for z in lights];pr=[adj.proxyrecord(z)for z in proxies]
  need(fixed==prior['settings']['oldW1Lights']and pr==prior['analyticProxies'],'historical 6 rig exact')
  added=[light.new_light(scene,q,adj)for q in pf['newVirtualLights']];rig=[light.light_row(z,q,adj)for z,q in zip(added,pf['newVirtualLights'])]
  need(rig==hb['referenceLights']and len(rig)==8,'historical 8 rig exact')
  adj.configure(scene);scene.render.use_persistent_data=False
  cd=bpy.data.cameras.new('EAST_COURT frame144 private fixed context');cam=bpy.data.objects.new(cd.name,cd);scene.collection.objects.link(cam);scene.camera=cam
  camera=adj.set_camera(scene,cam,pose);need(camera==hb['actualCamera'],'fixed actual camera')
  fp=base.digest(imported);fpOld=base.digest(oldsite);fpNew=base.digest(newsite);supp=light.supplemental(imported+oldsite+newsite)
  def config():
   return (scene.render.engine,scene.cycles.device,scene.cycles.samples,scene.cycles.seed,scene.cycles.use_denoising,scene.cycles.use_adaptive_sampling,scene.cycles.max_bounces,scene.cycles.diffuse_bounces,scene.cycles.glossy_bounces,scene.cycles.transmission_bounces,scene.render.threads_mode,scene.render.threads,scene.render.resolution_x,scene.render.resolution_y,scene.render.resolution_percentage,scene.render.pixel_aspect_x,scene.render.pixel_aspect_y,scene.render.image_settings.file_format,scene.render.image_settings.color_mode,scene.render.image_settings.color_depth,scene.render.use_motion_blur,scene.render.use_persistent_data,scene.view_settings.view_transform,scene.view_settings.look,scene.view_settings.exposure,scene.view_settings.gamma)
  settings=config();need(scene.cycles.device=='CPU'and scene.cycles.samples==32 and scene.render.threads==1 and not scene.cycles.use_denoising and (scene.render.resolution_x,scene.render.resolution_y)==(640,360)and not scene.render.use_persistent_data,'fixed profile')
  matcamera=tuple(map(tuple,cam.matrix_world));lens=(cam.data.lens,cam.data.sensor_width,cam.data.sensor_height,cam.data.clip_start,cam.data.sensor_fit)
  for o in newsite:o.hide_render=True
  bpy.context.view_layer.update();fpA=base.digest(newsite)
  def guard(on):
   need(config()==settings and scene.camera==cam and tuple(map(tuple,cam.matrix_world))==matcamera and (cam.data.lens,cam.data.sensor_width,cam.data.sensor_height,cam.data.clip_start,cam.data.sensor_fit)==lens,'settings camera')
   need(base.digest(imported)==fp==route['context']['sourceFingerprint']and base.digest(oldsite)==fpOld==route['context']['oldContextFingerprint']and base.digest(newsite)==(fpNew if on else fpA)and fpNew==route['context']['newContextFingerprint'],'source and context exact')
   need(light.supplemental(imported+oldsite+newsite)==supp and max(abs(x-y)for x,y in zip(bg.inputs[0].default_value,(.65,.65,.65,1)))<=1e-6 and abs(bg.inputs[1].default_value-.45)<=1e-6,'source material and world')
   need([adj.oldrecord(z)for z in lights]==fixed and [adj.proxyrecord(z)for z in proxies]==pr and [light.light_row(z,q,adj)for z,q in zip(added,pf['newVirtualLights'])]==rig and sum(z.type=='LIGHT'for z in scene.objects)==14 and sum(z.type=='MESH'for z in scene.objects)==987 and all(o.hide_render != on for o in newsite),'rig/visibility only new context')
  report.update(stage='BEFORE_RENDER',pose=pose,actualCamera=camera,sourceFingerprint=fp,priorContextFingerprint=fpOld,newContextFingerprint=fpNew,hiddenNewContextFingerprint=fpA,referenceRig={'world':[.65,.65,.65,.45],'oldW1Lights':fixed,'kitchenProxies':pr,'eightVirtual':rig},settingsTuple=list(settings));put()
  decoded={}
  for arm,on in [('A0-prior-site',False),('B-new-court',True),('A1-prior-site',False)]:
   for o in newsite:o.hide_render=not on
   bpy.context.view_layer.update();guard(on)
   path=a.out/(arm+'.png');need(not path.exists(),'fresh PNG');scene.render.filepath=str(path);t=time.monotonic();bpy.ops.render.render(write_still=True);duration=time.monotonic()-t;guard(on)
   raw=path.read_bytes();import walkthrough_frame_ledger_v1 as ledger
   header=ledger.png_structure(raw,640,360);rgb=adj.decode_rgb(raw);need(len(rgb)==640*360*3,'RGB8 decoded');decoded[arm]=rgb
   report['frames'].append({'arm':arm,'file':path.name,'pngSha256':sha(raw),'decodedRgbSha256':sha(rgb),'bytes':len(raw),'durationSecondsObserved':duration,'pngStructure':header});put()
  A,B,A1=(decoded[k]for k in PROFILE['arms']);exactA=A==A1;delta=np.abs(np.frombuffer(A,dtype=np.uint8).astype(np.int16)-np.frombuffer(B,dtype=np.uint8).astype(np.int16)).reshape(360,640,3)
  stats=[];keep=[]
  for q in masks:
   if not q['eligible']:continue
   x,y=q['center'];aa=rgb_patch(A,x,y);bb=rgb_patch(B,x,y);d=np.max(np.abs(aa-bb),axis=2);gain=float(np.median(d));newclip=float(np.mean(np.all(bb>=250,axis=2)&~np.all(aa>=250,axis=2)))
   stats.append({'center':[x,y],'nativePane':q['nativePane'],'contextRole':q['contextRole'],'medianMaxChannelDeltaDN':gain,'newNearWhiteFraction':newclip,'pass':gain>=8 and newclip<=1/3})
   if stats[-1]['pass']:keep.append(q)
  local=len({q['contextRole']for q in keep})>=2 and len({q['nativePane']for q in keep})>=2
  report.update(stage='AFTER_CAPTURE',A0A1DecodedRgbExact=exactA,localContextPixelDifferenceScreening=stats,fullFrameChangedPixels=int(np.sum(np.any(delta!=0,axis=2))),fullFrameMaxChannelDelta=int(delta.max()),localBothRolesScreeningPass=local,sourceContextControlExact=True,terminal='EAST_COURT_CONTEXT_STILL_COMPARISON_CAPTURED_VISUAL_REVIEW_PENDING'if exactA and local else'HOLD_EAST_COURT_STILL_CAPTURE',visualReview='PENDING; actual images only, straight source rays and image difference do not establish optical/physical quality or AAA')
 except Exception as e:report['error']=str(e);report['terminal']='HOLD_EAST_COURT_STILL_CAPTURE'
 finally:
  if restore is not None:
   try:restore();need(base.digest(imported)==fp0,'A1 source rollback exact');report['privatePrecisionA1Exact']=True
   except Exception as e:report['rollbackError']=str(e);report['terminal']='HOLD_EAST_COURT_STILL_CAPTURE'
 put();print(report['terminal']);return 0 if report['terminal']=='EAST_COURT_CONTEXT_STILL_COMPARISON_CAPTURED_VISUAL_REVIEW_PENDING'else 2
if __name__=='__main__':raise SystemExit(main())
