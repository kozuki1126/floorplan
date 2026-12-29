"""Root-only fresh V5 frame14 integrated OIDN fixed32 arm; source exact, no scene save."""
from pathlib import Path as P
import hashlib,ast,os
S=P('/tmp/east34-entry-source-v1/v5-fresh-reopen-render-capped.py')
raw=S.read_bytes();assert hashlib.sha256(raw).hexdigest()=='c5008fae8f5fef262d61b4daf2d915d6cd3bda88e7d37dcc95d15c30550f11b6'
s=raw.decode()
def sub(a,b):
 global s
 assert s.count(a)==1,(a[:100],s.count(a));s=s.replace(a,b,1)
sub("v=sys.argv[sys.argv.index('--')+1:];assert tuple(v) in (('2',),('8',),('14',));fi=int(v[0]);out=V5_ROOT/('render-'+str(fi));assert not out.exists();out.mkdir()",'''v=sys.argv[sys.argv.index('--')+1:];assert len(v)==2 and v[0]=='14' and v[1]in('A0','B','A1') and os.environ.get('EAST34_DENOISE32_PERMIT')=='root-authorized-east34-denoise32-v1';fi=14;arm=v[1];root=V5_ROOT/'denoise32-v1';out=root/arm
assert len(os.sched_getaffinity(0))==1
if arm=='A0':assert not root.exists();root.mkdir()
else:
 assert root.is_dir()and not root.is_symlink()
 for old in ('A0','B')[:('A0','B','A1').index(arm)]:
  p=root/old/'receipt.json';prior=jd(p);assert prior['terminal']=='CAPTURED_EAST34_V5_DENOISE32_V1_ARM_PENDING_INDEPENDENT'and prior['arm']==old and len(prior['frames'])==1
  f=prior['frames'][0];assert H(root/old/f['file'])==f['rawSHA256']and H(root/old/f['exrFile'])==f['exrSHA256']
assert not out.exists();out.mkdir()''')
sub("report={'terminal':'HOLD_EAST34_V5_FRESH_REOPEN_STILL','scope':'Fresh saved immutable scene reopen, exact source/geometry/material/rig/world and camera equivalence, one still only; prior V3 route/body/mask proof historical, no repeated masks, no geometry/natural site/native/physical/video/AAA admission.','frames':[],'nativeMutation':False,'routeBodyNearMasksRepeated':False,'memoryImprovementClaim':False}","report={'terminal':'HOLD_EAST34_V5_DENOISE32_V1_ARM','arm':arm,'priorPreregGit':'d3bd749700da40b4abc1d0cff348f47cb4466d6f','scope':'Fresh exact V5 saved scene reopen, frame14 32spp, only B integrated OIDN denoise flag enabled; no external guide repair or guide validity claim, no native/physical/video/whole quality admission.','frames':[],'nativeMutation':False,'routeBodyNearMasksRepeated':False,'memoryImprovementClaim':False,'wholeVisualAdmission':False}")
sub(" report['resourceAtFreshOpen']=c.resource(V5_ROOT);put();c.require_resource(V5_ROOT)"," report['resourceAtFreshOpen']=c.resource(V5_ROOT);put();c.require_resource(V5_ROOT)\n histDir=V5_ROOT/'render-14';assert H(histDir/'receipt.json')=='ba75cd902e037938fa7dcc9904fc4b699d709f77b1069b0c2b74629bb3cca5d6' and H(histDir/'anchor-14.png')=='bed7f5ac9559a9ae484f9446ed02a110ce02ae27395e258714156d59862400b6';hist=jd(histDir/'receipt.json');assert hist['terminal']=='CAPTURED_EAST34_V5_FRESH_REOPEN_STILL_PENDING_INDEPENDENT_VISUAL_REVIEW'and hist['actualFixedFrameIndex']==14 and hist['frames'][0]['decodedRgbSHA256']=='423fe59567ec1543c3276f286e080b216a1f5084efaa264a0b7a46fa58d55105'")
sub(" def guard():",""" import _cycles,resource,threading
 addon=P('/usr/share/blender/scripts/addons_core/cycles/properties.py');assert H(addon)=='412e647aff369ffbec469e80ffb44adb1a241d738a1c81d8477f484c952dc5a6'
 assert bool(_cycles.with_openimagedenoise),'actual compiled OIDN required'
 layers=[x for x in scene.view_layers if x.use];assert len(layers)==1
 layer=layers[0]
 def aux():
  return {'denoiser':scene.cycles.denoiser,'denoising_input_passes':scene.cycles.denoising_input_passes,'denoising_prefilter':scene.cycles.denoising_prefilter,'denoising_quality':scene.cycles.denoising_quality,'denoising_use_gpu':scene.cycles.denoising_use_gpu,'viewLayerUseDenoising':layer.cycles.use_denoising,'denoisingStorePasses':layer.cycles.denoising_store_passes,'renderUseCompositing':scene.render.use_compositing,'renderUseSequencer':scene.render.use_sequencer,'sceneUseNodes':scene.use_nodes,'clampDirect':scene.cycles.sample_clamp_direct,'clampIndirect':scene.cycles.sample_clamp_indirect,'displayDevice':scene.display_settings.display_device,'curveMapping':scene.view_settings.use_curve_mapping,'dither':scene.render.dither_intensity,'imageColorManagement':scene.render.image_settings.color_management,'cpuAffinity':sorted(os.sched_getaffinity(0))}
 auxiliary=aux();assert auxiliary['denoiser']=='OPENIMAGEDENOISE'and auxiliary['denoising_input_passes']=='RGB_ALBEDO_NORMAL'and auxiliary['denoising_prefilter']=='ACCURATE'and auxiliary['denoising_quality']=='HIGH'and auxiliary['denoising_use_gpu']is False and auxiliary['viewLayerUseDenoising']is True and auxiliary['denoisingStorePasses']is False and auxiliary['sceneUseNodes']is False
 assert len(auxiliary['cpuAffinity'])==1 and c.config(scene)==hist['settings']==a['settings']and c.config(scene)[4]is False
 expectedConfig=list(a['settings']);expectedConfig[4]=(arm=='B')
 report.update(baseSettings=list(a['settings']),denoiseAuxiliary=auxiliary,compiledOIDN=True,guideValidityIndependentlyProved=False,onlyDenoiseFlagChange=True,historicalFrame14ReceiptSHA=H(histDir/'receipt.json'),historicalFrame14PngSHA=H(histDir/'anchor-14.png'))
 scene.cycles.use_denoising=(arm=='B');assert c.config(scene)==expectedConfig and aux()==auxiliary;report['armSettings']=c.config(scene)
 def guard():""")
