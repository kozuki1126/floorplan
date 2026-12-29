#!/usr/bin/env python3
"""Private W5 deterministic queue preview only: no renderer dispatch, files, leases or frame credits."""
import hashlib
from pathlib import Path
import walkthrough_private_v4_job as job
import walkthrough_private_v4_frame_observation_v1 as observation
import walkthrough_renderer_reference_gate_v1 as reference
import walkthrough_frame_ledger_v1 as ledger
H=lambda b:hashlib.sha256(b).hexdigest()
assert H(Path(job.__file__).read_bytes())=='bdb744694a53514e7cbe3de93ddf22f88c506a7c917f7e048c8cb64d5f5253fa'
assert H(Path(observation.__file__).read_bytes())=='34cb1c934cd3337410130a2140540757093ae2ec8fb58b72d2237fb23f19062e'
assert H(Path(reference.__file__).read_bytes())=='644abe133b88cb2733e326b30da092ea94210470bf5d3a618c0ed1ac6ab00f7d'
assert H(Path(ledger.__file__).read_bytes())=='32c3fd9daf0eff7a8b98fd445c8e380b083c8ac30766eee0e33a4797561c758a'
if not __debug__:raise RuntimeError('private queue strict guards require normal Python')
SCHEMA='floorplan-private-v4-reference-queue-preview-v1'
MODE='private-reference-queue-preview-only'
FLAGS={'rendererAdmission':False,'packageAdmission':False,'videoAdmission':False,'qualityAdmission':False,'browserAdmission':False,'publicAdmission':False,'nativeMutation':False,'frameDispatchAllowed':False,'dispatchAllowed':False,'resumeDispatchAllowed':False,'audio':'none','video':'none'}
def digest(x):return H(ledger.canonical(x))
def need(x,c):ledger.need(x,c)
def _plan(p,ref_raw,observed,cancel=False,previous=None,previous_sha=None):
 # Internal pure planner. Public build recomputes job and reference from original archive and actual evidence.
 need(p['terminal']==observation.PENDING and digest(p['job'])==p['jobFingerprintSha256'] and digest(p['frames'])==p['frameManifestSha256'],'queue-fresh-job')
 j=p['job'];frames=p['frames'];need(type(frames)is list and 1<=len(frames)==j['frameCount']<=3600 and type(cancel)is bool,'queue-frame-count')
 ref=ledger.strict_json(ref_raw,'queue-reference-json')
 need(ref['schema']==reference.SCHEMA and ref['terminal']=='PRIVATE_PRESENTATION_REFERENCE_READY_RENDER_BLOCKED' and ref['referenceBindingSha256']==digest({k:v for k,v in ref.items()if k!='referenceBindingSha256'}) and all(ref.get(k)==v for k,v in reference.FLAGS.items()),'queue-reference-bound')
 need(ref['jobFingerprintSha256']==p['jobFingerprintSha256'] and ref['frameManifestSha256']==p['frameManifestSha256'] and ref['archiveSha256']==j['archiveSha256'] and ref['sceneSha256']==j['sceneSha256'] and ref['sidecarSha256']==j['sidecarSha256'] and ref['poseSetSha256']==j['poseSetSha256'] and ledger.same(ref['source'],j['source'])and ledger.same(ref['settings'],j['settings']),'queue-reference-job')
 need(ref['reference']['sourceSha256']==j['sceneSha256'] and ref['reference']['kind']=='private-import-only-image-alias' and ledger.sha_ok(ref['reference']['sha256']) and ref['reference']['sha256']!=j['sceneSha256'],'queue-derivative-source-separate')
 ident={'jobFingerprintSha256':p['jobFingerprintSha256'],'frameManifestSha256':p['frameManifestSha256'],'source':j['source'],'archiveSha256':j['archiveSha256'],'sceneSha256':j['sceneSha256'],'sidecarSha256':j['sidecarSha256'],'poseSetSha256':j['poseSetSha256'],'settings':j['settings'],'referenceReceiptSha256':H(ref_raw),'referenceBindingSha256':ref['referenceBindingSha256'],'reference':ref['reference']}
 obs={}
 need(type(observed)is list and len(observed)<=len(frames),'queue-observation-roster')
 for o in observed:
  i=o['frameSlot']['index'];need(ledger.int_ok(i,0,len(frames)-1)and i not in obs,'queue-duplicate-or-invalid-observation')
  f=frames[i];need(o['terminal']=='PASS_PRIVATE_STAGED_FRAME_IDENTITY_AND_RESOURCE_OBSERVATION_ONLY'and o['state']=='STAGED_PREVIEW_ONLY_VISUAL_HOLD_NO_DISPATCH' and o['observationIntegritySha256']==digest({k:v for k,v in o.items()if k!='observationIntegritySha256'}) and all(o.get(k)==v for k,v in observation.FLAGS.items()),'queue-observation-unadmitted')
  need(o['jobFingerprintSha256']==ident['jobFingerprintSha256']and o['frameManifestSha256']==ident['frameManifestSha256']and o['frameIdentitySha256']==f['frameIdentitySha256']and o['poseSha256']==f['poseSha256']and ledger.same(o['frameSlot'],f['slot'])and ledger.same(o['source'],ident['source'])and o['sceneSha256']==ident['sceneSha256']and ledger.same(o['settings'],ident['settings']),'queue-observation-stale')
  obs[i]={'integritySha256':o['observationIntegritySha256'],'inputPins':o['inputs'],'configurationSha256':o['configurationSha256'],'png':o['png'],'observedOriginalSceneSha256':o['sceneSha256'],'aliasRenderProved':False,'visualAdmission':False}
 rows=[]
 for i,f in enumerate(frames):
  slot=f['slot'];need(slot['index']==i and digest(f['pose'])==f['poseSha256']and digest({'jobFingerprintSha256':ident['jobFingerprintSha256'],'slot':slot,'poseSha256':f['poseSha256']})==f['frameIdentitySha256'],'queue-frame-identity')
  need(slot['shotId']==f['pose']['shotId']and slot['levelId']==f['pose']['levelId']and slot['localFrame']==f['pose']['localFrame'],'queue-slot-pose')
  rows.append({'slot':slot,'poseSha256':f['poseSha256'],'frameIdentitySha256':f['frameIdentitySha256'],'state':'STAGED_ORIGINAL_PREVIEW_ONLY'if i in obs else'PENDING_UNRENDERED','observation':obs.get(i),'accepted':False,'dispatchAllowed':False})
 need((previous is None)==(previous_sha is None),'queue-previous-pair')
 if previous is not None:
  need(type(previous)is bytes and ledger.sha_ok(previous_sha)and H(previous)==previous_sha,'queue-previous-pin')
  old=ledger.strict_json(previous,'queue-previous-json')
  need(old['schema']==SCHEMA and old['integritySha256']==digest({k:v for k,v in old.items()if k!='integritySha256'}) and ledger.same(old['identity'],ident)and all(old.get(k)==v for k,v in FLAGS.items())and type(old['cancelled'])is bool,'queue-previous-stale')
  need(not old['cancelled']or cancel,'queue-cancel-terminal')
  need(len(old['rows'])==len(rows),'queue-previous-row-count')
  for a,b in zip(old['rows'],rows):
   need(all(ledger.same(a[k],b[k])for k in ('slot','poseSha256','frameIdentitySha256','accepted','dispatchAllowed')),'queue-previous-row-identity')
   need(a['state'] in ('PENDING_UNRENDERED','STAGED_ORIGINAL_PREVIEW_ONLY') and (a['state']=='STAGED_ORIGINAL_PREVIEW_ONLY')==(a['observation']is not None),'queue-previous-row-state')
   if a['observation']is not None:need(ledger.same(a['observation'],b['observation']),'queue-previous-observation-missing-or-mutated')
 pending=[i for i in range(len(rows))if i not in obs];candidates=[];seen=set()
 for sh in j['shots']:
  a,b=sh['firstFrame'],sh['endFrameExclusive']-1;need(0<=a<=b<len(rows),'queue-shot-range')
  for i in range(a,b+1):
   need(i not in seen and rows[i]['slot']['shotId']==sh['shotId'],'queue-shot-cover');seen.add(i)
  for i in sorted({a,(a+b)//2,b}):
   if i in pending:candidates.append(i)
 need(len(seen)==len(rows)and len(candidates)==len(set(candidates)),'queue-coverage')
 if cancel:candidates=[]
 body={'schema':SCHEMA,'terminal':'PASS_PRIVATE_REFERENCE_QUEUE_PREVIEW_ONLY','state':'CANCELLED_PRESERVE'if cancel else'PREVIEW_BLOCKED_NO_DISPATCH','cancelled':cancel,'identity':ident,'previousQueueSha256':previous_sha,'rows':rows,'counts':{'declaredSlots':len(rows),'pendingUnrendered':len(pending),'stagedOriginalPreviewOnly':len(obs),'acceptedFrames':None,'renderedFrames':None,'stationaryHoldImageReuseCredit':0},'benchmarkCandidateIndices':candidates,'stationaryEditorialHolds':p['stationaryEditorialHolds'],'futureExecution':{'command':None,'authorizationIssued':False,'resourceReservation':False,'requiresFreshPreflightAndOneFrameWorkManifest':True,'requiresIndependentSourceCameraCollisionQualityPermitAndResourceGuard':True,'referenceQualificationScope':ref['qualification']['scope']},'scope':'deterministic read-only queue preview for exact private presentation reference source; no render/acceptance credits or dispatch authority',**FLAGS}
 return {**body,'integritySha256':digest(body)}
def build(scene_raw,*,mode='off',inputs=None,pins=None,settings=None,expected_job_sha=None,expected_frame_manifest_sha=None,proofs=None,observations=None,cancel=False,previous=None,previous_sha=None):
 need(type(scene_raw)is bytes and mode in ('off',MODE)and type(cancel)is bool,'queue-mode')
 if mode=='off':
  need(not cancel and all(v is None for v in (inputs,pins,settings,expected_job_sha,expected_frame_manifest_sha,proofs,observations,previous,previous_sha)),'queue-off-no-extra')
  return None
 # The reference gate recomputes exact independently admitted source/archive/producer.
 # No derived bytes are written or returned by the queue.
 derived,ref=reference.prepare(scene_raw,mode=reference.MODE,inputs=inputs,pins=pins,settings=settings,expected_job_sha=expected_job_sha,expected_frame_manifest_sha=expected_frame_manifest_sha,proofs=proofs)
 need(H(derived)==ledger.strict_json(ref,'queue-reference-receipt')['reference']['sha256'],'queue-derived-reference')
 p=job.preflight(inputs,pins,settings)
 need(p['jobFingerprintSha256']==expected_job_sha and p['frameManifestSha256']==expected_frame_manifest_sha,'queue-current-job')
 obs=[];need(observations is None or type(observations)is list and len(observations)<=p['job']['frameCount'],'queue-observation-input-roster')
 for row in observations or []:
  need(type(row)is dict and set(row)=={'inputs','pins'},'queue-observation-input-pair')
  oi=row['inputs'];op=row['pins'];need(ledger.same(ledger.strict_json(oi['job'],'queue-observed-job'),p),'queue-observed-job-not-fresh')
  obs.append(observation.validate(oi,op))
 return ledger.canonical(_plan(p,ref,obs,cancel,previous,previous_sha))
