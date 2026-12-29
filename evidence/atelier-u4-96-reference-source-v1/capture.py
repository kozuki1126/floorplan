"""One independent 96spp reference, same exact right1 U4 source, no quality or causal admission."""
import pathlib,hashlib,sys
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
assert sys.argv[sys.argv.index('--')+1:]==['3020cbfb0af0886238cc9609662f36d3289cb73632c98602bdb143fca28d278c']
runner=P('/tmp/atelier-right1-u4-b32-v1/preview.py');raw=runner.read_bytes()
assert H(raw)=='08e668eac05a002a9381c2d87b7a801766dd30c56881b2e9a4e3d2db51e5df9c'
src=raw.decode()
old="/tmp/atelier-right1-u4-b32-v1-actual";new="/tmp/atelier-u4-96-reference-actual-v1"
assert src.count(old)==1;src=src.replace(old,new)
old="  p=OUT/'U4-B.png';scene.render.filepath=str(p);start=time.monotonic();bpy.ops.render.render(write_still=True)"
new="""  # Preserve exact source B32 scene and only request independent fixed96 reference + sample count pass.
  scene.cycles.samples=96;vl=scene.view_layers[0];vl.cycles.pass_debug_sample_count=True
  need(scene.cycles.samples==96 and scene.cycles.seed==17 and scene.render.threads==1 and not scene.cycles.use_denoising and not scene.cycles.use_adaptive_sampling and not scene.cycles.use_guiding and scene.render.resolution_x==640 and scene.render.resolution_y==360,'exact independent96 reference sampling only')
  r['referencePolicy']={'fixedSamples':96,'seed':17,'CPUThreads':1,'denoise':False,'adaptive':False,'sampleCountPass':True,'sameRight1U4Source':True,'referenceOnly':True};rec(r)
  p=OUT/'U4-B.png';scene.render.filepath=str(p);start=time.monotonic();bpy.ops.render.render(write_still=True)"""
assert src.count(old)==1;src=src.replace(old,new)
old="seconds=time.monotonic()-start,samples=32";new="seconds=time.monotonic()-start,samples=96"
assert src.count(old)==1;src=src.replace(old,new)
old="  r['terminal']='CAPTURED_RIGHT1_U4_B32_STILL_PENDING_INDEPENDENT_VISUAL_REVIEW';rec(r)"
new="""  need(scene.cycles.samples==96 and vl.cycles.pass_debug_sample_count and not scene.cycles.use_denoising,'exact post-render96')
  exr=OUT/'U4-reference96.exr';ims=scene.render.image_settings;ims.file_format='OPEN_EXR_MULTILAYER';ims.color_depth='32';ims.exr_codec='ZIP'
  rr=bpy.data.images.get('Render Result');need(rr is not None,'same render result');rr.save_render(str(exr),scene=scene)
  ims.file_format='PNG';ims.color_mode='RGB';ims.color_depth='8';need(exr.exists(),'same render FLOAT EXR')
  r['postEXRInvariant']=activecheck(True);need(base.digest(right)==prior['addedFingerprint'],'same source after EXR')
  r['referenceEXR']={'path':exr.name,'sha256':H(exr.read_bytes()),'sameRender':True,'float32':True,'zip':True}
  r['scope']='One fixed96 same-source reference only, no A/B causal or quality admission';r['terminal']='CAPTURED_U4_RIGHT1_FIXED96_REFERENCE_PENDING_INDEPENDENT';rec(r)"""
assert src.count(old)==1;src=src.replace(old,new)
exec(compile(src,str(runner)+':independent96-reference','exec'),{'__name__':'__main__','__file__':str(runner)})
