"""Read-only bridge from an exact private W5 V4 frame job to one staged observation.
Never dispatches, writes a journal, adopts a frame, changes native design, filters or encodes.
"""
import argparse,json,math,stat
from pathlib import Path
import walkthrough_frame_ledger_v1 as l
FLAGS={'rendererAdmission':False,'packageAdmission':False,'videoAdmission':False,'qualityAdmission':False,'browserAdmission':False,'audio':'none','video':'none'}
SCHEMA='floorplan-private-v4-staged-observation-v1'
CAPS={'job':8*1024*1024,'capture':512*1024,'independent':256*1024,'memory':256*1024,'permit':256*1024,'png':l.PNG_MAX}
PENDING='PASS_PRIVATE_V4_JOB_FRAME_IDENTITY_ONLY_RENDER_BLOCKED'
def need(v,m):l.need(v,m)
def no_admission(v,keys=FLAGS):need(all(v.get(k)==FLAGS[k] and type(v.get(k))is type(FLAGS[k]) for k in keys),'private-no-admission')
def digest(x):return l.hashed(l.canonical(x))
def finite(v):return type(v) in (int,float)and math.isfinite(v)
def validate(inputs,pins,cancel=False,previous=None,previous_sha=None):
 need(type(cancel)is bool and set(inputs)==set(pins)==set(CAPS),'input-profile')
 for name,cap in CAPS.items():
  v=inputs[name];need(type(v)is bytes and 0<len(v)<=cap and l.sha_ok(pins[name])and l.hashed(v)==pins[name],'input-pin-'+name)
 q,c,a,m,p=[l.strict_json(inputs[k],k+'-json')for k in ('job','capture','independent','memory','permit')]
 need(all(type(v)is dict for v in (q,c,a,m,p)),'input-object')
 no_admission(q);no_admission(c);no_admission(a);no_admission(m,('rendererAdmission','qualityAdmission','videoAdmission'))
 need(q['terminal']==PENDING and q['job']['schema']=='floorplan-private-v4-blocked-frame-job-v1','job-profile')
 j=q['job'];frames=q['frames'];jh=q['jobFingerprintSha256'];fh=q['frameManifestSha256']
 no_admission(j);need(digest(j)==jh and digest(frames)==fh,'job-frame-hash')
 need(l.int_ok(j['frameCount'],1,3600)and len(frames)==j['frameCount'],'job-frame-count')
 # Validate complete slot roster and identity hashes, not selected index alone.
 slots=list(l.specs(j));need(len(slots)==len(frames),'slot-count')
 for slot,fr in zip(slots,frames):
  need(l.same(slot,fr['slot'])and digest(fr['pose'])==fr['poseSha256']and digest({'jobFingerprintSha256':jh,'slot':slot,'poseSha256':fr['poseSha256']})==fr['frameIdentitySha256'],'frame-identity')
  need(all(fr['pose'].get(k)==slot[k]for k in ('index','shotId','levelId','localFrame')),'pose-slot')
 i=c['slot']['slot']['index'];need(l.int_ok(i,0,len(frames)-1)and l.same(c['slot'],frames[i]),'capture-exact-frame')
 fr=frames[i];fi=fr['frameIdentitySha256'];slot=fr['slot'];cfg=c['configuration'];cfgsha=c['configurationSha256']
 need(c['terminal']=='CAPTURED_PRIVATE_V4_SLOT48_BENCHMARK_PENDING_INDEPENDENT_REVIEW'and c['mode']=='render','capture-known-profile')
 need(c['jobFingerprintSha256']==a['jobFingerprintSha256']==p['jobFingerprintSha256']==jh and c['frameManifestSha256']==p['frameManifestSha256']==fh and c['frameIdentitySha256']==a['frameIdentitySha256']==p['frameIdentitySha256']==fi,'capture-source-lineage')
 need(c['sourceSha256']==j['sceneSha256'] and c['permitSha256']==pins['permit'] and c['probeSha256']==p['probeSha256'] and c['blenderBinarySha256']==p['blenderBinarySha256'],'capture-permit-lineage')
 need(p['schema']=='floorplan-private-v4-one-frame-local-permit-v1'and p['action']=='capture-one-private-benchmark-not-ledger','permit-scope')
 need(digest(cfg)==cfgsha==a['configurationSha256']==p['configurationSha256'] and l.same(cfg['slotPose'],fr['pose']),'configuration-lineage')
 s=j['settings'];need(cfg['size']==[s['width'],s['height']]and cfg['samples']==s['samples']and cfg['seed']==s['seed']and cfg['engine']=='CYCLES'and cfg['device']=='CPU'and cfg['threads']==1 and cfg['denoise']is False and cfg['adaptive']is False and cfg['output']==['PNG','RGB','8'],'configuration-policy')
 for k in ('sourceGraphSha256','blenderBinarySha256','probeSha256'):need(l.sha_ok(c[k]),'capture-digest')
 cam=cfg['actualCamera'];pose=fr['pose'];near=lambda x,y:len(x)==len(y)and all(finite(u)and finite(v)and abs(u-v)<=2e-5 for u,v in zip(x,y))
 need(near(cam['location'],pose['blenderEyeM'])and near(cam['quaternion'],pose['blenderQuaternionWXYZ'])and cam['lens']==pose['lens']['focalLengthMm']and cam['sensorFit']==pose['lens']['sensorFit']and cam['sensorWidth']==pose['lens']['sensorWidthMm']and abs(cam['near']-pose['lens']['nearClipM'])<=2e-5,'actual-camera-source')
 need(a['terminal']=='PASS_PRIVATE_V4_SLOT48_CAPTURE_STRUCTURE_ONLY_VISUAL_AND_LEDGER_BLOCKED' and a['ledgerFrameReceiptEmitted']is False and a['ledgerProducerReceiptEmitted']is False and a['renderedFrameCount']is None,'independent-observation-only')
 owner=c['owner'];need(owner['shape']==[slot['height'],slot['width']] and l.same(owner['subjectPixels'],a['ownerCounts']) and l.int_ok(owner['triangles'],1) and l.sha_ok(owner['maskSha256']),'declared-owner-audit-lineage')
 structure=l.png_structure(inputs['png'],slot['width'],slot['height'])
 need(l.same(structure,a['png'])and l.same(structure,{k:v for k,v in c['candidate'].items()if k!='path'}) and c['candidate']['path']=='candidate-slot-%06d.png'%i and structure['colorType']==2,'candidate-png-receipt')
 need(m['terminal']=='CHILD_EXIT0_MEMORY_OBSERVATION_ONLY'and m['exitCode']==0 and m['frameCompletion']is None and m['stopReason']is None and m['possibleSurvivors']==[],'memory-guard-clean-exit')
 need(finite(c['elapsedSec'])and 0<c['elapsedSec']<=m['elapsedS'] and c['elapsedSec']==a['elapsedSec'] and l.int_ok(m['maxSampleConcurrentGroupRSSKiB'],1)and l.int_ok(m['minAvailableKiB'],1),'memory-timing')
 need((previous is None)==(previous_sha is None),'previous-pair')
 prevstate=None
 if previous is not None:
  need(type(previous)is bytes and l.sha_ok(previous_sha)and l.hashed(previous)==previous_sha,'previous-pin')
  old=l.strict_json(previous,'previous-json');need(type(old)is dict and old.get('schema')==SCHEMA and old.get('observationIntegritySha256')==digest({k:v for k,v in old.items()if k!='observationIntegritySha256'}),'previous-integrity')
  no_admission(old);need(old['jobFingerprintSha256']==jh and old['frameManifestSha256']==fh and old['frameIdentitySha256']==fi and old['inputs']==pins,'previous-spool-stale')
  prevstate=old['state'];need(prevstate!='CANCELLED_OBSERVATION_PRESERVED'or cancel,'cancel-terminal')
 # All state remains diagnostic. No cold dispatch candidate is promoted nor any stationary hold replicated.
 # Resource estimate from a single staged capture is explicitly not calibration.
 body={'schema':SCHEMA,'terminal':'PASS_PRIVATE_STAGED_FRAME_IDENTITY_AND_RESOURCE_OBSERVATION_ONLY','state':'CANCELLED_OBSERVATION_PRESERVED'if cancel else'STAGED_PREVIEW_ONLY_VISUAL_HOLD_NO_DISPATCH','inputs':pins,'jobFingerprintSha256':jh,'frameManifestSha256':fh,'frameIdentitySha256':fi,'source':j['source'],'sceneSha256':j['sceneSha256'],'settings':s,'configurationSha256':cfgsha,'sourceGraphSha256':c['sourceGraphSha256'],'frameSlot':slot,'poseSha256':fr['poseSha256'],'declaredOwnerWitness':{'triangles':owner['triangles'],'maskSha256':owner['maskSha256'],'subjectPixels':owner['subjectPixels'],'scope':owner['scope'],'independentOwnerCountReceiptMatches':True},'png':structure,'resourceObservation':{'oneFrameRenderSeconds':c['elapsedSec'],'oneFrameGuardWallSeconds':m['elapsedS'],'sampledConcurrentGroupPeakKiB':m['maxSampleConcurrentGroupRSSKiB'],'individualPeakKiB':m['maxObservedIndividualRSSKiB'],'minHostAvailableKiB':m['minAvailableKiB'],'singleObservationNotHardLimitOrCalibration':True,'futureReferencePolicy':{'startHostAvailableKiB':4194304,'hostReserveKiB':2097152,'groupRSSSoftKiB':2097152,'tmpReserveKiB':262144,'oneChildOnly':True,'freshResourceCheckRequired':True}},'frameProgress':{'declaredSlots':j['frameCount'],'stagedCandidateCount':1,'acceptedFrameCount':None,'renderedFrameCount':None,'stationaryHoldImageReuseCredit':0,'resumeDispatchAllowed':False,'requiresFreshJobScanAndIndependentQualityAndExplicitPermit':True},'rawEXR':{'status':'raw-declared-in-original-capture-pending-independent'if 'rawEXR'in c else'not-captured-in-this-actual-staged-frame','streamingAnalysisAllowed':False,'guideQualityAssessed':False,'OIDNAutomatic':False,'nextCaptureContract':'same-render exact frame identity/GLB/config/PNG/EXR hashes; FLOAT-zip profile explicitly validated, retain raw originals'},'previousObservationSha256':previous_sha,'scope':'read-only staged PNG structural/lineage/resource receipt checks; no current renderer or independent collision/optical truth, quality, ledger completion, encode or execution admission',**FLAGS}
 return {**body,'observationIntegritySha256':digest(body)}
def main():
 ap=argparse.ArgumentParser(description=__doc__)
 for k in CAPS:ap.add_argument('--'+k,type=Path,required=True);ap.add_argument('--expected-'+k,required=True)
 ap.add_argument('--cancel',action='store_true');ap.add_argument('--previous',type=Path);ap.add_argument('--expected-previous-sha')
 v=ap.parse_args()
 try:
  inputs={k:l.safe_read(getattr(v,k),cap)for k,cap in CAPS.items()};pins={k:getattr(v,'expected_'+k)for k in CAPS}
  o=validate(inputs,pins,v.cancel,l.safe_read(v.previous,2*1024*1024)if v.previous else None,v.expected_previous_sha)
  print(json.dumps(o,ensure_ascii=False,sort_keys=True,indent=2,allow_nan=False));return 0
 except (l.Hold,OSError,ValueError,TypeError,KeyError,IndexError,OverflowError,RecursionError)as e:
  print(json.dumps({'terminal':'HOLD_PRIVATE_STAGED_FRAME_OBSERVATION','error':str(e)if isinstance(e,l.Hold)else'malformed-or-unreadable-input',**FLAGS}));return 2
if __name__=='__main__':raise SystemExit(main())
