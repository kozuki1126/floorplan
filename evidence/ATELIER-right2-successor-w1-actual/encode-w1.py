"""Separate exact raw frame package verification and authorized silent MP4 encode, no interpolation."""
import pathlib,json,hashlib,subprocess,sys,os,math,shutil
import numpy as np
from PIL import Image
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
D=P('/tmp/atelier-right2-successor-w1-v1-actual');OUT=P('/tmp/atelier-right2-successor-w1-v1-video-actual')
assert len(sys.argv)==2 and len(sys.argv[1])==64
assert int(next(x.split()[1]for x in P('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')))>=4500000 and shutil.disk_usage('/tmp').free>=50*1024**2
raw=(D/'receipt.json').read_bytes();assert H(raw)==sys.argv[1];r=json.loads(raw)
assert r['terminal']=='CAPTURED_ALL_8_W1_RIGHT2_SUCCESSOR_FRAMES_PENDING_INDEPENDENT_ENCODE_AND_VISUAL_REVIEW'and r['expectedFrameCount']==8 and len(r['frames'])==8 and r['fps']==4 and r['durationSeconds']==2.0 and r['resolution']==[320,180]and r['samples']==32 and r['noDenoise']and r['noAdaptive']and r['silent']and r['sourceTriangleCount']==71516 and not r['checkoutIncluded'] and not r['hardCutIncluded'] and not r['productionPathActual'] and not r['nativeMutation']
stb=(D/'static-proof.json').read_bytes();assert H(stb)==r['staticActualSHA']=='f4a628d4c5fcc4cdfd550ca0f6684ca4a2f10558fa64ec3ffb4e8721f30518e1';st=json.loads(stb);assert st['terminal']=='ATELIER_RIGHT2_SUCCESSOR_STATIC_SCOPED_HOLD'and st['widePass'] and st['selectedCheckout'] is None and st['triangles']==71516 and len(st['wideFrames'])==8 and len(st['wideContinuous'])==71 and st['sourcePlan']=='449a2c1c4cb45baf4b9876c16dd986b57d420ee0'
planb=P('/tmp/atelier-right2-successor-v1/plan.json').read_bytes();assert hashlib.sha1(b'blob '+str(len(planb)).encode()+b'\0'+planb).hexdigest()==st['sourcePlan'];plan=json.loads(planb)
maskb=(D/'successor-owners.npz').read_bytes();assert H(maskb)==st['maskSHA256']==r['maskSHA'];z=np.load(D/'successor-owners.npz',allow_pickle=False);assert z['wideOwner'].shape==(8,180,320) and not np.any(z['wideOwner']==0)
expected={'receipt.json','successor-owners.npz','static-proof.json'};frames=[]
for i,x in enumerate(r['frames']):
 p=D/f'frame-{i:06d}.png';rp=D/f'frame-{i:06d}.receipt.json';assert x['frame']==i and x['pose']==plan['wide']['frames'][i]==st['wideFrames'][i]['pose'] and x['pose']['presentationTimeSeconds']==i/4 and x['ownerDigest']==st['wideFrames'][i]['ownerDigest']==H(z['wideOwner'][i].tobytes()) and x['staticActualSHA']==r['staticActualSHA'] and x['sourceImagesExact']and x['sourceFingerprintUnchanged'] and x['file']==p.name and x['receiptFile']==rp.name
 rb=rp.read_bytes();assert H(rb)==x['receiptSHA']and json.loads(rb)=={k:v for k,v in x.items()if k not in ('receiptFile','receiptSHA')}
 b=p.read_bytes();assert H(b)==x['sha256']and len(b)==x['bytes'];a=np.array(Image.open(p).convert('RGB'));assert a.shape==(180,320,3);frames.append(a);expected|={p.name,rp.name}
