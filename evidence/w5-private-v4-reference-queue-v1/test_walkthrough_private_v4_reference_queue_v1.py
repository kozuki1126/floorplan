"""Opt-in pure queue tests and exact archived W5 positive with staged slot48; no render."""
import unittest,json,argparse
from pathlib import Path
import walkthrough_private_v4_reference_queue_v1 as q
import walkthrough_frame_ledger_v1 as ledger
H=q.H;D=q.digest
def fixture():
 src={'projectId':'fixture','documentVersion':4,'profile':'native-v4-scene-no-view-time-sha256-v1','sha256':'1'*64}
 j={'source':src,'archiveSha256':'2'*64,'sceneSha256':'3'*64,'sidecarSha256':'4'*64,'poseSetSha256':'5'*64,'settings':{'profile':'test','width':640,'height':360,'samples':32,'seed':17},'frameCount':6,'shots':[{'shotId':'a','firstFrame':0,'endFrameExclusive':3},{'shotId':'b','firstFrame':3,'endFrameExclusive':6}]}
 jh=D(j);frames=[]
 for i in range(6):
  sid='a'if i<3 else'b';sl={'index':i,'shotId':sid,'levelId':'l','localFrame':i%3};pose=dict(sl)
  ph=D(pose);frames.append({'slot':sl,'pose':pose,'poseSha256':ph,'frameIdentitySha256':D({'jobFingerprintSha256':jh,'slot':sl,'poseSha256':ph})})
 p={'terminal':q.observation.PENDING,'job':j,'jobFingerprintSha256':jh,'frames':frames,'frameManifestSha256':D(frames),'stationaryEditorialHolds':[]}
 body={'schema':q.reference.SCHEMA,'terminal':'PRIVATE_PRESENTATION_REFERENCE_READY_RENDER_BLOCKED','jobFingerprintSha256':jh,'frameManifestSha256':D(frames),'source':src,'archiveSha256':j['archiveSha256'],'sceneSha256':j['sceneSha256'],'sidecarSha256':j['sidecarSha256'],'poseSetSha256':j['poseSetSha256'],'settings':j['settings'],'reference':{'sourceSha256':j['sceneSha256'],'kind':'private-import-only-image-alias','sha256':'6'*64,'bytes':1},'qualification':{'scope':'synthetic pure test only'},**q.reference.FLAGS}
 ref=ledger.canonical({**body,'referenceBindingSha256':D(body)})
 def observed(i):
  f=frames[i];a={'terminal':'PASS_PRIVATE_STAGED_FRAME_IDENTITY_AND_RESOURCE_OBSERVATION_ONLY','state':'STAGED_PREVIEW_ONLY_VISUAL_HOLD_NO_DISPATCH','jobFingerprintSha256':jh,'frameManifestSha256':D(frames),'frameIdentitySha256':f['frameIdentitySha256'],'poseSha256':f['poseSha256'],'frameSlot':f['slot'],'source':src,'sceneSha256':j['sceneSha256'],'settings':j['settings'],'inputs':{},'configurationSha256':'7'*64,'png':{'fileSha256':'8'*64},**q.observation.FLAGS}
  return {**a,'observationIntegritySha256':D(a)}
 return p,ref,observed
class PureTests(unittest.TestCase):
 def test_off_no_output(self):
  self.assertIsNone(q.build(b'normal'))
  with self.assertRaises(ledger.Hold):q.build(b'normal',cancel=True)
  with self.assertRaises(ledger.Hold):q.build(b'normal',proofs={})
 def test_queue_identity_and_no_credit(self):
  p,r,o=fixture();v=q._plan(p,r,[]);self.assertEqual(v['benchmarkCandidateIndices'],list(range(6)));self.assertEqual(v['counts']['pendingUnrendered'],6)
  self.assertIsNone(v['counts']['renderedFrames']);self.assertIsNone(v['counts']['acceptedFrames']);self.assertEqual(v['counts']['stationaryHoldImageReuseCredit'],0);self.assertFalse(v['dispatchAllowed']);self.assertIsNone(v['futureExecution']['command'])
 def test_staged_original_not_alias(self):
  p,r,o=fixture();v=q._plan(p,r,[o(1)]);self.assertEqual(v['benchmarkCandidateIndices'],[0,2,3,4,5]);self.assertEqual(v['counts']['stagedOriginalPreviewOnly'],1);self.assertFalse(v['rows'][1]['observation']['aliasRenderProved']);self.assertEqual(v['rows'][1]['observation']['observedOriginalSceneSha256'],p['job']['sceneSha256'])
 def test_observation_order_deterministic(self):
  p,r,o=fixture();self.assertEqual(q._plan(p,r,[o(3),o(1)]),q._plan(p,r,[o(1),o(3)]))
 def test_duplicate_and_stale_reject(self):
  p,r,o=fixture()
  with self.assertRaises(ledger.Hold):q._plan(p,r,[o(1),o(1)])
  bad=o(1);bad['poseSha256']='0'*64;bad['observationIntegritySha256']=D({k:v for k,v in bad.items()if k!='observationIntegritySha256'})
  with self.assertRaises(ledger.Hold):q._plan(p,r,[bad])
 def test_previous_monotonic_cancel_sticky(self):
  p,r,o=fixture();old=ledger.canonical(q._plan(p,r,[o(1)]))
  with self.assertRaises(ledger.Hold):q._plan(p,r,[],previous=old,previous_sha=H(old))
  v=q._plan(p,r,[o(1),o(4)],cancel=True,previous=old,previous_sha=H(old));self.assertEqual(v['benchmarkCandidateIndices'],[]);self.assertTrue(v['cancelled'])
  b=ledger.canonical(v)
  with self.assertRaises(ledger.Hold):q._plan(p,r,[o(1),o(4)],previous=b,previous_sha=H(b))
 def test_reference_tamper_reject(self):
  p,r,o=fixture();bad=json.loads(r);bad['sceneSha256']='0'*64;bad['referenceBindingSha256']=D({k:v for k,v in bad.items()if k!='referenceBindingSha256'})
  with self.assertRaises(ledger.Hold):q._plan(p,ledger.canonical(bad),[])
 def test_frame_identity_tamper_reject(self):
  p,r,o=fixture();p['frames'][0]['poseSha256']='0'*64
  with self.assertRaises(ledger.Hold):q._plan(p,r,[])
