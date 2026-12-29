"""Root-only display replay of actual source HDR and external OIDN float, no ray tracing."""
from pathlib import Path as P
import bpy,numpy as np,json,hashlib,time,resource,shutil,os,sys
V=P('/workspace/scratch/ccdb7c42ce26/east34-v5-snapshot');O=V/'external-oidn32-v1';F=O/'filter'
H=lambda b:hashlib.sha256(b).hexdigest()
def mem():return int(next(x.split()[1]for x in P('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')))
def guard():assert mem()>=4500000 and min(shutil.disk_usage('/tmp').free,shutil.disk_usage(V).free)>=300*1024**2
def read(p):
 with p.open('rb')as f:
  assert f.readline().strip()==b'PF' and f.readline().split()==[b'640',b'360'] and float(f.readline())==-1.
  a=np.frombuffer(f.read(),dtype='<f4').reshape(360,640,3)[::-1].copy();assert np.isfinite(a).all()and a.min()>=0;return a
assert sys.argv[sys.argv.index('--')+1:]==['root-authorized-east34-external-oidn32-v1'] and len(os.sched_getaffinity(0))==1
guard();r=json.loads((F/'receipt.json').read_bytes());assert r['terminal']=='CAPTURED_EAST34_EXTERNAL_OIDN32_FILTER_PENDING_DISPLAY'
for n,h in r['raw'].items():assert H((F/n).read_bytes())==h
snap=V/'materialized-scene/east34-accepted-v5.blend';assert H(snap.read_bytes())=='07b935657149c55cb247a61aa0218014f8c4ccbd3c070c572bbf1bfaf33176d3'
# Use exact reopened actual scene color-management only; no render call.
assert bpy.app.version_string=='4.3.2'and P(bpy.data.filepath)==snap
scene=bpy.context.scene;assert scene.view_settings.view_transform=='AgX' and scene.view_settings.look=='None'and scene.view_settings.exposure==0 and scene.view_settings.gamma==1 and scene.render.resolution_x==640 and scene.render.resolution_y==360 and scene.render.resolution_percentage==100
ims=scene.render.image_settings;assert (ims.file_format,ims.color_mode,ims.color_depth,ims.color_management)==('PNG','RGB','8','FOLLOW_SCENE')
q={'terminal':'HOLD_EAST34_EXTERNAL_OIDN32_DISPLAY','noRender':True,'snapshotSHA':H(snap.read_bytes()),'frames':[],'config':{'displayDevice':scene.display_settings.display_device,'viewTransform':scene.view_settings.view_transform,'look':scene.view_settings.look,'exposure':scene.view_settings.exposure,'gamma':scene.view_settings.gamma,'curve':scene.view_settings.use_curve_mapping,'dither':scene.render.dither_intensity}}
d=O/'display';assert not d.exists();d.mkdir()
def save():(d/'receipt.json').write_text(json.dumps(q,indent=2,allow_nan=False)+'\n')
try:
 for arm in ('A0','B','A1'):
  guard();a=read(F/(arm+'.pfm'));assert H(a.tobytes())==r['filteredFloatSHA'if arm=='B'else'sourceFloatSHA']
  rgba=np.ones((360,640,4),np.float32);rgba[:,:,:3]=a[::-1]
  im=bpy.data.images.new('ExactLinear_'+arm,width=640,height=360,alpha=True,float_buffer=True);im.colorspace_settings.name='Linear Rec.709';im.alpha_mode='STRAIGHT';im.pixels.foreach_set(rgba.ravel());im.update()
  b=np.empty(rgba.size,np.float32);im.pixels.foreach_get(b);assert np.array_equal(rgba.ravel(),b)
  p=d/(arm+'.png');t=time.monotonic();im.save_render(str(p),scene=scene);sec=time.monotonic()-t;assert p.exists();bpy.data.images.remove(im)
  q['frames'].append({'arm':arm,'floatSHA':H(a.tobytes()),'pngSHA':H(p.read_bytes()),'roundtripExact':True,'saveSeconds':sec,'processHwmKiB':resource.getrusage(resource.RUSAGE_SELF).ru_maxrss});save()
 assert H(snap.read_bytes())==q['snapshotSHA'];q['terminal']='CAPTURED_EAST34_EXTERNAL_OIDN32_DISPLAY_PENDING_AUDIT'
finally:save()
