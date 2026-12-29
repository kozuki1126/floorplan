"""W1 frame0 genuine 96spp Cycles guide capture only; no denoise/filter inside Blender."""
from pathlib import Path as P
import hashlib,ast,os,shutil,json
H=lambda b:hashlib.sha256(b).hexdigest()
mem=int(next(x.split()[1]for x in P('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')))
assert mem>=4500000 and shutil.disk_usage('/tmp').free>=50*1024**2,'same W1 pre-import memory/disk budget'
assert not os.environ.get('ATELIER_W1_RESUME_RECEIPT_SHA')
REF=P('/tmp/atelier-w1-frame0-linear192-v2-actual')
assert H((REF/'receipt.json').read_bytes())=='d8ee662f155502c4956d4e646d627d00af0868418702e4b6bc1cb53ae6d650ee'
assert H((REF/'independent.json').read_bytes())=='2f6cd258bfbf7776a84c6bf2a853ba908d9e42794f68917d4eb12b4f475bf61b'
assert H((REF/'A0.png').read_bytes())=='81562d5337761e1956e5b684418d471f5ce03087aa3c06484f9710e4c39071f2'
assert H((REF/'A0.exr').read_bytes())=='7a5b3a7e682f8063fa75f429cec1f5367b596ceeb4388f5364acc2f23af06f52'
assert H((REF/'B192.png').read_bytes())=='05926710f5e748d091e9cd2b63cb77fdb092c4af011541bbb76b9e07af328739'
assert H((REF/'B192.exr').read_bytes())=='80d3fea4808cc1cf26198b7e67bf614f34ef6fd2b2aa529722b297da5d920714'
PILOT=P('/tmp/atelier-right2-successor-w1-v1-actual')
ref=os.environ.get('ATELIER_W1_REFERENCE_RECEIPT_SHA','');assert ref=='4a324b8d92280e3262e78fe1ff24f84e6ec209bc94c72547db96b56a46c97d87'
rb=(PILOT/'receipt.json').read_bytes();assert H(rb)==ref;hist=json.loads(rb);assert hist['terminal']=='CAPTURED_ALL_8_W1_RIGHT2_SUCCESSOR_FRAMES_PENDING_INDEPENDENT_ENCODE_AND_VISUAL_REVIEW' and [x['frame']for x in hist['frames']]==list(range(8)) and hist['sourceTriangleCount']==71516 and hist['staticActualSHA']=='f4a628d4c5fcc4cdfd550ca0f6684ca4a2f10558fa64ec3ffb4e8721f30518e1' and hist['sourcePlanBlob']=='449a2c1c4cb45baf4b9876c16dd986b57d420ee0' and not hist['nativeMutation'] and not hist['qualityAdmission']
PINS={'frame-000000.png':'0e0efbca7e68bf8d197b177e4380ac0caa2f468b030e2c46918162944d9214aa','frame-000000.receipt.json':'9530a2eec5e719b9290d038c28a62ff4906515608dc07fa4f46f574db959cfbc','static-proof.json':'f4a628d4c5fcc4cdfd550ca0f6684ca4a2f10558fa64ec3ffb4e8721f30518e1','successor-owners.npz':'12aea56c927905b94eab4315db5980228f9d675a1a4df80ed42fd04cde1632f1'}
assert all(H((PILOT/k).read_bytes())==v for k,v in PINS.items())
assert hist['frames'][0]['sha256']==PINS['frame-000000.png'] and hist['frames'][0]['receiptSHA']==PINS['frame-000000.receipt.json']
for x in hist['frames']:
 assert H((PILOT/x['file']).read_bytes())==x['sha256'] and H((PILOT/x['receiptFile']).read_bytes())==x['receiptSHA'] and x['sourceImagesExact'] and x['sourceFingerprintUnchanged']
