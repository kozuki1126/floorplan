#!/usr/bin/env python3
"""Exact historical MUGI 64/512/64 source crop, capture only actual true float guides; no filtering."""
import pathlib,hashlib,ast
P=pathlib.Path;H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
old=P('/tmp/mugi-xfx-crop-convergence-v2-prereg/studio.py')
assert H(old)=='bfc92d0a33c1496ad1207b36fd1988cbe947dcb6e2b466116801eb73b51cd723'
s=old.read_text()
def rep(a,b):
 global s
 assert s.count(a)==1,a;s=s.replace(a,b)
# Preserve original file path semantics for pinned camera and source-ray probes.
rep("scene.render.use_border=True;scene.render.use_crop_to_border=True",r"""# Exact original crop graph, add only three identity-output capture sockets in ALL arms.
assert H(pathlib.Path('/tmp/mugi-xfx-crop-convergence-v2-actual/comparison.json'))=='4e5152bd7676ab8ad03084a4d2c97134c5524802811571c556a559dceb742178'
assert H(pathlib.Path('/tmp/mugi-xfx-crop-convergence-v2-actual/source-ray-pixels.json'))=='4384180e630f109ab0e3cd95f55c710dda2c21b7680713f8f6660ec33ce89687'
assert H(pathlib.Path('/tmp/mugi-xfx-crop-convergence-v2-actual/receipt.json'))=='ac9ef05102ac9a710b559ff37b0452f655c9151d7fca9c3298c88554c5405647'
guide_nodes={}
for socket,name in [('Image','beauty'),('Denoising Albedo','albedo'),('Denoising Normal','normal')]:
 assert socket in rl.outputs and rl.outputs[socket].enabled
 n=tree.nodes.new('CompositorNodeOutputFile');n.format.file_format='OPEN_EXR';n.format.color_mode='RGB';n.format.color_depth='32';n.format.exr_codec='ZIP';n.file_slots[0].path=name+'-';tree.links.new(rl.outputs[socket],n.inputs[0]);guide_nodes[name]=n
assert len(tree.links)==4 and not scene.cycles.use_denoising
scene.render.use_border=True;scene.render.use_crop_to_border=True""")
rep("for name,(x0,y0,x1,y1) in regions.items():\n scene.render.border_min_x", "for name,(x0,y0,x1,y1) in regions.items():\n if name!='glass':continue # source ray proof for both original regions stays exact; only glass capture\n scene.render.border_min_x")
rep("  f=out/(name+'-'+arm+'.png');scene.render.filepath=str(f);start=time.monotonic();bpy.ops.render.render(write_still=True)",r"""  gdir=out/(name+'-'+arm+'-guides');assert not gdir.exists();gdir.mkdir()
  for n in guide_nodes.values():n.base_path=str(gdir)
  f=out/(name+'-'+arm+'.png');scene.render.filepath=str(f);start=time.monotonic();bpy.ops.render.render(write_still=True)
  guide_rows=[]
  for kind in ('beauty','albedo','normal'):
   gp=gdir/f'{kind}-{scene.frame_current:04d}.exr';assert gp.is_file() and gp.stat().st_size>100
   with gp.open('rb')as gf:assert gf.read(4)==b'\x76\x2f\x31\x01'
   guide_rows.append({'kind':kind,'file':str(gp.relative_to(out)),'sha256':H(gp),'bytes':gp.stat().st_size})
  assert len(list(gdir.iterdir()))==3""")
