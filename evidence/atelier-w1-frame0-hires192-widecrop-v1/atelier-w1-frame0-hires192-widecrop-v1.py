"""W1 frame0 true spatial resolution diagnostic: full320 A0/A1 and 1280x720 same-camera ROI B, all192."""
from pathlib import Path as P
import hashlib,ast,os,shutil,json
H=lambda b:hashlib.sha256(b).hexdigest()
mem=int(next(x.split()[1]for x in P('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')))
assert mem>=4500000 and shutil.disk_usage('/tmp').free>=50*1024**2,'same W1 pre-import memory/disk budget'
assert not os.environ.get('ATELIER_W1_RESUME_RECEIPT_SHA')
OLD=P('/tmp/atelier-w1-frame0-hires192-crop-v1-actual')
assert H((OLD/'receipt.json').read_bytes())=='4d57ed6157f776189102f1798b4fb6c312960d854e5f22d5f61ac2ffa8e2359e'
assert H((OLD/'independent.json').read_bytes())=='24d408fbdcffafae860b633b4af03ef5c5924765ec338840eef0c36c6d3f9b29'
assert json.loads((OLD/'independent.json').read_bytes())['terminal']=='HOLD_W1_FRAME0_HIRES192_CROP_LOCAL_DETAIL'
assert H((OLD/'hires-crop-owner.npy').read_bytes())=='767623da348d19366c3bd93704aa0ecad5dd5c1185b07e58140066401afaa17e'
R192=P('/tmp/atelier-w1-frame0-linear192-v2-actual')
assert H((R192/'receipt.json').read_bytes())=='d8ee662f155502c4956d4e646d627d00af0868418702e4b6bc1cb53ae6d650ee'
assert H((R192/'independent.json').read_bytes())=='2f6cd258bfbf7776a84c6bf2a853ba908d9e42794f68917d4eb12b4f475bf61b'
assert H((R192/'B192.png').read_bytes())=='05926710f5e748d091e9cd2b63cb77fdb092c4af011541bbb76b9e07af328739'
assert H((R192/'B192.exr').read_bytes())=='80d3fea4808cc1cf26198b7e67bf614f34ef6fd2b2aa529722b297da5d920714'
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
replace("OUT=P('/tmp/atelier-right2-successor-w1-v1-actual')","OUT=P('/tmp/atelier-w1-frame0-hires192-widecrop-v1-actual')")
a=s.index("  r.update(dict(terminal='W1_PILOT_CAPTURE_IN_PROGRESS'")
b=s.index("  r['terminal']='CAPTURED_ALL_8_W1_RIGHT2_SUCCESSOR_FRAMES_PENDING_INDEPENDENT_ENCODE_AND_VISUAL_REVIEW';rec(r)",a)+len("  r['terminal']='CAPTURED_ALL_8_W1_RIGHT2_SUCCESSOR_FRAMES_PENDING_INDEPENDENT_ENCODE_AND_VISUAL_REVIEW';rec(r)")
tail=r"""  import resource,threading
  need(not resume and not priorFrames,'fresh output only')
  hroot=P('/tmp/atelier-right2-successor-w1-v1-actual');hsha=os.environ['ATELIER_W1_REFERENCE_RECEIPT_SHA'];hrec=json.loads(read(hroot/'receipt.json',hsha))
  prev=json.loads(read(hroot/'frame-000000.receipt.json','9530a2eec5e719b9290d038c28a62ff4906515608dc07fa4f46f574db959cfbc'));read(hroot/'frame-000000.png','0e0efbca7e68bf8d197b177e4380ac0caa2f468b030e2c46918162944d9214aa')
  need(hrec['terminal']=='CAPTURED_ALL_8_W1_RIGHT2_SUCCESSOR_FRAMES_PENDING_INDEPENDENT_ENCODE_AND_VISUAL_REVIEW' and hrec['sourceTriangleCount']==full[3]==71516 and prev['pose']==wide[0]['pose'] and prev['ownerDigest']==wide[0]['ownerDigest'],'exact historical frame0 and source')
  read(hroot/'successor-owners.npz',result2['maskSHA256'])
  r.update(terminal='W1_FRAME0_HIRES192_WIDECROP_V1_IN_PROGRESS',frameIndex=0,referenceW1ReceiptSHA=hsha,staticActualSHA=staticSHA,maskSHA=result2['maskSHA256'],historicalFrameSHA=prev['sha256'],historicalFrameReceiptSHA='9530a2eec5e719b9290d038c28a62ff4906515608dc07fa4f46f574db959cfbc',sourcePlanBlob='449a2c1c4cb45baf4b9876c16dd986b57d420ee0',sourceCurrentRight2='afe896e7e6b154d3453caebaf28bf918136d91ee',sourceTriangleCount=full[3],resolutionSequence=[[320,180],[1280,720],[320,180]],cropXYXY=[1080,360,1280,630],cropOutput=[200,270],sampleSequence=[192,192,192],historical192PNG='05926710f5e748d091e9cd2b63cb77fdb092c4af011541bbb76b9e07af328739',historical192EXR='80d3fea4808cc1cf26198b7e67bf614f34ef6fd2b2aa529722b297da5d920714',seed=17,noDenoise=True,noAdaptive=True,combinedLinearFloatEXR=True,frames=[],qualityAdmission=False,videoAdmission=False,nativeMutation=False,physicalSupportAdmission=False,priceContribution=0,stockContribution=0,priorC2SamplingHold='9c7a9c3b1dbe204974ea4fdd913242b6aab06908',priorC2Convergence='da5d6813cfce0d35cba4776e433ef9fe8139c5dc',checkoutIncluded=False)
  rec(r);v=plan['wide']['frames'][0];proof=wide[0];runtime=False
  # Source geometry-only high-res ray projection. No zoom; same camera 16:9.
  dg0,dc0,m0=dense(v,320,180);need(np.array_equal(m0,wm[0]),'baseline source owner exact');ren=scene.render;oldBounds=[ren.border_min_x,ren.border_max_x,ren.border_min_y,ren.border_max_y]
  def set_crop():
   ren.resolution_x=1280;ren.resolution_y=720;ren.resolution_percentage=100;ren.use_border=True;ren.use_crop_to_border=True;ren.border_min_x=.84375;ren.border_max_x=1.0;ren.border_min_y=.125;ren.border_max_y=.5
   need([ren.border_min_x,ren.border_max_x,ren.border_min_y,ren.border_max_y]==[.84375,1.0,.125,.5],'binary exact render-region coordinates')
  def restore_crop():
   ren.resolution_x=320;ren.resolution_y=180;ren.resolution_percentage=100;ren.use_border=False;ren.use_crop_to_border=False;ren.border_min_x,ren.border_max_x,ren.border_min_y,ren.border_max_y=oldBounds
  fr0=cd.view_frame(scene=scene);set_crop();fr=cd.view_frame(scene=scene)
  X=[q.x/-q.z for q in fr];Y=[q.y/-q.z for q in fr];X0=[q.x/-q.z for q in fr0];Y0=[q.y/-q.z for q in fr0]
  need(max(abs(a-b)for a,b in zip([min(X),max(X),min(Y),max(Y)],[min(X0),max(X0),min(Y0),max(Y0)]))<2e-6,'same 16:9 camera frustum no zoom')
  matw=cam.matrix_world.to_3x3();eye=cam.matrix_world.translation;mask=np.zeros((270,200),np.uint16)
  for iy,y in enumerate(range(360,630)):
   for ix,x in enumerate(range(1080,1280)):
    dr=matw@Vector((min(X)+(x+.5)*(max(X)-min(X))/1280,max(Y)-(y+.5)*(max(Y)-min(Y))/720,-1));pp,nn,ii,dd=full[0].ray_cast(eye,dr.normalized(),100)
    if pp is not None:mask[iy,ix]=lookup[full[1][ii]]
  need(not np.any(mask==0),'all crop source rays known')
  oldmaskfile=P('/tmp/atelier-w1-frame0-hires192-crop-v1-actual/hires-crop-owner.npy')
  oldmask=np.load(oldmaskfile,allow_pickle=False);need(H(oldmaskfile.read_bytes())=='767623da348d19366c3bd93704aa0ecad5dd5c1185b07e58140066401afaa17e'and oldmask.shape==(270,160)and np.array_equal(mask[:,:160],oldmask),'exact old HOLD owner crop subset; no source drift')
  coat=lookup['CG_ONLY_ATELIER_RIGHT2_COAT_cloth'];east=lookup['wall-atelier-facility-east-reference'];edgeSourceRows=[]
  for y in range(40,120):
   xx=np.where(mask[y]==coat)[0]
   if len(xx):
    x=int(xx[-1])+1
    if x+28<mask.shape[1]and x>=28 and mask[y,x]==east:edgeSourceRows.append(y)
  need(len(edgeSourceRows)>=60,'same predeclared 60 coat edge source rows before expensive render')
  r['wideCropOwnerPreflight']={'priorHOLD':'fd354326935661298a33c257ced93261e6c1d9e3','priorOwnerSHA':'767623da348d19366c3bd93704aa0ecad5dd5c1185b07e58140066401afaa17e','priorSubsetExact':True,'targetRows':80,'validRows':edgeSourceRows,'minCount':60,'horizontalSampleMarginPx':28,'cropExtensionRightPx':40}

  cnt={k:int(np.sum(mask==i))for k,i in lookup.items()};subject={k:{'lowFull320':dc0.get(k,0),'highCrop1280':cnt.get(k,0)}for k in lookup if k.startswith('CG_ONLY_ATELIER_RIGHT2_')};need(all(subject[k]['highCrop1280']>0 for k in ('CG_ONLY_ATELIER_RIGHT2_COAT_cloth','CG_ONLY_ATELIER_RIGHT2_JACKET_cloth')),'rich garment source subjects in crop')
  for k,p0 in proof['projection'].items():
   if k in ('JACKET','COAT'):
    x0,y0,x1,y1=[2*a for a in p0['bboxPx']];need(1080<=x0<x1<=1280 and 360<=y0<y1<=630,'both full rich garment projections inside crop')
  file=OUT/'hires-crop-owner.npy';np.save(file,mask,allow_pickle=False);r['hiresOwner']={'sha256':H(file.read_bytes()),'rawDigest':H(mask.tobytes()),'sourceSubjectCounts':subject,'cropXYXY':[1080,360,1280,630],'cropPixels':mask.size,'sameFrustum':True};restore_crop();activecheck();need(np.array_equal(dense(v,320,180)[2],wm[0]),'baseline camera restored');rec(r)
  def state_no_samples():
   return dict(camera=list(map(list,cam.matrix_world)),lens=cd.lens,sensor=[cd.sensor_width,cd.sensor_height],clip=[cd.clip_start,cd.clip_end],resolution=[scene.render.resolution_x,scene.render.resolution_y,scene.render.resolution_percentage],renderEngine=scene.render.engine,cyclesDevice=scene.cycles.device,seed=scene.cycles.seed,threads=scene.render.threads,threadMode=scene.render.threads_mode,bounces=[scene.cycles.max_bounces,scene.cycles.diffuse_bounces,scene.cycles.glossy_bounces,scene.cycles.transmission_bounces],denoising=scene.cycles.use_denoising,adaptive=scene.cycles.use_adaptive_sampling,compositing=scene.render.use_compositing,sequencer=scene.render.use_sequencer,filmTransparent=scene.render.film_transparent,color=[scene.view_settings.view_transform,scene.view_settings.exposure,scene.view_settings.gamma],world=tuple(bg.inputs[0].default_value)+(float(bg.inputs[1].default_value),),lights=[lighting(o)for o in oldlights+additions],geometry=geomsig(),right=base.digest(right),rich=base.digest(rich),floor=oak.snap(fm),clamp=[scene.cycles.sample_clamp_direct,scene.cycles.sample_clamp_indirect],border=[scene.render.use_border,scene.render.use_crop_to_border,scene.render.dither_intensity],borderBounds=[scene.render.border_min_x,scene.render.border_max_x,scene.render.border_min_y,scene.render.border_max_y])
  def memory():
   a=int(next(x.split()[1]for x in P('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')))
   b=int(next(x.split()[1]for x in P('/proc/self/status').read_text().splitlines()if x.startswith('VmRSS:')))
   return [a,b]
  for name,n in [('A0',192),('B-hires',192),('A1',192)]:
   dg,dc,m=dense(v,320,180,runtime);need(np.array_equal(m,wm[0])and H(m.tobytes())==proof['ownerDigest']and list(cam.rotation_quaternion)==proof['quaternion']and base.digest(rich)==exact['addedFingerprint']and base.digest(right)==prior['addedFingerprint'],'actual frame0 pose, owner and composition exact')
   before=state_no_samples();need(before['clamp']==[0,10] and before['border']==[False,False,1],'baseline clamp/dither/full frame unchanged');pre=activecheck(runtime);q0=memory();need(q0[0]>=4194304,'per-arm pre memory >=4GiB')
   if name=='A0':frozen=before
   need(before==frozen,'all non-sampling render state equal before arm')
   if name=='B-hires':set_crop()
   state=state_no_samples();need(all(state[k]==frozen[k]for k in state if k not in ('resolution','border','borderBounds')),'same camera/lights/geometry/materials; only output resolution/region differs');scene.cycles.samples=n;need(scene.cycles.samples==192,'fixed high sample count')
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
     ims.file_format='OPEN_EXR';ims.color_mode='RGB';ims.color_depth='32';ims.exr_codec='ZIP';need(ims.color_management=='FOLLOW_SCENE','same native EXR color policy');render_result_image.save_render(str(exr),scene=scene)
    finally:
     ims.file_format=oldfmt[0];ims.color_mode=oldfmt[1];ims.color_depth=oldfmt[2];ims.exr_codec=oldfmt[3]
    need((ims.file_format,ims.color_mode,ims.color_depth,ims.exr_codec,ims.color_management)==oldfmt and exr.exists(),'same Render Result EXR and exact PNG restoration')
   finally:stop.set();watcher.join();trace.append(memory())
   elapsed=time.monotonic()-start;runtime=True;need(not errors and len(trace)>=3,'memory sampling complete');need(p.exists(),'actual arm PNG');sha=H(p.read_bytes());size=p.stat().st_size;bp=read(p,sha);need(bp[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>II',bp[16:24])==((200,270)if name=='B-hires'else(320,180)),'exact actual output dimensions')
   need(scene.cycles.samples==192 and state_no_samples()==state,'exact arm render states post');restore_crop();need(state_no_samples()==frozen,'exact full320 resolution/border inverse');scene.cycles.samples=32
   dg1,dc1,m1=dense(v,320,180,True);need(np.array_equal(m1,wm[0])and dg1==proof['denseGroups']and dc1==proof['denseRoleCounts']and base.digest(rich)==exact['addedFingerprint']and base.digest(right)==prior['addedFingerprint'],'post arm owner/source exact')
   post=activecheck(True);need(pre['sourceImagesExact']and post['sourceImagesExact']and post['runtimeOnly'],'source imagery exact post arm')
   read(GLB,GS);read(RAW,RS);read(FINAL,fsha);read(S/'candidate-private-native-v2.floorplan.json',NS);read(device,dsha);gitread(P('/tmp/atelier-right2-rich-v1/mesh-recipe.json'),'a2a47f730c0257b397bfa59abdcea2bd1d176a3c')
   row=dict(arm=name,file=p.name,samples=n,highResolutionCrop=name=='B-hires',armStateDigest=H(json.dumps(state,sort_keys=True,default=str).encode()),seconds=render_seconds,captureSeconds=elapsed,exrFile=exr.name,exrSHA=H(exr.read_bytes()),exrBytes=exr.stat().st_size,exrSameRenderResult=True,sha256=sha,bytes=size,ownerDigest=proof['ownerDigest'],stateDigest=H(json.dumps(frozen,sort_keys=True,default=str).encode()),sourceImagesExact=True,sourceFingerprintUnchanged=True,memAvailableBeforeKiB=q0[0],memAvailableMinKiB=min(x[0]for x in trace),rssBeforeKiB=q0[1],rssPeakKiB=max(x[1]for x in trace),processHighWaterKiB=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,memoryTrace=trace)
   r['frames'].append(row);r['postRenderInvariant']=post;rec(r)
  need([x['samples']for x in r['frames']]==[192,192,192] and len({x['stateDigest']for x in r['frames']})==1,'exact A0/B-hires/A1 192 only')
  r['terminal']='CAPTURED_W1_FRAME0_HIRES192_WIDECROP_ABA_PENDING_INDEPENDENT';rec(r)"""
s=s[:a]+tail+s[b:]
s=s.replace('HOLD_RIGHT2_SUCCESSOR_W1_PILOT','HOLD_W1_FRAME0_HIRES192_WIDECROP_V1')
assert s.count('bpy.ops.render.render(write_still=True)')==2
ast.parse(s)
exec(compile(s,'<W1-frame0-hires192-widecrop-wrapper>','exec'),{'__name__':'__main__'})
