#!/usr/bin/env python3
"""Current exact MUGI source, all old camera/prop/lighting/BVH checks preserved.
Only memory treatment: release verification scratch after last required ray/proof; one fixed existing keyframe11 per arm."""
import pathlib,hashlib,ast,os
P=pathlib.Path;H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
current=P('/tmp/mugi-current1255-requalification-source/current-sales-actual.py')
ext=P('/tmp/mugi-walkthrough-pilot-keyframe-source/actual-extension.py')
original=P('/tmp/mugi-walkthrough-pilot-keyframe-source/actual.py')
assert H(current)=='a29f78d54ad061d0318d4fb0e1f72d55028f070dd244147fccdb149cfe948503'
assert H(ext)=='027f535561afd994860487fc0cafdf529ae959a97c67e57c67987c07962ad5ad'
assert H(original)=='5bce3292ef19ae064af7e68b2000dea762e8af1503b6034caf448fac8a1dde54'
assert os.environ['MUGI_PILOT_MODE']=='render' and os.environ['MUGI_PILOT_PROBE_SHA']=='4301c0c1e291a932e600de9e343e0ecbaaa873249171af46ba73708fc7a91283'
assert os.environ['MUGI_MEMORY_MODE']in('CONTROL','RELEASE')
x=ext.read_text()
intro=r'''
# Memory instrumentation only, all source validation unchanged.
_memfile=pathlib.Path('/tmp/scene-memory-source-v1/memory_probe.py')
assert H(_memfile)=='d98dfcbafcffbff2515f8c69efc2503c358afdc08677b494c2c8b9909b4264ed'
_mspec=importlib.util.spec_from_file_location('memory_probe_exact',_memfile);_mem=importlib.util.module_from_spec(_mspec);_mspec.loader.exec_module(_mem)
_mem.snap('post-native-source-before-props',out/'memory-probe.jsonl',scene)
'''
anchor='import importlib.util,zlib\nfrom pathlib import Path\n';assert x.count(anchor)==1;x=x.replace(anchor,anchor+intro)
old=" proof['terminal']='MUGI_ACTUAL_KEYFRAME_CAPTURE_PENDING';save()\n for idx in keys:"
new=r''' proof['terminal']='MUGI_ACTUAL_KEYFRAME_CAPTURE_PENDING';save()
 _mem.snap('verification-complete-scratch-held',out/'memory-probe.jsonl',scene)
 # Every camera/visibility/route probe, source owner mask and historical exact proof has completed and persisted.
 # Render loop uses guard(), package_digest(), camera_for() only. No later BVH/owner-list read is permitted.
 if os.environ['MUGI_MEMORY_MODE']=='RELEASE':
  import gc
  del verts,triangles,triangle_owners,bvh,old_tris,old_owners,old_bvh,pv,pt,pi,pbvh,masks
  gc.collect()
 _mem.snap('post-scratch-retirement-policy',out/'memory-probe.jsonl',scene)
 # Same predeclared actual historic keyframe11 in all memory trial arms; full original 4-frame proof retained separately.
 for idx in (11,):'''
assert x.count(old)==1;x=x.replace(old,new)
old2="  scene.render.filepath=str(f);t=time.monotonic();bpy.ops.render.render(write_still=True);guard();assert package_digest()==pf and f.stat().st_size>1000"
new2="  _mem.snap('pre-render-verified',out/'memory-probe.jsonl',scene)\n  scene.render.filepath=str(f);t=time.monotonic();bpy.ops.render.render(write_still=True);guard();assert package_digest()==pf and f.stat().st_size>1000\n  _mem.snap('post-render',out/'memory-probe.jsonl',scene)"
assert x.count(old2)==1;x=x.replace(old2,new2)
old3=" proof['terminal']='MUGI_FOUR_NATIVE_KEYFRAMES_CAPTURED_REVIEW_REQUIRED';save()"
new3=" proof['terminal']='MUGI_EXACT_KEYFRAME11_MEMORY_DIAGNOSTIC_REVIEW_REQUIRED';proof['memoryPolicy']=os.environ['MUGI_MEMORY_MODE'];save()"
assert x.count(old3)==1;x=x.replace(old3,new3);ast.parse(x)
# Same source composition as original actual.py; only substitute in-memory exact extension with instrumented text.
s=current.read_text();marker="exec(compile(s,str(old),'exec'),{'__name__':'__main__','__file__':str(old),'HERE2':HERE2})"
replacement="marker=' for key in selected:'\nassert s.count(marker)==1\ns=s[:s.index(marker)]+"+repr(x)+"\nast.parse(s)\n"+marker
assert s.count(marker)==1;s=s.replace(marker,replacement);ast.parse(s)
exec(compile(s,str(current),'exec'),{'__name__':'__main__','__file__':str(current)})
