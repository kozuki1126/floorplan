"""C2 frame3 32/96/32 only; preserve prior source verification; root Blender execution."""
from pathlib import Path as P
import hashlib,ast,os,shutil
H=lambda b:hashlib.sha256(b).hexdigest()
mem=int(next(x.split()[1]for x in P('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')))
assert mem>=4500000 and shutil.disk_usage('/tmp').free>=50*1024**2,'pre-import same memory/disk gate as C2'
assert not os.environ.get('ATELIER_PILOT_RESUME_RECEIPT_SHA') and os.environ.get('ATELIER_PILOT_STATIC_SHA')=='90fe2af8698ae154225d13807390ab8a1577718508e5753495560059b2e74f06'
PILOT=P('/tmp/atelier-short-pilot-v2-actual')
PINS={'receipt.json':'44c1e26fdb357f50ef672e6e6f04da42f434046621820cf96b27f16fab365a05','pilot-owners.npz':'bafb9fa852c5343b0de12f18da8ce9d6b758d4ba541ac8569abc2d3729a74bfe','static-proof.json':'90fe2af8698ae154225d13807390ab8a1577718508e5753495560059b2e74f06','frame-000003.png':'c624d3fbb3b6e17350b9f74d98bb62703dc2f6d942e45d40d7d00cfde3d6e55d','frame-000003.receipt.json':'de17596789322c2adabb895d5875393a2c8968d64d7064561c691e1155e25769'}
assert all(H((PILOT/k).read_bytes())==v for k,v in PINS.items())
p=P('/tmp/atelier-short-pilot-v2/preview.py');source=p.read_bytes();assert H(source)=='8f309ac69d301b87e02c45a9c1237de7aed3abdf8380dce373129ba09cc9673a'
s=source.decode()
def replace(a,b):
 global s
 assert s.count(a)==1,(a[:80],s.count(a));s=s.replace(a,b,1)
