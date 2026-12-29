"""Exact B2 ten native frames only, silent MP4 transport verification; no interpolation."""
import pathlib,json,hashlib,base64,copy,subprocess,sys,os,math,shutil
import numpy as np
from PIL import Image
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest();D=P('/tmp/atelier-right2-successor-b2-v1-pilot-actual');OUT=P('/tmp/atelier-right2-successor-b2-v1-pilot-video-actual')
assert len(sys.argv)==2 and len(sys.argv[1])==64
assert int(next(x.split()[1]for x in P('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')))>=4500000 and shutil.disk_usage('/tmp').free>=50*1024**2
raw=(D/'receipt.json').read_bytes();assert H(raw)==sys.argv[1];r=json.loads(raw)
assert r['terminal']=='CAPTURED_ALL_10_B2_NATIVE_PILOT_FRAMES_PENDING_INDEPENDENT_ENCODE_AND_VISUAL_REVIEW'and r['prereg']=='3e2f5aa67832ad1768d0b0d28cd51923fb455247'and r['expectedFrameCount']==10 and len(r['frames'])==10 and r['fps']==4 and r['durationSeconds']==2.5 and r['resolution']==[320,180]and r['samples']==32 and r['noDenoise']and r['noAdaptive']and r['silent']and r['noInterpolation']and r['sourceTriangles']==71516 and not r['checkoutIncluded']and not r['hardCutIncluded']and not r['productionPathActual']and not r['nativeMutation']and not r['videoAdmission']
stb=(D/'b2-static-proof.json').read_bytes();assert H(stb)==r['acceptedStaticSHA']=='7792af6f83c9b630281cf654b50639ae1112c4571e82b4f0f9644f95b03d0016';st=json.loads(stb);assert st['terminal']=='PASS_B2_ORIGINAL_RIGHT2_ACTUAL_STATIC_ONLY'and st['triangles']==71516 and st['bodyPass']and st['productionProjectionPass']and st['diagnosticPass']and len(st['diagnostic'])==10 and len(st['continuous'])==271 and len(st['productionProjection'])==60
planb=P('/tmp/atelier-right2-successor-v1/b2-browse-plan.json').read_bytes();assert hashlib.sha1(b'blob '+str(len(planb)).encode()+b'\0'+planb).hexdigest()==st['sourcePlan']==r['sourcePlan']=='ba97d8edd517cb147535992e295b6f4aa517e883';plan=json.loads(planb)
maskb=(D/'b2-static-owners.npz').read_bytes();assert H(maskb)==st['maskSHA256']==r['staticMaskSHA']=='cd53192038f957f729ccf8e774b5831981395813ff2bba57fc41e65420fd9107'and maskb==base64.b64decode(st['maskBase64'],validate=True)
z=np.load(D/'b2-static-owners.npz',allow_pickle=False);assert z['owner'].shape==(10,180,320)and not np.any(z['owner']==0)
def can(o):return json.dumps(o,ensure_ascii=False,separators=(',',':'),sort_keys=True,allow_nan=False).encode()
def roster(x):
 q=x['sourceInvariant']['allImageRows'];rows=q['rows'];links=q['materialImageLinks'];ip={x['name']:x['pointer']for x in rows}
 assert len(rows)==len(ip)==len(set(ip.values()))==39 and all(type(x)is int and x>0 for x in ip.values())and len(links)==55 and len({tuple(x[:3])for x in links})==55 and all(len(x)==4 and x[2]in ip and x[3]==ip[x[2]]for x in links)
 return ip,[{k:y for k,y in x.items()if k!='pointer'}for x in rows],[x[:3]for x in links]
