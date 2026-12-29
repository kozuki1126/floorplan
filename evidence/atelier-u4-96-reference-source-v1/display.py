"""Reference PFM same generated Image.save_render display path as matched A0/B/A1."""
import bpy,sys,pathlib,json,hashlib
import numpy as np
P=pathlib.Path;O=P('/tmp/atelier-u4-96-reference-actual-v1');M=P('/tmp/atelier-u4-guided-matched-actual-v1')
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
r=json.loads((O/'independent.json').read_text());assert r['terminal']=='PASS_INDEPENDENT_U4_RIGHT1_FIXED96_RAW_REFERENCE_ONLY'
p=O/'reference96.pfm';b=p.read_bytes();assert H(p)==r['pfmSHA']and b.startswith(b'PF\n640 360\n-1.0\n')
a=np.frombuffer(b.split(b'\n',3)[3],dtype='<f4').reshape(360,640,3);assert np.isfinite(a).all()and a.min()>=0
assert bpy.app.version_string=='4.3.2';bpy.ops.wm.read_factory_settings(use_empty=True);scene=bpy.context.scene
scene.render.engine='CYCLES';scene.view_settings.view_transform='AgX';scene.view_settings.exposure=0;scene.view_settings.gamma=1
scene.render.resolution_x=640;scene.render.resolution_y=360;scene.render.resolution_percentage=100;scene.render.film_transparent=False
ims=scene.render.image_settings;ims.file_format='PNG';ims.color_mode='RGB';ims.color_depth='8'
config={'displayDevice':scene.display_settings.display_device,'viewTransform':scene.view_settings.view_transform,'look':scene.view_settings.look,'exposure':scene.view_settings.exposure,'gamma':scene.view_settings.gamma,'curve':scene.view_settings.use_curve_mapping,'dither':scene.render.dither_intensity}
assert config==json.loads((M/'a0-matched.json').read_text())['samePathConfig']
im=bpy.data.images.new('ValidatedLinear_reference96',width=640,height=360,alpha=True,float_buffer=True);im.colorspace_settings.name='Linear Rec.709';im.alpha_mode='STRAIGHT'
q=np.ones((360,640,4),np.float32);q[:,:,:3]=a;im.pixels.foreach_set(q.ravel());im.update();back=np.empty(q.size,np.float32);im.pixels.foreach_get(back);assert np.array_equal(q.ravel(),back)
f=O/'reference96-replay.png';assert not f.exists();im.save_render(str(f),scene=scene)
(O/'display-reference.json').write_text(json.dumps({'terminal':'CAPTURED_SAME_MATCHED_PATH_FIXED96_REFERENCE_ONLY','config':config,'pfmSHA':H(p),'pngSHA':H(f),'noQualityAdmission':True},indent=2)+'\n')
