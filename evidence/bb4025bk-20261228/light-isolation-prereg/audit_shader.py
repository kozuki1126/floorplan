"""Standalone no-render imported shader/texture audit for BB4025BK.
blender -b -t 1 --factory-startup --python audit_shader.py -- NEAR.glb RAW-receipt.json
CPU lane root only. stdout JSON; no scene save, no source change.
"""
import bpy,sys,json,hashlib,struct,zlib,math
from pathlib import Path
a=sys.argv[sys.argv.index('--')+1:];assert len(a)==2
glb,rec=map(Path,a);sha=lambda b:hashlib.sha256(b).hexdigest();g=glb.read_bytes();r=rec.read_bytes()
assert sha(g)=='99382f68c9e5296be0cbc3b1640111c010b43cae3698ed47795461ff10c487f2'
assert sha(r)=='980846554a606fe41ca624b7cb96485f8d17257ddbe44bf45c2d77a0d2fe3b6c'
size,kind=struct.unpack_from('<I4s',g,12);assert kind==b'JSON';doc=json.loads(g[20:20+size]);off=20+size
n,kind=struct.unpack_from('<I4s',g,off);assert kind==b'BIN\0';bin=g[off+8:off+8+n]
expect={}
for m in doc['materials']:
 role=m['name'];p=m['pbrMetallicRoughness'];assert set(p)=={'baseColorTexture','metallicFactor','roughnessFactor'}
 assert p['metallicFactor']==0 and abs(p['roughnessFactor']-.62)<1e-6
 tex=doc['textures'][p['baseColorTexture']['index']];im=doc['images'][tex['source']];bv=doc['bufferViews'][im['bufferView']];q=bv.get('byteOffset',0);b=bin[q:q+bv['byteLength']]
 expect[role]=b
assert {k:sha(v) for k,v in expect.items()}=={'woven_pp_floor_approx':'36ad893314877d764800b7a6832edfccd484feb3422a5c00ff5ee81cfbaabc55','woven_pp_wall_approx':'a5ee02c5e8c260ddd7ef187111b4f209a72f8438eae9ebe4cc05caf145a438c6'}
for pr in doc['meshes'][0]['primitives']:assert set(pr['attributes'])=={'POSITION','NORMAL','TEXCOORD_0'}
def rgbpng(b):
 assert b[:8]==b'\x89PNG\r\n\x1a\n';o=8;data=[]
 while o<len(b):
  n,k=struct.unpack_from('>I4s',b,o);d=b[o+8:o+8+n];o+=n+12
  if k==b'IHDR':
   w,h,depth,ct,_,_,_=struct.unpack('>IIBBBBB',d);assert (depth,ct)==(8,2)
  elif k==b'IDAT':data.append(d)
 raw=zlib.decompress(b''.join(data));stride=1+3*w
 assert len(raw)==stride*h and all(raw[y*stride]==0 for y in range(h))
 return w,h,raw,stride
def lin(q):return q/12.92 if q<=.04045 else ((q+.055)/1.055)**2.4
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(glb));objs=[o for o in bpy.context.scene.objects if o.type=='MESH'];assert objs
for o in objs:o.data.calc_loop_triangles()
assert sum(len(o.data.loop_triangles) for o in objs)==576
assert all(len(o.data.uv_layers)==1 and len(o.data.color_attributes)==0 for o in objs)
mats={a.material.name:a.material for o in objs for a in o.material_slots};assert set(mats)==set(expect)
rows=[]
for role,m in sorted(mats.items()):
 t=m.node_tree;bs=[n for n in t.nodes if n.type=='BSDF_PRINCIPLED'];assert len(bs)==1;bs=bs[0]
 out=[n for n in t.nodes if n.type=='OUTPUT_MATERIAL' and n.is_active_output];assert len(out)==1
 assert len(out[0].inputs['Surface'].links)==1 and out[0].inputs['Surface'].links[0].from_node==bs
 links=bs.inputs['Base Color'].links;assert len(links)==1 and links[0].from_socket.name=='Color';tx=links[0].from_node;assert tx.type=='TEX_IMAGE'
 assert tx.image is not None and tx.image.colorspace_settings.name=='sRGB'
 assert tx.image.packed_file is not None and sha(bytes(tx.image.packed_file.data))==sha(expect[role])
 assert tx.interpolation=='Linear' and tx.extension=='REPEAT'
 uv=tx.inputs['Vector'];assert len(uv.links)<=1
 if uv.links:
  un=uv.links[0].from_node;assert un.type=='UVMAP';assert un.uv_map in {q.name for o in objs for q in o.data.uv_layers}
 for k,v in [('Metallic',0.),('Roughness',.62),('Alpha',1.)]:
  x=bs.inputs[k];assert not x.is_linked and abs(x.default_value-v)<1e-6,(role,k,x.default_value)
 ec=bs.inputs['Emission Color'];es=bs.inputs['Emission Strength'];assert not ec.is_linked and not es.is_linked and (es.default_value==0 or max(ec.default_value[:3])==0)
 assert not bs.inputs['Normal'].is_linked
 w,h,raw,stride=rgbpng(expect[role]);assert tuple(tx.image.size)==(w,h)
 # This API may expose decoded linear or encoded floats depending Blender build; distinguish without guessing.
 samples=[]
 for x,y in [(0,0),(17,31),(w//2,h//2),(w-1,h-1),(31,71)]:
  off=y*stride+1+x*3;rgb=tuple(q/255 for q in raw[off:off+3]);bufidx=4*((h-1-y)*w+x);got=tuple(tx.image.pixels[bufidx+j] for j in range(3))
  samples.append(dict(pixelXY=[x,y],sourceSRGB=rgb,linearExpected=[lin(q) for q in rgb],imageBuffer=got))
 errE=max(abs(v-a) for s in samples for v,a in zip(s['imageBuffer'],s['sourceSRGB']));errL=max(abs(v-a) for s in samples for v,a in zip(s['imageBuffer'],s['linearExpected']))
 assert min(errE,errL)<.0001,(role,errE,errL)
 rows.append(dict(role=role,embeddedPackedSHA=sha(expect[role]),imageSize=[w,h],colorSpace='sRGB',baseColorSource='direct TEX_IMAGE Color',interpolation=tx.interpolation,extension=tx.extension,uv='implicit active only' if not uv.links else uv.links[0].from_node.uv_map,metallic=0,roughness=.62,alpha=1,emissionStrength=float(es.default_value),emissionColor=list(ec.default_value),effectiveEmissionZero=True,normalMap=False,bufferRepresentation='encoded-sRGB-like' if errE<errL else 'linear-decoded-like',encodedError=errE,linearError=errL,samples=samples))
assert sha(glb.read_bytes())==sha(g) and sha(rec.read_bytes())==sha(r)
print(json.dumps(dict(terminal='PASS_IMPORTED_SHADER_SRGB_SOURCE_ROLES_NO_RENDER',sourceGLBSHA=sha(g),rawReceiptSHA=sha(r),roles=rows,scope='imported shader and exact bytes only, no physical color or light calibration'),indent=2))
