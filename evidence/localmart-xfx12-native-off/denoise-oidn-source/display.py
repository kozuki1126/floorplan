# prior East route exact source SHA 5f9940d5cec05f4a5eeaa5dcd6483ef1428ca5d1398aab18afd5f1691e1691d2; terminal IDs changed only
"""Blender display conversion ONLY; no render calls, no source image changes."""
import bpy,pathlib,sys,json,hashlib
import numpy as np
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
args=sys.argv[sys.argv.index('--')+1:];O,D=map(pathlib.Path,args[:2]);pin=args[2];r=json.loads((D/'filter-receipt.json').read_text());c=json.loads((O/'receipt.json').read_text());assert r['terminal']=='LOCALMART_XFX12_TRUE_OFFICIAL_GUIDED_FLOAT_ONLY'and H(D/'guided.pfm')==r['outputSHA']and H(O/'receipt.json')==r['captureReceiptSHA']==pin and H(D/'beauty.pfm')==r['inputSHA']['beauty']and bpy.app.version_string=='4.3.2'and H(pathlib.Path(bpy.app.binary_path))=='0dfe9af0f3e67643ecf15327fa5e14e7315f61d1a81afdcafe76a71b1918e2b4'
bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;cfg=c['captureColorConfig'];assert cfg['viewTransform']=='AgX'and cfg['exposure']==0 and cfg['gamma']==1
s.display_settings.display_device=cfg['displayDevice'];v=s.view_settings;v.view_transform=cfg['viewTransform'];v.look=cfg['look'];v.exposure=cfg['exposure'];v.gamma=cfg['gamma'];v.use_curve_mapping=cfg['useCurveMapping'];q=s.render.image_settings;q.file_format='PNG';q.color_mode=cfg['pngColorMode'];q.color_depth=cfg['pngColorDepth'];s.render.resolution_x=640;s.render.resolution_y=360;s.render.resolution_percentage=100;s.render.film_transparent=False
def readpfm(p):
 with p.open('rb')as f:
  assert f.readline().strip()==b'PF'and f.readline().split()==[b'640',b'360'] and float(f.readline())==-1
  a=np.frombuffer(f.read(),dtype='<f4').reshape(360,640,3).copy();assert np.isfinite(a).all()and a.min()>=0;return a
def display(a,name):
 im=bpy.data.images.new(name,width=640,height=360,alpha=True,float_buffer=True);im.colorspace_settings.name='Linear Rec.709';im.alpha_mode='STRAIGHT';z=np.ones((360,640,4),np.float32);z[:,:,:3]=a;im.pixels.foreach_set(z.ravel());im.update();back=np.empty(z.size,np.float32);im.pixels.foreach_get(back);assert np.array_equal(back,z.ravel())
 p=D/(name+'.png');assert not p.exists();im.save_render(str(p),scene=s);bpy.data.images.remove(im);return H(p)
out={'terminal':'LOCALMART_XFX12_TRUE_OFFICIAL_GUIDED_DISPLAY_READY','filterReceiptSHA':H(D/'filter-receipt.json'),'captureReceiptSHA':pin,'colorConfig':cfg,'imagesSHA':{'A0.png':display(readpfm(D/'beauty.pfm'),'A0'),'B-guided.png':display(readpfm(D/'guided.pfm'),'B-guided'),'A1.png':display(readpfm(D/'beauty.pfm'),'A1')},'noRender':True}
with (D/'display-receipt.json').open('x')as f:f.write(json.dumps(out,indent=2)+'\n')
