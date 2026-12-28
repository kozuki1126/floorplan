#!/usr/bin/env python3
"""Separate V2 diagnostic: Linux kernel ru_maxrss and sampled /proc VmRSS are separately observed metrics, not ordered by assumption.
Original V1 HOLD stays verbatim. Same source/image/roster/thresholds; additionally demand each observed metric independent pass."""
import json,sys,hashlib,math
from pathlib import Path as P
from PIL import Image
H=lambda b:hashlib.sha256(b).hexdigest()
kind,output=sys.argv[1:];dest=P(output);assert not dest.exists()
assert kind in ('FOS6','MUGI')
prefix='fos6' if kind=='FOS6' else 'mugi'
assert kind=='FOS6', 'this diagnostic is scoped to observed FOS6 accounting difference only'
prior=P('/tmp/fos6-memory-audit-v1.json');oldAudit=prior.read_bytes();oldResult=json.loads(oldAudit);assert oldResult['terminal']=='HOLD_MEMORY_EXPERIMENT' and oldResult['kind']=='FOS6'
assert H(P('/tmp/scene-memory-source-v1/memory-audit.py').read_bytes())=='96c7d434a2f9621ccafb667f36e7a8abf46bbbb78d2b7baefd654bcd4ae3a8bf'
historical=P('/tmp/localmart-fos6-still-v1-B/LOCALMART-central-six-reference.png'if kind=='FOS6'else'/tmp/mugi-walkthrough-pilot-keyframe-render-actual/frame-000011.png')
oldDecoded='db63661d2a09d2f4677c973aec3c2cecabac8473711355804bb7a7cb6a83804a' if kind=='FOS6'else'2d0d4b9d9b3220fad5130f67fd1349622662838ba8c2341a72acad28eda29bc2'
oldPng='28bb509d3103163d6f188081b5dfa217b54bbf5bfb0782b78a77d53da3205038'if kind=='FOS6'else'f6a629cb5d9bda67f42b005e9117686d68720402837c1c45741ac2de395fe02b'
r={'terminal':'HOLD_MEMORY_EXPERIMENT','kind':kind,'scope':'one private CPU1 scene, strict same-source image retention; no global/production memory or AAA claim','oldWholeVisualHoldPreserved':True,'originalStrictV1HoldPreserved':True,'originalStrictV1ReceiptSha256':H(oldAudit),'scopeDifference':'Do not assume kernel ru_maxrss dominates asynchronously observed /proc VmRSS. Independently require each sampled, kernel and HWM metric reduce by unchanged 20MiB and 5%; original strict HOLD not reclassified.'}
try:
 assert H(historical.read_bytes())==oldPng
 with Image.open(historical)as im:assert im.mode=='RGB'and im.size==(640,360)and H(im.tobytes())==oldDecoded
 rows={};reports={};snaps={}
 for arm in('A0','B','A1'):
  render=P('/tmp/'+prefix+'-memory-render-'+arm);proc=P('/tmp/'+prefix+'-memory-proc-'+arm);report=json.loads((render/'receipt.json').read_bytes());reports[arm]=report
  assert len(report['frames'])==1
  f=render/report['frames'][0]['file'];assert H(f.read_bytes())==report['frames'][0]['sha256']
  with Image.open(f)as im:assert im.mode=='RGB'and im.size==(640,360);decoded=H(im.tobytes())
  assert decoded==oldDecoded,(arm,'decoded RGB historical exact gate')
  mem=json.loads((proc/'rss-summary.json').read_bytes());assert mem['terminal']=='PROCESS_RSS_MEASURED_ONLY'and mem['exitCode']==0 and mem['samples']>4 and mem['samplingIntervalS']==.25
  marker=[json.loads(s)for s in (render/'memory-probe.jsonl').read_text().splitlines()];snap={x['phase']:x for x in marker};assert len(snap)==len(marker)
  expected=['before-import','after-import','pre-render-verified','post-render']if kind=='FOS6'else['post-native-source-before-props','verification-complete-scratch-held','post-scratch-retirement-policy','pre-render-verified','post-render']
  assert [x['phase']for x in marker]==expected and all(x['pid']==mem['pid']for x in marker)
  samples=[json.loads(s)for s in (proc/'rss-samples.jsonl').read_text().splitlines()]
  pre=snap['pre-render-verified'];post=snap['post-render'];during=[x for x in samples if pre['monotonicS']<=x['monotonicS']<=post['monotonicS'] and 'VmRSS'in x]
  assert len(during)>4
  peak=max(x['VmRSS']for x in during)
  assert mem['ruMaxRSSChildrenKiB']>0 and mem['maxSampleRSSKiB']>=peak and mem['maxObservedVmHWMKiB']>0
  # Independent instruments are not ordered. Retain exact signed difference in receipt.
  rows[arm]={'decodedSha256':decoded,'pngSha256':H(f.read_bytes()),'actualProcessHighWaterRSSKiB':mem['ruMaxRSSChildrenKiB'],'sampleWholePeakRSSKiB':mem['maxSampleRSSKiB'],'kernelObservedVmHWMKiB':mem['maxObservedVmHWMKiB'],'renderPhaseSamplePeakKiB':peak,'preRenderRSSKiB':pre['status']['VmRSSKiB'],'postRenderRSSKiB':post['status']['VmRSSKiB'],'actualPreRenderSceneObjects':pre['sceneObjects'],'actualPreRenderMaterials':pre['materialDatablocks'],'actualPreRenderMeshDatablocks':pre['meshDatablocks'],'shaderImageNodes':pre['shaderImageNodes'],'uniqueImageDatablocksUsedByShader':pre['uniqueImageDatablocksUsedByShader'],'imageDatablocks':pre['imageDatablocks'],'imageWithData':pre['imageWithData'],'nominalRGBA8Bytes':pre['nominalRGBA8Bytes'],'processElapsedS':mem['elapsedS'],'kernelMinusSampledPhasePeakKiB':mem['ruMaxRSSChildrenKiB']-peak}
  snaps[arm]=snap
 for k in('actualPreRenderSceneObjects','actualPreRenderMaterials','actualPreRenderMeshDatablocks','shaderImageNodes'):
  assert rows['A0'][k]==rows['B'][k]==rows['A1'][k],('scene roster changed',k)
 A,B,A1=reports['A0'],reports['B'],reports['A1']
 if kind=='FOS6':
  assert all(q['terminal']=='INDUSTRY_SOURCE_BOUND_DIAGNOSTIC_STILLS_CAPTURED_VISUAL_REVIEW_PENDING'and q['sourceGeometryUnchanged'] for q in(A,B,A1))
  assert 'privateImportEvidence'not in A and 'privateImportEvidence'not in A1 and B['privateImportEvidence']['rawField']=='rawSourceSha256'
  for k in('nodes','fixtures','rawTriangles','actualTriangles','rawLineSegments','nodeCount'):
   assert A['import'][k]==B['import'][k]==A1['import'][k],('actual source import graph changed',k)
  for k in('cameraProof','lighting','profile','actorScope'):
   assert A[k]==B[k]==A1[k],('source camera/light changed',k)
  imageReduction=rows['B']['uniqueImageDatablocksUsedByShader']<min(rows['A0']['uniqueImageDatablocksUsedByShader'],rows['A1']['uniqueImageDatablocksUsedByShader'])
  r['actualImageDatablockReduction']=imageReduction
  r['target']='exact image alias logical-to-live reduction; no benefit claim if importer already aliases'
 else:
  assert [q['memoryPolicy']for q in(A,B,A1)]==['CONTROL','RELEASE','CONTROL']and all(q['terminal']=='MUGI_EXACT_KEYFRAME11_MEMORY_DIAGNOSTIC_REVIEW_REQUIRED'for q in(A,B,A1))
  assert all(q['sourceFingerprint']=='334eef9d01141e7f80a90db5386f2df4ecff6656d9126fa4290a80fb486bb7e5'and q['packageFingerprint']=='9010b49b768c3af1ff3d95b66aed7df37d997adcc29a9e490ae3ed9afd85281c'and q['pilotProbeSHA']=='4301c0c1e291a932e600de9e343e0ecbaaa873249171af46ba73708fc7a91283'and q['frames'][0]['index']==11 for q in(A,B,A1))
  for k in('continuousActual','frameClear','sourceFingerprint','packageFingerprint','sourceGLBSHA','pilotProbeSHA'):
   assert A[k]==B[k]==A1[k],('old MUGI source proof changed',k)
  for k in('uniqueImageDatablocksUsedByShader','imageDatablocks','nominalRGBA8Bytes'):
   assert rows['A0'][k]==rows['B'][k]==rows['A1'][k],('scratch retirement changed texture scene',k)
  assert A['frames'][0]['authoritativePose']==B['frames'][0]['authoritativePose']==A1['frames'][0]['authoritativePose']
  imageReduction=True;r['target']='scratch retirement only after historical source proof; image scene unchanged'
 def gate(k):
  base=min(rows['A0'][k],rows['A1'][k]);delta=base-rows['B'][k]
  return {'controlMinimumKiB':base,'BKiB':rows['B'][k],'reductionKiB':delta,'reductionPercent':100*delta/base,'pass':delta>=20480 and delta/base>=.05}
 whole=gate('actualProcessHighWaterRSSKiB');phase=gate('renderPhaseSamplePeakKiB');sampleWhole=gate('sampleWholePeakRSSKiB');observedHWM=gate('kernelObservedVmHWMKiB')
 assert rows['B']['kernelMinusSampledPhasePeakKiB']<0, 'observed original V1 predicate failure must be present'
 assert rows['B']['kernelMinusSampledPhasePeakKiB']==-540, 'exact observed V1 accounting difference'
 r.update(arms=rows,rollbackDecodedExact=True,historicalDecodedExact=True,wholeProcessPeakGate=whole,renderPhasePeakGate=phase,wholeProcessSampledPeakGate=sampleWhole,wholeProcessObservedVmHWMGate=observedHWM,actualCameraGeometryLightsPreserved=True)
 # FOS requires real live datablock change AND memory benefit; MUGI may show render-phase benefit despite unchanged preflight high water.
 if imageReduction and all(x['pass']for x in (whole,phase,sampleWhole,observedHWM)):r['terminal']='MEMORY_INDEPENDENT_KERNEL_AND_PROC_METRIC_REDUCTION_PASS_ONLY'
 elif imageReduction and phase['pass']:r['terminal']='HOLD_MEMORY_WHOLE_PEAK_NOT_PROVEN'
 else:r['terminal']='HOLD_MEMORY_NO_PROVEN_REDUCTION'
except Exception as exc:r['error']=str(exc)
dest.write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n');print(r['terminal']);raise SystemExit(0 if r['terminal'].startswith('MEMORY_')else 2)
