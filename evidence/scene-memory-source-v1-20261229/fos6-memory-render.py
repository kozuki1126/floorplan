#!/usr/bin/env python3
"""Exact completed FOS6 B source renderer plus instrumentation only.
All memory arms render same B source; B trial may use independently proven private alias derivative."""
from pathlib import Path
import hashlib,ast
p=Path('/tmp/localmart-fos6-fixed-render.py');raw=p.read_bytes()
assert hashlib.sha256(raw).hexdigest()=='84dc2d5e36529cba4c12fff1e6a698ac30ef0998fd19c81186c6eef3cbba05d6'
s=raw.decode();marker="exec(compile(s,str(p),'exec'),globals(),globals())"
assert s.count(marker)==1
injection=r'''
# Same instrumentation in all memory arms, exact completed source renderer otherwise.
def inst(old,new):
 global s
 assert s.count(old)==1,old
 s=s.replace(old,new)
inst("  bpy.ops.wm.read_factory_settings(use_empty=True);orig=BlenderNode.create_object;mapping={}",
"""  bpy.ops.wm.read_factory_settings(use_empty=True);orig=BlenderNode.create_object;mapping={}
  _mpath=P('/tmp/scene-memory-source-v1/memory_probe.py');exact(_mpath,'d98dfcbafcffbff2515f8c69efc2503c358afdc08677b494c2c8b9909b4264ed')
  _mspec=importlib.util.spec_from_file_location('memory_probe_exact',_mpath);_mem=importlib.util.module_from_spec(_mspec);_mspec.loader.exec_module(_mem)
  _mem.snap('before-import',a.out/'memory-probe.jsonl')
""")
inst("  bpy.context.view_layer.update();s=bpy.context.scene;native=list(s.objects);meshes=[o for o in native if o.type=='MESH'];",
"  bpy.context.view_layer.update();s=bpy.context.scene;_mem.snap('after-import',a.out/'memory-probe.jsonl',s);native=list(s.objects);meshes=[o for o in native if o.type=='MESH'];")
inst("   dst=a.out/(sh['id']+'.png');need(not dst.exists(),'fresh output image');s.render.filepath=str(dst);t0=time.monotonic();bpy.ops.render.render(write_still=True)",
"   _mem.snap('pre-render-verified',a.out/'memory-probe.jsonl',s)\n   dst=a.out/(sh['id']+'.png');need(not dst.exists(),'fresh output image');s.render.filepath=str(dst);t0=time.monotonic();bpy.ops.render.render(write_still=True)\n   _mem.snap('post-render',a.out/'memory-probe.jsonl',s)")
exec(compile(s,str(p),'exec'),globals(),globals())
'''
s=s.replace(marker,injection);ast.parse(s)
exec(compile(s,str(p),'exec'),globals(),globals())
