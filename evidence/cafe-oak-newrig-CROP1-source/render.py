"""Root-only exact native crop material diagnostic, no new scene or lights."""
import pathlib,hashlib,json,ast
P=pathlib.Path(__file__).resolve().parent;H=lambda p:hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()
probe=P/'probe.py';assert H(probe)=='2c88a2a275bf5ab51fe83bdb77078da52855c2c677e15acfede2927ce51fdd7c'
s=probe.read_text();g={'__file__':str(probe),'__name__':'crop1probe'}
exec(compile(s[:s.index('s=OR.read_text()')],str(probe),'exec'),g)
import bpy,sys,time,os,subprocess,numpy as np
c=g['c'];ff=g['ff'];prior=g['prior'];OR=g['OR']
REF=pathlib.Path('/tmp/cafe-oak-newrig-CROP1-probe-actual')
assert H(REF/'source-mask-receipt.json')=='58ed8feeee538843ac6c5e8a340a5c6147511fc7d6832b621828de26574d3f46' and H(REF/'frozen-crop-source-masks.npz')=='067e5a8f517ccef42274e8782c77b35f7964a4ab0d0e30f796cb8c7b47f44216' and H(REF/'receipt.json')=='b0459d31528ff2c3f7b661ae61fa43fa89e4b77e2c69e368aaf8cfe2add6c9f5'
pr=json.loads((REF/'source-mask-receipt.json').read_text());assert pr['terminal']=='PASS_REVAL_CROP1_SOURCE_MASKS_ONLY' and all(pr['gates'].values())
PY='/opt/codex/runtimes/codex-primary-runtime/dependencies/python/bin/python'
def render(scene,native,added,base,tree,e,direction,outdir,guard,prior,out,k,old,kp,dp,proxy_record):
 assert g['preflight'](scene,native,added,base,tree,e,direction,outdir,guard,prior,out,k,old,kp,dp,proxy_record)
 r0=json.loads((outdir/'source-mask-receipt.json').read_text())
 # Same field bytes, not ZIP metadata. Historical source mask file untouched.
 assert r0['fieldSHA']==pr['fieldSHA'] and r0['counts']==pr['counts'] and r0['groups']==pr['groups'] and r0['sourceGeometrySHA']==pr['sourceGeometrySHA'] and r0['candidateEvidence']==pr['candidateEvidence']
 with np.load(outdir/'frozen-crop-source-masks.npz',allow_pickle=False) as aa,np.load(REF/'frozen-crop-source-masks.npz',allow_pickle=False) as bb:
  assert all(np.array_equal(aa[x],bb[x]) for x in pr['fieldSHA'])
 guard(12,4);allobj=native+added;geom=c.shape(allobj);original=c.snapshot(allobj);digest=base.digest(allobj);nativeDigest=base.digest(native);assert geom==pr['sourceGeometrySHA'] and digest==pr['sourceFingerprint']
 R=scene.render;R.resolution_x=2560;R.resolution_y=1440;R.resolution_percentage=100;R.use_border=True;R.use_crop_to_border=True;R.border_min_x=.25;R.border_max_x=.75;R.border_min_y=0.;R.border_max_y=200/1440
 cam=scene.camera;camera=[list(cam.location),list(cam.rotation_quaternion),cam.data.lens,cam.data.sensor_width,cam.data.sensor_height,cam.data.clip_start,cam.data.clip_end]
 def settings():
  return {'virtualRaster':[R.resolution_x,R.resolution_y,R.resolution_percentage],'crop':[R.use_border,R.use_crop_to_border,R.border_min_x,R.border_min_y,R.border_max_x,R.border_max_y],'camera':[list(cam.location),list(cam.rotation_quaternion),cam.data.lens,cam.data.sensor_width,cam.data.sensor_height,cam.data.clip_start,cam.data.clip_end],'samples':scene.cycles.samples,'seed':scene.cycles.seed,'denoise':scene.cycles.use_denoising,'adaptive':scene.cycles.use_adaptive_sampling,'bounces':[scene.cycles.max_bounces,scene.cycles.diffuse_bounces,scene.cycles.glossy_bounces,scene.cycles.transmission_bounces],'frame':scene.frame_current,'threads':[R.threads_mode,R.threads],'view':[scene.view_settings.view_transform,scene.view_settings.exposure,scene.view_settings.gamma],'world':[list(scene.world.node_tree.nodes['Background'].inputs[0].default_value),scene.world.node_tree.nodes['Background'].inputs[1].default_value]}
 fixed=settings();assert fixed['virtualRaster']==[2560,1440,100] and fixed['crop'][:5]==[True,True,.25,0.,.75] and abs(fixed['crop'][5]-200/1440)<1e-7 and fixed['samples']==128
 def lightrecord():return [[k.oldrecord(x)for x in old],[k.proxyrecord(x)for x in kp],[proxy_record(x)for x in dp]]
 lights=lightrecord();assert lights==[prior['settings']['W1'],prior['settings']['kitchen'],prior['diningProxies']]
 out2={'terminal':'CROP1_PENDING','sourceProbeReceiptSHA':H(REF/'source-mask-receipt.json'),'sourceProbeMaskSHA':H(REF/'frozen-crop-source-masks.npz'),'freshMaskSHA':H(outdir/'frozen-crop-source-masks.npz'),'sourceShapeSHA':geom,'originalCombinedDigest':digest,'originalNativeDigest':nativeDigest,'settings':fixed,'lights':lights,'arms':[],'cropResolution':[1280,200],'scope':'actual native crop only; no kitchen floor/whole room visual or video claim'}
 def save():(outdir/'crop-render-receipt.json').write_text(json.dumps(out2,indent=2)+'\n')
 def check(d,m):
  assert base.digest(allobj)==d and c.shape(allobj)==geom and c.snapshot(allobj)==m and settings()==fixed and lightrecord()==lights and len([x for x in scene.objects if x.type=='MESH'])==len([x for x in allobj if x.type=='MESH']) and len([x for x in scene.objects if x.type=='LIGHT'])==10
 def arm(name,d,m):
  check(d,m);a=outdir/(name+'.png');b=outdir/(name+'.exr');assert not a.exists() and not b.exists();R.filepath=str(a);t=time.monotonic();bpy.ops.render.render(write_still=True);im=bpy.data.images.get('Render Result');assert im  # independent on-disk PNG and float EXR native crop dimensions enforced in audit
  q=R.image_settings;prev=(q.file_format,q.color_mode,q.color_depth,q.exr_codec)
  try:q.file_format='OPEN_EXR';q.color_mode='RGB';q.color_depth='32';q.exr_codec='ZIP';im.save_render(str(b),scene=scene)
  finally:q.file_format=prev[0];q.color_mode=prev[1];q.color_depth=prev[2];q.exr_codec=prev[3]
  check(d,m);out2['arms'].append({'arm':name,'pngSHA':H(a),'exrSHA':H(b),'digest':d,'geometrySHA':geom,'seconds':time.monotonic()-t});save()
 def audit(mode):subprocess.run([PY,str(P/'audit.py'),mode,str(outdir)],check=True,env={**os.environ,'PYTHONDONTWRITEBYTECODE':'1'})
 save();arm('A0',digest,original);audit('A0')
 a=c.attach(scene,allobj);b=ff.attach(scene,allobj,c);assert [a[-1],b[-1]]==pr['candidateEvidence'];B=base.digest(allobj);assert B!=digest;out2['candidateEvidence']=[a[-1],b[-1]];save();arm('B',B,c.snapshot(allobj))
 ff.detach(allobj,b,c);c.detach(allobj,a);assert base.digest(native)==nativeDigest and base.digest(allobj)==digest and c.snapshot(allobj)==original and c.shape(allobj)==geom;out2['originalSourceRestoredExact']=True;save()
 audit('B') # strict first true optical HOLD stops A1; prior A0/B raw preserved
 arm('A1',digest,original);out2['terminal']='CROP1_ACTUAL_COMPARE_PENDING';save();out['terminal']='PASS_CROP1_RENDER_ARMS_COMPARE_PENDING'
s=OR.read_text();i=s.index('  # No new A0:');j=s.index(' except Exception as err:',i)
s=s[:i]+'''  added=add_refs(native);tree=static.tree(meshes+added,base);need(tree[3]==201718 and mask(tree)==masks,'actual preflight exact prior role masks')
  dp=[dining_proxy(scene,row)for row in side['presentation']['newOptionalDiningProxies']];bpy.context.view_layer.update();dpr=[proxy_record(z)for z in dp];need(dpr==prior32['diningProxies'],'same current source four dining proxies');out['diningProxies']=dpr
  CAPTURE(scene,native,added,base,tree,e,direction,a.out,guard,PRIOR,out,k,old,kp,dp,proxy_record)
'''+s[j:]
ast.parse(s);exec(compile(s,str(OR),'exec'),{'__file__':str(OR),'__name__':'__main__','CAPTURE':render,'PRIOR':prior})
