import pathlib,hashlib
P=pathlib.Path(__file__).resolve().parent;src=pathlib.Path('/tmp/render_industry_source_stills_yoru.py')
H=lambda b:hashlib.sha256(b).hexdigest();assert H(src.read_bytes())=='13b4ad49d0c52d9572026f1d6f4a0f7918bc184f4a8e324b2f380b1ebc32b9f5'
q=P/'guide-capture.py';h=H(q.read_bytes());assert h=='23c8d4b5ab6e22ca411de7fc93395665c2e838f84ee6fee1d3662239b9f8458c'
s=src.read_text();start=s.index('  for sh in shots:\n   cam.location=');end=s.index('\n except Exception as e:',start)
replacement=f"""  helper=Path(__file__).resolve().parent/'guide-capture.py';exact(helper,'{h}')
  sp=importlib.util.spec_from_file_location('fixed_true_guide_capture',helper);quality=importlib.util.module_from_spec(sp);sp.loader.exec_module(quality)
  quality.run(a=a,r=r,rp=rp,save=save,scene=s,cam=cam,camd=camd,shots=shots,rig_signature=rig_signature,frozenRig=frozenRig,base=base,native=native,fp=fp,meshes=meshes,tree=tree,actual_ray=actual_ray)
  exact(a.glb,src['glbSha256']);exact(importPath,src['privateImport']['derivativeSha256']);exact(a.native,src['nativeSha256']);exact(a.canonical,src['canonicalSha256'])
"""
s=s[:start]+replacement+s[end:];old="r['terminal']=='INDUSTRY_SOURCE_BOUND_DIAGNOSTIC_STILLS_CAPTURED_VISUAL_REVIEW_PENDING'";assert s.count(old)==1;s=s.replace(old,"r['terminal']=='YORU_TRUE_LINEAR_GUIDES_CAPTURE_ONLY_RANGE_PENDING'")
out=P/'yoru-guide-capture.py';assert not out.exists();out.write_text(s);print(H(out.read_bytes()))
