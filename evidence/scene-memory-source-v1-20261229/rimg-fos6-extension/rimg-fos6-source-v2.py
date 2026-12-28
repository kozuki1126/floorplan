#!/usr/bin/env python3
"""Private CG-only exact image-index alias elimination; no ordinary/native edits."""
import argparse,collections,hashlib,json,pathlib,struct
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
CASES={
'MUGI':('/tmp/offline-cg-result-mugi-current1255-bl039-cg-link-v1/worker/offline-diagnostic.glb','c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09'),
'HIBIKI':('/tmp/hibiki-retail-1258-facade-fallback-isolation-native-raw-v2/offline-diagnostic.glb','1620cde65d016947df9df24cb8c11fae547c5c11cbd777ebe5ffe9c1a1784758'),
'FOS6':('/tmp/localmart-fos6-raw-v1/B/offline-diagnostic.glb','e0e6c771c985589e845892a1890be1322af66cb3f22c5751eedb506c5800232d')}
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
FOS6_PROOFS={
 'rawReceipt':('81f1927e3c3c146da54a4eb2cfbe6d4816783b456193764296088547dfbdc29f','LOCALMART_1255_FOS6_RAW_ARM_REFERENCE_PASS_ONLY'),
 'staticProof':('d8c043184e088f373738c5615ba04ae167c5a281bc4dbe1145967d5cbe39360c','PRIVATE_IMAGE_ALIAS_EXACT_IMPORT_DERIVATIVE_PASS_ONLY'),
 'memoryProof':('91224e271645c4eddbd70d1acdc9b1c31c9ffe7a3989341c2563bab7f512d58c','MEMORY_INDEPENDENT_KERNEL_AND_PROC_METRIC_REDUCTION_PASS_ONLY'),
 'priorHold':('661b909de077dbc65545ef83b07deff95146fd5bb88ac8fc1ab38836d586b819','HOLD_MEMORY_EXPERIMENT')}
FOS6_DERIVATIVE='3e54001211a2c0619f4c8a7239581e9a116f186cfb05dff602ba5e2d1367a125'
def fos6_proof(name,path):
 p=P(path);assert p.is_file() and not p.is_symlink() and p.resolve()==p
 raw=p.read_bytes();pin,terminal=FOS6_PROOFS[name];assert H(raw)==pin
 obj=json.loads(raw);assert obj['terminal']==terminal
 return raw,obj
def fos6_aligned_png_crc(d):
 # PNG bytes end at IEND. This exact source GLB encoder stores zero alignment bytes inside bufferView.
 # Do not remove them: full bufferView bytes remain in the original raw, role hash and candidate binary.
 import zlib
 assert d[:8]==b'\x89PNG\r\n\x1a\n' and len(d)%4==0
 off=8;chunks=[]
 while off<len(d):
  assert off+12<=len(d);size=struct.unpack_from('>I',d,off)[0];end=off+12+size;assert end<=len(d)
  name=d[off+4:off+8];assert zlib.crc32(d[off+4:off+8+size])&0xffffffff==struct.unpack_from('>I',d,off+8+size)[0]
  chunks.append(name);off=end
  if name==b'IEND':
   assert size==0 and d[off:]==b'\0'*((-off)%4),'only exact zero 4-byte alignment after IEND'
   break
 assert chunks[0]==b'IHDR' and b'IDAT' in chunks and chunks[-1]==b'IEND'
 return off,len(d)-off
def fos6_png_crc(source):
 # Additional read-only FOS guard; old MUGI/HIBIKI candidate/inventory unchanged.
 p=P(source);raw=p.read_bytes();assert H(raw)==CASES['FOS6'][1];j,bin=parse(raw);seen=set();tails=collections.Counter()
 for image in j['images']:
  n=image['bufferView']
  if n in seen:continue
  seen.add(n);v=j['bufferViews'][n];start=v.get('byteOffset',0);end=start+v['byteLength'];assert 0<=start<end<=len(bin) and start%4==0 and v['byteLength']%4==0
  d=bin[start:end];off,padding=fos6_aligned_png_crc(d);tails[padding]+=1
 assert len(seen)==16 and tails=={0:6,1:1,2:5,3:4}
 return len(seen)
