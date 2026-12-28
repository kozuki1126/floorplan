#!/usr/bin/env python3
"""B2 PET-six only actual A0(existing eight cans)/B(+six PET)/A1 restore; explicit permit required."""
import bpy,sys,pathlib,json,hashlib,statistics,math,time,importlib.util,os
from mathutils import Vector
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
DRIVER='f60e40a91f408d937ca1d6fe01b25702e7a7524eefc1625d95ba005d4c8b0c27';ACTUAL='008fb3a5b02dd8f0e10b81170b97981e364265166c07ba86a1db7c67a86c180e';BASELINE_PNG='312929d73af962581f671e9c666aff9abf4f87d340665c777722ec3dabc22094';BASELINE_RGB='ffd668b603f6efa917b21dc1c27b94e2f4e16091492ad373bba0294501a9b210';LEDGER='32c3fd9daf0eff7a8b98fd445c8e380b083c8ac30766eee0e33a4797561c758a';XFX_RENDER='b8cd4aac8ddf932bff3587b4d8aca8895ca7282f936e3eb004eeba1864a325d3';PLAN='7e2d8ece98bbd6a82a5cfc5cb6a61540303b8c60dba547491e3bbdbbfb28d6a5';PET='da3f85fc6e19c6a02cedc9e38991c180349c9e163393d9f7f5f27997d5eda60b';RAW='474a85fb4431da6776193060364568b79deee5e088a0f2df55c5a90864a89283';BRANCH='B2-upper-PET-six';FLAGS={'rendererAdmission':False,'nativeAdmission':False,'supportAdmission':False,'videoAdmission':False,'packageAdmission':False,'qualityAdmission':False,'audio':'none','video':'none'};IMPORT_SCOPE='independent actual CG-only merchandising branch import and geometry/visibility witness, no native stock/price/support/cooling/optical/installation or render certification'
def need(x,m):
 if not x:raise ValueError(m)
def read(p,h):
 b=p.read_bytes();need(H(b)==h,'exact SHA '+str(p));return b
