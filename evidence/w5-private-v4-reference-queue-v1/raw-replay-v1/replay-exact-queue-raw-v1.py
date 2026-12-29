"""Exact prior PASS queue replay; root-only raw artifact restore or read-only stdout-base64 capture."""
import hashlib,json,base64,sys,os,time,threading,resource,shutil
from pathlib import Path as P
import walkthrough_private_v4_reference_queue_v1 as queue
H=lambda b:hashlib.sha256(b).hexdigest()
G=lambda b:hashlib.sha1(b'blob '+str(len(b)).encode()+bytes([0])+b).hexdigest()
C=lambda x:json.dumps(x,sort_keys=True,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode()
def strict(b):
 def pairs(xs):
  o={}
  for k,v in xs:
   assert k not in o;k0=k;o[k0]=v
  return o
 def bad(x):raise ValueError(x)
 return json.loads(b.decode('utf-8'),object_pairs_hook=pairs,parse_constant=bad)
def mem():return int(next(x.split()[1]for x in P('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')))
def guard():
 m=mem();d=[shutil.disk_usage(x).free for x in ('/tmp','/workspace/scratch/ccdb7c42ce26')]
 assert m>=4500000 and min(d)>=300*1024**2,('RESOURCE_HOLD',m,d);return m,d
EXPECT='dffb2f47c0429f211324b25e172efeeefea5de8994de7392b8fc9c10e439c933'
CANCEL='8fa4379bd5fd67794cfbfa78bd66bd94a17aaa8d65e743fca99e45940ee7147c'
REF='0612b8edfe97fa9e2ede41c0babc3bbb61e49bddf87ee4b0a01f991089e859da'
ROOT=P('/tmp/w5-private-reference-queue-v1-raw-replay')
def main():
 assert sys.argv[1:] in (['root-authorized-w5-reference-queue-raw-replay-v1','--stdout-base64'],['root-authorized-w5-reference-queue-raw-replay-v1','--write-fresh'])
 write=sys.argv[-1]=='--write-fresh'
 if write:assert not ROOT.exists()
 # Queue exact module must be source-verified by caller (normal root file or exact in-memory child).
 if P(queue.__file__).is_file():assert H(P(queue.__file__).read_bytes())=='2b93a7af60077b933f6ae34705a7f4b0ef399e22d41b021f8ab57ef8628bbb66'
 else:assert getattr(queue,'SOURCE_GIT_VERIFIED',None)=='25bdf62588cde48b0ad53976110aaa32e5553095'
 pre,disks=guard();t=time.monotonic();trace=[pre];stop=threading.Event()
 def watch():
  while not stop.wait(.2):trace.append(mem())
 w=threading.Thread(target=watch,daemon=True);w.start()
 try:
  mpath=P('/tmp/w5-private-presentation-reference-gate-v1-positive-fixture/manifest.json');mb=mpath.read_bytes();assert H(mb)=='9c5580bdc50068e639fc8284dd844ac7dff4d989d6778ca2afb7b469424c3860';m=strict(mb)
  i={k:P(v).read_bytes()for k,v in m['inputs'].items()};assert all(H(v)==m['pins'][k]for k,v in i.items())
  pr={k:P(v).read_bytes()for k,v in m['proofs'].items()};assert all(H(v)==queue.reference.PROOFS[k][0]for k,v in pr.items())
  base=P('/tmp/w5-v4-frame-observation-1369-fixture')
  names={'job':'job.json','capture':'capture.json','independent':'independent.json','memory':'memory.json','permit':'permit.json','png':'png.png'}
  pins={'job':'10d9403100f5402ad7d67d2954a054551df6577edd8ab4e3993087dd680e0554','capture':'72e86372816e80fda0882cf3e9200c2c60cecce44a695939d7e19109f1b12986','independent':'02d6bad69e510e3d9420ac5a3154f4bf582956cb8ec8ae488cdc1a124b8dfecb','memory':'222e94bd7df3f6f5d4e0c66ffd28a546cf83e591093c1005a23c6de267472128','permit':'f9042df2f0c1db2985e5476e501b54f17cb4327eb09acfda693c4d257f2bb08b','png':'e0c52265c04f6e263d6e890ec9ca62f83bcfd17c29ac67076f73a1ab0c29d6f7'}
  oi={k:(base/n).read_bytes()for k,n in names.items()};assert all(H(v)==pins[k]for k,v in oi.items())
  o={'inputs':oi,'pins':pins};raw=queue.job.exact_zip(i['archive'])['scene.cg.glb'];assert H(raw)==queue.reference.MUGI_RAW
  args={'mode':queue.MODE,'inputs':i,'pins':m['pins'],'settings':m['settings'],'expected_job_sha':m['expectedJobSha'],'expected_frame_manifest_sha':m['expectedFrameManifestSha'],'proofs':pr,'observations':[o]}
  a0=queue.build(raw,**args);a1=queue.build(raw,**args);assert a0==a1 and H(a0)==EXPECT
  c=queue.build(raw,**{**args,'cancel':True,'previous':a0,'previous_sha':EXPECT});assert H(c)==CANCEL
  a=strict(a0);b=strict(c);j=strict(oi['job']);assert j['jobFingerprintSha256']==m['expectedJobSha'] and j['frameManifestSha256']==m['expectedFrameManifestSha']
  keys={'schema','terminal','state','cancelled','identity','previousQueueSha256','rows','counts','benchmarkCandidateIndices','stationaryEditorialHolds','futureExecution','scope','integritySha256',*queue.FLAGS}
  assert set(a)==set(b)==keys and a['schema']==b['schema']=='floorplan-private-v4-reference-queue-preview-v1' and a['terminal']==b['terminal']=='PASS_PRIVATE_REFERENCE_QUEUE_PREVIEW_ONLY'
  for z,rr in ((a,a0),(b,c)):
   assert C(z)==rr and H(C({k:v for k,v in z.items()if k!='integritySha256'}))==z['integritySha256'] and all(z[k]==v for k,v in queue.FLAGS.items())
   assert z['identity']['jobFingerprintSha256']==j['jobFingerprintSha256']and z['identity']['frameManifestSha256']==j['frameManifestSha256']and z['identity']['referenceBindingSha256']==REF
   jj=j['job'];k=z['identity'];assert all(k[n]==jj[n]for n in ('source','archiveSha256','sceneSha256','sidecarSha256','poseSetSha256','settings'))and k['reference']['sourceSha256']==jj['sceneSha256'] and k['reference']['sha256']==queue.reference.MUGI_ALIAS
   assert z['counts']=={'declaredSlots':144,'pendingUnrendered':143,'stagedOriginalPreviewOnly':1,'acceptedFrames':None,'renderedFrames':None,'stationaryHoldImageReuseCredit':0}and z['stationaryEditorialHolds']==j['stationaryEditorialHolds']
   assert len(z['rows'])==144
   for idx,(row,fr)in enumerate(zip(z['rows'],j['frames'])):
    assert set(row)=={'slot','poseSha256','frameIdentitySha256','state','observation','accepted','dispatchAllowed'}and row['slot']==fr['slot']and row['slot']['index']==idx and row['poseSha256']==fr['poseSha256']and row['frameIdentitySha256']==fr['frameIdentitySha256']and row['accepted']is False and row['dispatchAllowed']is False
    if idx==48:
     v=row['observation'];assert row['state']=='STAGED_ORIGINAL_PREVIEW_ONLY'and v['integritySha256']=='ee5ce8168acc0be0751272319c5b011bb5e5dd23e7bbefafba4a87f0bcb37097' and v['inputPins']==pins and v['observedOriginalSceneSha256']==queue.reference.MUGI_RAW and v['aliasRenderProved']is False and v['visualAdmission']is False and v['png']['fileSha256']==pins['png']
    else:assert row['state']=='PENDING_UNRENDERED'and row['observation'] is None
   assert z['futureExecution']['command'] is None and z['futureExecution']['authorizationIssued']is False and z['futureExecution']['resourceReservation']is False
  assert a['previousQueueSha256']is None and a['state']=='PREVIEW_BLOCKED_NO_DISPATCH'and a['cancelled']is False and a['benchmarkCandidateIndices']==[0,23,47,71,95,96,119,143]
  assert b['previousQueueSha256']==EXPECT and b['state']=='CANCELLED_PRESERVE' and b['cancelled']is True and b['benchmarkCandidateIndices']==[] and a['rows']==b['rows'] and a['identity']==b['identity']
  assert H(raw)==queue.reference.MUGI_RAW and all(H(P(v).read_bytes())==m['pins'][k]for k,v in m['inputs'].items())and all(H((base/n).read_bytes())==pins[k]for k,n in names.items())
 finally:stop.set();w.join();trace.append(mem())
 peak=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss;assert min(trace)>=3145728 and peak<=262144
 blobs={'A0.queue.json':a0,'A1.queue.json':a1,'cancel.queue.json':c}
 check={'terminal':'PASS_EXACT_W5_REFERENCE_QUEUE_RAW_REPLAY_ONLY','priorKnownQueueSHA':EXPECT,'priorKnownCancelSHA':CANCEL,'A0A1Exact':True,'all144SlotsExact':True,'originalObservationOnly':True,'noLiveZipWitnessClaim':True,'noRendererOrDispatch':True,'preAvailableKiB':pre,'preDiskFreeBytes':disks,'minimumAvailableKiB':min(trace),'peakHwmKiB':peak,'elapsedSeconds':time.monotonic()-t,'raw':{k:{'size':len(v),'sha256':H(v),'git':G(v)}for k,v in blobs.items()}}
 checkraw=(json.dumps(check,indent=2)+'\n').encode()
 if write:
  ROOT.mkdir()
  for k,v in {**blobs,'independent.json':checkraw}.items():
   p=ROOT/k;p.write_bytes(v);assert p.read_bytes()==v
  print(json.dumps(check,indent=2))
 else:
  # Exact raw bytes are output as base64 to archive directly. No generated file write.
  print(json.dumps({'rawBase64':{k:base64.b64encode(v).decode()for k,v in blobs.items()},'independentBase64':base64.b64encode(checkraw).decode()},separators=(',',':')))
if __name__=='__main__':main()
