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
ast.parse(s)
exec(compile(s,str(old),'exec'),{'__name__':'__main__','__file__':str(old)})
