"""W1 matched generated-image AgX replay, no rendering, no exposure/color correction."""
import bpy,sys,pathlib,json,hashlib,time,shutil
import numpy as np
P=pathlib.Path;O=P('/tmp/atelier-w1-frame0-guides96-v1-actual')
def need(v,m):
 if not v:raise ValueError(m)
def H(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def read(p):
 with p.open('rb')as f:
  need(f.readline()==b'PF\n' and f.readline()==b'320 180\n' and f.readline()==b'-1.0\n','fixed PFM header');b=f.read()
 need(len(b)==320*180*3*4,'PFM bytes');a=np.frombuffer(b,dtype='<f4').reshape(180,320,3);need(np.isfinite(a).all()and a.min()>=0,'finite nonnegative HDR');return a
def output(p,name):
 start=time.monotonic();a=read(p);q=np.ones((180,320,4),np.float32);q[:,:,:3]=a;im=bpy.data.images.new('ValidatedLinear_'+name,width=320,height=180,alpha=True,float_buffer=True)
 im.colorspace_settings.name='Linear Rec.709';im.alpha_mode='STRAIGHT';im.pixels.foreach_set(q.ravel());im.update()
 b=np.empty(q.size,np.float32);im.pixels.foreach_get(b);need(np.array_equal(q.ravel(),b),'exact float set/get')
 f=O/(name+'.png');need(not f.exists(),'fresh display');im.save_render(str(f),scene=scene);need(f.exists(),'generated image display only');return {'pngSHA':H(f),'seconds':time.monotonic()-start,'floatRoundtripExact':True}
mode=sys.argv[sys.argv.index('--')+1:];need(mode in (['A0'],['Q'],['B-A1']),'exact mode')
mem=int(next(x.split()[1]for x in P('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')));need(mem>=4194304 and shutil.disk_usage('/tmp').free>=50*1024**2,'display memory/disk gate')
need(bpy.app.version_string=='4.3.2','same renderer version');r=json.loads((O/'extract-receipt.json').read_text());need(r['terminal']=='PASS_W1_GENUINE_GUIDE96_INPUTS_ONLY'and all(r['gates'].values()),'strict guide extraction prerequisite')
for k in ('beauty','albedo','normal','ref192'):need(H(O/(k+'.pfm'))==r['inputs'][k]['pfmSHA'],'source PFM exact')
bpy.ops.wm.read_factory_settings(use_empty=True);scene=bpy.context.scene;scene.render.engine='CYCLES';scene.view_settings.view_transform='AgX';scene.view_settings.exposure=0;scene.view_settings.gamma=1
scene.render.resolution_x=320;scene.render.resolution_y=180;scene.render.resolution_percentage=100;scene.render.film_transparent=False;scene.render.threads_mode='FIXED';scene.render.threads=1
ims=scene.render.image_settings;ims.file_format='PNG';ims.color_mode='RGB';ims.color_depth='8'
config={'displayDevice':scene.display_settings.display_device,'viewTransform':scene.view_settings.view_transform,'look':scene.view_settings.look,'exposure':scene.view_settings.exposure,'gamma':scene.view_settings.gamma,'curve':scene.view_settings.use_curve_mapping,'dither':scene.render.dither_intensity,'resolution':[320,180],'format':ims.file_format,'mode':ims.color_mode,'depth':ims.color_depth}
need(config['viewTransform']=='AgX'and config['exposure']==0 and config['gamma']==1 and config['dither']==1,'native factory AgX0/dither source kept')
if mode==['A0']:d={'A0':output(O/'beauty.pfm','A0-replay'),'reference192':output(O/'ref192.pfm','ref192-replay')}
elif mode==['Q']:d={'Q':output(O/'beauty.pfm','Q-replay')}
else:
 f=json.loads((O/'filter-receipt.json').read_text());need(f['terminal']=='CAPTURED_OFFICIAL_W1_GUIDED96_FLOAT_ONLY'and f['outputSHA']==H(O/'B-guided.pfm'),'strict exact official filter gate');d={'B':output(O/'B-guided.pfm','B-guided'),'A1':output(O/'beauty.pfm','A1-replay')}
out=O/('display-'+mode[0]+'.json');need(not out.exists(),'fresh replay receipt');out.write_text(json.dumps({'terminal':'CAPTURED_W1_DISPLAY_ONLY','config':config,'MemAvailableKiB':mem,'noRender':True,**d},indent=2)+'\n')
