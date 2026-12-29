"""B2 actual EXR display-only AgX distribution test; no ray tracing or scene import."""
import bpy,sys,pathlib,json,hashlib,shutil,time,resource,importlib.util,numpy as np
P=pathlib.Path;D=P('/tmp/atelier-b2-frame4-full96-v1-actual');O=P('/tmp/atelier-b2-agx-distribution-v1-actual')
H=lambda b:hashlib.sha256(b).hexdigest()
def exact(p,h):b=p.read_bytes();assert H(b)==h;return b
def mem():return int(next(x.split()[1]for x in P('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')))
assert sys.argv[sys.argv.index('--')+1:]==['--root-authorized-b2-agx-replay'] and not O.exists()
assert mem()>=4194304 and shutil.disk_usage('/tmp').free>=50*1024**2
assert bpy.app.version_string=='4.3.2'
pr=json.loads(exact(P('/tmp/atelier-w1-frame0-guides96-v1-actual/matched-replay.json'),'30cd5ffe48ed523825238b1dadc391642a7a2a4d602e5c5dba1bd5bfdb9608fc'))
wc=json.loads(exact(P('/tmp/atelier-w1-frame0-guides96-v1-actual/display-A0.json'),'9bdd7b643e7b4894373864950f225d7b9b6a90ed2f284a7355cc22adb22b4841'))
assert pr['terminal']=='PASS_W1_MATCHED_REPLAY_QUALIFICATION_ONLY'and all(pr['gates'].values())and wc['terminal']=='CAPTURED_W1_DISPLAY_ONLY'and wc['noRender']
exact(P('/tmp/atelier-facility-xfx6-cg-source-v1/render.py'),'e5312fdce5c4ad53dbfe9abff7c620e28f00c3e8c13bfac4c4b6e3a4245c1c97')
actual=json.loads(exact(D/'receipt.json','ae7d0b33bb59dafe29ae587e1276d2b2a7aed81d08df82e2fad99f3db53f64e9'))
ind=json.loads(exact(D/'independent.json','399eacd0830e44a879141a4d45c0500a0bd872dbdffa0a19cbda3d3a5a00d5f0'))
assert actual['terminal']=='CAPTURED_B2_FRAME4_FULL96_ABA_PENDING_INDEPENDENT'and ind['terminal']=='HOLD_B2_FRAME4_FULL96_LOCAL_QUALITY'and ind['gates']['A0A1FloatExact']and ind['gates']['A0A1Historical32DecodedExact']and actual['resolution']==[640,360]
src=P('/tmp/atelier-u4-guide-source-v1/stream-exr.py');exact(src,'a8967584b359a903662bb1cf61c41672b4fd0a3c52054f7b0f74c25a2bc6b494');sp=importlib.util.spec_from_file_location('stream',src);m=importlib.util.module_from_spec(sp);sp.loader.exec_module(m)
ROI=(300,230,340,270);x,y,X,Y=ROI
z=np.load(D/'b2-frame4-hi-owners.npz',allow_pickle=False);exact(D/'b2-frame4-hi-owners.npz',actual['hiMaskSHA']);owner=z['owner'];roles=z['roles'].tolist();assert H(owner.tobytes())==actual['hiOwnerDigest']and np.all(owner[y:Y,x:X]==roles.index('Shell_Floor')+1)
def exr(arm):
 f=next(v for v in actual['frames']if v['arm']==arm);p=D/f['exrFile'];exact(p,f['exrSHA']);v=np.empty((360,640,3),np.float32)
 def cb(row,blk):v[row:row+len(blk)]=blk.transpose(0,2,1)
 head=m.stream(p,(640,360),list('RGB'),cb);assert set(head['channels'])==set('RGB')and head['dataWindow']==head['displayWindow']==[0,0,639,359]and np.isfinite(v).all()and v.min()>=0 and H(v.tobytes())==ind['raw'][arm]['floatSHA']
 return v