def actual(manifest,observation_manifest):
 m=json.loads(Path(manifest).read_bytes());ob=json.loads(Path(observation_manifest).read_bytes())
 assert set(m)=={'inputs','pins','settings','proofs','expectedJobSha','expectedFrameManifestSha'}and set(ob)=={'inputs','pins'}
 i={k:Path(v).read_bytes()for k,v in m['inputs'].items()};pr={k:Path(v).read_bytes()for k,v in m['proofs'].items()};raw=q.job.exact_zip(i['archive'])['scene.cg.glb']
 obs={'inputs':{k:Path(v).read_bytes()for k,v in ob['inputs'].items()},'pins':ob['pins']}
 args={'mode':q.MODE,'inputs':i,'pins':m['pins'],'settings':m['settings'],'expected_job_sha':m['expectedJobSha'],'expected_frame_manifest_sha':m['expectedFrameManifestSha'],'proofs':pr,'observations':[obs]}
 a=q.build(raw,**args);b=q.build(raw,**args);assert a==b
 r=json.loads(a);assert len(r['rows'])==144 and r['counts']=={'declaredSlots':144,'pendingUnrendered':143,'stagedOriginalPreviewOnly':1,'acceptedFrames':None,'renderedFrames':None,'stationaryHoldImageReuseCredit':0}
 assert r['benchmarkCandidateIndices']==[0,23,47,71,95,96,119,143]
 assert r['rows'][48]['state']=='STAGED_ORIGINAL_PREVIEW_ONLY'and r['rows'][48]['observation']['observedOriginalSceneSha256']==q.reference.MUGI_RAW and r['rows'][48]['observation']['aliasRenderProved']is False
 assert r['identity']['reference']['sha256']==q.reference.MUGI_ALIAS and r['identity']['sceneSha256']==q.reference.MUGI_RAW and r['dispatchAllowed']is False and r['futureExecution']['command']is None
 try:q.build(raw,**{**args,'observations':[],'previous':a,'previous_sha':H(a)})
 except ledger.Hold:pass
 else:raise AssertionError('prior staged observation dropped')
 try:q.build(raw,**{**args,'expected_job_sha':'0'*64})
 except ledger.Hold:pass
 else:raise AssertionError('stale job accepted')
 c=q.build(raw,**{**args,'cancel':True,'previous':a,'previous_sha':H(a)});assert json.loads(c)['cancelled']and not json.loads(c)['benchmarkCandidateIndices']
 try:q.build(raw,**{**args,'previous':c,'previous_sha':H(c)})
 except ledger.Hold:pass
 else:raise AssertionError('cancel reopened')
 assert q.build(raw) is None and H(raw)==q.reference.MUGI_RAW
 print(json.dumps({'terminal':'PASS_EXACT_PRIVATE_W5_REFERENCE_QUEUE_ACTUAL_SOURCE_ONLY','queueSHA':H(a),'cancelSHA':H(c),'A0A1Exact':True,'counts':r['counts'],'candidateIndices':r['benchmarkCandidateIndices'],'referenceBinding':r['identity']['referenceBindingSha256'],'originalObservationPreserved':True,'dispatchAllowed':False},sort_keys=True,indent=2))
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--actual-manifest');p.add_argument('--observation-manifest');a=p.parse_args()
 if a.actual_manifest:
  assert a.observation_manifest;actual(a.actual_manifest,a.observation_manifest)
 else:
  assert not a.observation_manifest;unittest.main(argv=[__file__])
