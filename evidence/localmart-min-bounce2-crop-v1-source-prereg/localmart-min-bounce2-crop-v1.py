"""LOCAL MART E5C adjacent7 fixed96 min-bounce2 crop actual runner; root-only."""
import ast,pathlib,hashlib,sys,shutil,os,json
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest();N=P('/tmp/localmart-fos-next-outer-v1')
OUT=P('/tmp/localmart-min-bounce2-crop-v1-actual')
assert '--'in sys.argv and sys.argv[sys.argv.index('--')+1:]==['--root-authorized-preflight','--out',str(OUT)] and not OUT.exists()
assert int(next(a.split()[1]for a in P('/proc/meminfo').read_text().splitlines()if a.startswith('MemAvailable:')))>=4500000 and shutil.disk_usage('/tmp').free>=50*1024**2
def pin(p,h):b=p.read_bytes();assert H(b)==h,(str(p),'SHA mismatch');return b
prior=N/'actual-triad'
pins={'triad-receipt.json':'b474b24d43aaeb31984544d92b4ae8cd7687dc7b642be0980019d8468c424d95','independent-local.json':'6ed0cab9510ac0ebdf6302c478868aa275dd077650cbd4e04512f42b9c130741','B.png':'42278f0fef030e3385a0a3dd5bc7245d53a7dd34d0695cf5458b86901a517241','candidate-static.json':'f762f55c5ec09310871c151f1b17989c35456144b6b3e15766551eb8ae5d09d1','owners640.npz':'96d2482755d29f30fbfc49c96deeeec25b264ca152127bb1a358bf00282b69f9'}
for k,h in pins.items():pin(prior/k,h)
assert json.loads(pin(P('/tmp/atelier-adaptive-192-actual-v1/independent.json'),'2a32c24f6b04a251132efcf1c630815091c92e3a404fd25b12249bf7033889af'))['terminal']=='HOLD_ADAPTIVE_192_STRICT'
assert json.loads(pin(P('/tmp/atelier-adaptive-policy-screen-actual-v1/independent.json'),'a3c74c9b9b4c1f36a522bcc0215bdcdbdb82eb5df6d4aae990d07609e5788691'))['terminal']=='HOLD_SMALL_POLICY_SCREEN_NO_FULL_TRIAL'
pin(P('/tmp/atelier-u4-guide-source-v1/stream-exr.py'),'a8967584b359a903662bb1cf61c41672b4fd0a3c52054f7b0f74c25a2bc6b494')
raw=pin(N/'static.py','fd57a4e45f1d7841aae1283276df941b2cbea94a1b21fc506907a4bbe5ca89f1')
a=ast.parse(raw.decode());a.body[-1:]=ast.parse("compile(s,'<localmart-static-unexecuted>','exec')").body;ast.fix_missing_locations(a);ns={};exec(compile(a,'<localmart-min-bounce-static-wrapper>','exec'),ns);s=ns['s'];R=ns['R']
s+=r'''
import resource,threading,importlib.util,shutil
accepted=Path('/tmp/localmart-fos-next-outer-v1/actual-static');prior=Path('/tmp/localmart-fos-next-outer-v1/actual-triad')
rec=json.loads((accepted/'candidate-static.json').read_bytes());assert rec['terminal']=='PASS_E5C_ADJACENT_OUTER_SEVEN_ACTUAL_STATIC_ONLY' and rec==c0 and sha(accepted/'owners640.npz')==c0['maskSHA256'] and (accepted/'owners640.npz').read_bytes()==(O/'owners640.npz').read_bytes()
assert sha(prior/'candidate-static.json')=='f762f55c5ec09310871c151f1b17989c35456144b6b3e15766551eb8ae5d09d1'and json.loads((prior/'candidate-static.json').read_bytes())==rec and (prior/'owners640.npz').read_bytes()==(O/'owners640.npz').read_bytes()
assert sha(prior/'triad-receipt.json')=='b474b24d43aaeb31984544d92b4ae8cd7687dc7b642be0980019d8468c424d95'
assert json.loads((prior/'independent-local.json').read_bytes())['terminal']=='PASS_E5C_ADJACENT_OUTER_SEVEN_LOCAL_PIXEL_SIGNAL_ONLY'
assert s.cycles.seed==17 and not s.cycles.use_adaptive_sampling and not s.cycles.use_denoising and hasattr(s.cycles,'min_light_bounces') and s.cycles.min_light_bounces==0 and s.cycles.max_bounces>=2 and s.cycles.device=='CPU' and s.render.threads==1 and s.render.resolution_x==640 and s.render.resolution_y==360
assert bpy.app.version_string=='4.3.2' and len(s.view_layers)==1 and s.view_layers[0].name=='ViewLayer'
vlay=s.view_layers[0];assert hasattr(vlay.cycles,'pass_debug_sample_count') and not vlay.cycles.pass_debug_sample_count
assert not vlay.cycles.denoising_store_passes and not s.render.use_border and not s.render.use_crop_to_border
crop=mB[90:225,400:600];assert crop.shape==(135,200) and not np.any(crop==0) and H(crop.tobytes())=='669b3cf0de792530e6a9ad7523c5b26c25b12e2a8fffdb75b302c832c51971ca'
assert H(mB.tobytes())=='fc4b40cbc3e82fd688732c98120c9f43114764a9f88e46a9362d30886de19b63'
assert tAll[3]==110778 and len([ob for ob in s.objects if ob.type=='LIGHT'])==15
assert all(ob.name in s.objects for ob in more)
rr={'terminal':'HOLD_LOCAL_MART_MIN_BOUNCE2_CROP_V1','actualRender':False,'sourceStaticSHA':sha(accepted/'candidate-static.json'),'sourceMaskSHA':sha(accepted/'owners640.npz'),'priorTriadSHA':sha(prior/'triad-receipt.json'),'priorActualB32SHA':sha(prior/'B.png'),'priorAdaptiveFullHOLD':'2a32c24f6b04a251132efcf1c630815091c92e3a404fd25b12249bf7033889af','priorAdaptiveScreenHOLD':'a3c74c9b9b4c1f36a522bcc0215bdcdbdb82eb5df6d4aae990d07609e5788691','opticalResolution':[640,360],'cropXYXY':[400,90,600,225],'cropSize':[200,135],'ownerCropRawSHA':H(crop.tobytes()),'sourceTriangles':110778,'seed':17,'lights':15,'sampleSequence':[32,96,96,96],'minBounceSequence':[0,0,2,0],'adaptiveDisabled':True,'transportMaxBounceUnchanged':True,'frames':[],'nativeMutation':False,'registeredInventoryMutation':False,'stockContribution':0,'priceContribution':0,'physicalSupportAdmission':False,'wholeQualityAdmission':False,'actualRouteAdmission':False,'videoAdmission':False}
def saveR():(O/'min-bounce-receipt.json').write_text(json.dumps(rr,indent=2,ensure_ascii=False,allow_nan=False)+'\n')
saveR()
def value(x):
 if x is None or isinstance(x,(bool,str,int,float)):return x
 try:return [value(v)for v in x]
 except TypeError:return str(x)
def tree(t):
 if not t:return None
 nodes=[]
 for n in sorted(t.nodes,key=lambda z:z.name):
  inputs=[]
  for q in n.inputs:
   if hasattr(q,'default_value'):inputs.append((q.identifier,value(q.default_value)))
  im=getattr(n,'image',None)
  nodes.append((n.name,n.bl_idname,inputs,im.name if im else None,getattr(n,'operation',None),getattr(n,'blend_type',None)))
 return {'nodes':nodes,'links':sorted((x.from_node.name,x.from_socket.identifier,x.to_node.name,x.to_socket.identifier)for x in t.links)}
def state():
 lights=[]
 for o in sorted((o for o in s.objects if o.type=='LIGHT'),key=lambda x:x.name):
  l=o.data;lights.append((o.name,[list(q)for q in o.matrix_world],l.type,l.shape,l.energy,l.size,l.size_y,list(l.color)))
 mats=sorted({m for ob in src+old+new+more for m in ob.data.materials if m},key=lambda m:m.name)
 imgs=[]
 for i in sorted((i for i in bpy.data.images if i.type!='RENDER_RESULT'),key=lambda i:i.name):
  imgs.append((i.name,i.source,list(i.size),i.filepath,i.alpha_mode,i.colorspace_settings.name))
 cyc=s.cycles
 props=['seed','device','use_denoising','use_guiding','use_adaptive_sampling','adaptive_threshold','adaptive_min_samples','use_light_tree','light_sampling_threshold','max_bounces','min_transparent_bounces','caustics_reflective','caustics_refractive','blur_glossy','diffuse_bounces','glossy_bounces','transmission_bounces','transparent_max_bounces','volume_bounces','sample_clamp_direct','sample_clamp_indirect','sampling_pattern','time_limit']
 return {'camera':[cam.name,[list(q)for q in cam.matrix_world],cam.data.type,cam.data.lens,cam.data.sensor_width,cam.data.sensor_fit,cam.data.shift_x,cam.data.shift_y,cam.data.clip_start,cam.data.clip_end],'lights':lights,'world':tree(s.world.node_tree),'materials':[(m.name,tuple(m.diffuse_color),tree(m.node_tree))for m in mats],'images':imgs,'cycleProperties':[(k,value(getattr(cyc,k)))for k in props],'cameraOutput':[s.render.resolution_x,s.render.resolution_y,s.render.resolution_percentage,s.render.pixel_aspect_x,s.render.pixel_aspect_y,s.render.use_border,s.render.use_crop_to_border,s.render.border_min_x,s.render.border_max_x,s.render.border_min_y,s.render.border_max_y,s.render.use_persistent_data],'color':[s.view_settings.view_transform,s.view_settings.look,s.view_settings.exposure,s.view_settings.gamma,s.render.film_transparent],'threads':[s.render.threads_mode,s.render.threads],'mesh':[frozen_mesh_signature(x)for x in (src,old,new,more)]}
def fingerprint():return H(json.dumps(state(),sort_keys=True,ensure_ascii=False,allow_nan=False).encode())
def memory():
 mem=int(next(a.split()[1]for a in Path('/proc/meminfo').read_text().splitlines()if a.startswith('MemAvailable:')))
 rss=int(next(a.split()[1]for a in Path('/proc/self/status').read_text().splitlines()if a.startswith('VmRSS:')))
 return mem,rss
def get_pass(exr,cap):
 pp=Path('/tmp/atelier-u4-guide-source-v1/stream-exr.py');assert sha(pp)=='a8967584b359a903662bb1cf61c41672b4fd0a3c52054f7b0f74c25a2bc6b494'
 spec=importlib.util.spec_from_file_location('stream_count',pp);mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
 names=['ViewLayer.Combined.'+k for k in 'RGBA']+['ViewLayer.Debug Sample Count.X'];v=np.empty((135,200,5),np.float32)
 def cb(row,block):v[row:row+len(block)]=block.transpose(0,2,1)
 head=mod.stream(exr,(200,135),names,cb);assert set(head['channels'])==set(names)and head['dataWindow']==head['displayWindow']==[0,0,199,134]
 assert np.isfinite(v).all()and np.all(v[:,:,:3]>=0)and np.all(v[:,:,3]==1)
 raw=v[:,:,4].astype(float)*cap;cnt=np.rint(raw);assert np.max(abs(raw-cnt))<=1e-4 and cnt.min()>=cap and cnt.max()<=cap
 assert np.all(cnt==cap)
 vals,ns=np.unique(cnt.astype(int),return_counts=True)
 return {'channels':head['channels'],'histogram':[[int(x),int(n)]for x,n in zip(vals,ns)],'mean':float(cnt.mean()),'earlyStopPixels':int((cnt<cap).sum()),'integerCountRawSHA':H(cnt.astype('<i2').tobytes()),'floatRGBSHA':H(np.ascontiguousarray(v[:,:,:3]).tobytes())}
try:
 s.render.use_border=True;s.render.use_crop_to_border=True;s.render.border_min_x=.625;s.render.border_max_x=.9375;s.render.border_min_y=.375;s.render.border_max_y=.75
 assert [s.render.border_min_x,s.render.border_max_x,s.render.border_min_y,s.render.border_max_y]==[.625,.9375,.375,.75]
 vlay.cycles.pass_debug_sample_count=True;assert vlay.cycles.pass_debug_sample_count and not vlay.cycles.denoising_store_passes
 policy=(s.cycles.samples,s.cycles.min_light_bounces);assert policy[1]==0
 frozen=fingerprint();rr['stateDigest']=frozen;rr['debugCountPass']=True;saveR()
 for arm,cap,minimum in [('H32',32,0),('A0',96,0),('B-min2',96,2),('A1',96,0)]:
  bpy.context.view_layer.update();assert np.array_equal(dense(tAll),mB)and fingerprint()==frozen
  q0=memory();assert q0[0]>=4194304,'per-arm memory prelaunch HOLD'
  assert shutil.disk_usage('/tmp').free>=50*1024**2
  s.cycles.samples=cap;s.cycles.min_light_bounces=minimum
  assert s.cycles.samples==cap and s.cycles.min_light_bounces==minimum and not s.cycles.use_adaptive_sampling and not s.cycles.use_denoising
  p=O/(arm+'.png');exr=O/(arm+'.exr');assert not p.exists()and not exr.exists();s.render.filepath=str(p)
  trace=[q0];errors=[];stop=threading.Event()
  def watch():
   while not stop.wait(.25):
    try:trace.append(memory())
    except Exception as e:errors.append(str(e));break
  w=threading.Thread(target=watch,daemon=True);w.start();start=time.monotonic()
  try:
   bpy.ops.render.render(write_still=True);render_sec=time.monotonic()-start
   assert p.exists()
   ims=s.render.image_settings;oldfmt=(ims.file_format,ims.color_mode,ims.color_depth,ims.exr_codec);assert oldfmt[:3]==('PNG','RGB','8')
   try:
    ims.file_format='OPEN_EXR_MULTILAYER';ims.color_depth='32';ims.exr_codec='ZIP';assert vlay.cycles.pass_debug_sample_count and not s.cycles.use_denoising
    bpy.data.images['Render Result'].save_render(str(exr),scene=s)
   finally:
    ims.file_format=oldfmt[0];ims.color_mode=oldfmt[1];ims.color_depth=oldfmt[2];ims.exr_codec=oldfmt[3]
   assert (ims.file_format,ims.color_mode,ims.color_depth,ims.exr_codec)==oldfmt and exr.exists()
  finally:stop.set();w.join();trace.append(memory())
  elapsed=time.monotonic()-start;assert not errors and len(trace)>=3 and min(x[0]for x in trace)>=3145728,'memory monitor floor HOLD'
  b=p.read_bytes();assert b[:8]==b'\x89PNG\r\n\x1a\n'and struct.unpack('>II',b[16:24])==(200,135)
  # Receipt is written before count parser, so a failed genuine pass retains raw arm evidence.
  row={'arm':arm,'file':p.name,'sha256':sha(p),'bytes':p.stat().st_size,'exrFile':exr.name,'exrSHA':sha(exr),'exrBytes':exr.stat().st_size,'sameRenderResult':True,'samplesMax':cap,'minLightBounces':minimum,'adaptiveDisabled':not s.cycles.use_adaptive_sampling,'renderSeconds':render_sec,'captureSeconds':elapsed,'memAvailableBeforeKiB':q0[0],'memAvailableMinKiB':min(x[0]for x in trace),'rssBeforeKiB':q0[1],'rssPeakKiB':max(x[1]for x in trace),'processHighWaterKiB':resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,'memoryTrace':trace,'stateDigest':frozen}
  rr['frames'].append(row);saveR()
  row['actualCountPass']=get_pass(exr,cap)
  s.cycles.samples,s.cycles.min_light_bounces=policy
  bpy.context.view_layer.update();assert fingerprint()==frozen and np.array_equal(dense(tAll),mB)
  row['exactStateRestored']=True;saveR()
 rr.update(terminal='CAPTURED_LOCAL_MART_MIN_BOUNCE2_CROP_V1_PENDING_INDEPENDENT',actualRender=True);saveR()
except Exception as e:rr.update(failure=str(e));saveR();raise
'''
assert s.count('bpy.ops.render.render(write_still=True)')==1
exec(compile(s,'<localmart-min-bounce2-crop>','exec'),{'__name__':'__main__','__file__':str(R)})