op,orows,olinks=roster(st)
for name,sha in [('prior-pointer-diagnosis.json',r['priorPointerDiagSHA']),('current-pointer-proof.json',r['currentPointerProofSHA'])]:
 b=(D/name).read_bytes();assert H(b)==sha
 if name.startswith('prior'):assert sha=='d9321c304555e47a7905e9f19a0f535709a7b83645e10f6c0309263486bef6a7'
 d=json.loads(b);assert d['terminal']=='PASS_B2_POINTER_BIJECTION_JSON_SERIALIZATION_ONLY'and d['acceptedStaticSHA']==H(stb)and d['completeCanonicalSemanticEqual']and d['allOriginalGatesPass']and d['originalMaskExact']and d['rawChangesOnlyImagePointers']and d['tupleListOnly']and d['pointerBijectionCount']==39 and not d['semanticDiffs']
 cur=d['actualRawRecomputed'];ip,rows,links=roster(cur);assert set(ip)==set(op)and rows==orows and links==olinks
 mp={ip[k]:op[k]for k in op};assert len(mp)==len(set(mp.values()))==39 and d['explicitImagePointerMap']==[dict(image=k,current=ip[k],accepted=op[k])for k in sorted(op)]
 eq=copy.deepcopy(cur);rr=eq['sourceInvariant']['allImageRows'];rr['rows']=[dict(x,pointer=mp[x['pointer']])for x in rr['rows']];rr['materialImageLinks']=[x[:3]+[mp[x[3]]]for x in rr['materialImageLinks']]
 assert can(eq)==can(st)and H(can(eq))==d['canonicalCurrentRemappedSHA']==d['canonicalAcceptedSHA']==r['canonicalSemanticSourceSHA']=='48951e1154206eebe98909d6b9c88cebbd54e6845fe524f685b628a105dc1066'and H(can(cur))==d['canonicalCurrentSHA']and cur['maskBase64']==st['maskBase64']
 if name.startswith('current'):assert cur['sourceInvariant']==r['preRenderInvariant']
pre=r['preRenderInvariant']['allImageRows'];post=r['postRenderInvariant']['allImageRows'];assert len(pre['rows'])==39 and len(pre['materialImageLinks'])==55 and pre['rows']==[x for x in post['rows']if x['name']!='Render Result']and pre['materialImageLinks']==post['materialImageLinks']and r['preRenderInvariant']['sourceImagesExact']and r['postRenderInvariant']['sourceImagesExact']and r['postRenderInvariant']['runtimeOnly']
expected={'receipt.json','b2-static-owners.npz','b2-static-proof.json','prior-pointer-diagnosis.json','current-pointer-proof.json'};frames=[]
for i,x in enumerate(r['frames']):
 p=D/f'frame-{i:06d}.png';rp=D/f'frame-{i:06d}.receipt.json';v=st['diagnostic'][i];assert x['frame']==i and x['pose']==plan['diagnosticFrames'][i]['pose']==v['pose']and x['pose']['timeSeconds']==i/4 and x['quaternion']==v['quaternion']and x['ownerDigest']==v['ownerDigest']==H(z['owner'][i].tobytes())and x['acceptedStaticSHA']==r['acceptedStaticSHA']and x['currentPointerProofSHA']==r['currentPointerProofSHA']and x['sourceImagesExact']and x['sourceFingerprintUnchanged']and x['denseCounts']==v['denseCounts']and x['gridCounts']==v['gridCounts']and x['file']==p.name and x['receiptFile']==rp.name and not x['visualQualityAdmission']
 rb=rp.read_bytes();assert H(rb)==x['receiptSHA']and json.loads(rb)=={k:v for k,v in x.items()if k not in ('receiptFile','receiptSHA')}
 b=p.read_bytes();assert H(b)==x['sha256']and len(b)==x['bytes'];a=np.array(Image.open(p).convert('RGB'));assert a.shape==(180,320,3);frames.append(a);expected|={p.name,rp.name}
