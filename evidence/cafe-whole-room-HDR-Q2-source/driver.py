"""Root-selected DINING128_B_ONLY native whole room source probe / actual HDR filter. No EFG."""
import pathlib,hashlib,json,os,ast,sys,subprocess,time
P=pathlib.Path(__file__).resolve().parent;H=lambda p:hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()
assert os.environ['Q1_SELECTED_VARIANT']=='DINING128_B_ONLY'
assert H('/tmp/cafe-whole-room-HDR-Q1-probe-actual/receipt.json')=='3785701c74e64194f4ae6aff45dcb68d37467fe83c4c9528df01af1958f2e2d8' and H('/tmp/cafe-whole-room-HDR-Q1-diagnosis-actual/owner-assertion-diagnosis.json')=='e74bfeb7ba94bf3d9fca02c110b5a34b88271a3c1f875e1fb8ae3190867df516'
MODE='Q2_TWO_SEED_ACTUAL'
OR=pathlib.Path('/tmp/cafe-p0-dining-128spp-source/render-dining-128spp.py');assert H(OR)=='22dd77b89d54a6efd55ed481fcde43ba581e9b55e02ba68ddcc78d64329b7813'
q=pathlib.Path('/tmp/cafe-p0-dining-128spp-actual/receipt.json');v=pathlib.Path('/tmp/cafe-p0-dining-128spp-actual-review.json');png=pathlib.Path('/tmp/cafe-p0-dining-128spp-actual/B.png')
assert H(q)=='44531477e6bc8140cf78c909ad56d52bec1e192effcc2d52c7019d048f0d59cb' and H(v)=='6be549ed836b20e4a7fe2da08be802613234ec9c00e8257aeeec529ce4b9919c' and H(png)=='f885496fd555b9915891a328b1608de9b6c494000c85a929a03ec7976186a4ba'
prior=json.loads(q.read_text());review=json.loads(v.read_text());assert prior['terminal']=='PASS_DINING_128SPP_LOCAL_CG_WARM_LIGHT_REFERENCE_ONLY' and prior['decodedCC1Exact'] and prior['localAudit']['allLocalPass'] and review['terminal'].startswith('PASS_')
# Strictly reject ambient EFG variant; no fallback. The source choice supplied explicitly by root.
assert not any(x.get('ambientLightCount',0) for x in prior['frames'])
import bpy,numpy as np
sys.path.insert(0,'/tmp/cafe-whole-room-HDR-Q1-v2-source');import masks
PY='/opt/codex/runtimes/codex-primary-runtime/dependencies/python/bin/python';HP=pathlib.Path('/tmp/cafe-p0-hdr-pilot/pilot_helpers.py');assert H(HP)=='8983873be2383ac90e6c12440da7a8b18b1069291e8e8841e76fa425e09b759d'
src=HP.read_text().replace('W,Hh=320,180','W,Hh=1280,720');ast.parse(src);helper={'__file__':str(HP),'__name__':'q1_native_float_helper'};exec(compile(src,str(HP),'exec'),helper)
def run(scene,native,added,base,tree,e,direction,outdir,guard,prior,out,k,old,kp,dp,proxy_record):
 guard(12,4);allobj=native+added;assert out['settings']==prior['settings'] and out['diningProxies']==prior['diningProxies'] and out['fixedSourceMasks']==prior['fixedSourceMasks'] and base.digest(allobj)=='d7765b433fdf0b9053381f7d6a6401cb9e213ab0c67d87d6cd9f0df904d36b46'
 frozen=pathlib.Path('/tmp/cafe-whole-room-HDR-Q1-v2-probe-actual');tex=P/'texture-admission'
 assert H(frozen/'source-base-masks.npz')=='7e6b375d9f3fa642cc44a47b21822a847eb19f98f42084cc64d1125b82f51e05' and H(frozen/'source-base-receipt.json')=='e4170a24e2a31603b1c4f0a6566ac1ff8f6f32f012d3fa1e52ede83732bdc134'
 assert H(tex/'source-texture-receipt.json')=='4184cf1a175497d9b95e2e0d08fa379fccc58dd9d65abdda0205cf1076c3af02' and H(tex/'source-texture-pairs.npy')=='21376de5100a5cea8da560e0a7c77488a1e7e65694109f4693907587afe29134'
 orig=json.loads((frozen/'source-base-receipt.json').read_text());assert orig['terminal']=='HOLD_Q1_SOURCE_ROLE_GEOMETRY' and orig['gates']=={'opaqueRoles':True,'flatRoles':False,'edgeGroups':True,'glass':True}
 actual=masks.freeze(scene,allobj,tree,e,direction,base,outdir);assert actual==orig  # old Q1 remains HOLD; exact source fields replay
 with np.load(frozen/'source-base-masks.npz',allow_pickle=False)as x,np.load(outdir/'source-base-masks.npz',allow_pickle=False)as y:assert set(x.files)==set(y.files) and all(np.array_equal(x[k],y[k])for k in x.files)
 # Independent Q2 source admission: exact frozen role geometry, prior true tex pairs, no flat estimator reclassification.
 t=json.loads((tex/'source-texture-receipt.json').read_text());assert t['pairs']==4096 and t['terminal']=='PASS_Q1_FROZEN_SOURCE_TEXTURE_PAIRS'
 r={'terminal':'PASS_Q2_FROZEN_SOURCE_FOR_TWO_SEED_ESTIMATOR','selectedVariant':'DINING128_B_ONLY','priorQ1Terminal':orig['terminal'],'priorQ1FlatRoleGate':False,'sourceFingerprint':base.digest(allobj),'sourceRoleReceiptSHA':H(outdir/'source-base-receipt.json'),'sourceMaskSHA':H(outdir/'source-base-masks.npz'),'historicalSourceMaskSHA':H(frozen/'source-base-masks.npz'),'textureReceiptSHA':H(tex/'source-texture-receipt.json'),'texturePairsSHA':H(tex/'source-texture-pairs.npy'),'arms':[]}
 def save():(outdir/'Q2-receipt.json').write_text(json.dumps(r,indent=2)+'\n')
 save();guard(12,4);R=scene.render;R.resolution_x=1280;R.resolution_y=720;scene.cycles.samples=32
 cam=scene.camera
 def settings():return {'resolution':[R.resolution_x,R.resolution_y,R.resolution_percentage],'camera':[list(cam.location),list(cam.rotation_quaternion),cam.data.lens,cam.data.sensor_width,cam.data.sensor_height,cam.data.clip_start,cam.data.clip_end],'samples':scene.cycles.samples,'seed':scene.cycles.seed,'adaptive':scene.cycles.use_adaptive_sampling,'denoise':scene.cycles.use_denoising,'frame':scene.frame_current,'bounces':[scene.cycles.max_bounces,scene.cycles.diffuse_bounces,scene.cycles.glossy_bounces,scene.cycles.transmission_bounces],'device':scene.cycles.device,'threads':[R.threads_mode,R.threads],'view':[scene.view_settings.view_transform,scene.view_settings.exposure,scene.view_settings.gamma],'world':[list(scene.world.node_tree.nodes['Background'].inputs[0].default_value),scene.world.node_tree.nodes['Background'].inputs[1].default_value],'border':[R.use_border,R.use_crop_to_border],'displayDevice':scene.display_settings.display_device,'look':scene.view_settings.look}
 fixed=settings();assert fixed['resolution']==[1280,720,100] and fixed['samples']==32 and fixed['seed']==17 and fixed['view']==['AgX',0.,1.] and fixed['frame']==1 and not fixed['adaptive'] and not fixed['denoise'] and fixed['border']==[False,False]
 def lights():return [[k.oldrecord(x)for x in old],[k.proxyrecord(x)for x in kp],[proxy_record(x)for x in dp]]
 oldlights=lights();assert oldlights==[prior['settings']['W1'],prior['settings']['kitchen'],prior['diningProxies']]
 import importlib.util
 cp=pathlib.Path('/tmp/cafe-oak-FOH-ROWPHASE1-prereg/candidate.py');assert H(cp)=='d6e54d606373309ab6e8e40a413ced0cc9e41fafd53dfb262a759452ac8d1709';sp=importlib.util.spec_from_file_location('q2_source_snapshot',cp);c=importlib.util.module_from_spec(sp);sp.loader.exec_module(c)
 geom=c.shape(allobj);mat=c.snapshot(allobj);execs=helper['pin_exec']();r.update({'fixedSettings':fixed,'lights':oldlights,'sourceShapeUVNormalSHA':geom,'executables':execs});save()
 def check(seed):assert base.digest(allobj)==r['sourceFingerprint'] and c.shape(allobj)==geom and c.snapshot(allobj)==mat and settings()=={**fixed,'seed':seed} and lights()==oldlights and len([o for o in scene.objects if o.type=='LIGHT'])==10
 for seed in (17,18):
  scene.cycles.seed=seed;check(seed);d=outdir/f'seed-{seed}';d.mkdir();R.filepath=str(d/'raw.png');start=time.monotonic();bpy.ops.render.render(write_still=True);elapsed=time.monotonic()-start;check(seed)
  A=helper['capture'](scene,d);check(seed);B=helper['filter_one'](scene,d,A);check(seed)
  files=['raw.png','raw.exr','raw.pfm','A0-direct.png','A0.png','A1.png','B.png','filtered.pfm','capture-gate.json','filter-receipt.json','oidn.log'];r['arms'].append({'seed':seed,'settings':settings(),'elapsedRenderSeconds':elapsed,'sourceUnchangedExact':True,'files':{x:H(d/x)for x in files}});save()
  # No seed18 unless seed17 strict remaining optical gates PASS.
  subprocess.run([PY,str(P/'audit.py'),str(outdir),str(seed)],check=True,env={**os.environ,'PYTHONDONTWRITEBYTECODE':'1'})
 r['terminal']='Q2_TWO_SEED_ACTUAL_PENDING_STOCHASTIC_AUDIT';save();out['terminal']='PASS_Q2_TWO_SEED_CAPTURE_PENDING_FINAL_AUDIT'
s=OR.read_text();i=s.index('  # No new A0:');j=s.index(' except Exception as e:',i) if ' except Exception as e:' in s[i:] else s.index(' except Exception as err:',i)
s=s[:i]+'''  added=add_refs(native);tree=static.tree(meshes+added,base);need(tree[3]==201718 and mask(tree)==masks,'actual preflight exact prior role masks')
  dp=[dining_proxy(scene,row)for row in side['presentation']['newOptionalDiningProxies']];bpy.context.view_layer.update();dpr=[proxy_record(z)for z in dp];need(dpr==prior32['diningProxies'],'same current source four dining proxies');out['diningProxies']=dpr
  Q2_RUN(scene,native,added,base,tree,e,direction,a.out,guard,PRIOR,out,k,old,kp,dp,proxy_record)
'''+s[j:]
ast.parse(s);exec(compile(s,str(OR),'exec'),{'__file__':str(OR),'__name__':'__main__','Q2_RUN':run,'PRIOR':prior})