sub("assert c.rig(scene,groups,pf,adj,light)==rig and c.config(scene)==a['settings']and len([o for o in scene.objects if o.type=='LIGHT'])==14","assert c.rig(scene,groups,pf,adj,light)==rig and c.config(scene)==expectedConfig and aux()==auxiliary and len([o for o in scene.objects if o.type=='LIGHT'])==14")
sub(" dest=out/('anchor-%02d.png'%fi);assert not dest.exists();scene.render.filepath=str(dest);t=time.monotonic();bpy.ops.render.render(write_still=True);elapsed=time.monotonic()-t;guard()",''' dest=out/'anchor-14.png';exr=out/'anchor-14.exr';assert not dest.exists()and not exr.exists();scene.render.filepath=str(dest)
 stop=threading.Event();trace=[c.resource(V5_ROOT)];errors=[]
 def watch():
  while not stop.wait(.25):
   try:trace.append(c.resource(V5_ROOT))
   except Exception as exc:errors.append(str(exc));return
 t0=time.monotonic();thread=threading.Thread(target=watch,daemon=True);thread.start()
 try:
  bpy.ops.render.render(write_still=True);elapsed=time.monotonic()-t0
  im=bpy.data.images.get('Render Result');assert im is not None
  ims=scene.render.image_settings;old=(ims.file_format,ims.color_mode,ims.color_depth,ims.exr_codec,ims.color_management);assert old[:3]==('PNG','RGB','8')and old[4]=='FOLLOW_SCENE'
  try:
   ims.file_format='OPEN_EXR';ims.color_mode='RGB';ims.color_depth='32';ims.exr_codec='ZIP';im.save_render(str(exr),scene=scene)
  finally:ims.file_format=old[0];ims.color_mode=old[1];ims.color_depth=old[2];ims.exr_codec=old[3]
  assert (ims.file_format,ims.color_mode,ims.color_depth,ims.exr_codec,ims.color_management)==old and exr.exists()
 finally:stop.set();thread.join();trace.append(c.resource(V5_ROOT))
 assert not errors and len(trace)>=3 and min(x['MemAvailableKiB']for x in trace)>=3145728
 guard();report.update(memoryTrace=trace,peakProcessRssKiB=max(x['processRSSKiB']for x in trace),processHighWaterKiB=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,minimumActualMemAvailableKiB=min(x['MemAvailableKiB']for x in trace),captureSeconds=time.monotonic()-t0)''')
sub("'actualCamera':exp})","'actualCamera':exp,'exrFile':exr.name,'exrSHA256':H(exr),'exrBytes':exr.stat().st_size,'exrSameRenderResult':True,'postDenoisedResult':arm=='B'})")
sub("report['snapshotReadOnlyExact']=True;report['terminal']='CAPTURED_EAST34_V5_FRESH_REOPEN_STILL_PENDING_INDEPENDENT_VISUAL_REVIEW'","report['snapshotReadOnlyExact']=True;report['terminal']='CAPTURED_EAST34_V5_DENOISE32_V1_ARM_PENDING_INDEPENDENT'")
sub("terminal='HOLD_EAST34_V5_FRESH_REOPEN_STILL'","terminal='HOLD_EAST34_V5_DENOISE32_V1_ARM'")
ast.parse(s);exec(compile(s,'<east34-v5-denoise32-v1-fresh-arm>','exec'),{'__name__':'__main__','__file__':str(S)})
