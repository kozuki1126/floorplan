import pathlib,hashlib,json,os,sys,ast,time,subprocess,importlib.util
P=pathlib.Path;ROOT=P('/tmp/localmart-XFX12-S128-V3-source');OR=P('/tmp/localmartXfx12ReferenceLightRender.py')
H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
assert H(OR)=='b8cd4aac8ddf932bff3587b4d8aca8895ca7282f936e3eb004eeba1864a325d3'
assert H('/tmp/localmart-XFX12-S128-source-plan/static-noise-hold.json')=='e177a2bc73bd07361790411d6b43ea141f3c3a055e8325598505420ed42f89d0'
HIST=P('/tmp/localmart-xfx12-reference-light-actual');assert H(HIST/'receipt.json')=='165f28626a8120703517a450ad676cc8cd6e43d2eb16de7640fe7d96c82c7a10' and H(HIST/'B-12-reference-lights.png')=='0801183b8fd15ab561323ae0f9847bbf918c75e394d45d216c3648965d5d3abf'
assert H('/tmp/localmart-XFX12-S128-V3-diagnosis/diagnosis.json')=='100ab6131f47b37053086ac49a3ef958e276fc66472042c65fbaa90275b62e8b'
hist=json.loads((HIST/'receipt.json').read_text());assert hist['a0a1DecodedRgbExact'] and all(hist['localAudit']['gates'].values())
def runner(a,r,scene,source,actors,base,refs,masks,prior,plan,proxies,proxyFreeze,unchanged,frame,atomic,decode_rgb,ledger):
 import bpy
 assert r['sourceFingerprint']==hist['sourceFingerprint'] and r['actorFingerprint']==hist['actorFingerprint'] and r['settings']==hist['settings'] and r['camera']==hist['camera'] and proxyFreeze==hist['frames'][1]['referenceLights']
 spec=importlib.util.spec_from_file_location('source_masks',ROOT/'masks.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
 old=decode_rgb((HIST/'B-12-reference-lights.png').read_bytes());assert hashlib.sha256(old).hexdigest()==hist['frames'][1]['decodedRgbSha']
 m.freeze(scene,source,actors,base,masks,a.out,old)
 r['pairedSettings']={'samples':[32,128],'seeds':[17,18],'order':['B17','A17','A18','B18'],'historicalDecodedRGBSHA':hist['frames'][1]['decodedRgbSha'],'sourceMaskSHA':H(a.out/'source-masks.npz')}
 R=scene.render; C=scene.cycles; q=R.image_settings
 fixed=(scene.view_settings.view_transform,scene.view_settings.look,scene.view_settings.exposure,scene.view_settings.gamma,R.resolution_x,R.resolution_y,R.resolution_percentage,C.use_denoising,C.use_adaptive_sampling,C.max_bounces,C.diffuse_bounces,C.glossy_bounces,C.transmission_bounces)
 r['actualArms']=[]
 for label,samples,seed in [('B17',128,17),('A17',32,17),('A18',32,18),('B18',128,18)]:
  C.samples=samples;C.seed=seed;unchanged()
  assert fixed==(scene.view_settings.view_transform,scene.view_settings.look,scene.view_settings.exposure,scene.view_settings.gamma,R.resolution_x,R.resolution_y,R.resolution_percentage,C.use_denoising,C.use_adaptive_sampling,C.max_bounces,C.diffuse_bounces,C.glossy_bounces,C.transmission_bounces)
  png=a.out/(label+'.png');exr=a.out/(label+'.exr');assert not png.exists() and not exr.exists()
  R.filepath=str(png);start=time.monotonic();bpy.ops.render.render(write_still=True)
  p=png.read_bytes();ledger.png_structure(p,640,360);rgb=decode_rgb(p)
  v=(q.file_format,q.color_mode,q.color_depth,q.exr_codec);im=bpy.data.images.get('Render Result');assert im
  try:q.file_format='OPEN_EXR';q.color_mode='RGB';q.color_depth='32';q.exr_codec='ZIP';im.save_render(str(exr),scene=scene)
  finally:q.file_format,q.color_mode,q.color_depth,q.exr_codec=v
  unchanged();r['actualArms'].append({'arm':label,'samples':samples,'seed':seed,'pngSHA':H(png),'exrSHA':H(exr),'decodedRGBSHA':hashlib.sha256(rgb).hexdigest(),'seconds':time.monotonic()-start})
  if label=='A17':r['historicalA17Exact']=rgb==old
  atomic(a.out/'receipt.json',r)
  if label=='A17':assert r['historicalA17Exact'],'HOLD_S128_V3_HISTORICAL_A17_RGB'
 C.samples=32;C.seed=17;unchanged()
 r['restoredSettings']=C.samples==32 and C.seed==17
 r['terminal']='S128_V3_ALL_NATIVE_ARMS_READY_FOR_AUDIT'
# exact historical body preserved, skip only prior OFF A0 and final OFF A1 in independent lit-B sample diagnostic.
s=OR.read_text();p=s.index("  atomic(a.out/'receipt.json',r);A=frame('A0-OFF-actors')");q=s.index("  for q in refs['refs']:",p)
s=s[:p]+"  atomic(a.out/'receipt.json',r)\n"+s[q:]
p=s.index("  B=frame('B-12-reference-lights')");q=s.index(" except Exception as e:r['error']",p)
s=s[:p]+"""  S128_RUN(a,r,scene,source,actors,base,refs,masks,prior,plan,proxies,proxyFreeze,unchanged,frame,atomic,decode_rgb,ledger)
"""+s[q:]
s=s.replace("r['terminal'].endswith('VISUAL_REVIEW_PENDING')","r['terminal']=='S128_V3_ALL_NATIVE_ARMS_READY_FOR_AUDIT'")
ast.parse(s);exec(compile(s,str(OR),'exec'),{'__name__':'__main__','__file__':str(OR),'S128_RUN':runner})
