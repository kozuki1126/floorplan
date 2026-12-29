"""Blender 4.3.2 float PFM to AgX PNG without any render operation."""
import bpy,sys,pathlib,json,hashlib
import numpy as np
P=pathlib.Path;O=P('/tmp/atelier-u4-guided-matched-actual-v1')
def need(v,m):
 if not v:raise ValueError(m)
def H(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def read(p):
 with p.open('rb')as f:
  need(f.readline()==b'PF\n' and f.readline()==b'640 360\n' and f.readline()==b'-1.0\n','PFM header')
  b=f.read()
 need(len(b)==360*640*3*4,'PFM payload');a=np.frombuffer(b,dtype='<f4').reshape(360,640,3);need(np.isfinite(a).all()and a.min()>=0,'HDR range');return a
def output(p,name):
 a=read(p);q=np.ones((360,640,4),np.float32);q[:,:,:3]=a
 im=bpy.data.images.new('ValidatedLinear_'+name,width=640,height=360,alpha=True,float_buffer=True);im.colorspace_settings.name='Linear Rec.709';im.alpha_mode='STRAIGHT';im.pixels.foreach_set(q.ravel());im.update()
 b=np.empty(q.size,np.float32);im.pixels.foreach_get(b);need(np.array_equal(q.ravel(),b),'exact float set/get')
 f=O/(name+'.png');need(not f.exists(),'fresh display');im.save_render(str(f),scene=scene);return H(f)
mode=sys.argv[sys.argv.index('--')+1:];need(mode in (['A0'],['Q'],['B-A1']),'exact mode')
need(bpy.app.version_string=='4.3.2','same renderer display');r=json.loads((O/'extract-receipt.json').read_text());need(r['terminal']=='PASS_GENUINE_GUIDE_PFM_EXACT_ONLY','extraction gate')
for k in ('beauty','albedo','normal'):need(H(O/(k+'.pfm'))==r['inputs'][k]['pfmSHA'],'source PFM stable')
bpy.ops.wm.read_factory_settings(use_empty=True);scene=bpy.context.scene
scene.render.engine='CYCLES';scene.view_settings.view_transform='AgX';scene.view_settings.exposure=0;scene.view_settings.gamma=1
scene.render.resolution_x=640;scene.render.resolution_y=360;scene.render.resolution_percentage=100;scene.render.film_transparent=False
ims=scene.render.image_settings;ims.file_format='PNG';ims.color_mode='RGB';ims.color_depth='8'
# retain source factory look/display/dither defaults; exact A0 roundtrip is mandatory.
config={'displayDevice':scene.display_settings.display_device,'viewTransform':scene.view_settings.view_transform,'look':scene.view_settings.look,'exposure':scene.view_settings.exposure,'gamma':scene.view_settings.gamma,'curve':scene.view_settings.use_curve_mapping,'dither':scene.render.dither_intensity}
if mode==['A0']:d={'A0SHA':output(O/'beauty.pfm','A0-replay')}
elif mode==['Q']:d={'QSHA':output(O/'beauty.pfm','Q-replay')}
else:
 q=json.loads((O/'a0-matched.json').read_text());need(q['terminal']=='PASS_U4_MATCHED_REPLAY_QUALIFICATION_ONLY'and all(q['gates'].values()) and q['A0SHA']==H(O/'A0-replay.png') and q['QSHA']==H(O/'Q-replay.png') and q['samePathConfig']==config,'exact matched A0/config gate')
 f=json.loads((O/'filter-receipt.json').read_text());need(f['terminal']=='CAPTURED_OFFICIAL_U4_GUIDED_FLOAT_ONLY'and f['outputSHA']==H(O/'B-guided.pfm'),'filter receipt')
 d={'BSHA':output(O/'B-guided.pfm','B-guided'),'A1SHA':output(O/'beauty.pfm','A1-replay')}
(O/('display-'+mode[0]+'.json')).write_text(json.dumps({'terminal':'CAPTURED_DISPLAY_ONLY','config':config,**d},indent=2)+'\n')
