"""Matched generated-image AgX display of semantic 96-only hybrid; no render."""
import bpy,pathlib,json,hashlib,time,sys,numpy as np
P=pathlib.Path;S=P('/tmp/atelier-w1-frame0-guides96-v1-actual');O=P('/tmp/atelier-w1-semantic-textile-blend-v1-frame0')
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
m=json.loads((O/'blend-receipt.json').read_bytes());assert m['terminal']=='CAPTURED_W1_FRAME0_SEMANTIC_BLEND_FLOAT_ONLY'and m['reference192NotUsedInConstruction']and m['outsideBandExactGuided']and H(O/'C-hybrid.pfm')==m['outputPFMSHA']
assert bpy.app.version_string=='4.3.2'
bpy.ops.wm.read_factory_settings(use_empty=True);scene=bpy.context.scene;scene.render.engine='CYCLES';scene.view_settings.view_transform='AgX';scene.view_settings.exposure=0;scene.view_settings.gamma=1;scene.render.resolution_x=320;scene.render.resolution_y=180;scene.render.resolution_percentage=100;scene.render.film_transparent=False;scene.render.threads_mode='FIXED';scene.render.threads=1
ims=scene.render.image_settings;ims.file_format='PNG';ims.color_mode='RGB';ims.color_depth='8'
config={'displayDevice':scene.display_settings.display_device,'viewTransform':scene.view_settings.view_transform,'look':scene.view_settings.look,'exposure':scene.view_settings.exposure,'gamma':scene.view_settings.gamma,'curve':scene.view_settings.use_curve_mapping,'dither':scene.render.dither_intensity,'resolution':[320,180],'format':ims.file_format,'mode':ims.color_mode,'depth':ims.color_depth}
a=json.loads((S/'display-A0.json').read_bytes());assert a['terminal']=='CAPTURED_W1_DISPLAY_ONLY' and config==a['config']
p=O/'C-hybrid.pfm';b=p.read_bytes();head=b'PF\n320 180\n-1.0\n';assert b.startswith(head)and len(b)==len(head)+180*320*3*4
start=time.monotonic();v=np.frombuffer(b[len(head):],dtype='<f4').reshape(180,320,3);assert np.isfinite(v).all()and v.min()>=0;q=np.ones((180,320,4),np.float32);q[:,:,:3]=v
im=bpy.data.images.new('W1HybridSemantic',width=320,height=180,alpha=True,float_buffer=True);im.colorspace_settings.name='Linear Rec.709';im.alpha_mode='STRAIGHT';im.pixels.foreach_set(q.ravel());im.update();bb=np.empty(q.size,np.float32);im.pixels.foreach_get(bb);assert np.array_equal(q.ravel(),bb)
out=O/'C-hybrid.png';assert not out.exists();im.save_render(str(out),scene=scene);assert out.exists()
r={'terminal':'CAPTURED_W1_HYBRID_MATCHED_DISPLAY_ONLY','config':config,'pngSHA':H(out),'pfmSHA':H(p),'seconds':time.monotonic()-start,'floatRoundtripExact':True,'noRender':True,'nativeHistoricalParityNotClaimed':True}
(O/'display-hybrid.json').write_text(json.dumps(r,indent=2)+'\n');print(r['terminal'])
