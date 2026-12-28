"""Source-only exact prior YORU driver adapter; no Blender invocation."""
import pathlib,hashlib
P=pathlib.Path(__file__).resolve().parent;src=pathlib.Path('/tmp/render_industry_source_stills_yoru.py')
H=lambda b:hashlib.sha256(b).hexdigest()
assert H(src.read_bytes())=='13b4ad49d0c52d9572026f1d6f4a0f7918bc184f4a8e324b2f380b1ebc32b9f5'
q=P/'quality.py';assert H(q.read_bytes())=='c677d9acc8eea35b95dfc33b1d19170c472c59fa9ad493929a9e9047c9127bda'
s=src.read_text()
old="ap.add_argument('--expected-plan-sha',required=True);"
new="ap.add_argument('--expected-capability-sha',required=True);"+old
assert s.count(old)==1;s=s.replace(old,new)
start=s.index('  for sh in shots:\n   cam.location=')
end=s.index('\n except Exception as e:',start)
replacement="""  helper=Path(__file__).resolve().parent/'quality.py';exact(helper,'c677d9acc8eea35b95dfc33b1d19170c472c59fa9ad493929a9e9047c9127bda')
  sp=importlib.util.spec_from_file_location('fixed_native_quality_v1',helper);quality=importlib.util.module_from_spec(sp);sp.loader.exec_module(quality)
  quality.run(a=a,r=r,rp=rp,save=save,scene=s,cam=cam,camd=camd,shots=shots,rig_signature=rig_signature,frozenRig=frozenRig,base=base,native=native,fp=fp,meshes=meshes,tree=tree,actual_ray=actual_ray,cap_sha=a.expected_capability_sha)
  exact(a.glb,src['glbSha256']);exact(importPath,src['privateImport']['derivativeSha256']);exact(a.native,src['nativeSha256']);exact(a.canonical,src['canonicalSha256'])
"""
s=s[:start]+replacement+s[end:]
old="r['terminal']=='INDUSTRY_SOURCE_BOUND_DIAGNOSTIC_STILLS_CAPTURED_VISUAL_REVIEW_PENDING'"
assert s.count(old)==1;s=s.replace(old,"r['terminal']=='NATIVE_GUIDED_STILLS_CAPTURED_INDEPENDENT_AUDIT_REQUIRED'")
out=P/'yoru-native-quality.py';assert not out.exists();out.write_text(s);print(H(out.read_bytes()))
