#!/usr/bin/env python3
"""Display-only AgX route for strict local sample-offset merged linear film. No scene render."""
import bpy,sys,pathlib,json,hashlib
import numpy as np
P=pathlib.Path;H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
args=sys.argv[sys.argv.index('--')+1:];assert len(args)==3
base,auditp,out=map(P,args);assert not out.exists()and bpy.app.version_string=='4.3.2'
r=json.loads(auditp.read_bytes());assert r['terminal']=='PASS_MUGI_SAMPLE_OFFSET_PARTITION_LOCAL_LINEAR_ONLY'and r['linearComparison']['pass']
dp=P('/tmp/mugi-closure-crop-control-decoder-v1.py');assert H(dp)=='aff4da8298d24955102a59a1ef757b434e615f161f51c959d44fbe7413dbfe6e'
import importlib.util
sp=importlib.util.spec_from_file_location('crop_decoder',dp);dec=importlib.util.module_from_spec(sp);sp.loader.exec_module(dec)
p=P(r['mergedPFM']);assert H(p)==r['mergedPFMSHA']
with p.open('rb')as f:
 assert f.readline()==b'PF\n' and f.readline()==b'120 35\n'and f.readline()==b'-1.0\n';v=f.read()
assert len(v)==120*35*3*4
merged=np.frombuffer(v,dtype='<f4').reshape(35,120,3).copy()
assert hashlib.sha256(merged[::-1].astype('<f4').tobytes()).hexdigest()==r['mergedTopDownFloatSHA']
bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;s.display_settings.display_device='sRGB';s.view_settings.view_transform='AgX';s.view_settings.look='None';s.view_settings.exposure=0;s.view_settings.gamma=1;s.view_settings.use_curve_mapping=False;s.render.film_transparent=False;s.render.resolution_x=120;s.render.resolution_y=35;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB';s.render.image_settings.color_depth='8'
out.mkdir()
def display(a,name):
 assert a.shape==(35,120,3)and np.isfinite(a).all()and a.min()>=0
 im=bpy.data.images.new('PARTITION_'+name,width=120,height=35,alpha=True,float_buffer=True);im.colorspace_settings.name='Linear Rec.709';im.alpha_mode='STRAIGHT'
 z=np.ones((35,120,4),dtype=np.float32);z[:,:,:3]=a;im.pixels.foreach_set(z.ravel());im.update();back=np.empty(z.size,np.float32);im.pixels.foreach_get(back);assert np.array_equal(back,z.ravel())
 p=out/(name+'.png');im.save_render(str(p),scene=s)
 return {'file':p.name,'sha256':H(p),'decodedRGBSHA':dec.H(dec.png_rgb(p))}
rows={}
for arm in ('A0','A1'):
 d=P(str(base)+'-'+arm);rr=json.loads((d/'receipt.json').read_bytes());assert H(d/'receipt.json')==r['arms'][arm]['receiptSHA']
 b=next(x for x in rr['arms'][0]['linearCaptureFiles']if x['kind']=='beauty');p0=d/b['file'];assert H(p0)==b['sha256']
 raw=dec.exr_float(p0,'beauty');assert dec.H(raw)==r['arms'][arm]['linearBeautySHA']
 arr=np.frombuffer(raw,dtype='<f4').reshape(35,120,3)[::-1].copy()
 rows[arm]=display(arr,arm+'-display')
 assert rows[arm]['decodedRGBSHA']==r['arms'][arm]['decodedDisplayRGBSHA']=='e3f7ebb0c012941a6b0c1256d40721efe6ad85c93f618951c9daf5585dde64c9','old actual display roundtrip HOLD'
rows['B']=display(merged,'B-merged-display')
a=np.frombuffer(dec.png_rgb(out/rows['A0']['file']),dtype=np.uint8).reshape(35,120,3);b=np.frombuffer(dec.png_rgb(out/rows['B']['file']),dtype=np.uint8).reshape(35,120,3)
delta=np.abs(a.astype(np.int16)-b.astype(np.int16));clip=(np.min(b,2)>=250)&(np.min(a,2)<250)
al=a.astype(np.float64)@np.array([.2126,.7152,.0722]);bl=b.astype(np.float64)@np.array([.2126,.7152,.0722])
u=al[23:33,5:115];v=bl[23:33,5:115]
def edge(zz):
 d=np.diff(np.median(zz[0:11,5:115],axis=1));i=int(np.argmax(abs(d)));return i,float(d[i])
ea,eb=edge(al),edge(bl);ratio=abs(eb[1]/ea[1])if ea[1]else 0
gates={'maxChannelDNAtMost1':int(delta.max())<=1,'flatMeanDeltaAtMost3DN':abs(float(v.mean()-u.mean()))<=3,'newClipAtMost1Percent':float(clip.mean())<=.01,'edgeLocationAtMost1Px':abs(eb[0]-ea[0])<=1,'edgeContrastRatioAtLeast08':ratio>=.8 and ea[1]*eb[1]>0}
result={'terminal':'PASS_PARTITION_COLOR_DISPLAY_LOCAL_NONREGRESSION_ONLY'if all(gates.values())else'HOLD_PARTITION_COLOR_DISPLAY','scope':'no render, independently display actual merged linear crop only, old exact route and no color shift, no noise gain or quality admission','linearAuditSHA':H(auditp),'rows':rows,'gates':gates,'actualMaxChannelDN':int(delta.max()),'actualMeanAbsDN':float(delta.mean()),'actualChangedPixels':int((delta>0).any(2).sum()),'flatMeanDeltaDN':float(v.mean()-u.mean()),'newClipFraction':float(clip.mean()),'edgeLocationDeltaPx':eb[0]-ea[0],'edgeGradientRatio':ratio}
(out/'receipt.json').write_text(json.dumps(result,indent=2)+'\n');print(result['terminal']);raise SystemExit(0 if all(gates.values())else 2)
