"""Offline exact triple comparison for one opt-in roster; no browser and no retry.
python compare.py A0DIR B1DIR B2DIR --sample bakery --expected-build SHA --output NEW.json
Missing B arm after A failure is an explicit HOLD, never fabricated.
"""
import argparse,hashlib,json
from pathlib import Path
import numpy as np
from PIL import Image
p=argparse.ArgumentParser()
for n in ('a0','b1','b2'):p.add_argument(n,type=Path)
p.add_argument('--sample',required=True,choices=['cafe-opaque5','convenience-open-chilled5'])
p.add_argument('--expected-build',required=True);p.add_argument('--output',type=Path,required=True);a=p.parse_args()
assert not a.output.exists()
paths=[a.a0,a.b1,a.b2];lanes=['A0','B1','B2']
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
r={'sample':a.sample,'mode':'isolated identical build explicit direct vs atomic query; independent ordinary cold lanes; all strict required; no retry','historicalHOLDsRetained':True,'lanes':[],'errors':[],'pairs':{}}
SPECS={'cafe-opaque5':(5,143664,2008,2008,18,18,0),'convenience-open-chilled5':(5,150296,2284,2272,27,21,6)}
N,BYTES,RENDER,SOURCE,DRAWS,MESHES,BLEND=SPECS[a.sample]
def canon(d):return {k:v for k,v in d.items() if k!='updatedAt'}
def complete(x,i):
 d=x.get('dataset')or{};timing=x.get('nativeTimingReceipt')or{};proof=x.get('batchProof')or{}
 mode='direct' if i==0 else 'atomic'
 if not (x.get('mode','').startswith('isolated compile/query opt-in ') and x.get('experimentMode')==mode and all(x.get(k) for k in ('captureCompleted','authoredSourceExact','loadedExactExceptTime','documentByteInvariant','sourceByteInvariant','nativeExact','nativeTimingExact','strictAppGatePass','strictIndependentBoundedPass'))):return False
 if x.get('errors') or x.get('cdpExceptions') or x.get('unexpectedConsoleErrors'):return False
 expected={'fastBuiltinRequestedCount':str(N),'fastBuiltinReadyCount':str(N),'fastBuiltinFailedCount':'0','fastBuiltinBudgetSkippedCount':'0','fastBuiltinBytes':str(BYTES),'fastBuiltinSourceTriangles':str(SOURCE),'fastBuiltinTriangles':str(RENDER),'fastBuiltinDraws':str(DRAWS),'fastBuiltinTransparentMeshes':str(BLEND),'fastBuiltinProofWebglError':'0','fastBuiltinProofContextLost':'false','fastBuiltinVariant':'authenticated-native-lambert'}
 if not all(d.get(k)==v for k,v in expected.items()):return False
 if d.get('qualityBuildStage')!='rendered' or d.get('candidateProgramValidation')!='pass' or d.get('requestedQualityKey')!=d.get('renderedQualityKey') or d.get('requestedQualityKey')!='viewing:fast:work':return False
 if timing.get('state')!='complete' or timing.get('mode')!=mode or timing.get('requestedCount')!=N or timing.get('publishedCount')!=N:return False
 if not all(type(timing.get(k)) in (int,float) for k in ('startedAtMs','finishedAtMs','elapsedMs')) or timing['elapsedMs']<0 or abs(timing['elapsedMs']-(timing['finishedAtMs']-timing['startedAtMs']))>1e-6:return False
 if i==0:return x.get('outcome')=='A_DIRECT_STRICT_PASS' and x.get('batchState') is None and not proof
 return x.get('outcome')=='B_EXACT_ROSTER_ATOMIC_STRICT_PASS_PENDING_VISUAL' and x.get('batchState')=='committed' and proof.get('roots')==N and proof.get('expectedMeshes')==proof.get('observedMeshes')==MESHES and proof.get('expectedNativeDraws')==proof.get('observedNativeDraws')==DRAWS and proof.get('preGlError')==proof.get('postGlError')==0 and proof.get('contextLost') is False and proof.get('sceneCalls',0)>=DRAWS and x.get('experimentalAppNative5sGoalProven') is True and timing['elapsedMs']<=5000
