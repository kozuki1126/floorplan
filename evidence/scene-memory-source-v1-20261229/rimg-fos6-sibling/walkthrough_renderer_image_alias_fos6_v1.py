#!/usr/bin/env python3
"""Dormant FOS6-only explicit proof-gated private import reference. Existing RIMG V1 unchanged."""
import argparse,collections,json,pathlib,struct
import walkthrough_renderer_image_alias_v1 as rimg
P=pathlib.Path;H=rimg.H;parse=rimg.parse
# Exact dev structural analyzer, not the older /tmp private utility.
assert H(P(rimg.__file__).read_bytes())=='c6542bbd38dc2427d8dd1e9fe31b69e7f45c45c2ec79fb04235b6faf4b470239'
if not __debug__:raise RuntimeError('renderer alias strict guards require normal Python execution')
CASES={'FOS6':('/tmp/localmart-fos6-raw-v1/B/offline-diagnostic.glb','e0e6c771c985589e845892a1890be1322af66cb3f22c5751eedb506c5800232d')}
def candidate(label):
 assert label=='FOS6'
 p=P(CASES[label][0]);assert p.is_file()and not p.is_symlink()and p.resolve()==p
 raw=p.read_bytes();assert H(raw)==CASES[label][1]
 return rimg._analyze_exact(raw)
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
 # V1 dev png_info checks all PNG chunk CRCs, RGBA8 and bounded dimensions.
 # FOS6 adds only exact 4-byte bufferView tail framing, never stripping/reencoding.
 rimg.png_info(d);assert len(d)%4==0
 off=8
 while off<len(d):
  size,name=struct.unpack_from('>I4s',d,off);off+=12+size
  if name==b'IEND':
   assert size==0 and d[off:]==b'\0'*((-off)%4),'only exact zero 4-byte alignment after IEND'
   return off,len(d)-off
 raise AssertionError('IEND missing after validated source')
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
def main():
 ap=argparse.ArgumentParser()
 ap.add_argument('--write-fos6-dir',type=P);ap.add_argument('--fos6-raw-receipt',type=P);ap.add_argument('--fos6-static-proof',type=P);ap.add_argument('--fos6-memory-proof',type=P);ap.add_argument('--fos6-prior-hold',type=P);args=ap.parse_args()
 proofs=(args.fos6_raw_receipt,args.fos6_static_proof,args.fos6_memory_proof,args.fos6_prior_hold)
 if args.write_fos6_dir is None:
  assert all(x is None for x in proofs),'FOS6 proof arguments require explicit private output flag'
  print(json.dumps({'terminal':'FOS6_PRIVATE_REFERENCE_DISABLED_NO_WRITE','rendererAdmission':False,'nativeAdmission':False,'videoAdmission':False,'productionAdmission':False},indent=2));return
 assert all(x is not None for x in proofs),'explicit private FOS6 exact proofs required'
 fr=write_fos6_only(args.write_fos6_dir,*proofs)
 print(json.dumps({'FOS6':{x:y for x,y in fr.items()if x!='imageAliasRows'}},ensure_ascii=False,indent=2))
if __name__=='__main__':main()
