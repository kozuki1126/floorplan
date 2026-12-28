#!/usr/bin/env python3
"""Private CG-only exact image-index alias elimination; no ordinary/native edits."""
import argparse,collections,hashlib,json,pathlib,struct
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
CASES={
'MUGI':('/tmp/offline-cg-result-mugi-current1255-bl039-cg-link-v1/worker/offline-diagnostic.glb','c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09'),
'HIBIKI':('/tmp/hibiki-retail-1258-facade-fallback-isolation-native-raw-v2/offline-diagnostic.glb','1620cde65d016947df9df24cb8c11fae547c5c11cbd777ebe5ffe9c1a1784758')}
EXTENSIONS={'KHR_texture_transform','EXT_materials_bump','KHR_materials_specular','KHR_materials_clearcoat','KHR_materials_transmission','KHR_materials_volume','KHR_materials_anisotropy','KHR_materials_emissive_strength','KHR_materials_unlit','KHR_materials_ior'}
def parse(b):
 assert struct.unpack_from('<4sII',b)==(b'glTF',2,len(b))
 n,k=struct.unpack_from('<I4s',b,12);assert k==b'JSON' and n%4==0
 j=json.loads(b[20:20+n]);sz,k=struct.unpack_from('<I4s',b,20+n);assert k==b'BIN\0' and 28+n+sz==len(b)
 return j,b[28+n:]
def role_uses(j):
 images=j['images'];textures=j['textures'];uses=collections.defaultdict(list)
 def walk(x,mi,path=()):
  if isinstance(x,dict):
   for k,v in x.items():
    if k=='extras':continue
    if k.endswith('Texture') and isinstance(v,dict) and 'index' in v:
     ix=v['index'];assert type(ix)is int and 0<=ix<len(textures)
     t=textures[ix];im=t['source'];assert type(im)is int and 0<=im<len(images)
     uses[im].append((mi,'.'.join(path+(k,)),ix,v))
    else:walk(v,mi,path+(k,))
  elif isinstance(x,list):
   for i,v in enumerate(x):walk(v,mi,path+(str(i),))
 for mi,m in enumerate(j['materials']):walk(m,mi)
 assert {x[2]for l in uses.values()for x in l}==set(range(len(textures)))
 return uses
def inventory(j,bin):
 assert set(j.get('extensionsUsed',[]))<=EXTENSIONS and set(j.get('extensionsRequired',[]))<=EXTENSIONS
 assert set(j.keys())<={'asset','scenes','scene','nodes','bufferViews','buffers','accessors','materials','textures','images','samplers','meshes','extensionsUsed','extensionsRequired'}
 assert len(j['buffers'])==1 and 'uri'not in j['buffers'][0]
 tx=j['textures'];sam=j['samplers'];images=j['images'];uses=role_uses(j)
 for t in tx:assert {'source','sampler'}<=set(t)<={'source','sampler','name'} and type(t['sampler'])is int and 0<=t['sampler']<len(sam)
 groups={};rows=[];remap={}
 for i,im in enumerate(images):
  assert set(im)=={'mimeType','bufferView'} and im['mimeType']=='image/png'
  v=j['bufferViews'][im['bufferView']];assert v['buffer']==0 and set(v)<={'buffer','byteOffset','byteLength'}
  a=v.get('byteOffset',0);e=a+v['byteLength'];assert 0<=a<e<=len(bin)
  d=bin[a:e];assert d[:8]==b'\x89PNG\r\n\x1a\n';w,h=struct.unpack_from('>II',d,16);assert 0<w<=2048 and 0<h<=2048
  roles=tuple(sorted({q[1]for q in uses[i]}));assert len(roles)==1
  samplers=tuple(sorted({json.dumps(sam[tx[q[2]]['sampler']],sort_keys=True,separators=(',',':'))for q in uses[i]}));assert len(samplers)==1
  # Exact same embedded view AND payload hash AND logical map role AND sampler values.
  key=(im['bufferView'],H(d),roles,samplers);idx=groups.setdefault(key,len(groups));remap[i]=idx
  x,y=w,h;mip=0
  while True:
   mip+=4*x*y
   if x==y==1:break
   x,y=max(1,x//2),max(1,y//2)
  rows.append(dict(imageIndex=i,canonicalIndex=idx,bufferView=im['bufferView'],payloadSHA=H(d),width=w,height=h,role=roles[0],sampler=json.loads(samplers[0]),textureIndices=sorted({q[2]for q in uses[i]}),logicalSlotCount=len(uses[i]),rgbaBytes=w*h*4,fullMipRgbaBytes=mip,encodedBytes=len(d)))
 assert len({r['bufferView']for r in rows})==len(groups)==len({r['payloadSHA']for r in rows}), 'same view with different role or sampler: do not merge; separate new scope'
 return rows,remap
def totals(rows):return {k:sum(r[k]for r in rows)for k in ('rgbaBytes','fullMipRgbaBytes','encodedBytes')}
def candidate(label):
 path,pin=CASES[label];a=P(path).read_bytes();assert H(a)==pin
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
 receipt=dict(terminal='PASS_STATIC_RENDER_IMAGE_ALIAS_REFERENCE_ONLY',sourcePath=path,sourceSHA=H(a),sourceBytes=len(a),candidateSHA=H(b),candidateBytes=len(b),originalImageRows=len(rows),candidateImageRows=len(rep),textureWrapperCount=len(j['textures']),materialCount=len(j['materials']),originalImageIndexTotals=totals(rows),uniqueResourceTotals=totals(rep),sourceBINExact=True,nonImageJSONExact=True,materialSlotWrapperSamplerUVUnchanged=True,imageAliasRows=rows,rendererAdmission=False,nativeAdmission=False,videoAdmission=False,scope='theoretical RGBA costs; actual Blender image object/memory/pixel equivalence unverified')
 return b,receipt
if __name__=='__main__':
 ap=argparse.ArgumentParser();ap.add_argument('--write-mugi-dir',type=P);args=ap.parse_args()
 m,mr=candidate('MUGI');h,hr=candidate('HIBIKI')
 assert mr['originalImageRows']==365 and mr['candidateImageRows']==16 and mr['textureWrapperCount']==367 and hr['originalImageRows']==hr['candidateImageRows']==19 and hr['sourceSHA']==hr['candidateSHA']
 result=dict(MUGI=mr,HIBIKI=hr)
 if args.write_mugi_dir:
  out=args.write_mugi_dir;assert str(out).startswith('/tmp/') and not out.exists();out.mkdir()
  (out/'private-render-image-alias.glb').write_bytes(m)
  (out/'receipt.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
 # stdout compact receipt, full map only explicit fresh output.
 print(json.dumps({k:{x:y for x,y in v.items()if x!='imageAliasRows'}for k,v in result.items()},ensure_ascii=False,indent=2))
