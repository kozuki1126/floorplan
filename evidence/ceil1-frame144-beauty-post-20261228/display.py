"""CEIL1 frame144 1280x720 actual EXR display/PFM bridge, no renderer."""
import bpy,sys,json,hashlib,struct
from pathlib import Path
import numpy as np
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
raw=Path('/tmp/ceil1-frame144-private-v1');EXR=raw/'beauty.exr';r=json.loads((raw/'receipt.json').read_bytes())
assert H(raw/'receipt.json')=='fed1dde8b148274424d4aaac1c268cdc010cf7652965454fe1d908d81bb41919' and H(EXR)=='9961a668c1eb6ac8686164c23d292b3238d29b1fb92627556aca546f612ff971' and H(raw/'candidate-frame-000144.png')=='735fedf804a2e741a066cfb32e0ac1424056933e35c8e196bc4c2e28e8a838d4'
assert r['terminal']=='CEIL1_FRAME144_PRIVATE_RAW_CAPTURE_UNVERIFIED' and r['beautyEXR']['nativeSameRenderResult'] and r['configuration']['guides']=='not emitted; previous native-guide HOLD must not be bypassed' and r['settings']=={'width':1280,'height':720,'samples':32,'threads':1,'device':'CPU','seed':17,'denoise':False}
assert bpy.app.version_string=='4.3.2'
mode,out=sys.argv[sys.argv.index('--')+1:];out=Path(out);W=1280;HH=720
bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;c=r['configuration'];assert c['view']=='AgX'and c['look']=='None'and c['exposure']==0 and c['gamma']==1
s.display_settings.display_device='sRGB';v=s.view_settings;v.view_transform=c['view'];v.look=c['look'];v.exposure=c['exposure'];v.gamma=c['gamma'];v.use_curve_mapping=False;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB';s.render.image_settings.color_depth='8';s.render.resolution_x=W;s.render.resolution_y=HH;s.render.resolution_percentage=100;s.render.film_transparent=False
def readpfm(p):
 with p.open('rb')as f:
  assert f.readline().strip()==b'PF' and f.readline().split()==[b'1280',b'720'] and float(f.readline())==-1
  b=f.read()
 assert len(b)==W*HH*3*4
 x=np.frombuffer(b,dtype='<f4').reshape(HH,W,3).copy();assert np.isfinite(x).all()and x.min()>=0;return x
def writepfm(p,a):
 with p.open('xb')as f:f.write(b'PF\n1280 720\n-1.0\n');f.write(a.astype('<f4').tobytes())
 assert np.array_equal(readpfm(p),a)
def display(p,a):
 assert a.shape==(HH,W,3) and np.isfinite(a).all()and a.min()>=0 and not p.exists()
 im=bpy.data.images.new('EXACT_'+p.stem,width=W,height=HH,alpha=True,float_buffer=True);im.colorspace_settings.name='Linear Rec.709';im.alpha_mode='STRAIGHT';z=np.ones((HH,W,4),dtype=np.float32);z[:,:,:3]=a;im.pixels.foreach_set(z.ravel());im.update();back=np.empty(z.size,np.float32);im.pixels.foreach_get(back);assert np.array_equal(back,z.ravel());im.save_render(str(p),scene=s);bpy.data.images.remove(im)
if mode=='capture':
 assert not out.exists();out.mkdir();im=bpy.data.images.load(str(EXR),check_existing=False);assert im.is_float and tuple(im.size)==(W,HH) and im.channels in (3,4) and im.colorspace_settings.name in ('Linear Rec.709','Linear','scene_linear')
 z=np.empty(W*HH*4,np.float32);im.pixels.foreach_get(z);z=z.reshape(HH,W,4);assert np.array_equal(z[:,:,3],np.ones((HH,W),np.float32));a=z[:,:,:3].copy();assert np.isfinite(a).all()and a.min()>=0
 writepfm(out/'beauty.pfm',a);im.save_render(str(out/'A0-direct.png'),scene=s);display(out/'A0-PFM.png',readpfm(out/'beauty.pfm'))
 q=dict(terminal='PASS_CEIL1_1280_EXR_PFM_BRIDGE_PENDING_INDEPENDENT_RGB_GATE',sourceEXRSHA=H(EXR),rawReceiptSHA=H(raw/'receipt.json'),PFMSHA=H(out/'beauty.pfm'),linearTopDownSHA=hashlib.sha256(a[::-1].astype('<f4').tobytes()).hexdigest(),directSHA=H(out/'A0-direct.png'),A0SHA=H(out/'A0-PFM.png'),noRender=True)
 (out/'capture.json').write_text(json.dumps(q,indent=2)+'\n')
elif mode=='filtered':
 f=json.loads((out/'filter.json').read_bytes());assert f['terminal']=='PASS_CEIL1_1280_OFFICIAL_OIDN_FLOAT_ONLY' and f['inputSHA']==H(out/'beauty.pfm') and f['outputSHA']==H(out/'B-filtered.pfm')
 display(out/'B-OIDN.png',readpfm(out/'B-filtered.pfm'));display(out/'A1-PFM.png',readpfm(out/'beauty.pfm'))
 q=dict(terminal='PASS_CEIL1_1280_POST_DISPLAY_ONLY',filterSHA=H(out/'filter.json'),BImageSHA=H(out/'B-OIDN.png'),A1ImageSHA=H(out/'A1-PFM.png'),noRender=True)
 (out/'display.json').write_text(json.dumps(q,indent=2)+'\n')
else:raise ValueError(mode)
