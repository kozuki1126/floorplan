"""Independent fixed-view byte and memory audit for exact source image alias."""
from pathlib import Path as P
import json,hashlib,numpy as np
from PIL import Image
V=P('/workspace/scratch/ccdb7c42ce26/east34-v5-snapshot');O=P('/workspace/scratch/ccdb7c42ce26/east34-v5-preimport-alias-v1');H=lambda b:hashlib.sha256(b).hexdigest()
def get(p):return json.loads(p.read_bytes())
def rgb(p):
 with Image.open(p)as im:assert im.mode=='RGB'and im.size==(640,360);return im.tobytes()
def main():
 assert not(O/'independent.json').exists()
 q={'terminal':'HOLD_EAST34_IMAGE_ALIAS_LOCAL','nativeMutation':False,'wholeVisualAdmission':False,'videoAdmission':False,'GPUClaim':False,'sourceSnapshotUntouched':False};g={}
 try:
  old=V/'render-14/anchor-14.png';historical=old.read_bytes();assert H(historical)=='bed7f5ac9559a9ae484f9446ed02a110ce02ae27395e258714156d59862400b6'
  mat=O/'materialized-scene/receipt.json';m=get(mat);assert m['terminal']=='MATERIALIZED_EAST34_V5_PREIMPORT_ALIAS_PENDING_FRESH_REOPEN'and m['normalizedHistoricalImageIdentityFingerprints']and m['preSaveSourceCameraRigExact']and m['postSaveSourceCameraRigExact']and m['privatePrecisionA1Exact']
  a=m['preimportAliasProof'];oldmr=get(V/'materialized-scene/receipt.json');raw=O/'materialized-scene/raw-alias-static-receipt.json';sr=get(raw);assert H(raw.read_bytes())==m['rawAliasStaticReceiptSHA']
  g['ExactOriginalCountAndAliasScope']=a['historicalImageCount']==293 and a['actualImageCount']==16 and len(a['decodedUnique'])==16 and all(x['independentSourceDecodeExact']for x in a['decodedUnique'].values())and len(a['nodeRows'])==a['historicalImageUseCount']
  g['RawStaticStructuralAliasExact']=sr['sourceSHA']=='b2168f37c7bf1c4d7509d5229d41a9a4211d892108d60567c23634ae119a2755'and sr['candidateSHA']=='93311613b762e15ee06843de3f2b90ab061501772ed8073aa67367d445828791'and sr['sourceBINExact']and sr['nonImageJSONExact']and sr['materialSlotWrapperSamplerUVUnchanged']and sr['originalImageRows']==293 and sr['candidateImageRows']==16 and sr['textureWrapperCount']==295
  g['PackedBytesMeaningfulLogicalReduction']=sr['originalImageIndexTotals']['encodedBytes']==14917068 and sr['uniqueResourceTotals']['encodedBytes']==841092
  source=V/'materialized-scene/east34-accepted-v5.blend';alias=O/'materialized-scene'/m['snapshot']['file']
  assert H(source.read_bytes())=='07b935657149c55cb247a61aa0218014f8c4ccbd3c070c572bbf1bfaf33176d3'and H(alias.read_bytes())==m['snapshot']['sha256']
  q['sourceSnapshotUntouched']=True;g['OriginalAndSeparateCompressedDerivativeExact']=alias.stat().st_size==m['snapshot']['bytes']and m['snapshot']['compressed']and m['snapshot']['copySave']
  rs={};frames={};dec={};raw={};peaks={};post={};fresh={}
  for k in ('A0','B','A1'):
   r=get(O/k/'receipt.json');rs[k]=r;assert r['terminal']=='CAPTURED_EAST34_V5_PREIMPORT_ALIAS_ARM_PENDING_INDEPENDENT'and r['arm']==k and len(r['frames'])==1
   g[k+'SourceAliasLineageExact']=r['loadedSnapshotSHA']==(m['snapshot']['sha256']if k=='B'else H(source.read_bytes()))and r['originalSnapshotSHA']==H(source.read_bytes())and r['preimportAliasMaterializationReceiptSHA']==H(mat.read_bytes())and r['sourceNormalizedHistoricalFingerprints']and r['materializationProofDecodedUniqueExact']and r['renderFreshNoExtraDecodeCacheWarmup']and r['snapshotReadOnlyExact']
   g[k+'SourceCameraRigExact']=all(r[x]for x in ('freshLoadedSourceCameraRigExact','freshPreRenderSourceCameraRigExact','freshPostRenderSourceCameraRigExact','snapshotSourceOwnerRosterExact','snapshotPackedImageClosureExact','all18CameraTransformsExact'))and r['actualTriangleRoster']==m['actualTriangleRoster']and r['selectedCamera']==m['snapshotCamera']and r['rig']==m['rig']and r['settings']==m['settings']
   g[k+'PackedClosureExact']=r['sourceImageClosureActual']==(m['snapshotPackedImageClosure']if k=='B'else get(V/'materialized-scene/receipt.json')['snapshotPackedImageClosure'])
   for x in ('resourceAtFreshOpen','resourceBeforeRender'):
    w=r[x];assert w['MemAvailableKiB']>=4500000 and min(w['tmpFreeBytes'],w['stageFreeBytes'])>=300*1024**2
   g[k+'TraceExact']=len(r['memoryTrace'])>=3 and r['minMemAvailableKiB']==min(x['MemAvailableKiB']for x in r['memoryTrace'])and r['minMemAvailableKiB']>=3145728 and r['renderObservedPeakRSSKiB']==max(x['processRSSKiB']for x in r['memoryTrace'])
   f=r['frames'][0];frames[k]=f;p=O/k/f['file'];raw[k]=H(p.read_bytes());assert raw[k]==f['rawSHA256']and p.stat().st_size==f['bytes'];dec[k]=rgb(p);assert H(dec[k])==f['decodedRgbSHA256']and f['samples']==32 and f['threads']==1 and f['frameIndex']==14
   peaks[k]=max(r['processHwmKiB'],r['renderObservedPeakRSSKiB']);post[k]=r['resourceBeforeRender']['processRSSKiB'];fresh[k]=r['resourceAtFreshOpen']['processRSSKiB']
  g['A0BA1HistoricalDecodedExact']=dec['A0']==dec['B']==dec['A1']==rgb(old)and H(dec['A0'])=='423fe59567ec1543c3276f286e080b216a1f5084efaa264a0b7a46fa58d55105'
  base=(peaks['A0']+peaks['A1'])/2;pb=(post['A0']+post['A1'])/2;fb=(fresh['A0']+fresh['A1'])/2;tb=(frames['A0']['renderSeconds']+frames['A1']['renderSeconds'])/2
  g['PeakControlsStableWithin5pctOr32MiB']=abs(peaks['A0']-peaks['A1'])<=max(.05*base,32768)
  g['BPeakAtLeast10pctAnd32MiBLower']=peaks['B']<=.90*base and base-peaks['B']>=32768
  g['BRenderTimeAtMost1p25x']=frames['B']['renderSeconds']<=1.25*tb
  q.update(memory={'peakObservedOrHwmKiB':peaks,'preRenderRSSKiB':post,'freshOpenRSSKiB':fresh,'peakReductionKiB':base-peaks['B'],'peakReductionFraction':1-peaks['B']/base,'preRenderReductionKiB':pb-post['B'],'freshOpenReductionKiB':fb-fresh['B']},time={'seconds':{k:f['renderSeconds']for k,f in frames.items()},'BtoAmean':frames['B']['renderSeconds']/tb},snapshotBytes={'original':source.stat().st_size,'alias':alias.stat().st_size},rawPngSHA=raw,scope='Only fixed frame14 same source/camera/lighting/geometry render, measured host CPU process RSS, no generic GPU or video/memory admission.')
 except Exception as e:g['CompleteActualSourceAndComparisonAudit']=False;q['failure']=str(e)
 g={k:bool(v)for k,v in g.items()};q['gates']=g;ok=bool(g)and all(g.values());q['terminal']='EAST34_V5_PREIMPORT_ALIAS_FIXED_VIEW_MEMORY_PASS_ONLY'if ok else'HOLD_EAST34_IMAGE_ALIAS_LOCAL'
 with (O/'independent.json').open('x')as f:json.dump(q,f,indent=2,allow_nan=False);f.write('\n')
 print(q['terminal']);return 0 if ok else 2
if __name__=='__main__':raise SystemExit(main())
