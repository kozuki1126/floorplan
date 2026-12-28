"""Root-selected DINING128_B_ONLY native whole room source probe / actual HDR filter. No EFG."""
import pathlib,hashlib,json,os,ast,sys,subprocess,time
P=pathlib.Path(__file__).resolve().parent;H=lambda p:hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()
assert os.environ['Q1_SELECTED_VARIANT']=='DINING128_B_ONLY'
assert H('/tmp/cafe-whole-room-HDR-Q1-probe-actual/receipt.json')=='3785701c74e64194f4ae6aff45dcb68d37467fe83c4c9528df01af1958f2e2d8' and H('/tmp/cafe-whole-room-HDR-Q1-diagnosis-actual/owner-assertion-diagnosis.json')=='e74bfeb7ba94bf3d9fca02c110b5a34b88271a3c1f875e1fb8ae3190867df516'
MODE='BOARDREAD1_NATIVE_ALBEDO_OPTION'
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
 frozen=pathlib.Path('/tmp/cafe-whole-room-HDR-Q1-v2-probe-actual');boardRef=P/'source-mask-preflight'
 assert H(frozen/'source-base-masks.npz')=='7e6b375d9f3fa642cc44a47b21822a847eb19f98f42084cc64d1125b82f51e05' and H(frozen/'source-base-receipt.json')=='e4170a24e2a31603b1c4f0a6566ac1ff8f6f32f012d3fa1e52ede83732bdc134'
 assert H(boardRef/'board-masks.npz')=='a6ddf41413df0d5295ba3f3bee1b351dd3ebdfe562308927d5ca64ac95f544f5' and H(boardRef/'board-mask-receipt.json')=='de992ed345f922b876596a6b53da21a28eb9e4cd67136633aa8f9f111c73af19'
 orig=json.loads((frozen/'source-base-receipt.json').read_text());assert orig['terminal']=='HOLD_Q1_SOURCE_ROLE_GEOMETRY' and orig['gates']=={'opaqueRoles':True,'flatRoles':False,'edgeGroups':True,'glass':True}
 actual=masks.freeze(scene,allobj,tree,e,direction,base,outdir);assert actual==orig
 with np.load(frozen/'source-base-masks.npz',allow_pickle=False)as x,np.load(outdir/'source-base-masks.npz',allow_pickle=False)as y:assert set(x.files)==set(y.files) and all(np.array_equal(x[k],y[k])for k in x.files)
 subprocess.run([PY,str(P/'board-masks.py'),str(outdir)],check=True,env={**os.environ,'PYTHONDONTWRITEBYTECODE':'1'})
 mr=json.loads((outdir/'board-mask-receipt.json').read_text());ref=json.loads((boardRef/'board-mask-receipt.json').read_text());assert mr['terminal']=='PASS_BOARDREAD1_EXACT_38_SOURCE_GROUPS' and mr['groups']==ref['groups'] and mr['fieldSHA']==ref['fieldSHA'] and mr['pooledPixels']=={'bright':15506,'dark':16498} and mr['fohPixels']==132778
 with np.load(boardRef/'board-masks.npz',allow_pickle=False)as x,np.load(outdir/'board-masks.npz',allow_pickle=False)as y:assert set(x.files)==set(y.files) and all(np.array_equal(x[k],y[k])for k in x.files)
 guard(12,4);R=scene.render;R.resolution_x=1280;R.resolution_y=720;scene.cycles.samples=32
 cam=scene.camera
 def settings():return {'resolution':[R.resolution_x,R.resolution_y,R.resolution_percentage],'camera':[list(cam.location),list(cam.rotation_quaternion),cam.data.lens,cam.data.sensor_width,cam.data.sensor_height,cam.data.clip_start,cam.data.clip_end],'samples':scene.cycles.samples,'seed':scene.cycles.seed,'adaptive':scene.cycles.use_adaptive_sampling,'denoise':scene.cycles.use_denoising,'frame':scene.frame_current,'bounces':[scene.cycles.max_bounces,scene.cycles.diffuse_bounces,scene.cycles.glossy_bounces,scene.cycles.transmission_bounces],'device':scene.cycles.device,'threads':[R.threads_mode,R.threads],'view':[scene.view_settings.view_transform,scene.view_settings.exposure,scene.view_settings.gamma],'world':[list(scene.world.node_tree.nodes['Background'].inputs[0].default_value),scene.world.node_tree.nodes['Background'].inputs[1].default_value],'border':[R.use_border,R.use_crop_to_border],'displayDevice':scene.display_settings.display_device,'look':scene.view_settings.look}
 fixed=settings();assert fixed['resolution']==[1280,720,100] and fixed['samples']==32 and fixed['seed']==17 and fixed['view']==['AgX',0.,1.] and fixed['frame']==1 and not fixed['adaptive'] and not fixed['denoise'] and fixed['border']==[False,False]
 def lights():return [[k.oldrecord(x)for x in old],[k.proxyrecord(x)for x in kp],[proxy_record(x)for x in dp]]
 oldlights=lights();assert oldlights==[prior['settings']['W1'],prior['settings']['kitchen'],prior['diningProxies']]
 oldQ=pathlib.Path('/tmp/cafe-whole-room-HDR-Q2-actual/Q2-receipt.json');assert H(oldQ)=='5daa0e8eb98f497b44565a0e95c1d1d4410e511956727c483821f1a32e9c7890';oldR=json.loads(oldQ.read_text());assert fixed==oldR['fixedSettings'] and oldlights==oldR['lights']
 import importlib.util
 cp=pathlib.Path('/tmp/cafe-oak-FOH-ROWPHASE1-prereg/candidate.py');fp=pathlib.Path('/tmp/cafe-oak-FOH-FIGURE1-prereg/candidate.py');assert H(cp)=='d6e54d606373309ab6e8e40a413ced0cc9e41fafd53dfb262a759452ac8d1709' and H(fp)=='72b8a78f87d70f4f19751425323d5bf9d10cc9b6057f0865a13aa3d0881c1b55'
 def mod(name,p):
  sp=importlib.util.spec_from_file_location(name,p);m=importlib.util.module_from_spec(sp);sp.loader.exec_module(m);return m
 sys.path.insert(0,str(fp.parent));c=mod('boardread_rowphase',cp);f=mod('boardread_figure',fp)
 geom=c.shape(allobj);original=c.snapshot(allobj);nativeDigest=base.digest(allobj);assert geom==oldR['sourceShapeUVNormalSHA'] and nativeDigest==oldR['sourceFingerprint']
 # Prior true combined native no-render adapter witness on exact same source. Must be byte-equivalent evidence for each.
 CROP=pathlib.Path('/tmp/cafe-oak-newrig-CROP1-probe-actual/source-mask-receipt.json');assert H(CROP)=='58ed8feeee538843ac6c5e8a340a5c6147511fc7d6832b621828de26574d3f46';cr=json.loads(CROP.read_text());assert cr['terminal']=='PASS_REVAL_CROP1_SOURCE_MASKS_ONLY' and cr['sourceGeometrySHA']==geom and cr['sourceFingerprint']==nativeDigest
 phase=c.attach(scene,allobj);assert phase[-1]==cr['candidateEvidence'][0];control=base.digest(allobj);controlMat=c.snapshot(allobj);assert control!=nativeDigest
 r={'terminal':'BOARDREAD1_NATIVE_PENDING','selectedVariant':'DINING128_B_ONLY','priorQ2HOLD':True,'priorQ1FlatHOLD':True,'priorCROP1SourceOnly':True,'boardMaskReceiptSHA':H(outdir/'board-mask-receipt.json'),'boardMaskSHA':H(outdir/'board-masks.npz'),'sourceRoleReceiptSHA':H(outdir/'source-base-receipt.json'),'sourceRoleMaskSHA':H(outdir/'source-base-masks.npz'),'sourceShapeSHA':geom,'originalSourceDigest':nativeDigest,'rowphaseControlDigest':control,'rowphaseEvidence':phase[-1],'settings':fixed,'lights':oldlights,'arms':[],'scope':'whole 720p board-scale only, no old raw transplant, native RAW no denoise or filter'}
 def save():(outdir/'board-render-receipt.json').write_text(json.dumps(r,indent=2)+'\n')
 def check(d,m):
  assert base.digest(allobj)==d and c.shape(allobj)==geom and c.snapshot(allobj)==m and settings()==fixed and lights()==oldlights and len([o for o in scene.objects if o.type=='LIGHT'])==10
 def arm(name,d,m):
  check(d,m);a=outdir/(name+'.png');b=outdir/(name+'.exr');assert not a.exists() and not b.exists();R.filepath=str(a);start=time.monotonic();bpy.ops.render.render(write_still=True);elapsed=time.monotonic()-start;im=bpy.data.images.get('Render Result');assert im
  q=R.image_settings;prev=(q.file_format,q.color_mode,q.color_depth,q.exr_codec)
  try:q.file_format='OPEN_EXR';q.color_mode='RGB';q.color_depth='32';q.exr_codec='ZIP';im.save_render(str(b),scene=scene)
  finally:q.file_format=prev[0];q.color_mode=prev[1];q.color_depth=prev[2];q.exr_codec=prev[3]
  check(d,m);r['arms'].append({'arm':name,'pngSHA':H(a),'exrSHA':H(b),'digest':d,'geometrySHA':geom,'seconds':elapsed});save()
 def audit(mode):subprocess.run([PY,str(P/'audit.py'),str(outdir),mode],check=True,env={**os.environ,'PYTHONDONTWRITEBYTECODE':'1'})
 save();arm('A0',control,controlMat);audit('A0')
 candidate=f.attach(scene,allobj,c);assert candidate[-1]==cr['candidateEvidence'][1];B=base.digest(allobj);assert B!=control;r['figureEvidence']=candidate[-1];save();arm('B',B,c.snapshot(allobj))
 f.detach(allobj,candidate,c);assert base.digest(allobj)==control and c.snapshot(allobj)==controlMat and c.shape(allobj)==geom;r['rowphaseControlRestoredExact']=True;save()
 # B strict HOLD stops before optional A1; restore original native graph even then.
 try:audit('B')
 except Exception:
  c.detach(allobj,phase);assert base.digest(allobj)==nativeDigest and c.snapshot(allobj)==original and c.shape(allobj)==geom;r['originalSourceRestoredExact']=True;save();raise
 arm('A1',control,controlMat)
 c.detach(allobj,phase);assert base.digest(allobj)==nativeDigest and c.snapshot(allobj)==original and c.shape(allobj)==geom;r['originalSourceRestoredExact']=True;r['terminal']='BOARDREAD1_ACTUAL_COMPARE_PENDING';save();out['terminal']='PASS_BOARDREAD1_RAW_ARMS_PENDING_AUDIT'
s=OR.read_text();i=s.index('  # No new A0:');j=s.index(' except Exception as e:',i) if ' except Exception as e:' in s[i:] else s.index(' except Exception as err:',i)
s=s[:i]+'''  added=add_refs(native);tree=static.tree(meshes+added,base);need(tree[3]==201718 and mask(tree)==masks,'actual preflight exact prior role masks')
  dp=[dining_proxy(scene,row)for row in side['presentation']['newOptionalDiningProxies']];bpy.context.view_layer.update();dpr=[proxy_record(z)for z in dp];need(dpr==prior32['diningProxies'],'same current source four dining proxies');out['diningProxies']=dpr
  BOARD_RUN(scene,native,added,base,tree,e,direction,a.out,guard,PRIOR,out,k,old,kp,dp,proxy_record)
'''+s[j:]
ast.parse(s);exec(compile(s,str(OR),'exec'),{'__file__':str(OR),'__name__':'__main__','BOARD_RUN':run,'PRIOR':prior})
