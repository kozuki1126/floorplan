"""Portable synthetic receipt tests plus opt-in exact historical W5 fixture tests.
Run without flags for synthetic unit tests; use --fixture-dir or --repo-root for archived actual.
No renderer, network, native edits or ledger writes.
"""
import argparse,json,struct,zlib,unittest,tempfile
from pathlib import Path
import walkthrough_private_v4_frame_observation_v1 as m
import walkthrough_private_v4_frame_observation_fixture_v1 as fixture
ACTUAL=None
def synthetic_case():
 l=m.l;h='1'*64
 source={'projectId':'synthetic-project','documentVersion':4,'profile':'native-v4-scene-no-view-time-sha256-v1','sha256':h}
 st={'profile':'planned-private-v4-cycles-not-admitted','width':320,'height':180,'samples':32,'seed':17}
 job={'schema':'floorplan-private-v4-blocked-frame-job-v1','source':source,'coordinates':{'levels':[{'id':'ground','elevationM':0}]},'settings':st,'frameRate':24,'frameCount':2,'frameRange':[0,2],'shots':[{'shotId':'shot','levelId':'ground','firstFrame':0,'endFrameExclusive':2,'localTimeNumeratorRange':[0,2],'localTimeDenominator':24,'transition':{'kind':'start'}}],**{k:h for k in ('nativeRawSha256','archiveSha256','manifestSha256','sceneSha256','sidecarSha256','canonicalSha256','readmeSha256','poseSetSha256')},**m.FLAGS}
 jh=m.digest(job);frames=[]
 for slot in l.specs(job):
  pose={k:slot[k]for k in ('index','shotId','levelId','localFrame')};pose.update({'blenderEyeM':[0.,0.,1.62],'blenderQuaternionWXYZ':[1.,0.,0.,0.],'lens':{'focalLengthMm':24.,'sensorFit':'HORIZONTAL','sensorWidthMm':36.,'nearClipM':.05}})
  ph=m.digest(pose);fi=m.digest({'jobFingerprintSha256':jh,'slot':slot,'poseSha256':ph});frames.append({'slot':slot,'pose':pose,'poseSha256':ph,'frameIdentitySha256':fi})
 fh=m.digest(frames);q={'terminal':m.PENDING,'jobFingerprintSha256':jh,'job':job,'frames':frames,'frameManifestSha256':fh,**m.FLAGS};fr=frames[1];fi=fr['frameIdentitySha256']
 cfg={'slotPose':fr['pose'],'size':[320,180],'samples':32,'seed':17,'engine':'CYCLES','device':'CPU','threads':1,'denoise':False,'adaptive':False,'output':['PNG','RGB','8'],'actualCamera':{'location':[0.,0.,1.62],'quaternion':[1.,0.,0.,0.],'lens':24.,'sensorFit':'HORIZONTAL','sensorWidth':36.,'near':.05}}
 cfgsha=m.digest(cfg);permit={'schema':'floorplan-private-v4-one-frame-local-permit-v1','action':'capture-one-private-benchmark-not-ledger','jobFingerprintSha256':jh,'frameManifestSha256':fh,'frameIdentitySha256':fi,'configurationSha256':cfgsha,'probeSha256':h,'blenderBinarySha256':h}
 def chunk(t,b):return struct.pack('>I',len(b))+t+b+struct.pack('>I',zlib.crc32(t+b)&0xffffffff)
 png=b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>2I5B',320,180,8,2,0,0,0))+chunk(b'IDAT',zlib.compress((b'\0'+b'\x20\x40\x60'*320)*180))+chunk(b'IEND',b'')
 ps=l.png_structure(png,320,180);owner={'shape':[180,320],'subjectPixels':{'synthetic-owner':100},'triangles':1,'maskSha256':h,'scope':'synthetic test only'}
 c={'schema':'floorplan-private-v4-staged-capture-v1','terminal':m.GEN_CAPTURE,'mode':'render','slot':fr,'candidate':{**ps,'path':'candidate-slot-000001.png'},'configuration':cfg,'configurationSha256':cfgsha,'jobFingerprintSha256':jh,'frameManifestSha256':fh,'frameIdentitySha256':fi,'sourceSha256':h,'permitSha256':l.hashed(l.canonical(permit)),'probeSha256':h,'blenderBinarySha256':h,'sourceGraphSha256':h,'owner':owner,'elapsedSec':1.0,**m.FLAGS}
 a={'schema':'floorplan-private-v4-staged-independent-v1','terminal':m.GEN_INDEPENDENT,'jobFingerprintSha256':jh,'configurationSha256':cfgsha,'frameIdentitySha256':fi,'ledgerFrameReceiptEmitted':False,'ledgerProducerReceiptEmitted':False,'renderedFrameCount':None,'png':ps,'ownerCounts':owner['subjectPixels'],'elapsedSec':1.0,**m.FLAGS}
 mem={'terminal':'CHILD_EXIT0_MEMORY_OBSERVATION_ONLY','exitCode':0,'frameCompletion':None,'stopReason':None,'possibleSurvivors':[],'elapsedS':2.0,'maxSampleConcurrentGroupRSSKiB':100,'minAvailableKiB':100000,'maxObservedIndividualRSSKiB':90,'rendererAdmission':False,'qualityAdmission':False,'videoAdmission':False}
 b={k:l.canonical(v)for k,v in [('job',q),('capture',c),('independent',a),('memory',mem),('permit',permit)]};b['png']=png
 return b
