"""Pre-import East exact private GLB alias utility and normalized source contract; root only."""
import hashlib,json,inspect,collections
from pathlib import Path as P
import numpy as np
H=lambda b:hashlib.sha256(b).hexdigest()
def patch_modules(base,light,original):
 d=inspect.getsource(base.digest);old='h.update(node.image.name.encode())';assert d.count(old)==1
 s=inspect.getsource(light.supplemental);old2='h.update(im.name.encode())';assert s.count(old2)==1
 bd=dict(base.__dict__,original=original);ld=dict(light.__dict__,original=original);exec(compile(d.replace(old,'h.update(original[(mat.name,node.name)].encode())'),'<preimport-normalized-base>','exec'),bd);exec(compile(s.replace(old2,'h.update(original[(mat.name,node.name)].encode())'),'<preimport-normalized-supplemental>','exec'),ld)
 base.digest=bd['digest'];light.supplemental=ld['supplemental']
def old_use_map(old):
 return {(m,n):r for r in old['snapshotPackedImageClosure']for m,n in r['uses']}
def source_mapping(old):
 return {k:r['name']for k,r in old_use_map(old).items()}
def verify_import(source,old,alias_dir,alias_contract):
 import bpy
 orig=old_use_map(old);ns=alias_contract.nodes(source);assert set(ns)==set(orig)
 image_names=set();decoded={};uses=[]
 for key,(mat,node,im)in sorted(ns.items()):
  r=orig[key];st=alias_contract.image_state(im)
  assert st['source']==r['source'] and st['size']==r['size'] and st['colorspace']==r['colorspace'] and st['alphaMode']==r['alphaMode'] and len(r['packedFiles'])==1 and st['packedBytes']==r['packedFiles'][0]['bytes']and st['packedSHA']==r['packedFiles'][0]['sha256']
  image_names.add(im.name)
  uses.append({**alias_contract.node_state(mat,node,im),'historicalImage':r['name'],'actualImage':im.name,'packedSHA':st['packedSHA']})
  if im.name in decoded:continue
  # Independent fresh source decoder for each unique exact PNG. Does not allocate 293 images.
  path=alias_dir/('source-decode-'+st['packedSHA']+'.png');payload=im.packed_files[0].packed_file.data
  assert H(payload)==st['packedSHA'];assert not path.exists();path.write_bytes(payload)
  test=bpy.data.images.load(str(path),check_existing=False)
  try:
   test.colorspace_settings.name=st['colorspace'];test.alpha_mode=st['alphaMode']
   assert list(test.size)==st['size']and test.channels==im.channels and test.depth==im.depth and bool(test.is_float)==bool(im.is_float)
   pix=alias_contract.decode(im);ref=alias_contract.decode(test);assert pix.dtype==ref.dtype and pix.shape==ref.shape and pix.tobytes()==ref.tobytes()
   decoded[im.name]={'packedSHA':st['packedSHA'],'floatSHA':H(pix.tobytes()),'floatElements':pix.size,'independentSourceDecodeExact':True}
   del pix,ref
  finally:
   assert test.users==0;bpy.data.images.remove(test,do_unlink=False)
  # Source verification copies are new, retain for provenance; tiny 16 total.
  assert path.read_bytes()==payload
 assert len(image_names)==16 and len(decoded)==16 and len(orig)==sum(len(x['uses'])for x in old['snapshotPackedImageClosure'])
 assert len({v['packedSHA']for v in decoded.values()})==16
 return {'nodeRows':uses,'decodedUnique':decoded,'actualImageCount':len(image_names),'historicalImageCount':len(old['snapshotPackedImageClosure']),'historicalImageUseCount':len(orig),'originalImageNamesByUse':[[*k,v['name']]for k,v in sorted(orig.items())]}