assert {x.name for x in D.iterdir()}==expected and len({H(x.tobytes())for x in frames})==8
assert not OUT.exists();OUT.mkdir();receipt={'terminal':'HOLD_RIGHT2_SUCCESSOR_W1_ENCODE','prereg':'8ac646e96356fc9fa51402d01760e3309a26c7fd','sourceCaptureReceiptSHA':H(raw),'sourceStaticSHA':r['staticActualSHA'],'sourcePlan':st['sourcePlan'],'videoAdmission':False,'wholeVisualAdmission':False}
def rec():
 p=OUT/'receipt.json';q=p.with_suffix('.tmp');q.write_text(json.dumps(receipt,indent=2,ensure_ascii=False,allow_nan=False)+'\n');os.replace(q,p)
rec()
try:
 mp=OUT/'atelier-right2-successor-w1-silent.mp4'
 subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-n','-framerate','4','-start_number','0','-i',str(D/'frame-%06d.png'),'-frames:v','8','-an','-c:v','libx264','-preset','fast','-crf','17','-vf','scale=out_color_matrix=bt709,format=yuv420p','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-movflags','+faststart','-threads','1',str(mp)],check=True)
 p=json.loads(subprocess.check_output(['ffprobe','-v','error','-count_frames','-show_streams','-show_format','-show_frames','-of','json',str(mp)]));assert len(p['streams'])==1;v=p['streams'][0];assert v['codec_type']=='video'and v['codec_name']=='h264'and v['width']==320 and v['height']==180 and v['r_frame_rate']=='4/1'and v['avg_frame_rate']=='4/1'and int(v['nb_read_frames'])==8 and v['pix_fmt']=='yuv420p'and abs(float(p['format']['duration'])-2.)<.001
 pts=[float(x['best_effort_timestamp_time'])for x in p['frames']];dur=[float(x.get('duration_time',x.get('pkt_duration_time')))for x in p['frames']];assert pts==[i/4 for i in range(8)] and dur==[.25]*8
 b=subprocess.check_output(['ffmpeg','-hide_banner','-loglevel','error','-i',str(mp),'-map','0:v:0','-fps_mode','passthrough','-f','rawvideo','-pix_fmt','rgb24','-threads','1','-']);assert len(b)==8*320*180*3;dec=np.frombuffer(b,dtype=np.uint8).reshape(8,180,320,3);assert len({H(x.tobytes())for x in dec})==8
 stats=[]
 for i,(x,y)in enumerate(zip(frames,dec)):
  delta=x.astype(float)-y.astype(float);mae=float(np.abs(delta).mean());mse=float((delta*delta).mean());psnr=math.inf if not mse else 10*math.log10(255**2/mse);assert mae<=8 and psnr>=28,('quality transport HOLD',i,mae,psnr)
  allmae=[float(np.abs(z0.astype(float)-y.astype(float)).mean())for z0 in frames];assert int(np.argmin(allmae))==i and sum(v0==min(allmae)for v0 in allmae)==1,'decoded source order ambiguous'
  stats.append(dict(frame=i,nativeSHA=r['frames'][i]['sha256'],decodedRGBSHA=H(y.tobytes()),meanAbsRGBDelta=mae,PSNRdB=psnr,nearestSourceIndex=int(np.argmin(allmae)),nearestOtherMAE=min(v0 for j,v0 in enumerate(allmae)if j!=i),timestamp=pts[i],duration=dur[i]))
 receipt.update(terminal='CAPTURED_RIGHT2_SUCCESSOR_W1_SILENT_MP4_INTEGRITY_PASS_ONLY',mp4SHA=H(mp.read_bytes()),mp4Bytes=mp.stat().st_size,nativeFrames=8,decodedFrames=8,durationSeconds=2.,fps=4,resolution=[320,180],samples=32,noAudio=True,interpolatedFrames=0,frames=stats,maxMAE=max(x['meanAbsRGBDelta']for x in stats),minPSNR=min(x['PSNRdB']for x in stats),scope='actual W1 8 native frames diagnostic only; no checkout/exterior/production/final visual/smoothness/in-app admission');rec();print(receipt['terminal'])
except Exception as e:
 import traceback;receipt['failure']=str(e);receipt['traceback']=traceback.format_exc();rec();raise
