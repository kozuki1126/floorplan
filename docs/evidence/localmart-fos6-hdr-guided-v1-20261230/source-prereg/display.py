"""Root-only Blender scene color-management replay; no render and no source scene edits."""
from pathlib import Path as P
import bpy,numpy as np,json,hashlib,time,resource,shutil,os,sys
D=P('/tmp/fos6-hdr-guided-v1/actual');Q=D/'qualified';F=D/'filtered';V=P('/workspace/scratch/ccdb7c42ce26');H=lambda b:hashlib.sha256(b).hexdigest()
def mem():return int(next(x.split()[1]for x in P('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')))
def guard():assert mem()>=4500000 and min(shutil.disk_usage('/tmp').free,shutil.disk_usage(V).free)>=300*1024**2
def read(p):
 b=p.read_bytes();assert b.startswith(b'PF\n640 360\n-1.0\n');a=np.frombuffer(b[16:],dtype='<f4').reshape(360,640,3)[::-1].copy();assert np.isfinite(a).all()and a.min()>=0;return a
assert sys.argv[sys.argv.index('--')+1:]==['root-authorized-fos6-hdr-guided-v1']and len(os.sched_getaffinity(0))==1;guard()
r=json.loads((Q/'receipt.json').read_bytes());f=json.loads((F/'receipt.json').read_bytes());assert r['terminal']=='PASS_FOS6_GENUINE_HDR_GUIDE_INPUTS_ONLY'and f['terminal']=='CAPTURED_FOS6_HDR_GUIDED_AND_BEAUTY_ONLY_FILTERS_PENDING_DISPLAY'and f['qualificationSHA']==H((Q/'receipt.json').read_bytes());assert H((Q/'beauty.pfm').read_bytes())==r['inputPFM']['beauty.pfm']['sha256']
snap=V/'fos6-stocked-preimport-alias-v1/materialized-alias/fos6-stocked-B-alias-only.blend';assert P(bpy.data.filepath).resolve()==snap.resolve()and H(snap.read_bytes())=='99fa7e360ff4587eb64918a89c87f7ab0f3209908a2651beb75e836df2ece144'and bpy.app.version_string=='4.3.2'
s=bpy.context.scene;ims=s.render.image_settings;assert (ims.file_format,ims.color_mode,ims.color_depth,ims.color_management)==('PNG','RGB','8','FOLLOW_SCENE');assert (s.render.resolution_x,s.render.resolution_y,s.render.resolution_percentage)==(640,360,100)
conf={'displayDevice':s.display_settings.display_device,'viewTransform':s.view_settings.view_transform,'look':s.view_settings.look,'exposure':s.view_settings.exposure,'gamma':s.view_settings.gamma,'curve':s.view_settings.use_curve_mapping,'dither':s.render.dither_intensity};before=json.loads((D/'A0/receipt.json').read_bytes())['auxBefore'];assert all(conf[k]==before[k]for k in conf)
O=D/'display';assert not O.exists();O.mkdir();q={'terminal':'HOLD_FOS6_HDR_GUIDE_DISPLAY','noRender':True,'config':conf,'frames':[],'sourceReadOnly':True}
try:
 for arm in ('referenceReplay','C','B'):
  guard();a=read(Q/'beauty.pfm'if arm=='referenceReplay'else F/(arm+'.pfm'))
  if arm!='referenceReplay':assert H((F/(arm+'.pfm')).read_bytes())==f['outputs'][arm]['pfmSHA']and H(a.tobytes())==f['outputs'][arm]['floatSHA']
  rgba=np.ones((360,640,4),np.float32);rgba[:,:,:3]=a[::-1];im=bpy.data.images.new('ExactLinear_'+arm,width=640,height=360,alpha=True,float_buffer=True);im.colorspace_settings.name='Linear Rec.709';im.alpha_mode='STRAIGHT';im.pixels.foreach_set(rgba.ravel());im.update();b=np.empty(rgba.size,np.float32);im.pixels.foreach_get(b);assert np.array_equal(rgba.ravel(),b);p=O/(arm+'.png');t=time.monotonic();im.save_render(str(p),scene=s);sec=time.monotonic()-t;bpy.data.images.remove(im)
  q['frames'].append({'arm':arm,'floatSHA':H(a.tobytes()),'pngSHA':H(p.read_bytes()),'roundtripExact':True,'seconds':sec})
 assert H(snap.read_bytes())=='99fa7e360ff4587eb64918a89c87f7ab0f3209908a2651beb75e836df2ece144';q['terminal']='CAPTURED_FOS6_HDR_GUIDE_DISPLAY_PENDING_AUDIT'
except Exception as e:q['error']=repr(e)
finally:(O/'receipt.json').write_text(json.dumps(q,indent=2,allow_nan=False)+'\n')
print(q['terminal']);sys.exit(0 if q['terminal'].startswith('CAPTURED_')else 2)