assert H(P('/tmp/atelier-c2-frame3-linear192-v1-actual/independent.json').read_bytes())=='8d3e01fe83828b3fc7191462dcbd8690be2fa35d3380262bc9d88bca90bb8f26'
assert H(P('/tmp/atelier-c2-frame3-sampling96-v1-actual/independent.json').read_bytes())=='fe5bd5d4807bf57b5ebcf726bdabc0b6c796f5fac73f13ee809b2e7c282f16dd'
p=P('/tmp/atelier-right2-successor-v1/preview-w1.py');source=p.read_bytes();assert H(source)=='fce7594b746e8454ba9f431e09eb224b35f44f3b4ea7ab70ab39621b03378dad'
s=source.decode()
def replace(a,b):
 global s
 assert s.count(a)==1,(a[:80],s.count(a));s=s.replace(a,b,1)
replace("OUT=P('/tmp/atelier-right2-successor-w1-v1-actual')","OUT=P('/tmp/atelier-w1-frame0-guides96-v1-actual')")
a=s.index("  r.update(dict(terminal='W1_PILOT_CAPTURE_IN_PROGRESS'")
b=s.index("  r['terminal']='CAPTURED_ALL_8_W1_RIGHT2_SUCCESSOR_FRAMES_PENDING_INDEPENDENT_ENCODE_AND_VISUAL_REVIEW';rec(r)",a)+len("  r['terminal']='CAPTURED_ALL_8_W1_RIGHT2_SUCCESSOR_FRAMES_PENDING_INDEPENDENT_ENCODE_AND_VISUAL_REVIEW';rec(r)")
tail=r"""  import resource,threading
  need(not resume and not priorFrames,'fresh output only')
  hroot=P('/tmp/atelier-right2-successor-w1-v1-actual');hsha=os.environ['ATELIER_W1_REFERENCE_RECEIPT_SHA'];hrec=json.loads(read(hroot/'receipt.json',hsha))
  prev=json.loads(read(hroot/'frame-000000.receipt.json','9530a2eec5e719b9290d038c28a62ff4906515608dc07fa4f46f574db959cfbc'));read(hroot/'frame-000000.png','0e0efbca7e68bf8d197b177e4380ac0caa2f468b030e2c46918162944d9214aa')
  need(hrec['terminal']=='CAPTURED_ALL_8_W1_RIGHT2_SUCCESSOR_FRAMES_PENDING_INDEPENDENT_ENCODE_AND_VISUAL_REVIEW' and hrec['sourceTriangleCount']==full[3]==71516 and prev['pose']==wide[0]['pose'] and prev['ownerDigest']==wide[0]['ownerDigest'],'exact historical frame0 and source')
  read(hroot/'successor-owners.npz',result2['maskSHA256'])
  r.update(terminal='W1_FRAME0_GUIDES96_V1_IN_PROGRESS',frameIndex=0,referenceW1ReceiptSHA=hsha,staticActualSHA=staticSHA,maskSHA=result2['maskSHA256'],historicalFrameSHA=prev['sha256'],historicalFrameReceiptSHA='9530a2eec5e719b9290d038c28a62ff4906515608dc07fa4f46f574db959cfbc',sourcePlanBlob='449a2c1c4cb45baf4b9876c16dd986b57d420ee0',sourceCurrentRight2='afe896e7e6b154d3453caebaf28bf918136d91ee',sourceTriangleCount=full[3],resolution=[320,180],sampleSequence=[96],sourceW1Convergence='b273c78ab82d78748a665cc7108b584d425e97bf',guidePolicy={'source':'Cycles Denoising Data','nativeDenoise':False,'sampleCount':96,'seed':17,'passOnly':True},seed=17,noDenoise=True,noAdaptive=True,combinedLinearFloatEXR=True,frames=[],qualityAdmission=False,videoAdmission=False,nativeMutation=False,physicalSupportAdmission=False,priceContribution=0,stockContribution=0,priorC2SamplingHold='9c7a9c3b1dbe204974ea4fdd913242b6aab06908',priorC2Convergence='da5d6813cfce0d35cba4776e433ef9fe8139c5dc',checkoutIncluded=False)
  rec(r);v=plan['wide']['frames'][0];proof=wide[0];runtime=False
  def state_no_samples():
   return dict(camera=list(map(list,cam.matrix_world)),lens=cd.lens,sensor=[cd.sensor_width,cd.sensor_height],clip=[cd.clip_start,cd.clip_end],resolution=[scene.render.resolution_x,scene.render.resolution_y,scene.render.resolution_percentage],renderEngine=scene.render.engine,cyclesDevice=scene.cycles.device,seed=scene.cycles.seed,threads=scene.render.threads,threadMode=scene.render.threads_mode,bounces=[scene.cycles.max_bounces,scene.cycles.diffuse_bounces,scene.cycles.glossy_bounces,scene.cycles.transmission_bounces],denoising=scene.cycles.use_denoising,adaptive=scene.cycles.use_adaptive_sampling,compositing=scene.render.use_compositing,sequencer=scene.render.use_sequencer,filmTransparent=scene.render.film_transparent,color=[scene.view_settings.view_transform,scene.view_settings.exposure,scene.view_settings.gamma],world=tuple(bg.inputs[0].default_value)+(float(bg.inputs[1].default_value),),lights=[lighting(o)for o in oldlights+additions],geometry=geomsig(),right=base.digest(right),rich=base.digest(rich),floor=oak.snap(fm),clamp=[scene.cycles.sample_clamp_direct,scene.cycles.sample_clamp_indirect],border=[scene.render.use_border,scene.render.use_crop_to_border,scene.render.dither_intensity])
  def memory():
   a=int(next(x.split()[1]for x in P('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')))
   b=int(next(x.split()[1]for x in P('/proc/self/status').read_text().splitlines()if x.startswith('VmRSS:')))
   return [a,b]
  for name,n in [('G96',96)]:
   dg,dc,m=dense(v,320,180,runtime);need(np.array_equal(m,wm[0])and H(m.tobytes())==proof['ownerDigest']and list(cam.rotation_quaternion)==proof['quaternion']and base.digest(rich)==exact['addedFingerprint']and base.digest(right)==prior['addedFingerprint'],'actual frame0 pose, owner and composition exact')
   before=state_no_samples();need(before['clamp']==[0,10] and before['border']==[False,False,1],'baseline clamp/dither/full frame unchanged');pre=activecheck(runtime);q0=memory();need(q0[0]>=4194304,'per-arm pre memory >=4GiB')
   if name=='G96':frozen=before
   need(before==frozen,'all non-sampling render state equal before arm')
   scene.cycles.samples=n;guide_layer=scene.view_layers[0];need(not guide_layer.cycles.denoising_store_passes and not scene.cycles.use_denoising,'genuine pass capture only');guide_layer.cycles.denoising_store_passes=True;need(guide_layer.cycles.denoising_store_passes and scene.cycles.samples==n and state_no_samples()==frozen,'pass only, native denoise false')
   p=OUT/(name+'.png');need(not p.exists(),'fresh arm output');scene.render.filepath=str(p);stop=threading.Event();trace=[q0];errors=[]
   def watch():
    while not stop.wait(.25):
     try:trace.append(memory())
     except Exception as exc:errors.append(str(exc));return
   watcher=threading.Thread(target=watch,daemon=True);watcher.start();start=time.monotonic()
   try:
    bpy.ops.render.render(write_still=True);render_seconds=time.monotonic()-start
    render_result_image=bpy.data.images.get('Render Result');need(render_result_image is not None,'same completed Render Result')
    ims=scene.render.image_settings;oldfmt=(ims.file_format,ims.color_mode,ims.color_depth,ims.exr_codec,ims.color_management);need(oldfmt[:3]==('PNG','RGB','8')and oldfmt[4]=='FOLLOW_SCENE','exact original PNG/color policy')
    exr=OUT/(name+'.exr');need(not exr.exists(),'fresh float EXR')
    try:
     ims.file_format='OPEN_EXR_MULTILAYER';ims.color_depth='32';ims.exr_codec='ZIP';need(guide_layer.cycles.denoising_store_passes and not scene.cycles.use_denoising and ims.color_management=='FOLLOW_SCENE','genuine multilayer FLOAT ZIP');render_result_image.save_render(str(exr),scene=scene)
    finally:
     ims.file_format=oldfmt[0];ims.color_mode=oldfmt[1];ims.color_depth=oldfmt[2];ims.exr_codec=oldfmt[3]
    need((ims.file_format,ims.color_mode,ims.color_depth,ims.exr_codec,ims.color_management)==oldfmt and exr.exists()and guide_layer.cycles.denoising_store_passes and not scene.cycles.use_denoising,'same Render Result guide EXR/PNG restoration');guide_layer.cycles.denoising_store_passes=False;need(not guide_layer.cycles.denoising_store_passes,'exact guide setting restored')
   finally:stop.set();watcher.join();trace.append(memory())
   elapsed=time.monotonic()-start;runtime=True;need(not errors and len(trace)>=3,'memory sampling complete');need(p.exists(),'actual arm PNG');sha=H(p.read_bytes());size=p.stat().st_size;pngcheck(p,sha,size)
   need(scene.cycles.samples==n and state_no_samples()==frozen,'all non-sampling render states exact post arm');scene.cycles.samples=32
   dg1,dc1,m1=dense(v,320,180,True);need(np.array_equal(m1,wm[0])and dg1==proof['denseGroups']and dc1==proof['denseRoleCounts']and base.digest(rich)==exact['addedFingerprint']and base.digest(right)==prior['addedFingerprint'],'post arm owner/source exact')
   post=activecheck(True);need(pre['sourceImagesExact']and post['sourceImagesExact']and post['runtimeOnly'],'source imagery exact post arm')
   read(GLB,GS);read(RAW,RS);read(FINAL,fsha);read(S/'candidate-private-native-v2.floorplan.json',NS);read(device,dsha);gitread(P('/tmp/atelier-right2-rich-v1/mesh-recipe.json'),'a2a47f730c0257b397bfa59abdcea2bd1d176a3c')
   row=dict(arm=name,file=p.name,samples=n,seconds=render_seconds,captureSeconds=elapsed,exrFile=exr.name,exrSHA=H(exr.read_bytes()),exrBytes=exr.stat().st_size,exrSameRenderResult=True,sha256=sha,bytes=size,ownerDigest=proof['ownerDigest'],stateDigest=H(json.dumps(frozen,sort_keys=True,default=str).encode()),sourceImagesExact=True,sourceFingerprintUnchanged=True,memAvailableBeforeKiB=q0[0],memAvailableMinKiB=min(x[0]for x in trace),rssBeforeKiB=q0[1],rssPeakKiB=max(x[1]for x in trace),processHighWaterKiB=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,memoryTrace=trace)
   r['frames'].append(row);r['postRenderInvariant']=post;rec(r)
  need([x['samples']for x in r['frames']]==[96] and len({x['stateDigest']for x in r['frames']})==1,'exact single96 guide pass')
  r['terminal']='CAPTURED_W1_FRAME0_GENUINE_GUIDES96_PENDING_INDEPENDENT';rec(r)"""
s=s[:a]+tail+s[b:]
s=s.replace('HOLD_RIGHT2_SUCCESSOR_W1_PILOT','HOLD_W1_FRAME0_GUIDES96_V1')
assert s.count('bpy.ops.render.render(write_still=True)')==2
ast.parse(s)
exec(compile(s,'<W1-frame0-guides96-wrapper>','exec'),{'__name__':'__main__'})
