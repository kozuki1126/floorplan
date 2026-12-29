"""Root-only pass capture derived verbatim from actual right1 U4 source."""
import pathlib,hashlib,sys
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
assert sys.argv[sys.argv.index('--')+1:]==['3020cbfb0af0886238cc9609662f36d3289cb73632c98602bdb143fca28d278c']
runner=P('/tmp/atelier-right1-u4-b32-v1/preview.py');raw=runner.read_bytes()
assert H(raw)=='08e668eac05a002a9381c2d87b7a801766dd30c56881b2e9a4e3d2db51e5df9c'
src=raw.decode()
old="/tmp/atelier-right1-u4-b32-v1-actual";new="/tmp/atelier-u4-guide-actual-v1"
assert src.count(old)==1;src=src.replace(old,new)
old="  p=OUT/'U4-B.png';scene.render.filepath=str(p);start=time.monotonic();bpy.ops.render.render(write_still=True)"
new="""  # Exact unchanged beauty settings; enable only genuine Cycles Denoising Data capture.
  vl=scene.view_layers[0];need(not scene.cycles.use_denoising and not vl.cycles.denoising_store_passes,'genuine passive guide capture only')
  vl.cycles.denoising_store_passes=True;need(vl.cycles.denoising_store_passes and not scene.cycles.use_denoising,'pass setting accepted')
  r['guidePolicy']={'source':'Cycles Denoising Data','denoise':False,'passEnabled':True,'sampleCount':32,'seed':17,'guideCaptureOnly':True}
  rec(r)
  p=OUT/'U4-B.png';scene.render.filepath=str(p);start=time.monotonic();bpy.ops.render.render(write_still=True)"""
assert src.count(old)==1;src=src.replace(old,new)
old="  r['terminal']='CAPTURED_RIGHT1_U4_B32_STILL_PENDING_INDEPENDENT_VISUAL_REVIEW';rec(r)"
new="""  need(vl.cycles.denoising_store_passes and not scene.cycles.use_denoising,'exact pass-only post render')
  exr=OUT/'U4-guides.exr';ims=scene.render.image_settings;ims.file_format='OPEN_EXR_MULTILAYER';ims.color_depth='32';ims.exr_codec='ZIP'
  rr=bpy.data.images.get('Render Result');need(rr is not None,'same render result');rr.save_render(str(exr),scene=scene)
  ims.file_format='PNG';ims.color_mode='RGB';ims.color_depth='8';need(exr.exists(),'same render FLOAT EXR')
  r['postEXRInvariant']=activecheck(True);need(base.digest(right)==prior['addedFingerprint'],'same source')
  r['guideEXR']={'path':exr.name,'sha256':H(exr.read_bytes()),'sameRender':True,'float32':True,'zip':True}
  r['terminal']='CAPTURED_U4_GENUINE_GUIDE_PASS_PENDING_INDEPENDENT';rec(r)"""
assert src.count(old)==1;src=src.replace(old,new)
compile(src,str(runner)+':passive-guide','exec')
exec(compile(src,str(runner)+':passive-guide','exec'),{'__name__':'__main__','__file__':str(runner)})
