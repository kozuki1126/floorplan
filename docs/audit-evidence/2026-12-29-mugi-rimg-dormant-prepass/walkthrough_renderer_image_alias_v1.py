#!/usr/bin/env python3
"""Dormant renderer-only image alias prepass V1. No ordinary/native imports or writes."""
import argparse,collections,hashlib,json,pathlib,struct,zlib
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
if not __debug__:raise RuntimeError('renderer alias strict guards require normal Python execution')
MAX_RAW_BYTES=32*1024*1024
MAX_IMAGES=512
MAX_RGBA_BYTES=128*1024*1024
# Exact source bytes and one-scope candidate pins only. No generic product admission.
ADMISSIONS={
 'c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09':('MUGI_BL039_RIMG1','ea741c8af100e2380d3704893445f1f9d9e3173d3e0207f74ecd45ca92b8264e',365,16,367),
 '1620cde65d016947df9df24cb8c11fae547c5c11cbd777ebe5ffe9c1a1784758':('HIBIKI_RIMG1_NOOP','1620cde65d016947df9df24cb8c11fae547c5c11cbd777ebe5ffe9c1a1784758',19,19,567)}
ROLES={'pbrMetallicRoughness.baseColorTexture','pbrMetallicRoughness.metallicRoughnessTexture','normalTexture'}
def unique_json(pairs):
 d={}
 for k,v in pairs:
  if k in d:raise ValueError('duplicate JSON key')
  d[k]=v
 return d
def reject_constant(v):raise ValueError('nonfinite JSON constant '+v)
EXTENSIONS={'KHR_texture_transform','EXT_materials_bump','KHR_materials_specular','KHR_materials_clearcoat','KHR_materials_transmission','KHR_materials_volume','KHR_materials_anisotropy','KHR_materials_emissive_strength','KHR_materials_unlit','KHR_materials_ior'}
def parse(b):
 assert type(b)is bytes and 28<=len(b)<=MAX_RAW_BYTES and struct.unpack_from('<4sII',b)==(b'glTF',2,len(b))
 n,k=struct.unpack_from('<I4s',b,12);assert k==b'JSON' and n>0 and n%4==0 and 28+n<=len(b)
 j=json.loads(b[20:20+n],object_pairs_hook=unique_json,parse_constant=reject_constant);sz,k=struct.unpack_from('<I4s',b,20+n);assert k==b'BIN\0' and 28+n+sz==len(b)
 return j,b[28+n:]
def role_uses(j):
 images=j['images'];textures=j['textures'];uses=collections.defaultdict(list)
 def walk(x,mi,path=()):
  if isinstance(x,dict):
   for k,v in x.items():
    if k=='extras':continue
    if k.endswith('Texture') and isinstance(v,dict) and 'index' in v:
     assert '.'.join(path+(k,)) in ROLES,'unknown material texture role'
     ix=v['index'];assert type(ix)is int and 0<=ix<len(textures)
     t=textures[ix];im=t['source'];assert type(im)is int and 0<=im<len(images)
     uses[im].append((mi,'.'.join(path+(k,)),ix,v))
    else:walk(v,mi,path+(k,))
  elif isinstance(x,list):
   for i,v in enumerate(x):walk(v,mi,path+(str(i),))
 for mi,m in enumerate(j['materials']):walk(m,mi)
 assert {x[2]for l in uses.values()for x in l}==set(range(len(textures)))
 return uses
def extensions_exact(x):
 if isinstance(x,list):
  for v in x:extensions_exact(v)
 elif isinstance(x,dict):
  for k,v in x.items():
   if k=='extras':continue
   if k=='extensions':assert isinstance(v,dict)and set(v)<=EXTENSIONS,'unknown nested glTF extension'
   extensions_exact(v)
def png_info(d):
 assert d[:8]==b'\x89PNG\r\n\x1a\n'
 pos=8;names=[];wh=None
 while pos+12<=len(d):
  n,k=struct.unpack_from('>I4s',d,pos);end=pos+12+n;assert end<=len(d)
  q=d[pos+8:pos+8+n];crc=struct.unpack_from('>I',d,pos+8+n)[0];assert zlib.crc32(k+q)&0xffffffff==crc
  if k==b'IHDR':
   assert not names and n==13
   w,h,depth,kind,comp,flt,interlace=struct.unpack('>IIBBBBB',q)
   assert 0<w<=2048 and 0<h<=2048 and (depth,kind,comp,flt,interlace)==(8,6,0,0,0)
   wh=(w,h)
  names.append(k);pos=end
  if k==b'IEND':assert n==0;break
 assert wh and names[-1]==b'IEND'and names.count(b'IHDR')==1 and b'IDAT'in names
 assert len(d)-pos<=3 and all(v==0 for v in d[pos:])
 return wh
