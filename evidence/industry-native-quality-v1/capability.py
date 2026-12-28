"""No import/render; exact local Blender capability gate. Native denoise unavailable means HOLD."""
import bpy,_cycles,json,hashlib,sys
from pathlib import Path
p=Path(sys.argv[sys.argv.index('--')+1])
assert not p.exists()
sha=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
assert bpy.app.version_string=='4.3.2' and sha(bpy.app.binary_path)=='0dfe9af0f3e67643ecf15327fa5e14e7315f61d1a81afdcafe76a71b1918e2b4'
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU';support=getattr(_cycles,'with_openimagedenoise',None)
r={'terminal':'HOLD_NATIVE_CYCLES_OIDN_UNAVAILABLE','binarySha':sha(bpy.app.binary_path),'cyclesWithOpenImageDenoise':support,'rendered':False,'preview':False,'qualityAdmission':False}
if support is True:
 try:
  s.cycles.denoiser='OPENIMAGEDENOISE';s.cycles.denoising_use_gpu=False;s.cycles.denoising_input_passes='RGB_ALBEDO_NORMAL';s.cycles.denoising_quality='HIGH';s.cycles.denoising_prefilter='ACCURATE'
  r['settings']={k:getattr(s.cycles,k)for k in ('denoiser','denoising_use_gpu','denoising_input_passes','denoising_quality','denoising_prefilter')}
  assert r['settings']=={'denoiser':'OPENIMAGEDENOISE','denoising_use_gpu':False,'denoising_input_passes':'RGB_ALBEDO_NORMAL','denoising_quality':'HIGH','denoising_prefilter':'ACCURATE'}
  r['terminal']='PASS_NATIVE_CYCLES_OIDN_CAPABILITY_ONLY'
 except Exception as e:r['error']=str(e)
p.write_text(json.dumps(r,indent=2)+'\n');print(r['terminal']);sys.exit(0 if r['terminal'].startswith('PASS') else 2)
