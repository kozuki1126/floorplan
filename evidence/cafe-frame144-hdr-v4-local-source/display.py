"""Frame144 native HDR display conversion only. No renders or filters."""
import bpy,sys,json,hashlib
from pathlib import Path
import numpy as np
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
def load(p):return json.loads(p.read_text())
args=sys.argv[sys.argv.index('--')+1:];assert len(args)==2
mode=args[0];out=Path(args[1]);cap=out/'CAPTURE';rd=out/'ROUNDTRIP';dd=out/'DISPLAY';r=load(cap/'capture-receipt.json');g=load(out/'capture-gate.json')
assert g['terminal']=='PASS_FRAME144_LOCAL_NATIVE_HDR_HISTORICAL_RGB0' and g['captureReceiptSHA']==H(cap/'capture-receipt.json') and r['beautyEXR']['sha256']==H(cap/'beauty.exr') and bpy.app.version_string=='4.3.2'
dest=rd if mode=='capture'else dd;assert mode in ('capture','filtered') and not dest.exists();dest.mkdir()
bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;c=r['captureConfig']
assert c['viewTransform']=='AgX' and c['look']=='None' and c['exposure']==0 and c['gamma']==1 and c['pngColorMode']=='RGB' and c['pngColorDepth']=='8'
s.display_settings.display_device=c['displayDevice'];v=s.view_settings;v.view_transform=c['viewTransform'];v.look=c['look'];v.exposure=c['exposure'];v.gamma=c['gamma'];v.use_curve_mapping=c['useCurveMapping'];q=s.render.image_settings;q.file_format='PNG';q.color_mode=c['pngColorMode'];q.color_depth=c['pngColorDepth'];s.render.resolution_x=640;s.render.resolution_y=360;s.render.resolution_percentage=100;s.render.film_transparent=False
def readpfm(p):
 with p.open('rb')as f:
  assert f.readline().strip()==b'PF' and f.readline().split()==[b'640',b'360'] and float(f.readline())==-1
  buf=f.read()
 assert len(buf)==640*360*3*4
 a=np.frombuffer(buf,dtype='<f4').reshape(360,640,3).copy();assert np.isfinite(a).all() and a.min()>=0;return a
def display(a,name):
 assert a.shape==(360,640,3) and np.isfinite(a).all() and a.min()>=0
 im=bpy.data.images.new('EXACT_'+name,width=640,height=360,alpha=True,float_buffer=True);im.colorspace_settings.name='Linear Rec.709';im.alpha_mode='STRAIGHT';z=np.ones((360,640,4),dtype=np.float32);z[:,:,:3]=a;im.pixels.foreach_set(z.ravel());im.update();back=np.empty(z.size,np.float32);im.pixels.foreach_get(back);assert np.array_equal(back,z.ravel())
 p=dest/(name+'.png');im.save_render(str(p),scene=s);return H(p)
state={'captureGateSHA':H(out/'capture-gate.json'),'captureReceiptSHA':H(cap/'capture-receipt.json'),'colorConfig':c,'beautyOnly':True,'noRender':True}
if mode=='capture':
 im=bpy.data.images.load(str(cap/'beauty.exr'),check_existing=False);assert im.is_float and tuple(im.size)==(640,360) and im.channels in (3,4) and im.colorspace_settings.name in ('Linear Rec.709','Linear','scene_linear')
 z=np.empty(640*360*4,np.float32);im.pixels.foreach_get(z);z=z.reshape(360,640,4);assert np.array_equal(z[:,:,3],np.ones((360,640),np.float32));a=z[:,:,:3].copy();assert np.isfinite(a).all()and a.min()>=0
 assert hashlib.sha256(a[::-1].astype('<f4').tobytes()).hexdigest()==g['topDownFloatRGBSHA']
 p=dest/'beauty.pfm'
 with p.open('xb')as f:f.write(b'PF\n640 360\n-1.0\n');f.write(a.astype('<f4').tobytes())
 assert np.array_equal(readpfm(p),a)
 direct=dest/'A0-direct.png';im.save_render(str(direct),scene=s);state.update({'PFMSHA':H(p),'directSHA':H(direct),'A0SHA':display(readpfm(p),'A0-PFM')})
else:
 f=load(out/'filter-receipt.json');assert f['terminal']=='PASS_FRAME144_OFFICIAL_BEAUTY_ONLY_FLOAT_OUTPUT_ONLY' and f['inputSHA']==H(rd/'beauty.pfm') and f['outputSHA']==H(out/'B-filtered.pfm')
 state.update({'filterReceiptSHA':H(out/'filter-receipt.json'),'BImageSHA':display(readpfm(out/'B-filtered.pfm'),'B-OIDN'),'A1ImageSHA':display(readpfm(rd/'beauty.pfm'),'A1-raw')})
(dest/'receipt.json').write_text(json.dumps(state,indent=2)+'\n')