rep("'actualCropDimensions':[x1-x0,y1-y0],'renderBorderReadback':values,'sourceUnchanged':True}","'actualCropDimensions':[x1-x0,y1-y0],'renderBorderReadback':values,'sourceUnchanged':True,'trueFloatGuideFiles':guide_rows}")
rep("proof.update(terminal='MUGI_XFX_RAW_CROP_CONVERGENCE_ACTUAL_COMPARE_PENDING',sourceSupplementaryFinal=supplementary(imported));save();print(proof['terminal'],flush=True)","proof.update(terminal='MUGI_GLASS_TRUE_GUIDE_CROP_CAPTURE_RANGE_PENDING',sourceSupplementaryFinal=supplementary(imported),scope='historical glass-only crop source exact, 64/512/64 spp across all arms, 3 true compositor guide sockets, no denoise/filter; prior full guide/whole crop HOLD retained');save();print(proof['terminal'],flush=True)")
# Distinct checkpoint/parallel architecture: one independent arm per fresh Blender process.
rep("assert len(scene.view_layers)==1;vl=scene.view_layers[0];vl.cycles.denoising_store_passes=True","assert len(scene.view_layers)==1;vl=scene.view_layers[0];vl.cycles.denoising_store_passes=True;assert hasattr(vl.cycles,'pass_debug_sample_count');vl.cycles.pass_debug_sample_count=True")
rep("for socket,name in [('Image','beauty'),('Denoising Albedo','albedo'),('Denoising Normal','normal')]:","for socket,name in [('Image','beauty'),('Alpha','alpha'),('Debug Sample Count','sample-count')]:")
rep("# Integer-safe border locations:",r"""# Sample-offset API exact. No guides consumed; original guide HOLD keeps full authority.
assert H(pathlib.Path('/tmp/mugi-glass-true-guide-crop-audit-v1.json'))=='ac7d7ce00ecbf6d244eaa90ffbf4cf4153911dc8ab5e8ad5a753115ce3517760'
pg=pathlib.Path('/tmp/mugi-glass-true-guide-crop-actual-v1');assert H(pg/'receipt.json')=='ce011ad283d88893cc6262581790b55b576846ee0d4c2c5807abac650550a1ef'
pgr=json.loads((pg/'receipt.json').read_text())
import importlib.util
dp=pathlib.Path('/tmp/mugi-closure-crop-control-decoder-v1.py');assert H(dp)=='aff4da8298d24955102a59a1ef757b434e615f161f51c959d44fbe7413dbfe6e'
ds=importlib.util.spec_from_file_location('partition_decoder',dp);dec=importlib.util.module_from_spec(ds);ds.loader.exec_module(dec)
armId=os.environ['MUGI_SAMPLE_OFFSET_ARM'];plans={'A0':(64,0),'B0':(32,0),'B1':(32,32),'A1':(64,0)};assert armId in plans
assert scene.cycles.sample_offset==0 and scene.cycles.time_limit==0 and not scene.cycles.use_guiding and not scene.cycles.use_animated_seed and not scene.cycles.use_adaptive_sampling and not scene.cycles.use_denoising
assert vl.samples==0
pattern=scene.cycles.sampling_pattern
proof['sampleOffsetExperiment']={'arm':armId,'sampleCount':plans[armId][0],'sampleOffset':plans[armId][1],'totalPlannedSamples':64,'seed':17,'pattern':pattern,'adaptive':False,'pathGuiding':False,'timeLimit':0,'animatedSeed':False,'viewLayerSamplesOverride':0,'sourcePriorGuideHoldSHA':'ac7d7ce00ecbf6d244eaa90ffbf4cf4153911dc8ab5e8ad5a753115ce3517760','noGuideConsumption':True,'alphaRequiredOpaque':True,'sampleCountOutputPolicy':'Blender debug sample count normalized by pass accessor sample count; require exact all1, record actual configured/readback count and completion; not per-sample telemetry','mergePolicy':'independent weighted linear RGB means with count verified; no sRGB averaging'}
save()
# Integer-safe border locations:""")
rep("for arm,sp in [('A0',64),('B',512),('A1',64)]:","for arm,sp,off in [(armId,*plans[armId])]:")
rep("scene.cycles.samples=sp;assert scene.cycles.seed==17 and not scene.cycles.use_denoising and not scene.cycles.use_adaptive_sampling","scene.cycles.samples=sp;scene.cycles.sample_offset=off;assert scene.cycles.samples==sp and scene.cycles.sample_offset==off and scene.cycles.seed==17 and scene.cycles.sampling_pattern==pattern and not scene.cycles.use_denoising and not scene.cycles.use_adaptive_sampling and not scene.cycles.use_guiding and not scene.cycles.use_animated_seed and scene.cycles.time_limit==0 and vl.samples==0")
rep("for kind in ('beauty','albedo','normal'):","for kind in ('beauty','alpha','sample-count'):")
rep("  assert len(list(gdir.iterdir()))==3",r"""  assert len(list(gdir.iterdir()))==3
  assert scene.cycles.samples==sp and scene.cycles.sample_offset==off and scene.cycles.seed==17 and scene.cycles.sampling_pattern==pattern
  floatRows={}
  for g in guide_rows:
   k=g['kind'];v=dec.exr_float(out/g['file'],k);floatRows[k]=dec.H(v)
   if k in ('alpha','sample-count'):assert all(q[0]==1.0 for q in struct.iter_unpack('<f',v)),('opaque alpha/normalized full sample count HOLD',arm,k)
   else:assert all(math.isfinite(q[0])and q[0]>=0 for q in struct.iter_unpack('<f',v))
  control=None
  if arm in ('A0','A1'):
   prev=next(q for q in pgr['arms']if q['arm']==arm)
   pp=pg/prev['file'];assert H(pp)==prev['sha256']and dec.png_rgb(f)==dec.png_rgb(pp)and dec.H(dec.png_rgb(f))=='e3f7ebb0c012941a6b0c1256d40721efe6ad85c93f618951c9daf5585dde64c9'
   pb=next(q for q in prev['trueFloatGuideFiles']if q['kind']=='beauty');bf=pg/pb['file'];assert H(bf)==pb['sha256']
   bv=next(q for q in guide_rows if q['kind']=='beauty');assert dec.exr_float(out/bv['file'],'beauty')==dec.exr_float(bf,'beauty') and floatRows['beauty']=='310e46a6307d751cb982ac834a1940a675eaac39377c180a5a23b95e21830f4c'
   control={'historicalRGBExact':True,'historicalBeautyFloatExact':True}
""")
rep("'sourceUnchanged':True,'trueFloatGuideFiles':guide_rows}","'sourceUnchanged':True,'linearCaptureFiles':guide_rows,'linearFloatSHAs':floatRows,'sampleOffset':off,'sampleCountReadback':scene.cycles.samples,'sampleOffsetReadback':scene.cycles.sample_offset,'alphaOpaqueAllPixels':True,'normalizedDebugSampleCountAllPixels1':True,'historicalControl':control}")
rep("terminal='MUGI_GLASS_TRUE_GUIDE_CROP_CAPTURE_RANGE_PENDING'","terminal='MUGI_GLASS_SAMPLE_OFFSET_ARM_CAPTURE_PENDING_MERGE'")
rep("scope='historical glass-only crop source exact, 64/512/64 spp across all arms, 3 true compositor guide sockets, no denoise/filter; prior full guide/whole crop HOLD retained'","scope='private historical glass fixed crop, single independent sample-offset arm, source/camera/rig unchanged, linear RGB beauty plus alpha and normalized sample-count capture only, no guide use/denoise/quality admission'")
ast.parse(s)
exec(compile(s,str(old),'exec'),{'__name__':'__main__','__file__':str(old)})
