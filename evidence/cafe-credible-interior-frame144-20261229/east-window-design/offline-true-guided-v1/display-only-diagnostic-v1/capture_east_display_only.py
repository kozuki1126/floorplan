#!/usr/bin/env python3
"""Display-only diagnosis from exact East actual linear Combined EXR; no render/OIDN, no gate admission."""
import argparse,hashlib,importlib.util,json,sys
from pathlib import Path
sys.dont_write_bytecode=True
import bpy,numpy as np
P=Path;D=P('/tmp');H=lambda b:hashlib.sha256(b).hexdigest()
CAP='e29fa536680b556a6805f43153d5ff63eddc02530d7830653921e49154dc1880'
FLT='c6ae310c39cc92676d29921c4650a70b48d76ef681aadc89d2b580e6f3a3d4d7'
DSP='3990c31c406903db3e76b37ddc82aab626262d867c443e854bf6e9ee5c547816'
def need(v,m):
 if not v:raise ValueError(m)
def exact(p,h):
 b=P(p).read_bytes();need(H(b)==h,'pin '+str(p));return b
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--out',type=P,required=True);a=ap.parse_args(sys.argv[sys.argv.index('--')+1:]);need(a.out.parent==D and a.out.resolve()==a.out and not a.out.exists(),'fresh output')
 C=D/'east-court-linear-guide-capture-v1';O=D/'east-court-offline-guided-v1'
 c=json.loads(exact(C/'receipt.json',CAP));f=json.loads(exact(O/'filter-receipt.json',FLT));d=json.loads(exact(O/'display-receipt.json',DSP))
 need(c['terminal']=='EAST_COURT_LINEAR_GUIDES_CAPTURE_PASS_ONLY'and f['terminal']=='EAST_OFFLINE_TRUE_GUIDED_FLOAT_PASS_ONLY'and d['terminal']=='EAST_OFFLINE_TRUE_GUIDED_DISPLAY_READY' and c['priorRawExact']and c['privatePrecisionA1Exact'],'actual source records')
 exact(D/'east-court-offline-guided-final-v1.log','e8848db3396e5cb44d70a82abb6856f940609799002c0bb5c446937369f87f82')
 need(bpy.app.version_string=='4.3.2'and H(P(bpy.app.binary_path).read_bytes())=='0dfe9af0f3e67643ecf15327fa5e14e7315f61d1a81afdcafe76a71b1918e2b4','Blender exact')
 ex=next(x for x in c['actualLinearBuffers']if x['kind']=='beauty');ep=C/ex['file'];exact(ep,ex['sha256']);exact(O/'beauty.pfm',f['inputSHA']['beauty'])
 mp=D/'cafe-p0-guide-source-plan/exr32.py';exact(mp,'8f54653e519204a24ef7115f8eac0ab92af944b47b464b1edad14429082b0fd1');spec=importlib.util.spec_from_file_location('exr_independent',mp);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
 truth,hd=m.read(ep,'RGB');truth=np.ascontiguousarray(truth,dtype='<f4');need(truth.shape==(360,640,3)and np.isfinite(truth).all()and H(truth.tobytes())==ex['decodedFloatSha256'],'true HDR source exact')
 with (O/'beauty.pfm').open('rb')as ff:
  need(ff.readline().strip()==b'PF'and ff.readline().split()==[b'640',b'360'] and float(ff.readline())==-1,'PFM exact header');pfm=np.frombuffer(ff.read(),dtype='<f4').reshape(360,640,3)
 need(np.array_equal(pfm[::-1],truth),'PFM true EXR float exact')
 bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;cfg=c['captureColorConfig'];need(cfg==d['colorConfig'],'captured config matches prior bridge')
 # Historical capture did not record dither or output override. Read factory defaults from exact binary, label as reconstructed, not verified actual original setting.
 defaultDither=float(s.render.dither_intensity);q=s.render.image_settings;defaultOverride=q.color_management
 need(cfg['viewTransform']=='AgX'and cfg['look']=='None'and cfg['displayDevice']=='sRGB'and cfg['exposure']==0 and cfg['gamma']==1 and cfg['pngColorMode']=='RGB'and cfg['pngColorDepth']=='8','source display config')
 def apply_cfg(v):
  v.view_transform=cfg['viewTransform'];v.look=cfg['look'];v.exposure=cfg['exposure'];v.gamma=cfg['gamma'];v.use_curve_mapping=cfg['useCurveMapping']
 s.display_settings.display_device=cfg['displayDevice'];apply_cfg(s.view_settings);q.file_format='PNG';q.color_mode='RGB';q.color_depth='8';s.render.resolution_x=640;s.render.resolution_y=360;s.render.resolution_percentage=100;s.render.film_transparent=False
 factoryOutputOverride=q.color_management
 need(factoryOutputOverride=='FOLLOW_SCENE','factory output follows scene, otherwise HOLD')
 def actual_config():
  v=s.view_settings;ov=q.view_settings;return {'dither':float(s.render.dither_intensity),'outputColorManagement':q.color_management,'imageDepth':q.color_depth,'imageMode':q.color_mode,'sceneDisplay':s.display_settings.display_device,'sceneView':[v.view_transform,v.look,v.exposure,v.gamma,v.use_curve_mapping],'overrideDisplay':q.display_settings.display_device,'overrideView':[ov.view_transform,ov.look,ov.exposure,ov.gamma,ov.use_curve_mapping]}
 def pixels(im):
  need(tuple(im.size)==(640,360)and im.is_float and im.channels in (3,4),'actual float image dimensions/channels')
  count=len(im.pixels);need(count in (360*640*3,360*640*4),'actual float pixel accessor size');z=np.empty(count,dtype=np.float32);im.pixels.foreach_get(z);v=z.reshape(360,640,-1)
  if v.shape[2]==3:
   # Source EXR explicitly RGB, implicit opaque alpha for logical display equivalence only.
   rgba=np.ones((360,640,4),dtype=np.float32);rgba[:,:,:3]=v;return rgba
  return v
 def check_float(im):
  v=pixels(im);need(np.array_equal(v[:,:,:3],pfm) and np.all(v[:,:,3]==1),'actual Blender float image exactly original EXR bottom-up')
  return H(v.tobytes())
 # Route 1 historical generated float image, same independent PFM; route 2 Blender loaded original EXR.
 generated=bpy.data.images.new('exact raw PFM float',width=640,height=360,alpha=True,float_buffer=True);generated.colorspace_settings.name='Linear Rec.709';generated.alpha_mode='STRAIGHT'
 z=np.ones((360,640,4),np.float32);z[:,:,:3]=pfm;generated.pixels.foreach_set(z.ravel());generated.update();gsha=check_float(generated)
 loaded=bpy.data.images.load(str(ep),check_existing=False);loaded.colorspace_settings.name='Linear Rec.709';loaded.alpha_mode='STRAIGHT';lsha=check_float(loaded);need(gsha==lsha,'direct EXR / PFM actual float buffer exact')
 a.out.mkdir();receipt={'terminal':'HOLD_EAST_DISPLAY_DIAGNOSTIC','scope':'display-only same exact true linear HDR original pixels, no filtering or rendering. Prior display and window strict HOLD retained. Historical dither/override not recorded; reconstructed defaults only.','sourceCaptureSHA':CAP,'sourceFilterSHA':FLT,'sourceDisplaySHA':DSP,'sourceLinearBeautySHA':ex['sha256'],'sourceDecodedFloatSHA':ex['decodedFloatSha256'],'actualFloatRGBAHash':gsha,'generatedChannels':generated.channels,'loadedChannels':loaded.channels,'generatedAccessorCount':len(generated.pixels),'loadedAccessorCount':len(loaded.pixels),'defaultDitherObserved':defaultDither,'defaultOutputOverrideObserved':defaultOverride,'arms':[],'qualityAdmission':False,'rendererAdmission':False,'videoAdmission':False}
 try:
  # Every arm predeclared, no conditional setting adaptation based on observed output.
  arms=[('P0-pfm-follow-default8',generated,'FOLLOW_SCENE',defaultDither,'8'),('P1-exr-follow-default8',loaded,'FOLLOW_SCENE',defaultDither,'8'),('P2-exr-override-default8',loaded,'OVERRIDE',defaultDither,'8'),('D0-exr-follow-explicit0-8',loaded,'FOLLOW_SCENE',0.,'8'),('D1-exr-follow-explicit1-8',loaded,'FOLLOW_SCENE',1.,'8'),('H0-exr-follow-default16',loaded,'FOLLOW_SCENE',defaultDither,'16'),('H1-pfm-follow-default16',generated,'FOLLOW_SCENE',defaultDither,'16'),('H2-exr-follow-explicit0-16',loaded,'FOLLOW_SCENE',0.,'16'),('H3-exr-override-default16',loaded,'OVERRIDE',defaultDither,'16'),('P1-repeat-exr-follow-default8',loaded,'FOLLOW_SCENE',defaultDither,'8')]
  for name,img,mode,di,depth in arms:
   q.color_management=mode;q.color_depth=depth;s.render.dither_intensity=di
   if mode=='OVERRIDE':q.display_settings.display_device=cfg['displayDevice'];apply_cfg(q.view_settings)
   before=actual_config();need(before['outputColorManagement']==mode and before['imageDepth']==depth and before['dither']==di,'actual settings')
   need(check_float(img)==gsha,'same input float before display')
   dst=a.out/(name+'.png');need(not dst.exists(),'fresh PNG');img.save_render(str(dst),scene=s)
   need(check_float(img)==gsha and actual_config()==before,'no float/settings mutation')
   receipt['arms'].append({'id':name,'file':dst.name,'sha256':H(dst.read_bytes()),'bytes':dst.stat().st_size,'actualConfig':before,'floatRGBAHash':gsha})
  need(not any(o.type in ('LIGHT','CAMERA','MESH')for o in s.objects),'no scene content')
  exact(ep,ex['sha256']);exact(O/'beauty.pfm',f['inputSHA']['beauty'])
  receipt['terminal']='EAST_DISPLAY_DIAGNOSTIC_CAPTURE_ONLY'
 except Exception as e:receipt['error']=str(e)
 finally:
  q.color_management='FOLLOW_SCENE';q.color_depth='8';s.render.dither_intensity=defaultDither
  for im in [generated,loaded]:bpy.data.images.remove(im)
  receipt['restoreSettingsReadback']=actual_config()
 with (a.out/'receipt.json').open('x')as ff:json.dump(receipt,ff,indent=2,allow_nan=False);ff.write('\n')
 print(receipt['terminal']);return 0 if receipt['terminal']=='EAST_DISPLAY_DIAGNOSTIC_CAPTURE_ONLY'else 2
if __name__=='__main__':raise SystemExit(main())