def mod(n,p,h):
 read(p,h);s=importlib.util.spec_from_file_location(n,p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def atomic(p,r):
 t=p.with_suffix('.tmp')
 with t.open('xb')as f:f.write((json.dumps(r,ensure_ascii=False,indent=2,allow_nan=False)+'\n').encode());f.flush();os.fsync(f.fileno())
 os.replace(t,p)
def maxdiff(A,B,x,y):
 i=(y*640+x)*3;return max(abs(a-b)for a,b in zip(A[i:i+3],B[i:i+3]))
def Y(p):return .2126*p[0]+.7152*p[1]+.0722*p[2]
def local(A,B,pixels):
 vals=[maxdiff(A,B,x,y)for x,y in pixels];need(len(vals)>=30,'fixed mask minimum30');frac=sum(v>=8 for v in vals)/len(vals);med=statistics.median(vals);return {'pixels':len(vals),'fractionChangedAt8':frac,'medianMaxRGBDeltaDN':med,'passLocal':frac>=.6 and med>=10}
def main():
 argv=sys.argv[sys.argv.index('--')+1:];driver=P(argv[argv.index('--driver')+1]);d=mod('merch_b2_v2_exact',driver,DRIVER);p=d.parser()
 for k in ('driver','b2ActualReceipt','priorVisiblePng','ledger','permit'):p.add_argument('--'+k,required=True,type=P)
 p.add_argument('--expectedPermitSha',required=True);a=p.parse_args(argv);need(a.branch==BRANCH and not a.out.exists()and not a.out.is_symlink(),'only fresh B2 private output');need(a.out.resolve()!=a.raw.resolve().parent and a.raw.resolve().parent not in a.out.resolve().parents and a.b2ActualReceipt.resolve().parent!=a.out.resolve(),'separate output');st=json.loads(read(a.b2ActualReceipt,ACTUAL));need(st['terminal']=='PASS_LOCALMART_MERCH_EXPANSION_V2_EXACT_FLOAT32_GEOMETRY_VISIBILITY_REFERENCE_ONLY'and st['branch']==BRANCH and all(st[k]is False for k in ('rendererAdmission','nativeAdmission','supportAdmission','rendered'))and st['oldEightDenseMasksExact']is True and st['newDirectFirstHitCount']==1772 and st['priorOldDirectFirstHitCount']==1976 and len(st['petWorldBoundsDiagnostic'])==6 and all(x['sourceDoubleMatchesPlanExact']and x['actualWorldBoundsFloat32Exact']and not x['originalGatePass']for x in st['petWorldBoundsDiagnostic']),'actual V2 import/reference proof')
 permit=json.loads(read(a.permit,a.expectedPermitSha));expected={'schema':'floorplan-localmart-b2-pet-six-a0-b-a1-local-diagnostic-permit-v1','action':'render-private-b2-pet-six-only-diagnostic','scope':'existing-eight-cans-unchanged-pet-six-only-no-native-stock-support-price-cooling-optical-or-adoption','actorVisibilityActualSha256':ACTUAL,'sourceRawSha256':RAW,'expansionPlanSha256':PLAN,'petAssetSha256':PET,'priorVisiblePngSha256':BASELINE_PNG,'priorVisibleDecodedRgbSha256':BASELINE_RGB,'rendererDriverSha256':H(P(__file__).read_bytes()),'arms':['A0-existing-eight-cans','B-existing-eight-plus-six-pet','A1-existing-eight-cans-restored'],'settings':{'width':640,'height':360,'samples':32,'threads':1,'denoise':False}};need(permit==expected,'explicit local permit exact');a.out.mkdir();r={'terminal':'HOLD','scope':'actual independent B2 PET-six addition only over existing eight rendered cans; preserve all source/stock/native/camera/light controls, no producer or whole-visual acceptance','wholeVisual':'HOLD_PENDING_INDEPENDENT_REVIEW','actualImportSha256':ACTUAL,'permitSha256':a.expectedPermitSha,'frames':[],**FLAGS};atomic(a.out/'receipt.json',r)
 try:
  proof={'terminal':'HOLD','scope':IMPORT_SCOPE,'branch':BRANCH};scene,source,xfx,oldActors,new,base,old,prior,shot,lr,lights,proxies,cam,proof=d.load_scene(a,proof);proof['terminal']=st['terminal'];need(proof==st,'fresh exact complete V2 geometry/visibility receipt');xr=mod('xfx_ref',a.xfxRender,XFX_RENDER);ledger=mod('png_ledger',a.ledger,LEDGER);priorRender=json.loads(read(a.priorMerchRender,d.OLD_RENDER));prevB=next(x for x in priorRender['frames']if x['arm']=='B-eight-neutral-cans');need(prevB['png']['fileSha256']==BASELINE_PNG and prevB['decodedRgbSha']==BASELINE_RGB,'prior visible B proof');prior_png=read(a.priorVisiblePng,BASELINE_PNG);ledger.png_structure(prior_png,640,360);baseline=xr.decode_rgb(prior_png);need(H(baseline)==BASELINE_RGB,'prior baseline decoded exact')
  oldObjs=source+xfx+oldActors;post,postRole,n=old.make_tree(oldObjs+new,base,oldActors+new);need(n==122910,'actual combined triangles');eye=base.xyz(shot['eyeMm']);target=base.xyz(shot['targetMm']);f=(target-eye).normalized();right=f.cross(Vector((0,0,1))).normalized();up=right.cross(f).normalized();hh=36/(2*28);vv=hh*360/640
  def hit(x,y):return old.actual_hit(post,postRole,base,eye,f+right*((x+.5)/320-1)*hh+up*(1-(y+.5)/180)*vv)
  roleMasks=[];allNew=set()
  for m in st['newActorDenseMasks']:
   actor=m['actorId'];parts={}
   for x,y in m['firstHitPixels']:
    g=hit(x,y);need(g and g['role'].get('actorId')==actor,'new actual static mask first hit');parts.setdefault(g['role']['object'],[]).append([x,y]);allNew.add((x,y))
   need({k:len(v)for k,v in parts.items()}==m['firstHitObjectCounts']and len(parts)==2 and all(len(v)>=30 for v in parts.values()),'both exact PET role masks');roleMasks.append({'actorId':actor,'roles':parts})
  need(len(allNew)==1772,'new mask unique count');oldMasks=prior['canDirectFirstHitMasks'];need(sum(len(x['firstHitPixels'])for x in oldMasks)==1976 and not any(tuple(q)in allNew for m in oldMasks for q in m['firstHitPixels']),'old eight exact nonoverlap');controls=st['fixedControlsUnchanged'];need(len(controls)==6 and sum(len(x['samples'])for x in controls)==150 and not any(tuple(q['pixelXY'])in allNew for m in controls for q in m['samples']),'fixed 150 control pixels');r.update({'fixedNewActorMasks':st['newActorDenseMasks'],'fixedNewRoleMasks':roleMasks,'fixedOldEightMasks':oldMasks,'fixedControls':controls,'thresholds':{'minimumDirectPixels':30,'minimumFractionChangedAt8':.6,'minimumMedianMaxRgbDeltaDN':10,'maxOldActorOrControlMedianMaxDeltaDN':3,'maxGlobalMedianYAbsDeltaDN':3,'maxNewNearWhiteFraction':.01},'baselinePriorVisiblePngSha256':BASELINE_PNG,'baselinePriorDecodedRgbSha256':BASELINE_RGB,'sourceFingerprint':st['sourceFingerprint']});atomic(a.out/'receipt.json',r)
  visible=st['newActorFingerprint'];need(base.digest(new)==visible,'visible new actor fingerprint');
  for o in new:o.hide_render=True
  hidden=base.digest(new)
  def settings():return (scene.render.engine,scene.cycles.device,scene.cycles.samples,scene.cycles.seed,scene.cycles.use_denoising,scene.cycles.use_adaptive_sampling,scene.cycles.max_bounces,scene.cycles.diffuse_bounces,scene.cycles.glossy_bounces,scene.cycles.transmission_bounces,scene.render.threads_mode,scene.render.threads,scene.render.resolution_x,scene.render.resolution_y,scene.render.resolution_percentage,scene.render.pixel_aspect_x,scene.render.pixel_aspect_y,scene.render.image_settings.file_format,scene.render.image_settings.color_mode,scene.render.image_settings.color_depth,scene.view_settings.view_transform,scene.view_settings.look,scene.view_settings.exposure,scene.view_settings.gamma,scene.render.use_motion_blur,scene.frame_current)
  frozenSettings=settings();need(scene.cycles.samples==32 and scene.cycles.seed==17 and not scene.cycles.use_denoising and not scene.cycles.use_adaptive_sampling and scene.render.resolution_x==640 and scene.render.resolution_y==360 and scene.render.threads==1,'exact old renderer')
  def unchanged(hide,fp):
   need(base.digest(source)==st['sourceFingerprint']and base.digest(xfx)==st['xfxFingerprint']and base.digest(oldActors)==st['oldActorFingerprint']and old.extra_fingerprint(source+xfx)==st['sourceSupplementalFingerprint']and old.extra_fingerprint(oldActors)==st['oldActorSupplementalFingerprint'],'old source geometry/material/UV/normal/image invariant')
   need(base.digest(new)==fp and old.extra_fingerprint(new)==st['newActorSupplementalFingerprint'] and all(o.hide_render==hide for o in new)and all(not o.hide_render for o in oldActors),'PET-only visibility, old eight visible unchanged')
   need([d.lightrow(o)for o in lights]==st['oldLights']and [d.proxyrow(o)for o in proxies]==st['referenceLights'],'exact prior lights');need(d.vec(cam.matrix_world.translation)==st['actualCamera']['locationM']and d.vec(cam.rotation_quaternion)==st['actualCamera']['quaternionWXYZ']and cam.data.lens==28,'exact camera')
   need(len([o for o in scene.objects if o.type=='MESH'])==1032 and len([o for o in scene.objects if o.type=='LIGHT'])==15 and len([o for o in scene.objects if o.type=='CAMERA'])==1,'exact roster');need(H(a.raw.read_bytes())==RAW and H(a.pet.read_bytes())==PET and H(a.expansion.read_bytes())==PLAN and H(a.priorVisiblePng.read_bytes())==BASELINE_PNG,'source raw inputs unchanged');bg=scene.world.node_tree.nodes['Background'];need(tuple(bg.inputs[0].default_value)==(.6499999761581421,.6499999761581421,.6499999761581421,1.)and abs(float(bg.inputs[1].default_value)-.45)<=1e-7 and settings()==frozenSettings,'world/render unchanged')
  unchanged(True,hidden)
  def frame(arm,hide,fp):
   for o in new:o.hide_render=hide
   unchanged(hide,fp);path=a.out/(arm+'.png');need(not path.exists(),'fresh PNG');scene.render.filepath=str(path);t=time.monotonic();bpy.ops.render.render(write_still=True);dt=time.monotonic()-t;unchanged(hide,fp);b=path.read_bytes();png=ledger.png_structure(b,640,360);rgb=xr.decode_rgb(b);r['frames'].append({'arm':arm,'petVisible':not hide,'existingEightVisible':True,'png':png,'decodedRgbSha':H(rgb),'elapsedSeconds':dt});atomic(a.out/'receipt.json',r);return rgb
  A=frame('A0-existing-eight-cans',True,hidden);r['a0MatchesHistoricalEightDecodedExact']=A==baseline;atomic(a.out/'receipt.json',r);need(A==baseline,'A0 historical eight-cans decoded RGB exact; first real HOLD before B')
  B=frame('B-existing-eight-plus-six-pet',False,visible);actorRows=[];roleRows=[]
  for m in st['newActorDenseMasks']:actorRows.append({'actorId':m['actorId'],**local(A,B,m['firstHitPixels'])})
  for m in roleMasks:
   for k,v in m['roles'].items():roleRows.append({'actorId':m['actorId'],'object':k,**local(A,B,v)})
  oldRows=[];controlRows=[]
  for m in oldMasks:
   med=statistics.median(maxdiff(A,B,x,y)for x,y in m['firstHitPixels']);oldRows.append({'actorId':m['actorId'],'pixels':len(m['firstHitPixels']),'medianMaxRGBDeltaDN':med,'passLocal':med<=3})
  for m in controls:
   med=statistics.median(maxdiff(A,B,*q['pixelXY'])for q in m['samples']);controlRows.append({'center':m['pixelCenterXY'],'medianMaxRGBDeltaDN':med,'passLocal':med<=3})
  gd=abs(statistics.median(Y(B[i:i+3])for i in range(0,len(B),3))-statistics.median(Y(A[i:i+3])for i in range(0,len(A),3)));white=sum(all(v>=245 for v in B[i:i+3])and not all(v>=245 for v in A[i:i+3])for i in range(0,len(B),3))/(640*360);ok=all(x['passLocal']for x in actorRows+roleRows+oldRows+controlRows)and gd<=3 and white<=.01;r['localAudit']={'newActors':actorRows,'newBodyAndCapRoleRows':roleRows,'oldEightControls':oldRows,'fixedControls':controlRows,'globalMedianYAbsDeltaDN':gd,'newNearWhiteFraction':white,'allLocalPass':ok};atomic(a.out/'receipt.json',r);need(ok,'B2 fixed actor/role visibility and non-target controls HOLD before A1')
  A1=frame('A1-existing-eight-cans-restored',True,hidden);need(A1==A==baseline,'A0/A1 and historical eight decoded RGB exact');r.update({'a0a1DecodedRgbExact':True,'terminal':'PASS_LOCALMART_MERCH_B2_PET6_VISIBILITY_ONLY_WHOLE_VISUAL_HOLD','wholeVisual':'HOLD_PENDING_INDEPENDENT_REVIEW','sourceAndOldEightUnchanged':True})
 except Exception as e:r['error']=str(e)
 atomic(a.out/'receipt.json',r);print(r['terminal'],r.get('error'));return 0 if r['terminal'].startswith('PASS_')else 2
if __name__=='__main__':raise SystemExit(main())
