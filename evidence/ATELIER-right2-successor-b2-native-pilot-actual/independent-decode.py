import hashlib, json, pathlib, subprocess, math
import numpy as np
from PIL import Image
p=pathlib.Path('/tmp/atelier-right2-successor-b2-v1-pilot-actual');q=pathlib.Path('/tmp/atelier-right2-successor-b2-v1-pilot-video-actual');m=q/'atelier-right2-successor-b2-pilot-silent.mp4'
H=lambda b:hashlib.sha256(b).hexdigest()
r=json.loads((q/'receipt.json').read_bytes());c=json.loads((p/'receipt.json').read_bytes())
assert H(m.read_bytes())==r['mp4SHA'] and m.stat().st_size==r['mp4Bytes'] and H((p/'receipt.json').read_bytes())==r['sourceCaptureReceiptSHA']
meta=json.loads(subprocess.check_output(['ffprobe','-v','error','-count_frames','-show_streams','-show_format','-show_frames','-of','json',str(m)]));assert len(meta['streams'])==1 and meta['streams'][0]['codec_type']=='video' and meta['streams'][0]['codec_name']=='h264'
s=meta['streams'][0];assert int(s['nb_read_frames'])==10 and s['r_frame_rate']=='4/1' and [s['width'],s['height']]==[320,180] and float(s['duration'])==2.5
f=meta['frames'];assert len(f)==10 and all(float(x['best_effort_timestamp_time'])==i/4 and float(x['duration_time'])==.25 for i,x in enumerate(f))
bb=subprocess.check_output(['ffmpeg','-hide_banner','-loglevel','error','-i',str(m),'-map','0:v:0','-fps_mode','passthrough','-f','rawvideo','-pix_fmt','rgb24','-threads','1','-']);assert len(bb)==10*320*180*3
a=np.frombuffer(bb,dtype=np.uint8).reshape(10,180,320,3);src=[np.asarray(Image.open(p/x['file']).convert('RGB'),dtype='float64')for x in c['frames']];rows=[]
for i,x in enumerate(a):
 xf=x.astype('float64');d=[float(np.abs(xf-z).mean())for z in src];nearest=int(np.argmin(d));other=min(y for j,y in enumerate(d)if j!=i);mse=float(((xf-src[i])**2).mean());psnr=10*math.log10(255**2/mse);z=r['frames'][i]
 assert H(x.tobytes())==z['decodedRGBSHA'] and nearest==i==z['nearestSourceIndex'] and d[i]==z['meanAbsRGBDelta'] and abs(psnr-z['PSNRdB'])<1e-11 and other==z['nearestOtherMAE'] and d[i]<=8 and psnr>=28
 rows.append(dict(frame=i,decodedSHA=H(x.tobytes()),nativeSHA=c['frames'][i]['sha256'],timestamp=i/4,duration=.25,MAE=d[i],PSNR=psnr,nearest=nearest,otherMAE=other,nearestGap=other-d[i]))
assert len({x['decodedSHA']for x in rows})==10
print(json.dumps(dict(terminal='INDEPENDENT_B2_NATIVE_PILOT_CAPTURE_AND_MP4_INTEGRITY_PASS_ONLY',captureSHA=r['sourceCaptureReceiptSHA'],encodeReceiptSHA=H((q/'receipt.json').read_bytes()),mp4SHA=r['mp4SHA'],mp4Bytes=m.stat().st_size,streams=1,audioStreams=0,framecount=10,fps=4,durationSeconds=2.5,resolution=[320,180],noInterpolation=True,rows=rows,maxMAE=max(x['MAE']for x in rows),minPSNR=min(x['PSNR']for x in rows),minimumNearestGap=min(x['nearestGap']for x in rows),sourceTriangles=71516,wholeVisualAdmission=False,inAppAdmission=False,checkoutIncluded=False),indent=2))