def inventory(j,bin):
 extensions_exact(j)
 assert set(j.get('extensionsUsed',[]))<=EXTENSIONS and set(j.get('extensionsRequired',[]))<=EXTENSIONS
 assert set(j.keys())<={'asset','scenes','scene','nodes','bufferViews','buffers','accessors','materials','textures','images','samplers','meshes','extensionsUsed','extensionsRequired'}
 assert len(j['buffers'])==1 and set(j['buffers'][0])=={'byteLength'} and 0<=len(bin)-j['buffers'][0]['byteLength']<=3
 assert all(v==0 for v in bin[j['buffers'][0]['byteLength']:] )
 tx=j['textures'];sam=j['samplers'];images=j['images'];uses=role_uses(j)
 for t in tx:assert {'source','sampler'}<=set(t)<={'source','sampler','name'} and type(t['sampler'])is int and 0<=t['sampler']<len(sam)
 assert 0<len(images)<=MAX_IMAGES
 groups={};rows=[];remap={};verifiedViews={};totalRgba=0
 accessorViews={a['bufferView']for a in j['accessors']if 'bufferView'in a}
 for i,im in enumerate(images):
  assert set(im)=={'mimeType','bufferView'} and im['mimeType']=='image/png'
  assert type(im['bufferView'])is int and 0<=im['bufferView']<len(j['bufferViews'])and im['bufferView']not in accessorViews
  v=j['bufferViews'][im['bufferView']];assert v['buffer']==0 and set(v)<={'buffer','byteOffset','byteLength'}
  a=v.get('byteOffset',0);e=a+v['byteLength'];assert type(a)is int and type(v['byteLength'])is int and a%4==0 and 0<=a<e<=j['buffers'][0]['byteLength']
  if im['bufferView']not in verifiedViews:
   d=bin[a:e];w,h=png_info(d);verifiedViews[im['bufferView']]=(H(d),w,h,e-a)
  digest,w,h,encoded=verifiedViews[im['bufferView']]
  totalRgba+=w*h*4;assert totalRgba<=MAX_RGBA_BYTES
  roles=tuple(sorted({q[1]for q in uses[i]}));assert len(roles)==1
  samplers=tuple(sorted({json.dumps(sam[tx[q[2]]['sampler']],sort_keys=True,separators=(',',':'))for q in uses[i]}));assert len(samplers)==1
  # Exact same embedded view AND payload hash AND logical map role AND sampler values.
  key=(im['bufferView'],digest,roles,samplers);idx=groups.setdefault(key,len(groups));remap[i]=idx
  x,y=w,h;mip=0
  while True:
   mip+=4*x*y
   if x==y==1:break
   x,y=max(1,x//2),max(1,y//2)
  rows.append(dict(imageIndex=i,canonicalIndex=idx,bufferView=im['bufferView'],payloadSHA=digest,width=w,height=h,role=roles[0],sampler=json.loads(samplers[0]),textureIndices=sorted({q[2]for q in uses[i]}),logicalSlotCount=len(uses[i]),rgbaBytes=w*h*4,fullMipRgbaBytes=mip,encodedBytes=encoded))
 assert len({r['bufferView']for r in rows})==len(groups)==len({r['payloadSHA']for r in rows}), 'same view with different role or sampler: do not merge; separate new scope'
 return rows,remap
def totals(rows):return {k:sum(r[k]for r in rows)for k in ('rgbaBytes','fullMipRgbaBytes','encodedBytes')}
def _analyze_exact(a):
 # Pure internal structural analyzer. No source admission or external write.
 j,bin=parse(a);rows,remap=inventory(j,bin)
 # Keep the original order of first canonical image occurrence. Wrappers never merged.
 representative={}
 for r in rows:representative.setdefault(r['canonicalIndex'],r)
 expected={**j,'images':[j['images'][r['imageIndex']]for r in representative.values()],
           'textures':[{**t,'source':remap[t['source']]}for t in j['textures']]}
 if len(rows)==len(representative):b=a
 else:
  jb=json.dumps(expected,ensure_ascii=False,separators=(',',':'),allow_nan=False).encode();jb+=b' '*(-len(jb)%4)
  payload=struct.pack('<I4s',len(jb),b'JSON')+jb+struct.pack('<I4s',len(bin),b'BIN\0')+bin
  b=struct.pack('<4sII',b'glTF',2,12+len(payload))+payload
 k,kbin=parse(b);assert k==expected and kbin==bin
 assert {x:y for x,y in j.items()if x not in ('images','textures')}=={x:y for x,y in k.items()if x not in ('images','textures')}
 assert len(k['textures'])==len(j['textures']) and all({x:y for x,y in u.items()if x!='source'}=={x:y for x,y in v.items()if x!='source'} and j['images'][u['source']]==k['images'][v['source']]for u,v in zip(j['textures'],k['textures']))
 b_rows,b_remap=inventory(k,kbin);assert len(b_rows)==len(representative) and len(set(b_remap.values()))==len(b_rows)
 rep=list(representative.values());assert totals(rep)==totals(b_rows)
 receipt=dict(terminal='PASS_STATIC_RENDER_IMAGE_ALIAS_REFERENCE_ONLY',sourceSHA=H(a),sourceBytes=len(a),candidateSHA=H(b),candidateBytes=len(b),originalImageRows=len(rows),candidateImageRows=len(rep),textureWrapperCount=len(j['textures']),materialCount=len(j['materials']),originalImageIndexTotals=totals(rows),uniqueResourceTotals=totals(rep),sourceBINExact=True,nonImageJSONExact=True,materialSlotWrapperSamplerUVUnchanged=True,imageAliasRows=rows,rendererAdmission=False,nativeAdmission=False,videoAdmission=False,scope='structural renderer-only reference; theoretical RGBA cost; no renderer/public/native/video admission')
 return b,receipt
def prepare_renderer_reference(raw,*,enabled=False,expected_source_sha=None):
 """Opt-in renderer artifact only. Returns immutable bytes and receipt; no cache.
 Disabled: exact original bytes, no transformation; never used by ordinary exporter.
 Enabled: trusted caller supplies current source SHA from a separately admitted
 renderer manifest; only already qualified exact source bytes accepted in V1.
 """
 assert type(raw)is bytes and type(enabled)is bool
 if not enabled:
  return raw,{'terminal':'RENDERER_IMAGE_ALIAS_DISABLED_BYTE_EXACT','sourceSHA':H(raw),'candidateSHA':H(raw),'rendererAdmission':False,'nativeAdmission':False,'videoAdmission':False}
 assert isinstance(expected_source_sha,str)and expected_source_sha in ADMISSIONS,'unadmitted renderer source'
 assert len(raw)<=MAX_RAW_BYTES and H(raw)==expected_source_sha,'renderer source SHA mismatch'
 scope,pin,old_count,new_count,wrappers=ADMISSIONS[expected_source_sha]
 out,receipt=_analyze_exact(raw)
 assert H(out)==pin and receipt['originalImageRows']==old_count and receipt['candidateImageRows']==new_count and receipt['textureWrapperCount']==wrappers,'qualified candidate pin mismatch'
 receipt.update(terminal='RENDERER_IMAGE_ALIAS_REFERENCE_READY_ONLY',sourceAdmissionScope=scope,enabled=True,cachePolicy='call-local; immutable output; no retained cache or source disposal')
 return out,receipt

def main():
 ap=argparse.ArgumentParser();ap.add_argument('input',type=P);ap.add_argument('--source-sha');ap.add_argument('--opt-in',action='store_true');ap.add_argument('--output-dir',type=P);a=ap.parse_args()
 assert a.input.is_file() and not a.input.is_symlink() and a.input.stat().st_size<=MAX_RAW_BYTES
 raw=a.input.read_bytes()
 if not a.opt_in:
  assert a.output_dir is None,'disabled mode never writes an artifact'
  _,r=prepare_renderer_reference(raw);print(json.dumps(r,indent=2));return
 assert a.output_dir is not None and a.output_dir.absolute().parent.resolve()==a.output_dir.absolute().parent and not a.output_dir.exists()
 assert str(a.output_dir.absolute()).startswith('/tmp/'),'private scratch only in V1'
 output,r=prepare_renderer_reference(raw,enabled=True,expected_source_sha=a.source_sha)
 assert a.input.read_bytes()==raw
 a.output_dir.mkdir()
 with (a.output_dir/'renderer-image-alias.glb').open('xb')as f:f.write(output)
 assert H((a.output_dir/'renderer-image-alias.glb').read_bytes())==r['candidateSHA'] and a.input.read_bytes()==raw
 # Terminal receipt last; an incomplete scratch directory is not consumable.
 with (a.output_dir/'receipt.json').open('x')as f:json.dump(r,f,indent=2,ensure_ascii=False);f.write('\n')
 print(json.dumps({k:v for k,v in r.items()if k!='imageAliasRows'},indent=2))
if __name__=='__main__':main()