bpy.ops.wm.read_factory_settings(use_empty=True);scene=bpy.context.scene
scene.render.engine='CYCLES';scene.view_settings.view_transform='AgX';scene.view_settings.exposure=0;scene.view_settings.gamma=1
scene.render.resolution_x=640;scene.render.resolution_y=360;scene.render.resolution_percentage=100;scene.render.film_transparent=False;scene.render.threads_mode='FIXED';scene.render.threads=1
ims=scene.render.image_settings;ims.file_format='PNG';ims.color_mode='RGB';ims.color_depth='8'
config={'displayDevice':scene.display_settings.display_device,'viewTransform':scene.view_settings.view_transform,'look':scene.view_settings.look,'exposure':scene.view_settings.exposure,'gamma':scene.view_settings.gamma,'curve':scene.view_settings.use_curve_mapping,'dither':scene.render.dither_intensity,'resolution':[640,360],'format':ims.file_format,'mode':ims.color_mode,'depth':ims.color_depth}
assert config=={**wc['config'],'resolution':[640,360]}
O.mkdir();r={'terminal':'HOLD_B2_AGX_DISTRIBUTION_REPLAY_V1','noRender':True,'sourceUnchanged':True,'priorB2HOLD':True,'config':config,'roiFull640':ROI,'priorW1ReplayQualification':'30cd5ffe48ed523825238b1dadc391642a7a2a4d602e5c5dba1bd5bfdb9608fc','frames':[],'newSceneRayTrace':False,'materialLightCameraMutation':False}
def save():(O/'receipt.json').write_text(json.dumps(r,indent=2,ensure_ascii=False,allow_nan=False)+'\n')
save()
try:
 for name,arm,patch in [('A0-replay','A0',False),('B96-replay','B96',False),('A0-floor-mean-patch','A0',True),('B96-floor-mean-patch','B96',True),('A1-replay','A1',False)]:
  m0=mem();assert m0>=4194304 and shutil.disk_usage('/tmp').free>=50*1024**2
  a=exr(arm);original=H(a.tobytes());roi=a[y:Y,x:X];mean=roi.astype(float).mean((0,1));actualmean=mean.copy();outside=True
  if patch:
   a=a.copy();a[y:Y,x:X]=mean.astype(np.float32);actualmean=a[y:Y,x:X].astype(float).mean((0,1));assert np.array_equal(actualmean,mean.astype(np.float32).astype(float))
   mask=np.ones((360,640),bool);mask[y:Y,x:X]=False;ref=exr(arm);outside=bool(np.array_equal(a[mask],ref[mask]));assert outside
  # EXR decoder top origin; Blender image pixels use bottom origin as prior W1 PFM replay.
  rgba=np.ones((360,640,4),np.float32);rgba[:,:,:3]=a[::-1];im=bpy.data.images.new('ExactLinear_'+name,width=640,height=360,alpha=True,float_buffer=True)
  im.colorspace_settings.name='Linear Rec.709';im.alpha_mode='STRAIGHT';im.pixels.foreach_set(rgba.ravel());im.update()
  b=np.empty(rgba.size,np.float32);im.pixels.foreach_get(b);assert np.array_equal(rgba.ravel(),b)
  p=O/(name+'.png');assert not p.exists();start=time.monotonic();im.save_render(str(p),scene=scene);elapsed=time.monotonic()-start;assert p.exists()
  r['frames'].append({'name':name,'sourceArm':arm,'sourceFloatSHA':original,'patch':patch,'roiRawMeanRGB':mean.tolist(),'roiInputMeanRGB':actualmean.tolist(),'outsidePatchFloatExact':outside,'inputFloatSHA':H(a.tobytes()),'floatRoundtripExact':True,'pngSHA':H(p.read_bytes()),'pngBytes':p.stat().st_size,'saveSeconds':elapsed,'hostAvailableBeforeKiB':m0,'processHwmKiB':resource.getrusage(resource.RUSAGE_SELF).ru_maxrss})
  bpy.data.images.remove(im);save()
 r['terminal']='CAPTURED_B2_AGX_DISTRIBUTION_DISPLAY_ONLY_PENDING_INDEPENDENT';save()
except Exception as e:r['failure']=str(e);save();raise
