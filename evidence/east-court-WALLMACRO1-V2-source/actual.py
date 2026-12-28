#!/usr/bin/env python3
"""One fixed frame144 A0/B/A1 context-only low-resolution actual reference capture. No video."""
import argparse,hashlib,importlib.util,json,math,sys,time,os,subprocess,traceback
from pathlib import Path
sys.dont_write_bytecode=True
import bpy,numpy as np
from mathutils import Vector
P=Path;D=P('/tmp');HERE=P(__file__).parent
ANCHOR_METHOD='65832538d64e3474906edf1dc831fbc6867c4ea9feaaf21b6dd70d5b895bcb35'
ROUTE='8c127fc6986f62f135b8986b044ead7320ef26b4c5c2b239c3311976a8559d05'
BINARY='0dfe9af0f3e67643ecf15327fa5e14e7315f61d1a81afdcafe76a71b1918e2b4'
PROFILE={'frameIndex':144,'width':640,'height':360,'samples':32,'threads':1,'device':'CPU','seed':17,'denoise':False,'persistentData':False,'arms':['A0','B','A1'],'fixed14ReferenceLights':True}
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
 ap.add_argument('--mode',choices=['probe','render'],required=True);ap.add_argument('--mask-sha');ap.add_argument('--binding-sha')
 a=ap.parse_args(sys.argv[sys.argv.index('--')+1:]);need(a.out.parent==D and a.out.resolve()==a.out and not a.out.exists(),'fresh private output')
 need(bpy.app.version_string=='4.3.2'and sha(P(bpy.app.binary_path).read_bytes())==BINARY,'binary')
 anchor=json.loads(exact(a.anchor_receipt,a.expected_anchor_sha));need(anchor['terminal']=='EAST_COURT_CURRENT_14_LIGHT_ANCHORS_PASS_ONLY'and anchor['A1Exact']and anchor['sideAnchorsAllPass']and anchor['nonSideAnchorsAllPass'],'current source actual anchor PASS')
 permit=json.loads(exact(a.permit,a.expected_permit_sha));need(permit==json.loads((HERE/'permit.json').read_text()) and permit['driverSHA']==sha(P(__file__).read_bytes()) and permit['anchorSHA']==a.expected_anchor_sha,'explicit separate WALLMACRO1 permit')
 hist=json.loads(exact(D/'east-court-context-stills-v1/receipt.json','7d9b65c29ac143deed1c65dc4300bfcb4d18aacda3455a5d9147f10ae58ce143'));oldPNG=exact(D/'east-court-context-stills-v1/B-new-court.png','e6a6064eb10567180387981422d863ea80e7e1d4be3e305db7a819ba3b1f9784')
 h=module(D/'gate_east_light_anchors.py',ANCHOR_METHOD)
 a.out.mkdir();rp=a.out/'receipt.json';report={'terminal':'HOLD_WALLMACRO1_PENDING','scope':'private East B wall macro-only material comparison, no native or quality/photometric claim','profile':PROFILE,'anchorReceiptSha256':a.expected_anchor_sha,'permitSha256':a.expected_permit_sha,'combinedPreflightSha256':ROUTE,'frames':[],**FLAGS}
 def put():
  tmp=rp.with_suffix('.tmp');need(not tmp.exists(),'receipt temporary')
  with tmp.open('x')as f:json.dump(report,f,indent=2,allow_nan=False);f.write('\n')
  tmp.replace(rp)
 put();restore=None;macro_state=None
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
  need(fp==hist['sourceFingerprint']and fpOld==hist['priorContextFingerprint']and fpNew==hist['newContextFingerprint']and camera==hist['actualCamera']and list(settings)==hist['settingsTuple'] and masks==hist['fixedPreRenderLowresMasks'],'historical B source/context/camera/rig exact')
  expected_source=[fp];expected_supp=[supp]
  def guard():
   need(config()==settings and scene.camera==cam and tuple(map(tuple,cam.matrix_world))==matcamera and (cam.data.lens,cam.data.sensor_width,cam.data.sensor_height,cam.data.clip_start,cam.data.sensor_fit)==lens,'settings camera')
   need(base.digest(imported)==expected_source[0] and base.digest(oldsite)==fpOld==route['context']['oldContextFingerprint']and base.digest(newsite)==fpNew==route['context']['newContextFingerprint'],'source/context exact')
   need(light.supplemental(imported+oldsite+newsite)==expected_supp[0] and max(abs(x-y)for x,y in zip(bg.inputs[0].default_value,(.65,.65,.65,1)))<=1e-6 and abs(bg.inputs[1].default_value-.45)<=1e-6,'source material and world')
   need([adj.oldrecord(z)for z in lights]==fixed and [adj.proxyrecord(z)for z in proxies]==pr and [light.light_row(z,q,adj)for z,q in zip(added,pf['newVirtualLights'])]==rig and sum(z.type=='LIGHT'for z in scene.objects)==14 and sum(z.type=='MESH'for z in scene.objects)==987 and not any(o.hide_render for o in newsite+oldsite),'rig and both context visible')
  report.update(stage='BEFORE_PROBE',pose=pose,actualCamera=camera,sourceFingerprint=fp,priorContextFingerprint=fpOld,newContextFingerprint=fpNew,referenceRig={'world':[.65,.65,.65,.45],'oldW1Lights':fixed,'kitchenProxies':pr,'eightVirtual':rig},settingsTuple=list(settings));put();guard()
  macro=module(HERE/'candidate-actual.py',permit['candidateSHA']);mm=module(HERE/'masks.py',permit['masksSHA']);M=mm.freeze(treeB,roleB,mapping,j,macro.S,pose,a.out,adj.decode_rgb(oldPNG))
  need(sha((a.out/'source-masks.npz').read_bytes())=='18c7dc008d9dd1808c0fa5b122a74460b8e436d17a43873e948a7816f82d37d2','V2 actual mask bytes exact original HOLD')
  def start():
   state=macro.attach(imported,mapping,base);expected_source[0]=state[-1]['candidateSourceFingerprint'];expected_supp[0]=light.supplemental(imported+oldsite+newsite)
   try:guard();return state
   except Exception:
    macro.detach(imported,base,state);expected_source[0]=fp;expected_supp[0]=supp;guard();raise
  def stop(state):
   macro.detach(imported,base,state);expected_source[0]=fp;expected_supp[0]=supp;guard()
  macro_state=start();proof=macro_state[-1];stop(macro_state);macro_state=None;(a.out/'binding-proof.json').write_text(json.dumps(proof,indent=2,ensure_ascii=False)+'\n')
  report.update(stage='AFTER_PROBE',sourceMaskSHA=M['sourceMasksSHA'],bindingSHA=sha((a.out/'binding-proof.json').read_bytes()));put()
  if a.mode=='probe':
   report['terminal']='PASS_EAST_WALLMACRO1_ACTUAL_SOURCE_PROBE_ONLY'
  else:
   frozen=D/'east-court-WALLMACRO1-V2-probe-actual';need(a.mask_sha and a.binding_sha and sha((frozen/'source-mask-receipt.json').read_bytes())==a.mask_sha and sha((frozen/'binding-proof.json').read_bytes())==a.binding_sha,'separate actual probe pins')
   for name in ['source-mask-receipt.json','source-masks.npz','binding-proof.json']:need(sha((frozen/name).read_bytes())==sha((a.out/name).read_bytes()),'fresh actual same '+name)
   scene.use_nodes=True;scene.render.use_compositing=True;nt=scene.node_tree;nt.nodes.clear();rl=nt.nodes.new('CompositorNodeRLayers');rl.layer=bpy.context.view_layer.name;comp=nt.nodes.new('CompositorNodeComposite');nt.links.new(rl.outputs['Image'],comp.inputs['Image']);fo=nt.nodes.new('CompositorNodeOutputFile');fo.format.file_format='OPEN_EXR';fo.format.color_mode='RGB';fo.format.color_depth='32';fo.format.exr_codec='ZIP';fo.file_slots[0].path='Combined-';nt.links.new(rl.outputs['Image'],fo.inputs[0])
   def arm(k):
    guard();dst=a.out/k;dst.mkdir();fo.base_path=str(dst);path=a.out/(k+'.png');scene.render.filepath=str(path);t=time.monotonic();bpy.ops.render.render(write_still=True);guard();raw=path.read_bytes();import walkthrough_frame_ledger_v1 as ledger
    header=ledger.png_structure(raw,640,360);rgb=adj.decode_rgb(raw);need(len(rgb)==640*360*3,'RGB8 decoded');report['frames'].append({'arm':k,'file':path.name,'pngSha256':sha(raw),'decodedRgbSha256':sha(rgb),'pngStructure':header,'hdrSHA':sha((dst/'Combined-0001.exr').read_bytes()),'durationSecondsObserved':time.monotonic()-t,'sourceFingerprint':base.digest(imported)});put();return rgb
   def audit(stage):subprocess.run(['/opt/codex/runtimes/codex-primary-runtime/dependencies/python/bin/python',str(HERE/'audit.py'),str(a.out),stage],check=True)
   A=arm('A0');need(A==adj.decode_rgb(oldPNG),'historical East B RGB0');audit('A0')
   macro_state=start()
   try:B=arm('B')
   finally:stop(macro_state);macro_state=None
   need(B!=A,'actual material change required');audit('B')
   A1=arm('A1');need(A1==A,'restored RGB0');audit('final')
   report.update(stage='AFTER_CAPTURE',A0A1DecodedRgbExact=True,sourceContextControlExact=True,terminal='PASS_EAST_WALLMACRO1_LOCAL_MATERIAL_REFERENCE_VISUAL_REVIEW_REQUIRED',visualReview='PENDING; source-bound macro only, no whole quality or coating certification')
 except Exception as e:report['error']=str(e);report['terminal']='HOLD_EAST_WALLMACRO1_SOURCE_OR_RENDER';(a.out/'traceback.log').write_text(traceback.format_exc())
 finally:
  if macro_state is not None:
   try:stop(macro_state);macro_state=None
   except Exception as e:report['macroRollbackError']=str(e);report['terminal']='HOLD_EAST_WALLMACRO1_SOURCE_OR_RENDER'
  if restore is not None:
   try:restore();need(base.digest(imported)==fp0,'A1 source rollback exact');report['privatePrecisionA1Exact']=True
   except Exception as e:report['rollbackError']=str(e);report['terminal']='HOLD_EAST_WALLMACRO1_SOURCE_OR_RENDER'
 put();print(report['terminal']);return 0 if report['terminal'] in ('PASS_EAST_WALLMACRO1_ACTUAL_SOURCE_PROBE_ONLY','PASS_EAST_WALLMACRO1_LOCAL_MATERIAL_REFERENCE_VISUAL_REVIEW_REQUIRED')else 2
if __name__=='__main__':raise SystemExit(main())
