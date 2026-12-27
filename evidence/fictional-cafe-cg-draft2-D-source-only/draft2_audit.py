"""Read-only benchmark audit or explicit complete draft encode, exact timebase, no audio.
python draft2_audit.py OUT PATH_SCRIPT benchmark|encode
"""
import json,pathlib,hashlib,subprocess,sys,math,statistics,importlib.util
from PIL import Image,ImageStat,ImageChops
D=pathlib.Path(sys.argv[1]);path=pathlib.Path(sys.argv[2]);mode=sys.argv[3]
assert mode in ('benchmark','encode')
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert H(path)=="d073736898556920de0bf4877d3cac0a1b280c1f37124268574dbc7410fba41c"
spec=importlib.util.spec_from_file_location('path',path);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
r=json.loads((D/'walkthrough-receipt.json').read_text());h=r['header']
assert h['stage']=='draft2' and h['fps']==2 and h['durationSeconds']==13 and h['cutSeconds']==5 and h['resolution']==[320,180] and h['expectedFrameCount']==26
assert h['backendConfig']=={'engine':'CYCLES','samples':4,'device':'CPU','seed':17,'denoise':False,'adaptive':False}
assert h['projectSHA']=="530069e45e531c78c892612228c96b62b2c8bdaeee57dfeccb0e3ae9bbfb59d1" and h['glbSHA']=="75c0f3c94d95ba598ba1bd8dbcb22a36f28d47eadf22d4cbe2e45674c293ced1" and h['rawReceiptSHA']=="a6c789a67b15e36b34966742048ddb62d37afec6ebc171d743011cfb5d0796b0"
assert h['cameraBvh']['meshTriangles']==199494 and h['cameraBvh']['segments']==520 and h['cameraBvh']['nearFrustumProbes']==2610 and h['cameraBvh']['minEyeToMeshSurfaceM']>=.23
assert h['DCombinedTripletSHA']=='2195bdb27a2dceb93fe995b22960c27ff0ea19f43d427634069cef109a9eef33' and h['DNativeOrientationSHA']=='a1f0d2ab967b9acc74b66ab701d31b02a7a2f4f4fcee7f37dd8b5514d4f8a4e8' and h['DAuthoredCeilingRawSHA']=='11f3ab6e1e610cad6a71a044a0e03a6045449032af33d827bd5cece216612946'
assert h['historicalCGReceiptSHA']=='a083581ce76c02aefe7c47ac1f0af4fecf14a0fdccc8945bd1a0136ba5b954b2'
assert h['addedGeometryCount']==0 and h['silent'] is True and h['lightingPlanSHA']=="22e2989bcbc75ef4df2ac88b67c30b0a7dc5d85326af01e36e446e6c306b6fe8"
assert r['immutableHeaderSHA']==hashlib.sha256(json.dumps(h,sort_keys=True,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()
idx=[x['frame'] for x in r['frames']]
assert idx==([0,11,25] if mode=='benchmark' else list(range(26)))
assert r['terminal']==('PARTIAL_CHECKPOINT' if mode=='benchmark' else 'ALL_EXPECTED_FRAMES_RENDERED')
assert {p.name for p in D.glob('frame-*.png')}=={f'frame-{i:06d}.png' for i in idx}
stats=[]
for row in r['frames']:
 i=row['frame'];p=D/row['file'];assert p.name==f'frame-{i:06d}.png' and row['timeSeconds']==i/2
 assert row['camera']==json.loads(json.dumps(m.camera(i/2))) and row['shot']==('exterior' if i<10 else 'interior')
 assert row['sourceFingerprintUnchanged'] and row['sourceSupplementaryFingerprintUnchanged'] and H(p)==row['sha256']
 assert p.stat().st_size==row['bytes']
 with Image.open(p) as im:
  assert im.size==(320,180)
  gray=im.convert('L');stat=ImageStat.Stat(gray);hist=gray.histogram()
  assert stat.stddev[0]>=3,('flat/empty frame HOLD',i)
  stats.append({'index':i,'elapsedRenderSeconds':row['elapsedSeconds'],'encodedLumaMean':stat.mean[0],'encodedLumaStddev':stat.stddev[0],'blackLt4Fraction':sum(hist[:4])/57600,'whiteGt250Fraction':sum(hist[251:])/57600})
if mode=='benchmark':
 times=[f['elapsedRenderSeconds'] for f in stats];overhead=r['actualSessions'][0]['preflightSeconds']
 out={"terminal":"THREE_ACTUAL_DRAFT_FRAME_TECHNICAL_PASS_VISUAL_REVIEW_PENDING","projectSHA":h['projectSHA'],"glbSHA":h['glbSHA'],"rawReceiptSHA":h['rawReceiptSHA'],"indices":idx,"headerSHA":r['immutableHeaderSHA'],"sequenceReceiptSHA":H(D/'walkthrough-receipt.json'),"perFrameScreenStats":stats,"renderMedianSeconds":statistics.median(times),"renderMaxSeconds":max(times),"preflightSeconds":overhead,"draftRemaining23FrameEstimateSecondsExcludingFurtherPreflightWith20PercentReserve":1.2*(9*times[0]+14*max(times[1:])),"warning":"only 3 actual sample times, approximate timing; 2fps draft not 24fps final; review before any continuation","gateTemplate":{"decision":"PENDING","reviewer":"","residualVisualIssues":[],"projectSHA":h['projectSHA'],"glbSHA":h['glbSHA'],"rawReceiptSHA":h['rawReceiptSHA'],"indices":idx,"pathRecipeSHA":h['pathRecipeSHA'],"scriptSHA":h['scriptSHA'],"lightingPlanSHA":h['lightingPlanSHA'],"benchmarkFrameSHA":{str(x['frame']):x['sha256'] for x in r['frames']},"benchmarkHeaderSHA":r['immutableHeaderSHA']}}
 print(json.dumps(out,indent=2));sys.exit(0)
assert all(x.get("benchmarkReviewSHA") for x in r["actualSessions"][1:]),"every resume requires benchmark review"
out=D/'draft2-silent-actual.mp4';assert not out.exists()
subprocess.run(['ffmpeg','-v','error','-nostdin','-n','-framerate','2','-start_number','0','-i',str(D/'frame-%06d.png'),'-frames:v','26','-c:v','libx264','-threads','1','-preset','medium','-crf','22','-pix_fmt','yuv420p','-an','-movflags','+faststart','-fps_mode','passthrough',str(out)],check=True)
probe=json.loads(subprocess.run(['ffprobe','-v','error','-count_frames','-show_streams','-show_format','-show_frames','-of','json',str(out)],check=True,capture_output=True,text=True).stdout)
assert len(probe['streams'])==1
v=probe['streams'][0];assert v['codec_type']=='video' and v['codec_name']=='h264' and v['width']==320 and v['height']==180 and v['pix_fmt']=='yuv420p' and int(v['nb_read_frames'])==26
assert v['r_frame_rate']=='2/1' and v['avg_frame_rate']=='2/1'
assert abs(float(v['duration'])-13)<1e-6 and abs(float(probe['format']['duration'])-13)<1e-6
frames=probe['frames'];assert len(frames)==26
for i,f in enumerate(frames):
 assert f['media_type']=='video' and abs(float(f['best_effort_timestamp_time'])-i*.5)<1e-6 and abs(float(f.get('duration_time',f.get('pkt_duration_time')))-.5)<1e-6
# Independent decode every output frame and compare to its actual input PNG (lossy encode).
decoded=subprocess.run(['ffmpeg','-v','error','-i',str(out),'-map','0:v:0','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True,check=True).stdout
assert len(decoded)==26*320*180*3
psnr=[]
for i in range(26):
 b=decoded[i*172800:(i+1)*172800]
 with Image.open(D/f'frame-{i:06d}.png') as src:
  p=src.convert('RGB').tobytes();mse=sum((x-y)**2 for x,y in zip(p,b))/len(p)
  val=None if mse==0 else 10*math.log10(255*255/mse)
  assert val is None or val>=20,('decoded frame fidelity HOLD',i,val)
  psnr.append(val)
audit={"terminal":"ACTUAL_SILENT_2FPS_DRAFT_SEQUENCE_INTEGRITY_PASS_ONLY","sourceGLBSHA":h['glbSHA'],"sequenceReceiptSHA":H(D/'walkthrough-receipt.json'),"mp4SHA":H(out),"mp4Bytes":out.stat().st_size,"frames":26,"targetFinalFramesUnrendered":312,"duration":13,"fps":2,"resolution":[320,180],"actualFrameTimestampsSeconds":[i/2 for i in range(26)],"hardCutFrame":10,"noAudio":True,"decodedPSNRdB":psnr,"perFrameScreenStats":stats,"scope":"actual low-sample draft only, no interpolation, no final or visual quality certification"}
(D/'draft2-video-audit.json').write_text(json.dumps(audit,indent=2)+'\n')
print(json.dumps(audit,indent=2))
