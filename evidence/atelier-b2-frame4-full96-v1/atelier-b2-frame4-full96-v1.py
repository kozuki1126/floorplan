"""B2 frame4 full640 fixed32→96→32; exact prior semantic and historical decoded PNG anchor."""
import pathlib,hashlib,ast,os,json
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
root=P('/tmp/atelier-right2-successor-v1');old=P('/tmp/atelier-right2-successor-b2-v2-preview-actual')
pins={'receipt.json':'d80e258081748298571f5adde7dff65b80368e7367927916ef65b8215145f021','B2-frame4.png':'98742ffde0f51acfd285cb40b5bad62d23600be30f6ec0c1845288cda8e7e29f','b2-frame4-hi-owners.npz':'59c78a721a8ea956e89046daf3b665f81df0650d821cdeb2ff99cb375cdc905f','b2-static-proof.json':'7792af6f83c9b630281cf654b50639ae1112c4571e82b4f0f9644f95b03d0016','b2-static-owners.npz':'cd53192038f957f729ccf8e774b5831981395813ff2bba57fc41e65420fd9107','current-pointer-proof.json':'b6d5b4a3b15a1840d6708eb7b4637058cb529fd77d22ecfa1c4626d4046699b4','prior-pointer-diagnosis.json':'d9321c304555e47a7905e9f19a0f535709a7b83645e10f6c0309263486bef6a7'}
assert all(H((old/k).read_bytes())==v for k,v in pins.items())
h=json.loads((old/'receipt.json').read_bytes());assert h['terminal']=='CAPTURED_B2_FRAME4_ACTUAL_STILL_V2_PENDING_INDEPENDENT_VISUAL_REVIEW'and h['frame']==4 and h['samples']==32 and h['sourceTriangles']==71516 and h['resolution']==[640,360]
assert os.environ.get('B2_DIAG_LOG_SHA')=='be25cd0efac69e358cd96644d6509dc5e59e40a94a1427c7b0233f401b9477c9'and os.environ.get('B2_DIAG_MARKER_SHA')==pins['prior-pointer-diagnosis.json']
raw=(root/'b2-preview-v2.py').read_bytes();assert H(raw)=='bf53e886f4a43de3f9878415144a3d7d431c11865ae1cf91711e5e539821de3d'
s=raw.decode();s=s.replace('/tmp/atelier-right2-successor-b2-v2-preview-actual','/tmp/atelier-b2-frame4-full96-v1-actual').replace('HOLD_B2_ACTUAL_PREVIEW_V2','HOLD_B2_FRAME4_FULL96_V1')
a=s.index("  recB(rr0);p=out/'B2-frame4.png';")
b=s.index(");recB(rr0)'''",a)+len(");recB(rr0)")
tail=r"""  import resource,threading,struct,shutil
  hist=P('/tmp/atelier-right2-successor-b2-v2-preview-actual');hr=json.loads(read(hist/'receipt.json','d80e258081748298571f5adde7dff65b80368e7367927916ef65b8215145f021'))
  need(rr0['canonicalSemanticSourceSHA']==hr['canonicalSemanticSourceSHA']=='48951e1154206eebe98909d6b9c88cebbd54e6845fe524f685b628a105dc1066' and rr0['hiMaskSHA']==hr['hiMaskSHA'] and rr0['hiOwnerDigest']==hr['hiOwnerDigest'] and rr0['lowOwnerDigest']==hr['lowOwnerDigest'] and rr0['pose']==hr['pose'] and rr0['quaternion']==hr['quaternion'] and rr0['richFingerprint']==hr['richFingerprint'] and rr0['rightFingerprint']==hr['rightFingerprint'],'exact B2 historical source, optical and owner anchors')
  rr0.update(terminal='B2_FRAME4_FULL96_V1_IN_PROGRESS',historicalReceiptSHA='d80e258081748298571f5adde7dff65b80368e7367927916ef65b8215145f021',historicalPNG='98742ffde0f51acfd285cb40b5bad62d23600be30f6ec0c1845288cda8e7e29f',sampleSequence=[32,96,32],combinedLinearFloatEXR=True,priorWholeQualityHOLD=True)
  recB(rr0);runtime=False
  def state_no_samples():
   return dict(camera=list(map(list,cam.matrix_world)),lens=cd.lens,sensor=[cd.sensor_width,cd.sensor_height],clip=[cd.clip_start,cd.clip_end],resolution=[scene.render.resolution_x,scene.render.resolution_y,scene.render.resolution_percentage],renderEngine=scene.render.engine,cyclesDevice=scene.cycles.device,seed=scene.cycles.seed,threads=scene.render.threads,threadMode=scene.render.threads_mode,bounces=[scene.cycles.max_bounces,scene.cycles.diffuse_bounces,scene.cycles.glossy_bounces,scene.cycles.transmission_bounces],denoising=scene.cycles.use_denoising,adaptive=scene.cycles.use_adaptive_sampling,compositing=scene.render.use_compositing,sequencer=scene.render.use_sequencer,filmTransparent=scene.render.film_transparent,color=[scene.view_settings.view_transform,scene.view_settings.exposure,scene.view_settings.gamma],world=tuple(bg.inputs[0].default_value)+(float(bg.inputs[1].default_value),),lights=[lighting(o)for o in oldlights+additions],geometry=geomsig(),right=base.digest(right),rich=base.digest(rich),floor=oak.snap(fm),clamp=[scene.cycles.sample_clamp_direct,scene.cycles.sample_clamp_indirect],border=[scene.render.use_border,scene.render.use_crop_to_border,scene.render.dither_intensity])
  def memory():
   return [int(next(q.split()[1]for q in P('/proc/meminfo').read_text().splitlines()if q.startswith('MemAvailable:'))),int(next(q.split()[1]for q in P('/proc/self/status').read_text().splitlines()if q.startswith('VmRSS:')))]
  for name,n in [('A0',32),('B96',96),('A1',32)]:
   _,hc0,hm0=dense(v,640,360,runtime);need(np.array_equal(hm0,hm)and hc0==hc and list(cam.rotation_quaternion)==q0 and base.digest(rich)==richfp and base.digest(right)==rightfp,'exact pre arm high owner/pose/source')
   before=state_no_samples();need(before['clamp']==[0,10]and before['border']==[False,False,1],'baseline clamp/dither/full unchanged')
   if name=='A0':frozen=before
   need(before==frozen,'same non-sampling render state')
   activecheck(runtime);qmem=memory();need(qmem[0]>=4194304,'per-arm memory prelaunch >=4GiB');need(shutil.disk_usage('/tmp').free>=50*1024**2,'disk floor')
   scene.cycles.samples=n;need(scene.cycles.samples==n and state_no_samples()==frozen,'only sample count changes')
   p=out/(name+'.png');exr=out/(name+'.exr');need(not p.exists()and not exr.exists(),'fresh actual outputs');scene.render.filepath=str(p)
   stop=threading.Event();trace=[qmem];errors=[]
   def watch():
    while not stop.wait(.25):
     try:trace.append(memory())
     except Exception as exc:errors.append(str(exc));return
   watcher=threading.Thread(target=watch,daemon=True);watcher.start();start=time.monotonic()
   try:
    bpy.ops.render.render(write_still=True);render_seconds=time.monotonic()-start
    resultImage=bpy.data.images.get('Render Result');need(resultImage is not None,'same completed render result')
    ims=scene.render.image_settings;oldfmt=(ims.file_format,ims.color_mode,ims.color_depth,ims.exr_codec,ims.color_management);need(oldfmt[:3]==('PNG','RGB','8')and oldfmt[4]=='FOLLOW_SCENE','original color policy')
    try:
     ims.file_format='OPEN_EXR';ims.color_mode='RGB';ims.color_depth='32';ims.exr_codec='ZIP';resultImage.save_render(str(exr),scene=scene)
    finally:
     ims.file_format=oldfmt[0];ims.color_mode=oldfmt[1];ims.color_depth=oldfmt[2];ims.exr_codec=oldfmt[3]
    need((ims.file_format,ims.color_mode,ims.color_depth,ims.exr_codec,ims.color_management)==oldfmt and exr.exists(),'same Render Result and PNG policy inverse')
   finally:stop.set();watcher.join();trace.append(memory())
   elapsed=time.monotonic()-start;runtime=True;need(not errors and len(trace)>=3 and min(q[0]for q in trace)>=3145728,'actual memory trace minimum3GiB')
   need(p.exists(),'actual B2 native PNG');b0=p.read_bytes();need(b0[:8]==b'\x89PNG\r\n\x1a\n'and struct.unpack('>II',b0[16:24])==(640,360),'exact native PNG dimensions')
   need(scene.cycles.samples==n and state_no_samples()==frozen,'post non-sampling state exact');scene.cycles.samples=32
   _,hc1,hm1=dense(v,640,360,True);need(np.array_equal(hm1,hm)and hc1==hc and list(cam.rotation_quaternion)==q0 and base.digest(rich)==richfp and base.digest(right)==rightfp,'exact hi owner source inverse')
   _,lc1,lm1=dense(v,320,180,True);need(np.array_equal(lm1,lm)and lc1==lc and list(cam.rotation_quaternion)==q0,'exact accepted low owner');_,hc2,hm2=dense(v,640,360,True);need(np.array_equal(hm2,hm)and hc2==hc,'restore full optical resolution')
   post=activecheck(True);need(post['sourceImagesExact']and post['runtimeOnly'],'source image state exact post')
   read(GLB,GS);read(RAW,RS);read(FINAL,fsha);read(S/'candidate-private-native-v2.floorplan.json',NS);read(device,dsha);gitread(P('/tmp/atelier-right2-rich-v1/mesh-recipe.json'),'a2a47f730c0257b397bfa59abdcea2bd1d176a3c')
   row=dict(arm=name,file=p.name,sha256=H(b0),bytes=len(b0),samples=n,seconds=render_seconds,captureSeconds=elapsed,exrFile=exr.name,exrSHA=H(exr.read_bytes()),exrBytes=exr.stat().st_size,exrSameRenderResult=True,stateDigest=H(json.dumps(frozen,sort_keys=True,default=str).encode()),highOwnerDigest=H(hm.tobytes()),lowOwnerDigest=proof['ownerDigest'],sourceImagesExact=True,sourceFingerprintUnchanged=True,memAvailableBeforeKiB=qmem[0],memAvailableMinKiB=min(q[0]for q in trace),rssBeforeKiB=qmem[1],rssPeakKiB=max(q[1]for q in trace),processHighWaterKiB=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,memoryTrace=trace)
   rr0['frames'].append(row);rr0['postRenderInvariant']=post;recB(rr0)
  need([x['samples']for x in rr0['frames']]==[32,96,32]and len({x['stateDigest']for x in rr0['frames']})==1,'exact full32/96/32')
  rr0['terminal']='CAPTURED_B2_FRAME4_FULL96_ABA_PENDING_INDEPENDENT';recB(rr0)"""
s=s[:a]+tail+s[b:];ast.parse(s)
exec(compile(s,'<b2-full96-exact-wrapper>','exec'),{'__name__':'__main__'})
