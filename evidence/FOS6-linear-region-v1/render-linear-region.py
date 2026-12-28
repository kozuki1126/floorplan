#!/usr/bin/env python3
"""FOS6 source-bound independent linear reference REGION only. Historical adaptive HOLD is immutable."""
from pathlib import Path as P
import hashlib,sys,ast,json
H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
A=P('/tmp/localmart-fos6-still-v1-B');F=P('/tmp/fos6-fixed96-v1')
assert H(A/'receipt.json')=='db8f050b711ab3339c8277e9de8d0ab052fa74e489c15355910159eba507ddbb'
assert H(F/'receipt.json')=='193e7419ec4dd4c90c3a3741ef40acdc1c6be4ee4c679dab55dc2d4820b3447c'
assert H('/tmp/fos6-adaptive-audit-v1.json')=='515e8905cd78babfa37d853459d327147b1545a5daa7a168b930e45c35d0f720'
assert H('/tmp/localmart-fos6-camera-v1/B-plan.json')=='2f8734e1b9c26804d2156404e9e8e4929d1a0083bf181da486343aa3cfeb7965'
argv=sys.argv[sys.argv.index('--')+1:];mode=argv[0]
profiles={'map96':(96,17),'map32':(32,17),'ref17':(256,17),'ref31':(256,31),'ref43':(256,43)}
assert mode in profiles;spp,seed=profiles[mode]
out=P('/tmp/fos6-linear-region-v1-'+mode)
assert not out.exists() and argv[-2:]==['--out',str(out)]
if mode=='map32':
 q=P('/tmp/fos6-linear-region-v1-map96-proof.json');m=json.loads(q.read_bytes());assert m['terminal']=='FOS6_LINEAR_REGION_SINGLE_MAPPING_PASS_ONLY' and m['mode']=='map96' and m['sourceReceiptSHA']==H(F/'receipt.json') and m['sourceGeometryExact']and m['wholeFrameAdmission'] is False and m['rgbRegionExact']
 for name,digest in m['captureSHA'].items():assert H(P('/tmp/fos6-linear-region-v1-map96')/name)==digest
elif mode.startswith('ref'):
 q=P('/tmp/fos6-linear-region-v1-mapping-proof.json');m=json.loads(q.read_bytes());assert m['terminal']=='FOS6_LINEAR_REGION_BOTH_MAPPING_PASS_ONLY' and m['historicalAdaptiveHoldPreserved']and m['mappingRegion']==[200,0,420,315] and m['allSourceControlsExact'] and m['map32']['rgbRegionExact']and m['map96']['rgbRegionExact']
 for arm in ('map32','map96'):
  for name,digest in m[arm]['captureSHA'].items():assert H(P('/tmp/fos6-linear-region-v1-'+arm)/name)==digest
sys.argv=sys.argv[:sys.argv.index('--')+1]+argv[1:]
p=P('/tmp/localmart-fos6-fixed-render.py');assert H(p)=='84dc2d5e36529cba4c12fff1e6a698ac30ef0998fd19c81186c6eef3cbba05d6'
outer=p.read_text();key="exec(compile(s,str(p),'exec'),globals(),globals())"
assert outer.count(key)==1
inject="""def once(a,b):
 assert s.count(a)==1,a
 return s.replace(a,b)
s=once("  r['lighting']=rule;r['profile']=plan['profile'];", '''  need(plan['arm']=='B' and a.expected_plan_sha=='2f8734e1b9c26804d2156404e9e8e4929d1a0083bf181da486343aa3cfeb7965' and s.cycles.samples==32 and not s.cycles.use_adaptive_sampling and not s.cycles.use_denoising and s.cycles.seed==17,'fixed original sampling preimage')
  need([w,h]==[640,360] and s.render.resolution_percentage==100 and not s.render.use_border and s.render.threads==1,'fixed full camera pixel mapping')
  s.cycles.samples=SPP;s.cycles.seed=SEED;s.cycles.use_adaptive_sampling=False;s.cycles.use_denoising=False
  s.render.use_border=True;s.render.use_crop_to_border=False;s.render.border_min_x=.3125;s.render.border_max_x=.65625;s.render.border_min_y=.125;s.render.border_max_y=1.
  r['referenceSampling']={'mode':MODE,'samples':s.cycles.samples,'seed':s.cycles.seed,'adaptive':False,'denoise':False,'threads':s.render.threads,'regionXYTopHalfOpen':[200,0,420,315],'fullFrameDimensions':[w,h],'cropToBorder':s.render.use_crop_to_border,'actualBorderNormalizedXY':[s.render.border_min_x,s.render.border_min_y,s.render.border_max_x,s.render.border_max_y],'viewTransform':s.view_settings.view_transform,'look':s.view_settings.look,'exposure':s.view_settings.exposure,'gamma':s.view_settings.gamma,'noFilterOrGuides':True,'independentReferenceOnly':True,'wrapperSHA':WRAPPER_SHA}
  need(s.cycles.samples==SPP and s.cycles.seed==SEED and not s.cycles.use_adaptive_sampling and not s.cycles.use_denoising and r['referenceSampling']['actualBorderNormalizedXY']==[.3125,.125,.65625,1.] and not s.render.use_crop_to_border,'actual bounded region sample profile')
  r['lighting']=rule;r['profile']=plan['profile'];''')
s=once("   b=dst.read_bytes();need(b[:8]",'''   # Native RGB PNG already saved; additionally store genuine scene-linear Render Result, not an inverted display image or synthetic guide.
   lin=a.out/'Combined-linear.exr';need(not lin.exists(),'fresh genuine Combined float')
   im=s.render.image_settings;rr=bpy.data.images.get('Render Result');need(rr is not None,'native Render Result')
   old=(im.file_format,im.color_mode,im.color_depth)
   im.file_format='OPEN_EXR';im.color_mode='RGB';im.color_depth='32';im.exr_codec='ZIP'
   need(im.file_format=='OPEN_EXR' and im.color_mode=='RGB' and im.color_depth=='32' and im.exr_codec=='ZIP','native float format actual')
   need(im.color_management=='FOLLOW_SCENE','no output override')
   rr.save_render(str(lin),scene=s);need(lin.is_file(),'actual Combined EXR')
   r['linearEXR']={'file':lin.name,'sha256':H(lin.read_bytes()),'bytes':lin.stat().st_size,'source':'same native Render Result as PNG, EXR default render output scene-linear, no display inversion','fileFormat':'OPEN_EXR','channels':'RGB','depth':'32','compression':'ZIP','colorManagement':im.color_management,'ditherIntensity':s.render.dither_intensity,'viewTransform':s.view_settings.view_transform,'noFilterOrGuides':True}
   im.file_format,im.color_mode,im.color_depth=old
   need(base.digest(native)==fp and rig_signature()==frozenRig and actor_sig()==frozenActors,'source after native output exact')
   b=dst.read_bytes();need(b[:8]''')
ast.parse(s)
exec(compile(s,str(p),'exec'),globals(),globals())"""
outer=outer.replace(key,inject);ast.parse(outer);exec(compile(outer,str(p),'exec'),{'__name__':'__main__','__file__':str(p),'MODE':mode,'SPP':spp,'SEED':seed,'WRAPPER_SHA':H(P(__file__)),'ast':ast})
