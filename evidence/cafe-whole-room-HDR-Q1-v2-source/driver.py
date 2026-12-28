"""Root-selected DINING128_B_ONLY native whole room source probe / actual HDR filter. No EFG."""
import pathlib,hashlib,json,os,ast,sys,subprocess,time
P=pathlib.Path(__file__).resolve().parent;H=lambda p:hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()
assert os.environ['Q1_SELECTED_VARIANT']=='DINING128_B_ONLY'
assert H('/tmp/cafe-whole-room-HDR-Q1-probe-actual/receipt.json')=='3785701c74e64194f4ae6aff45dcb68d37467fe83c4c9528df01af1958f2e2d8' and H('/tmp/cafe-whole-room-HDR-Q1-diagnosis-actual/owner-assertion-diagnosis.json')=='e74bfeb7ba94bf3d9fca02c110b5a34b88271a3c1f875e1fb8ae3190867df516'
MODE=os.environ['Q1_MODE'];assert MODE=='probe'
OR=pathlib.Path('/tmp/cafe-p0-dining-128spp-source/render-dining-128spp.py');assert H(OR)=='22dd77b89d54a6efd55ed481fcde43ba581e9b55e02ba68ddcc78d64329b7813'
q=pathlib.Path('/tmp/cafe-p0-dining-128spp-actual/receipt.json');v=pathlib.Path('/tmp/cafe-p0-dining-128spp-actual-review.json');png=pathlib.Path('/tmp/cafe-p0-dining-128spp-actual/B.png')
assert H(q)=='44531477e6bc8140cf78c909ad56d52bec1e192effcc2d52c7019d048f0d59cb' and H(v)=='6be549ed836b20e4a7fe2da08be802613234ec9c00e8257aeeec529ce4b9919c' and H(png)=='f885496fd555b9915891a328b1608de9b6c494000c85a929a03ec7976186a4ba'
prior=json.loads(q.read_text());review=json.loads(v.read_text());assert prior['terminal']=='PASS_DINING_128SPP_LOCAL_CG_WARM_LIGHT_REFERENCE_ONLY' and prior['decodedCC1Exact'] and prior['localAudit']['allLocalPass'] and review['terminal'].startswith('PASS_')
# Strictly reject ambient EFG variant; no fallback. The source choice supplied explicitly by root.
assert not any(x.get('ambientLightCount',0) for x in prior['frames'])
import bpy,numpy as np
sys.path.insert(0,str(P));import masks
PY='/opt/codex/runtimes/codex-primary-runtime/dependencies/python/bin/python';HP=pathlib.Path('/tmp/cafe-p0-hdr-pilot/pilot_helpers.py');assert H(HP)=='8983873be2383ac90e6c12440da7a8b18b1069291e8e8841e76fa425e09b759d'
src=HP.read_text().replace('W,Hh=320,180','W,Hh=1280,720');ast.parse(src);helper={'__file__':str(HP),'__name__':'q1_native_float_helper'};exec(compile(src,str(HP),'exec'),helper)
def run(scene,native,added,base,tree,e,direction,outdir,guard,prior,out,k,old,kp,dp,proxy_record):
 guard(12,4);allobj=native+added;assert out['settings']==prior['settings'] and out['diningProxies']==prior['diningProxies'] and out['fixedSourceMasks']==prior['fixedSourceMasks'] and base.digest(allobj)=='d7765b433fdf0b9053381f7d6a6401cb9e213ab0c67d87d6cd9f0df904d36b46'
 s=masks.freeze(scene,allobj,tree,e,direction,base,outdir)
 if not all(s['gates'].values()):out['terminal']='HOLD_Q1_SOURCE_ROLE_GEOMETRY';return
 code=subprocess.run([PY,'/tmp/cafe-whole-room-HDR-Q1-source/texture.py',str(outdir)],env={**os.environ,'PYTHONDONTWRITEBYTECODE':'1'}).returncode
 t=json.loads((outdir/'source-texture-receipt.json').read_text());assert code in (0,2)
 r={'terminal':'PASS_Q1_FROZEN_NATIVE_SOURCE_MASKS_ONLY'if code==0 and t['terminal']=='PASS_Q1_FROZEN_SOURCE_TEXTURE_PAIRS' else'HOLD_Q1_SOURCE_VISIBLE_TEXTURE_SUPPORT','selectedVariant':'DINING128_B_ONLY','priorCaptureSHA':H(q),'priorReviewSHA':H(v),'priorBPNG':H(png),'sourceFingerprint':base.digest(allobj),'sourceRoleReceiptSHA':H(outdir/'source-base-receipt.json'),'sourceMaskSHA':H(outdir/'source-base-masks.npz'),'textureReceiptSHA':H(outdir/'source-texture-receipt.json'),'texturePairsSHA':H(outdir/'source-texture-pairs.npy'),'scope':'native source role/plane/texture proof only, no visual result'}
 (outdir/'Q1-source-receipt.json').write_text(json.dumps(r,indent=2)+'\n');out['terminal']=r['terminal']
 if r['terminal'].startswith('HOLD') or MODE=='probe':return
 frozen=pathlib.Path('/tmp/cafe-whole-room-HDR-Q1-v2-probe-actual');assert H(frozen/'Q1-source-receipt.json')==os.environ['Q1_FROZEN_RECEIPT_SHA'];oldr=json.loads((frozen/'Q1-source-receipt.json').read_text());assert oldr['terminal']=='PASS_Q1_FROZEN_NATIVE_SOURCE_MASKS_ONLY' and oldr['selectedVariant']==r['selectedVariant'] and oldr['sourceFingerprint']==r['sourceFingerprint']
 assert H(frozen/'source-base-receipt.json')==oldr['sourceRoleReceiptSHA'] and H(frozen/'source-base-masks.npz')==oldr['sourceMaskSHA'] and H(frozen/'source-texture-receipt.json')==oldr['textureReceiptSHA'] and H(frozen/'source-texture-pairs.npy')==oldr['texturePairsSHA']
 oldS=json.loads((frozen/'source-base-receipt.json').read_text());assert oldS==s and oldr['textureReceiptSHA']==r['textureReceiptSHA'] and oldr['texturePairsSHA']==r['texturePairsSHA']
 with np.load(frozen/'source-base-masks.npz',allow_pickle=False)as x,np.load(outdir/'source-base-masks.npz',allow_pickle=False)as y:assert set(x.files)==set(y.files) and all(np.array_equal(x[k],y[k])for k in x.files)
 guard(12,4);R=scene.render;R.resolution_x=1280;R.resolution_y=720;scene.cycles.samples=32
 cam=scene.camera
 def settings():return {'resolution':[R.resolution_x,R.resolution_y,R.resolution_percentage],'camera':[list(cam.location),list(cam.rotation_quaternion),cam.data.lens,cam.data.sensor_width,cam.data.sensor_height,cam.data.clip_start,cam.data.clip_end],'samples':scene.cycles.samples,'seed':scene.cycles.seed,'adaptive':scene.cycles.use_adaptive_sampling,'denoise':scene.cycles.use_denoising,'frame':scene.frame_current,'bounces':[scene.cycles.max_bounces,scene.cycles.diffuse_bounces,scene.cycles.glossy_bounces,scene.cycles.transmission_bounces],'device':scene.cycles.device,'threads':[R.threads_mode,R.threads],'view':[scene.view_settings.view_transform,scene.view_settings.exposure,scene.view_settings.gamma],'world':[list(scene.world.node_tree.nodes['Background'].inputs[0].default_value),scene.world.node_tree.nodes['Background'].inputs[1].default_value],'border':[R.use_border,R.use_crop_to_border],'compositor':[R.use_compositing,R.use_sequencer],'displayDevice':scene.display_settings.display_device,'look':scene.view_settings.look}
 fixed=settings();assert fixed['resolution']==[1280,720,100] and fixed['samples']==32 and fixed['seed']==17 and fixed['view']==['AgX',0.,1.] and fixed['frame']==1 and not fixed['adaptive'] and not fixed['denoise'] and fixed['border']==[False,False]
 def lights():return [[k.oldrecord(x)for x in old],[k.proxyrecord(x)for x in kp],[proxy_record(x)for x in dp]]
 oldlights=lights();assert oldlights==[prior['settings']['W1'],prior['settings']['kitchen'],prior['diningProxies']]
 # Strong source geometry/UV/normal and source material fingerprint in addition to prior combined digest.
 import importlib.util
 cp=pathlib.Path('/tmp/cafe-oak-FOH-ROWPHASE1-prereg/candidate.py');assert H(cp)=='d6e54d606373309ab6e8e40a413ced0cc9e41fafd53dfb262a759452ac8d1709';sp=importlib.util.spec_from_file_location('q1_source_snapshot',cp);c=importlib.util.module_from_spec(sp);sp.loader.exec_module(c)
 geom=c.shape(allobj);mat=c.snapshot(allobj)
 def check():assert base.digest(allobj)==r['sourceFingerprint'] and c.shape(allobj)==geom and c.snapshot(allobj)==mat and settings()==fixed and lights()==oldlights and len([o for o in scene.objects if o.type=='LIGHT'])==10
 check();executables=helper['pin_exec']();R.filepath=str(outdir/'raw.png');start=time.monotonic();bpy.ops.render.render(write_still=True);elapsed=time.monotonic()-start;check()
 A=helper['capture'](scene,outdir);check();B=helper['filter_one'](scene,outdir,A);check()
 fields=['raw.png','raw.exr','raw.pfm','A0-direct.png','A0.png','A1.png','B.png','filtered.pfm','capture-gate.json','filter-receipt.json','oidn.log'];a={'terminal':'Q1_NATIVE_HDR_FILTER_PENDING_INDEPENDENT_AUDIT','selectedVariant':r['selectedVariant'],'sourceMaskReceiptSHA':H(outdir/'Q1-source-receipt.json'),'frozenSourceMaskReceiptSHA':H(frozen/'Q1-source-receipt.json'),'sourceFingerprint':r['sourceFingerprint'],'sourceShapeUVNormalSHA':geom,'settings':fixed,'lights':oldlights,'elapsedRenderSeconds':elapsed,'sourceUnchangedExact':True,'executables':executables,'files':{x:H(outdir/x)for x in fields},'scope':'one native true HDR beauty-only filter, no guides/clamp, no visual acceptance'}
 (outdir/'Q1-render-receipt.json').write_text(json.dumps(a,indent=2)+'\n');out['terminal']='PASS_Q1_NATIVE_FILTER_CAPTURE_PENDING_AUDIT'
s=OR.read_text();i=s.index('  # No new A0:');j=s.index(' except Exception as e:',i) if ' except Exception as e:' in s[i:] else s.index(' except Exception as err:',i)
s=s[:i]+'''  added=add_refs(native);tree=static.tree(meshes+added,base);need(tree[3]==201718 and mask(tree)==masks,'actual preflight exact prior role masks')
  dp=[dining_proxy(scene,row)for row in side['presentation']['newOptionalDiningProxies']];bpy.context.view_layer.update();dpr=[proxy_record(z)for z in dp];need(dpr==prior32['diningProxies'],'same current source four dining proxies');out['diningProxies']=dpr
  Q1_RUN(scene,native,added,base,tree,e,direction,a.out,guard,PRIOR,out,k,old,kp,dp,proxy_record)
'''+s[j:]
ast.parse(s);exec(compile(s,str(OR),'exec'),{'__file__':str(OR),'__name__':'__main__','Q1_RUN':run,'PRIOR':prior})