def pins(b):return {k:m.l.hashed(v)for k,v in b.items()}
class Test(unittest.TestCase):
 def setUp(self):self.b=synthetic_case();self.p=pins(self.b)
 def fail(self,key,fn):
  b=dict(self.b);v=json.loads(b[key]);fn(v);b[key]=m.l.canonical(v)
  with self.assertRaises(m.l.Hold):m.validate(b,pins(b))
 def test_synthetic_generic_only(self):
  v=m.validate(self.b,self.p);self.assertEqual(v['frameSlot']['index'],1);self.assertEqual(v['frameProgress']['declaredSlots'],2);self.assertIsNone(v['frameProgress']['renderedFrameCount']);self.assertFalse(v['frameProgress']['resumeDispatchAllowed']);self.assertFalse(v['rawEXR']['streamingAnalysisAllowed'])
 def test_pin_change(self):
  b=dict(self.b);b['png']+=b'x'
  with self.assertRaises(m.l.Hold):m.validate(b,self.p)
 def test_wrong_pose(self):self.fail('capture',lambda v:v['slot']['pose']['blenderEyeM'].__setitem__(0,1))
 def test_wrong_scene(self):self.fail('capture',lambda v:v.__setitem__('sourceSha256','0'*64))
 def test_wrong_config(self):self.fail('capture',lambda v:v['configuration'].__setitem__('samples',96))
 def test_missing_frame(self):self.fail('job',lambda v:v['frames'].pop())
 def test_bad_permit(self):self.fail('permit',lambda v:v.__setitem__('action','render-all'))
 def test_independent_false_admission(self):self.fail('independent',lambda v:v.__setitem__('qualityAdmission',True))
 def test_guard_stop(self):self.fail('memory',lambda v:v.__setitem__('stopReason','mem'))
 def test_owner_mismatch(self):self.fail('capture',lambda v:v['owner']['subjectPixels'].__setitem__('synthetic-owner',999999))
 def test_legacy_cannot_generalize(self):
  def change(v):v.pop('schema');v['terminal']='CAPTURED_PRIVATE_V4_SLOT48_BENCHMARK_PENDING_INDEPENDENT_REVIEW'
  self.fail('capture',change)
 def test_cancel_terminal(self):
  v=m.validate(self.b,self.p,cancel=True);r=m.l.canonical(v);self.assertEqual(v['state'],'CANCELLED_OBSERVATION_PRESERVED')
  with self.assertRaises(m.l.Hold):m.validate(self.b,self.p,cancel=False,previous=r,previous_sha=m.l.hashed(r))
 def test_previous_integrity_and_resume(self):
  v=m.validate(self.b,self.p);r=m.l.canonical(v);x=m.validate(self.b,self.p,previous=r,previous_sha=m.l.hashed(r));self.assertEqual(x['previousObservationSha256'],m.l.hashed(r));self.assertFalse(x['frameProgress']['resumeDispatchAllowed'])
  v['sceneSha256']='0'*64;v['observationIntegritySha256']=m.digest({k:x for k,x in v.items()if k!='observationIntegritySha256'});r=m.l.canonical(v)
  with self.assertRaises(m.l.Hold):m.validate(self.b,self.p,previous=r,previous_sha=m.l.hashed(r))
 def test_explicit_path_symlink(self):
  with tempfile.TemporaryDirectory()as t:
   root=Path(t);p=root/'real';p.write_bytes(b'x');q=root/'link'
   try:q.symlink_to(p)
   except (OSError,NotImplementedError):self.skipTest('symlink not supported')
   with self.assertRaises(m.l.Hold):fixture.safe_member(root,Path('link'),100)
 def test_fixture_relative_escape(self):
  with tempfile.TemporaryDirectory()as t:
   with self.assertRaises(m.l.Hold):fixture.safe_member(Path(t),Path('../anything'),100)
class Actual(unittest.TestCase):
 def test_archived_actual_exact(self):
  if ACTUAL is None:self.skipTest('explicit archived fixture not requested')
  root,repo=ACTUAL;v=fixture.compare(root,repo);self.assertEqual(v['observationIntegritySha256'],fixture.EXPECTED_OBSERVATION);self.assertEqual(v['frameSlot']['index'],48);self.assertEqual(v['frameProgress']['declaredSlots'],144);self.assertFalse(v['frameProgress']['resumeDispatchAllowed'])
 def test_archived_actual_negative(self):
  if ACTUAL is None:self.skipTest('explicit archived fixture not requested')
  b=fixture.load(*ACTUAL);q=json.loads(b['capture']);q['owner']['subjectPixels'].clear();b['capture']=m.l.canonical(q)
  with self.assertRaises(m.l.Hold):m.validate(b,pins(b))
if __name__=='__main__':
 p=argparse.ArgumentParser();g=p.add_mutually_exclusive_group();g.add_argument('--repo-root',type=Path);g.add_argument('--fixture-dir',type=Path);a=p.parse_args()
 if a.repo_root or a.fixture_dir:ACTUAL=(a.repo_root or a.fixture_dir,a.repo_root is not None)
 unittest.main(argv=[__file__],verbosity=2)
