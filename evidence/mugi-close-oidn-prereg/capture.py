"""Exact prior independent close shot; only save native same Render Result EXR after PNG."""
import bpy,hashlib,json,ast
from pathlib import Path
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
ORIG=Path('/tmp/mugi-shelf-dressing-close-prereg/studio-close.py')
HIST=Path('/tmp/mugi-shelf-dressing-close-actual-NEW')
assert H(ORIG)=='509d4277844f5731f30dbc42e10d1850c393cccc826b0c40add688a49af820c1'
assert H(HIST/'B.png')=='c9b430ff3e6bb5277ad5e680152396ddb2810f71daffc86752de61a72a59a9f3'
assert H(HIST/'receipt.json')=='e4170c1f5cbe7ca62769632a91757e19261c5aeaddfaf016451dfed290ca390c'
old=json.loads((HIST/'receipt.json').read_text())
assert old['terminal']=='MUGI_D_CLOSE_SHOT_SINGLE_ACTUAL_RENDER_VISUAL_REVIEW_REQUIRED'
def check(proof,scene):
 assert all(json.loads(json.dumps(proof[k]))==old[k]for k in proof if k!='terminal')
 c=scene.cycles;r=scene.render;v=scene.view_settings
 assert bpy.app.version_string=='4.3.2' and c.samples==32 and c.seed==17 and c.device=='CPU' and r.threads==1 and c.min_light_bounces==0 and c.max_bounces==6 and c.diffuse_bounces==3 and c.glossy_bounces==3 and c.transmission_bounces==4 and not c.use_denoising and not c.use_adaptive_sampling and not c.use_guiding and scene.camera.data.lens==35
 return {'displayDevice':scene.display_settings.display_device,'viewTransform':v.view_transform,'look':v.look,'exposure':v.exposure,'gamma':v.gamma,'useCurveMapping':v.use_curve_mapping,'pngColorMode':r.image_settings.color_mode,'pngColorDepth':r.image_settings.color_depth}
def save_exr(scene,out):
 q=scene.render.image_settings;before=(q.file_format,q.color_mode,q.color_depth,q.exr_codec);p=out/'beauty.exr';assert not p.exists()
 im=bpy.data.images.get('Render Result');assert im is not None
 try:
  q.file_format='OPEN_EXR';q.color_mode='RGB';q.color_depth='32';q.exr_codec='ZIP';im.save_render(str(p),scene=scene)
 finally:q.file_format=before[0];q.color_mode=before[1];q.color_depth=before[2];q.exr_codec=before[3]
 assert p.is_file();return {'file':p.name,'sha256':H(p),'bytes':p.stat().st_size,'nativeSameRenderResult':True,'format':'OPEN_EXR RGB float32 ZIP'}
src=ORIG.read_text()
patches=[
("file=out/'B.png';scene.render.filepath=str(file);", "captureConfig=CHECK(proof,scene)\nfile=out/'B.png';scene.render.filepath=str(file);"),
("proof['terminal']='MUGI_D_CLOSE_SHOT_SINGLE_ACTUAL_RENDER_VISUAL_REVIEW_REQUIRED';proof['actualImageSHA']=H(file);proof['elapsedSeconds']=round(time.monotonic()-start,3);proof['nativeSourceFingerprintUnchanged']=True", "proof['elapsedSeconds']=round(time.monotonic()-start,3);proof['terminal']='MUGI_CLOSE_TRUE_BEAUTY_CAPTURE_PENDING_RGB_GATE';proof['actualImageSHA']=H(file);proof['nativeSourceFingerprintUnchanged']=True;proof['captureConfig']=captureConfig;proof['beautyEXR']=SAVE_EXR(scene,out);proof['historicalImageSHA']=H(HIST/'B.png');proof['historicalReceiptSHA']=H(HIST/'receipt.json');assert digest()==initial and scene_lights()==rig")
]
for a,b in patches:assert src.count(a)==1;src=src.replace(a,b)
ast.parse(src);exec(compile(src,str(ORIG),'exec'),{'__file__':str(ORIG),'__name__':'__main__','CHECK':check,'SAVE_EXR':save_exr,'HIST':HIST})