assert {x.name for x in D.iterdir()}==expected and len({H(x.tobytes())for x in frames})==10
assert not OUT.exists();OUT.mkdir();receipt={'terminal':'HOLD_B2_NATIVE_PILOT_ENCODE','prereg':'1cf46e50874683762a6ead46ff400b4558190787','sourceCaptureReceiptSHA':H(raw),'sourceStaticSHA':r['acceptedStaticSHA'],'sourcePlan':st['sourcePlan'],'videoAdmission':False,'wholeVisualAdmission':False}
def rec():
 p=OUT/'receipt.json';q=p.with_suffix('.tmp');q.write_text(json.dumps(receipt,indent=2,ensure_ascii=False,allow_nan=False)+'\n');os.replace(q,p)
rec()
try:
 mp=OUT/'atelier-right2-successor-b2-pilot-silent.mp4'
 subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-n','-framerate','4','-start_number','0','-i',str(D/'frame-%06d.png'),'-frames:v','10','-an','-c:v','libx264','-preset','fast','-crf','17','-vf','scale=out_color_matrix=bt709,format=yuv420p','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-movflags','+faststart','-threads','1',str(mp)],check=True)
 p=json.loads(subprocess.check_output(['ffprobe','-v','error','-count_frames','-show_streams','-show_format','-show_frames','-of','json',str(mp)]));assert len(p['streams'])==1;v=p['streams'][0];assert v['codec_type']=='video'and v['codec_name']=='h264'and v['width']==320 and v['height']==180 and v['r_frame_rate']=='4/1'and v['avg_frame_rate']=='4/1'and int(v['nb_read_frames'])==10 and v['pix_fmt']=='yuv420p'and abs(float(p['format']['duration'])-2.5)<.001
 pts=[float(x['best_effort_timestamp_time'])for x in p['frames']];dur=[float(x.get('duration_time',x.get('pkt_duration_time')))for x in p['frames']];assert pts==[i/4 for i in range(10)] and dur==[.25]*10
 b=subprocess.check_output(['ffmpeg','-hide_banner','-loglevel','error','-i',str(mp),'-map','0:v:0','-fps_mode','passthrough','-f','rawvideo','-pix_fmt','rgb24','-threads','1','-']);assert len(b)==10*320*180*3;dec=np.frombuffer(b,dtype=np.uint8).reshape(10,180,320,3);assert len({H(x.tobytes())for x in dec})==10
 stats=[]
 for i,(x,y)in enumerate(zip(frames,dec)):
  delta=x.astype(float)-y.astype(float);mae=float(np.abs(delta).mean());mse=float((delta*delta).mean());psnr=math.inf if not mse else 10*math.log10(255**2/mse);assert mae<=8 and psnr>=28,('quality transport HOLD',i,mae,psnr)
  allmae=[float(np.abs(z0.astype(float)-y.astype(float)).mean())for z0 in frames];assert int(np.argmin(allmae))==i and sum(v0==min(allmae)for v0 in allmae)==1,'decoded source order ambiguous'
  stats.append(dict(frame=i,nativeSHA=r['frames'][i]['sha256'],decodedRGBSHA=H(y.tobytes()),meanAbsRGBDelta=mae,PSNRdB=psnr,nearestSourceIndex=int(np.argmin(allmae)),nearestOtherMAE=min(v0 for j,v0 in enumerate(allmae)if j!=i),timestamp=pts[i],duration=dur[i]))
 receipt.update(terminal='CAPTURED_B2_NATIVE_PILOT_SILENT_MP4_INTEGRITY_PASS_ONLY',mp4SHA=H(mp.read_bytes()),mp4Bytes=mp.stat().st_size,nativeFrames=10,decodedFrames=10,durationSeconds=2.5,fps=4,resolution=[320,180],samples=32,noAudio=True,interpolatedFrames=0,frames=stats,maxMAE=max(x['meanAbsRGBDelta']for x in stats),minPSNR=min(x['PSNRdB']for x in stats),scope='actual B2 10 native frames local browse diagnostic only; no checkout/exterior/production/final visual/smoothness/in-app admission');rec();print(receipt['terminal'])
except Exception as e:
 import traceback;receipt['failure']=str(e);receipt['traceback']=traceback.format_exc();rec();raise