def fos6_private_candidate(raw_receipt,static_proof,memory_proof,prior_hold):
 # Explicit private allowlist only. Source, receipts, derivative and independent actual memory evidence bind exact completed FOS6 B scene.
 src=P(CASES['FOS6'][0]);assert src.is_file() and not src.is_symlink() and src.resolve()==src
 rawBytes,rr=fos6_proof('rawReceipt',raw_receipt);staticBytes,st=fos6_proof('staticProof',static_proof);memoryBytes,mem=fos6_proof('memoryProof',memory_proof);holdBytes,hold=fos6_proof('priorHold',prior_hold)
 assert rr['arm']=='B' and rr['nativeSha']=='7933813b078442ffeb6623f5dcc39f2ef2f07116be09251c7de7bebbce005f25' and rr['canonicalSha']=='4806f9d58bf1dccc73e6372500a7c1c00d0727f84e24dca30c7de62682fddd0d'
 assert st['kind']=='FOS6' and st['rawSourceSha256']==CASES['FOS6'][1] and st['derivativeSha256']==FOS6_DERIVATIVE and st['canonicalImageCount']==16 and st['logicalOriginalImageCount']==345 and st['textureCountUnchanged']==351 and st['physicalTriangles']==99710 and st['rawLineSegments']==48 and st['geometryRestoredCount']==0 and st['binaryChunkByteExact'] and st['fullOtherJsonStructuralExact'] and st['allTextureIndicesSamplerTransformAndSourcePngBytesExact'] and st['allSourceRoleSetsExact']
 assert hold['kind']=='FOS6' and mem['kind']=='FOS6' and mem['originalStrictV1HoldPreserved'] and mem['originalStrictV1ReceiptSha256']==H(holdBytes) and mem['historicalDecodedExact'] and mem['rollbackDecodedExact'] and mem['actualCameraGeometryLightsPreserved'] and mem['actualImageDatablockReduction']
 assert [mem['arms'][a]['uniqueImageDatablocksUsedByShader']for a in ('A0','B','A1')]==[345,16,345] and {mem['arms'][a]['decodedSha256']for a in ('A0','B','A1')}=={'db63661d2a09d2f4677c973aec3c2cecabac8473711355804bb7a7cb6a83804a'}
 for gate in ('wholeProcessPeakGate','wholeProcessSampledPeakGate','renderPhasePeakGate','wholeProcessObservedVmHWMGate'):
  g=mem[gate];assert g['pass'] and g['reductionKiB']>=20480 and g['reductionPercent']>=5
 crc_count=fos6_png_crc(src);b,r=candidate('FOS6')
 assert H(b)==FOS6_DERIVATIVE and r['sourceSHA']==CASES['FOS6'][1] and r['candidateSHA']==FOS6_DERIVATIVE and r['originalImageRows']==345 and r['candidateImageRows']==16 and r['textureWrapperCount']==351 and r['materialCount']==243 and r['sourceBINExact'] and r['nonImageJSONExact'] and r['materialSlotWrapperSamplerUVUnchanged']
 assert H(src.read_bytes())==CASES['FOS6'][1]
 r.update(terminal='PASS_FOS6_EXPLICIT_PRIVATE_IMPORT_REFERENCE_ONLY',sourcePNGCRCCount=crc_count,exactPriorStaticReceiptSha256=H(staticBytes),exactPriorMemoryReceiptSha256=H(memoryBytes),exactPriorStrictHoldSha256=H(holdBytes),exactRawReceiptSha256=H(rawBytes),privateImportOnly=True,ordinarySourceUnchanged=True,productionAdmission=False,scope='exact completed FOS6 B source only; private import reference, no production/native/ordinary GLB/video/quality admission; original strict memory HOLD preserved')
 # Preserve exact prior independent receipt bytes for existing generic renderer privateImport plan contract.
 return b,r,staticBytes
def write_fos6_only(out,raw_receipt,static_proof,memory_proof,prior_hold):
 out=P(out);assert str(out).startswith('/tmp/') and out.resolve()==out and out.parent.is_dir() and not out.exists()
 b,r,audit=fos6_private_candidate(raw_receipt,static_proof,memory_proof,prior_hold)
 out.mkdir()
 (out/'private-import-only-image-alias.glb').write_bytes(b)
 (out/'alias-independent.json').write_bytes(audit)
 (out/'receipt.json').write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n')
 return r
if __name__=='__main__':
 ap=argparse.ArgumentParser();ap.add_argument('--write-mugi-dir',type=P);ap.add_argument('--write-fos6-dir',type=P);ap.add_argument('--fos6-raw-receipt',type=P);ap.add_argument('--fos6-static-proof',type=P);ap.add_argument('--fos6-memory-proof',type=P);ap.add_argument('--fos6-prior-hold',type=P);args=ap.parse_args()
 f=(args.fos6_raw_receipt,args.fos6_static_proof,args.fos6_memory_proof,args.fos6_prior_hold)
 if args.write_fos6_dir is not None:
  assert args.write_mugi_dir is None and all(x is not None for x in f),'explicit private FOS6 exact proofs required, no mixed run'
  fr=write_fos6_only(args.write_fos6_dir,*f);print(json.dumps({'FOS6':{x:y for x,y in fr.items()if x!='imageAliasRows'}},ensure_ascii=False,indent=2));raise SystemExit(0)
 assert all(x is None for x in f),'FOS6 proof arguments require explicit private output flag'
 # Existing no-flag and MUGI behavior/labels remain byte-identical below.
 m,mr=candidate('MUGI');h,hr=candidate('HIBIKI')
 assert mr['originalImageRows']==365 and mr['candidateImageRows']==16 and mr['textureWrapperCount']==367 and hr['originalImageRows']==hr['candidateImageRows']==19 and hr['sourceSHA']==hr['candidateSHA']
 result=dict(MUGI=mr,HIBIKI=hr)
 if args.write_mugi_dir:
  out=args.write_mugi_dir;assert str(out).startswith('/tmp/') and not out.exists();out.mkdir()
  (out/'private-render-image-alias.glb').write_bytes(m)
  (out/'receipt.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
 # stdout compact receipt, full map only explicit fresh output.
 print(json.dumps({k:{x:y for x,y in v.items()if x!='imageAliasRows'}for k,v in result.items()},ensure_ascii=False,indent=2))