try:
 rs=[]
 for path,lane in zip(paths,lanes):
  f=path/'receipt.json'
  if not f.exists():
   r['lanes'].append({'lane':lane,'outcome':'NOT_EXECUTED_OR_RECEIPT_MISSING'});rs.append(None);continue
  x=json.loads(f.read_text());rs.append(x);d=x.get('dataset')or{}
  r['lanes'].append({'lane':lane,'receiptSha256':sha(f),'outcome':x.get('outcome'),'build':x.get('build'),'strictGate':x.get('strictIndependentBoundedPass'),'nativeExact':x.get('nativeExact'),'coreMs':d.get('candidateProgramStabilizationMs'),'coreFrames':d.get('candidateProgramStabilizationFrameCount'),'secondFrameDelta':x.get('secondFrameDelta'),'appNativeTiming':x.get('nativeTimingReceipt'),'hostBoundsSeparate':x.get('nativeTimingBounds'),'batchProof':x.get('batchProof')})
  assert x['lane']==lane and x['sample']==a.sample and x['build']==a.expected_build
 assert all(x is not None for x in rs),'one or more arms not executed (A failure stops B)'
 assert all(complete(x,i) for i,x in enumerate(rs)),'one or more strict/timing/native arms HOLD'
 assert rs[1]['referenceSha']==rs[2]['referenceSha']==sha(paths[0]/'loaded.json')
 assert all(all(x[k]==rs[0][k] for k in ('qaDocSha','qaReceiptSha','fullReceiptSha','fullSourceSha','pinManifestSha')) for x in rs)
 assert all(x['manifestSha']==rs[0]['manifestSha'] and x['manifestOriginVersion']==rs[0]['manifestOriginVersion'] and x['sourceAssetPins']==rs[0]['sourceAssetPins'] and x['sourceHashes']==rs[0]['sourceHashes'] and x['baseGitPins']==rs[0]['baseGitPins'] for x in rs)
 raw=[canon(json.loads((path/'loaded.json').read_text())) for path in paths]
 assert all(x==raw[0] for x in raw)
 for path,x in zip(paths,rs):assert (path/'loaded.json').read_bytes()==(path/'after.json').read_bytes() and sha(path/'loaded.json')==x['loadedSha']
 r['sourceAndLoadedCanonicalExact']=True
 cams=[{k:v for k,v in x['cameraEvidence'].items() if k.startswith('camera') or k in ('pixelRatio','requestedQualityKey','renderedQualityKey','drawCalls','renderedTriangles','renderedLines')} for x in rs]
 assert all(x==cams[0] for x in cams),cams
 assert all(x['canvasPixelSize']==rs[0]['canvasPixelSize'] for x in rs) and rs[0]['canvasPixelSize']['dpr']==1
 assert all(all(abs(x['viewportBounds'][k]-rs[0]['viewportBounds'][k])<=.01 for k in ('x','y','width','height')) for x in rs)
 r['cameraAndDrawGeometryExact']=True
 imgs=[];hashes=[]
 for path,x in zip(paths,rs):
  f=path/x['overview']['name'];h=sha(f);assert h==x['overview']['sha256'];hashes.append(h);imgs.append(np.array(Image.open(f).convert('RGB')))
 assert all(v.shape==(900,1440,3) for v in imgs)
 for i in range(len(imgs)):
  for j in range(i+1,len(imgs)):
   delta=np.abs(imgs[i].astype(np.int16)-imgs[j].astype(np.int16));changed=int(np.count_nonzero(np.any(delta!=0,axis=2)))
   r['pairs'][lanes[i]+'_'+lanes[j]]={'fullViewportChangedPixels':changed,'maxChannelDelta':int(delta.max()),'pngByteExact':hashes[i]==hashes[j]}
 r['fullViewportExact']=all(v['fullViewportChangedPixels']==0 for v in r['pairs'].values())
 assert r['fullViewportExact'],'full viewport actual visual HOLD'
 ae=rs[0]['nativeTimingReceipt']['elapsedMs'];be=[x['nativeTimingReceipt']['elapsedMs'] for x in rs[1:]]
 r['sameLifecycleAppNativeElapsedMs']={'A0':ae,'B1':be[0],'B2':be[1]};r['observedReductionPctVsA0']=[100*(ae-v)/ae for v in be] if ae>0 else None
 r['timingScope']='app two monotonic points around existing native lifecycle; cold variation; descriptive, not generalized hardware or production qualification'
 r['experimental5sGoalBoth']=all(v<=5000 for v in be)
 r['outcome']='ROSTER_INCREMENTAL_ACTUAL_PASS_PENDING_OTHER_ROSTERS_NEAR_FULL_AND_SCOPE_NOT_ADOPTION'
except Exception as e:r['errors'].append(str(e));r['outcome']='ROSTER_COMPARISON_HOLD'
a.output.write_text(json.dumps(r,ensure_ascii=False,indent=2));print(json.dumps(r,ensure_ascii=False,indent=2))
raise SystemExit(0 if r['outcome']=='ROSTER_INCREMENTAL_ACTUAL_PASS_PENDING_OTHER_ROSTERS_NEAR_FULL_AND_SCOPE_NOT_ADOPTION' else 1)
