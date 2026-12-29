"""Root-only fresh actual control / guide-pass capture, derived from exact stocked alias renderer; no OIDN or scene save."""
from pathlib import Path as P
import hashlib,os,ast
S=P('/tmp/fos6-stocked-alias-snapshot-v1/preimport-fresh-render.py');raw=S.read_bytes();assert hashlib.sha256(raw).hexdigest()=='462c0e66c7d5a08e1f2c4cd2a5c38ee3719fb96ee83d41ebe5fed556fcdd38dd';s=raw.decode()
assert os.environ.get('FOS6_GUIDE_ROOT_PERMIT')=='root-authorized-fos6-hdr-guided-v1' and os.environ.get('FOS6_ALIAS_MATERIALIZATION_SHA')=='c38c283f41db8c577f53629c7adcda30ceaa677685ffb07c247e57051ae11006'
def sub(a,b):
 global s
 assert s.count(a)==1,(a[:100],s.count(a));s=s.replace(a,b)
sub("args=sys.argv[sys.argv.index('--')+1:];assert len(args)==1 and args[0]in('A0','B','A1');arm=args[0];out=c.ROOT/('render-'+arm);assert not out.exists();out.mkdir()", "args=sys.argv[sys.argv.index('--')+1:];assert len(args)==1 and args[0]in('A0','G','A1');arm=args[0];root=P('/tmp/fos6-hdr-guided-v1/actual');assert len(os.sched_getaffinity(0))==1\nif arm=='A0':assert not root.exists();root.mkdir()\nelse:\n assert root.is_dir()and not root.is_symlink()\n for a in ('A0','G')[:('A0','G','A1').index(arm)]:\n  prior=c.J(root/a/'receipt.json');assert prior['terminal']=='CAPTURED_FOS6_HDR_GENUINE_PASS_PENDING_INDEPENDENT'and prior['arm']==a and len(prior['frames'])==1\n  f=prior['frames'][0];assert c.H(root/a/f['pngFile'])==f['sha256']and c.H(root/a/f['exrFile'])==f['exrSHA256']\nout=root/arm;assert not out.exists();out.mkdir()")
sub("'scope':'Single actual fixed camera from immutable original/alias B carton material scene; alias identity only, no native/stock/physical/price/whole quality claim.'","'scope':'Fresh immutable current alias B carton scene, same fixed32/seed17, controls passive guide OFF, G only genuine Denoising Data enabled; no OIDN, native/stock/physical/price/whole quality admission.'")
sub("on=arm=='B';path=alias if on else orig;assert P(bpy.data.filepath).resolve()==path.resolve()","on=True;path=alias;assert P(bpy.data.filepath).resolve()==path.resolve() and c.H(alias)=='99fa7e360ff4587eb64918a89c87f7ab0f3209908a2651beb75e836df2ece144'")
sub("guard();del state,rows;gc.collect();r['resourceBeforeRender']=ec.resource(c.ROOT);put();r['resourceGateBeforeRender']=ec.require_resource(c.ROOT);r['stage']='RENDER';put()",'''guard();del state,rows;gc.collect()
 layers=[v for v in scene.view_layers if v.use];assert len(layers)==1 and layers[0].name=='ViewLayer';vl=layers[0]
 ims=scene.render.image_settings;old=(ims.file_format,ims.color_mode,ims.color_depth,ims.exr_codec,ims.color_management);assert old[:3]==('PNG','RGB','8')and old[4]=='FOLLOW_SCENE'
 assert not scene.cycles.use_denoising and not vl.cycles.denoising_store_passes and not scene.use_nodes
 def aux():return {'denoise':scene.cycles.use_denoising,'layerDenoise':vl.cycles.use_denoising,'guides':vl.cycles.denoising_store_passes,'sceneUseNodes':scene.use_nodes,'clampDirect':scene.cycles.sample_clamp_direct,'clampIndirect':scene.cycles.sample_clamp_indirect,'displayDevice':scene.display_settings.display_device,'viewTransform':scene.view_settings.view_transform,'look':scene.view_settings.look,'exposure':scene.view_settings.exposure,'gamma':scene.view_settings.gamma,'curve':scene.view_settings.use_curve_mapping,'dither':scene.render.dither_intensity,'imageSettings':list(old)}
 before=aux();assert before['displayDevice']=='sRGB'and before['viewTransform']=='AgX'and before['look']=='None'and before['exposure']==0 and before['gamma']==1
 vl.cycles.denoising_store_passes=(arm=='G');expected={**before,'guides':arm=='G'};assert aux()==expected
 r.update(auxBefore=before,auxDuring=expected,guidePassOnly=arm=='G',compiledOIDNNotUsed=True,actualIndependentCapture=True,sourceAliasSameAllArms=True)
 r['resourceBeforeRender']=ec.resource(c.ROOT);put();r['resourceGateBeforeRender']=ec.require_resource(c.ROOT);r['stage']='RENDER';put()''')
sub("p=out/(arm+'.png');assert not p.exists();scene.render.filepath=str(p);t=time.monotonic();bpy.ops.render.render(write_still=True);elapsed=time.monotonic()-t;r['stage']='AFTER_RENDER';r['resourceAtRenderEnd']=ec.resource(c.ROOT);put();guard()",'''p=out/(arm+'.png');exr=out/(arm+'.exr');assert not p.exists()and not exr.exists();scene.render.filepath=str(p);t=time.monotonic()
 import threading
 stop=threading.Event();trace=[ec.resource(c.ROOT)];errors=[]
 def watch():
  while not stop.wait(.25):
   try:trace.append(ec.resource(c.ROOT))
   except Exception as e:errors.append(str(e));return
 th=threading.Thread(target=watch,daemon=True);th.start()
 try:
  bpy.ops.render.render(write_still=True);elapsed=time.monotonic()-t;assert aux()==expected
  im=bpy.data.images.get('Render Result');assert im is not None
  try:
   ims.file_format='OPEN_EXR_MULTILAYER';ims.color_depth='32';ims.exr_codec='ZIP';im.save_render(str(exr),scene=scene)
  finally:ims.file_format=old[0];ims.color_mode=old[1];ims.color_depth=old[2];ims.exr_codec=old[3]
  assert (ims.file_format,ims.color_mode,ims.color_depth,ims.exr_codec,ims.color_management)==old and exr.exists()and aux()==expected
 finally:stop.set();th.join();trace.append(ec.resource(c.ROOT));vl.cycles.denoising_store_passes=False
 assert not errors and len(trace)>=3 and min(v['MemAvailableKiB']for v in trace)>=3145728 and min(v['tmpFreeBytes']for v in trace)>=300*1024**2 and min(v['stageFreeBytes']for v in trace)>=300*1024**2
 assert aux()==before;guard();r.update(stage='AFTER_RENDER',resourceAtRenderEnd=ec.resource(c.ROOT),memoryTrace=trace,auxRestoredExact=True);put()''')
sub("terminal='CAPTURED_FOS6_STOCKED_ALIAS_ARM_PENDING_INDEPENDENT'","terminal='CAPTURED_FOS6_HDR_GENUINE_PASS_PENDING_INDEPENDENT'")
sub("'seconds':elapsed}","'seconds':elapsed,'pngFile':p.name,'exrFile':exr.name,'exrSHA256':c.H(exr),'exrBytes':exr.stat().st_size,'sameRenderResult':True}")
ast.parse(s);compile(s,str(S)+':GUIDE','exec')
if __name__=='__main__':exec(compile(s,str(S)+':GUIDE','exec'),{'__name__':'__main__','__file__':str(S)})