replace("OUT=P('/tmp/atelier-short-pilot-v2-actual')","OUT=P('/tmp/atelier-c2-frame3-sampling96-v1-actual')")
replace('HOLD_ATELIER_SHORT_PILOT_V2','HOLD_C2_FRAME3_SAMPLING96_V1') if s.count('HOLD_ATELIER_SHORT_PILOT_V2')==1 else None
# Retain all prior C2 source math, exact static proof and owner map code. Replace only the render-loop tail.
a=s.index("  r.update(dict(terminal='PILOT_CAPTURE_IN_PROGRESS'")
b=s.index("  r['terminal']='CAPTURED_ALL_8_ATELIER_SHORT_PILOT_V2_C2_FRAMES_PENDING_INDEPENDENT_VIDEO_ENCODE_AND_VISUAL_REVIEW';rec(r)",a)+len("  r['terminal']='CAPTURED_ALL_8_ATELIER_SHORT_PILOT_V2_C2_FRAMES_PENDING_INDEPENDENT_VIDEO_ENCODE_AND_VISUAL_REVIEW';rec(r)")
tail=r"""  import resource,threading
  need(not resume and not priorFrames,'fresh only; no prior-output reuse')
  hroot=P('/tmp/atelier-short-pilot-v2-actual')
  hrec=json.loads(read(hroot/'receipt.json','44c1e26fdb357f50ef672e6e6f04da42f434046621820cf96b27f16fab365a05'))
  prev=json.loads(read(hroot/'frame-000003.receipt.json','de17596789322c2adabb895d5875393a2c8968d64d7064561c691e1155e25769'))
  read(hroot/'frame-000003.png','c624d3fbb3b6e17350b9f74d98bb62703dc2f6d942e45d40d7d00cfde3d6e55d')
  need(hrec['terminal']=='CAPTURED_ALL_8_ATELIER_SHORT_PILOT_V2_C2_FRAMES_PENDING_INDEPENDENT_VIDEO_ENCODE_AND_VISUAL_REVIEW' and hrec['staticActualSHA']==staticSHA and hrec['sourceTriangleCount']==newtree[3]==68276 and prev['pose']==proof[3]['pose'] and prev['ownerDigest']==proof[3]['ownerDigest'],'exact historical C2 frame3')
  read(hroot/'pilot-owners.npz',result['maskSHA256'])
  r.update(terminal='C2_FRAME3_SAMPLING96_V1_IN_PROGRESS',frameIndex=3,staticActualSHA=staticSHA,maskSHA=result['maskSHA256'],historicalFrameSHA=prev['sha256'],historicalFrameReceiptSHA='de17596789322c2adabb895d5875393a2c8968d64d7064561c691e1155e25769',sourcePlanBlob='fa8b3c3da72ef38ba4c96a685888ac4213a2615e',sourceTriangleCount=newtree[3],resolution=[320,180],sampleSequence=[32,96,32],seed=17,noDenoise=True,noAdaptive=True,frames=[],qualityAdmission=False,videoAdmission=False,nativeMutation=False,physicalSupportAdmission=False,priceContribution=0,stockContribution=0)
  rec(r)
  v=plan['frames'][3];pv=proof[3];runtime=False
  def state_no_samples():
   return dict(camera=list(map(list,cam.matrix_world)),lens=cd.lens,sensor=[cd.sensor_width,cd.sensor_height],clip=[cd.clip_start,cd.clip_end],resolution=[scene.render.resolution_x,scene.render.resolution_y,scene.render.resolution_percentage],renderEngine=scene.render.engine,cyclesDevice=scene.cycles.device,seed=scene.cycles.seed,threads=scene.render.threads,threadMode=scene.render.threads_mode,bounces=[scene.cycles.max_bounces,scene.cycles.diffuse_bounces,scene.cycles.glossy_bounces,scene.cycles.transmission_bounces],denoising=scene.cycles.use_denoising,adaptive=scene.cycles.use_adaptive_sampling,compositing=scene.render.use_compositing,sequencer=scene.render.use_sequencer,filmTransparent=scene.render.film_transparent,color=[scene.view_settings.view_transform,scene.view_settings.exposure,scene.view_settings.gamma],world=tuple(bg.inputs[0].default_value)+(float(bg.inputs[1].default_value),),lights=[lighting(o)for o in oldlights+additions],geometry=geomsig(),right=base.digest(right),floor=oak.snap(fm))
  def memory():
   a=int(next(x.split()[1]for x in P('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')))
   b=int(next(x.split()[1]for x in P('/proc/self/status').read_text().splitlines()if x.startswith('VmRSS:')))
   return [a,b]
  for name,n in [('A0',32),('B96',96),('A1',32)]:
   m=dense_pilot(v,runtime);need(np.array_equal(m,denseMasks[3]) and H(m.tobytes())==pv['ownerDigest'] and list(cam.rotation_quaternion)==pv['quaternion'] and base.digest(right)==prior['addedFingerprint'],'same actual frame3 pose and source owners')
   before=state_no_samples();pre=activecheck(runtime);q0=memory();need(q0[0]>=4194304,'per-arm MemAvailable >=4GiB before rendering')
   if name=='A0':frozen=before
   need(before==frozen,'all non-sampling render state equal before arm')
   scene.cycles.samples=n;need(scene.cycles.samples==n and state_no_samples()==frozen,'sampling count only')
   p=OUT/(name+'.png');need(not p.exists(),'fresh arm output');scene.render.filepath=str(p)
   stop=threading.Event();trace=[q0];errors=[]
   def watch():
    while not stop.wait(.25):
     try:trace.append(memory())
     except Exception as exc:errors.append(str(exc));return
   watcher=threading.Thread(target=watch,daemon=True);watcher.start();start=time.monotonic()
   try:bpy.ops.render.render(write_still=True)
   finally:stop.set();watcher.join();trace.append(memory())
   elapsed=time.monotonic()-start;runtime=True
   need(not errors and len(trace)>=3,'memory sampling trace complete');need(p.exists(),'actual arm PNG output');sha=H(p.read_bytes());size=p.stat().st_size;pngcheck(p,sha,size)
   need(scene.cycles.samples==n and state_no_samples()==frozen,'all non-sampling render state equal after arm')
   scene.cycles.samples=32
   need(np.array_equal(dense_pilot(v,True),denseMasks[3]) and base.digest(right)==prior['addedFingerprint'],'post-arm exact owner and geometry/material source')
   post=activecheck(True);need(pre['sourceImagesExact'] and post['sourceImagesExact'] and post['runtimeOnly'],'source imagery exact post arm')
   read(GLB,GS);read(RAW,RS);read(FINAL,fsha);read(S/'candidate-private-native-v2.floorplan.json',NS);read(device,dsha)
   row=dict(arm=name,file=p.name,samples=n,seconds=elapsed,sha256=sha,bytes=size,ownerDigest=pv['ownerDigest'],stateDigest=H(json.dumps(frozen,sort_keys=True,default=str).encode()),sourceImagesExact=True,sourceFingerprintUnchanged=True,memAvailableBeforeKiB=q0[0],memAvailableMinKiB=min(x[0]for x in trace),rssBeforeKiB=q0[1],rssPeakKiB=max(x[1]for x in trace),processHighWaterKiB=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,memoryTrace=trace)
   r['frames'].append(row);r['postRenderInvariant']=post;rec(r)
  need([x['samples']for x in r['frames']]==[32,96,32] and len({x['stateDigest']for x in r['frames']})==1,'exact A0/B96/A1 sampling sequence')
  r['terminal']='CAPTURED_C2_FRAME3_SAMPLING96_ABA_PENDING_INDEPENDENT_NOISE_MEMORY_REVIEW';rec(r)"""
s=s[:a]+tail+s[b:]
# Preserve original failure output (renamed scope only).
s=s.replace('HOLD_ATELIER_SHORT_PILOT_V2','HOLD_C2_FRAME3_SAMPLING96_V1')
assert s.count('bpy.ops.render.render(write_still=True)')==2 # inserted call plus original count assertion literal
ast.parse(s)
exec(compile(s,'<C2-frame3-sampling96-ABA-wrapper>','exec'),{'__name__':'__main__'})
