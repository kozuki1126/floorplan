"""Exact private actual input integration fixture; synthetic PNGs only for negative/receipt tests, never actual renders."""
import json,hashlib,struct,zlib,tempfile,unittest
from pathlib import Path
import walkthrough_private_v4_job as j
import walkthrough_frame_ledger_v1 as l
ROOT=Path('/tmp/offline-cg-result-mugi-current1255-w5-1301-private')
PATHS={'archive':ROOT/'worker/private-w5-diagnostic-only.zip','native':Path('/tmp/mugi-bl039-link-v1.floorplan.json'),'originalSidecar':Path('/tmp/w5-real-source-mugi-1301-private-prereg/mugi-bl039-3shot.floorplan-walkthrough.json'),'worker':ROOT/'worker/receipt.json','supervisor':ROOT/'supervisor.json'}
PINS={'archive':'4731388b5216fdbea6ecd4a4b6afc2e5ccc48efc6c9e7953c5bd1e3b94ee83d7','native':'fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b','originalSidecar':'81a7b8c26ba5b27dfb5e5417809b80ce6e13de28bc2efa7abd05a93a4db2a877','worker':'2fefca6159cd8e8e41d88b6f46ae39a2bf852d06d409c8d1e15cb6f8af23d7c3','supervisor':'8a929647b9042d90f65e889d784fed783c27df40383d8312553714a6c8c6a5d5'}
SET={'profile':j.PROFILE,'width':320,'height':180,'samples':96,'seed':17}
def png(value=20):
 def chunk(k,b):return struct.pack('>I4s',len(b),k)+b+struct.pack('>I',zlib.crc32(k+b)&0xffffffff)
 raw=(b'\0'+bytes([value])*960)*180
 return b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>2I5B',320,180,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(raw))+chunk(b'IEND',b'')
class PrivateV4(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.inputs={k:l.safe_read(p,j.INPUTS[k])for k,p in PATHS.items()}
  cls.p=j.preflight(cls.inputs,PINS,SET)
 def fixture(self):
  t=tempfile.TemporaryDirectory();self.addCleanup(t.cleanup);r=Path(t.name);(r/'frames').mkdir();(r/'receipts').mkdir();return r
 def scan(self,root,**kw):return j.scan(self.inputs,PINS,SET,root,**kw)
 def producer(self):
  q=self.p['job'];r={'schema':l.RENDERER_SCHEMA,'jobFingerprintSha256':self.p['jobFingerprintSha256'],'source':q['source'],'sceneSha256':q['sceneSha256'],'sidecarSha256':q['sidecarSha256'],'settings':q['settings'],'renderer':{'name':'Blender Cycles','version':'4.3.2','buildSha256':'a'*64,'configurationSha256':'b'*64},'rendererAdmission':False,'scope':'declared-existing-frame-producer-only-not-authenticated','audio':'none','video':'none'}
  b=l.canonical(r);return b,l.hashed(b)
 def write(self,root,i=0,value=20):
  f=self.p['frames'][i]['slot'];b=png(value);_,rh=self.producer()
  row={'schema':l.FRAME_SCHEMA,'jobFingerprintSha256':self.p['jobFingerprintSha256'],'rendererReceiptSha256':rh,**{k:f[k]for k in ('index','shotId','levelId','localFrame','localTimeDenominator','path','width','height')},'bytes':len(b),'sha256':l.hashed(b),'rendererAdmission':False}
  (root/f['path']).write_bytes(b);(root/f['receiptPath']).write_bytes(l.canonical(row))
 def test_actual_frozen_source_144_slots_three_holds(self):
  p=self.p;self.assertEqual(p['terminal'],'PASS_PRIVATE_V4_JOB_FRAME_IDENTITY_ONLY_RENDER_BLOCKED');self.assertEqual(p['job']['frameCount'],144)
  self.assertEqual([x['range']for x in p['stationaryEditorialHolds']],[[0,48],[48,96],[96,144]])
  self.assertEqual(len(set(x['frameIdentitySha256']for x in p['frames'])),144)
  self.assertEqual([p['frames'][x]['pose']['firstFrameOfShot']for x in (0,48,96)],[True]*3)
  self.assertFalse(p['rendererAdmission']);self.assertFalse(p['videoAdmission'])
 def test_stale_input_hash_fails(self):
  pins={**PINS,'native':'0'*64}
  with self.assertRaises(l.Hold):j.preflight(self.inputs,pins,SET)
 def test_rehashed_tampered_archive_fails_local_layout(self):
  x=self.inputs['archive']+b'x';a={**self.inputs,'archive':x};h={**PINS,'archive':l.hashed(x)}
  with self.assertRaises(l.Hold):j.preflight(a,h,SET)
 def test_rehashed_wrong_producer_events_fails(self):
  r=json.loads(self.inputs['worker']);r['w5']['events'].pop();w=l.canonical(r);s=json.loads(self.inputs['supervisor']);s['workerReceiptSha']=l.hashed(w);sb=l.canonical(s)
  a={**self.inputs,'worker':w,'supervisor':sb};h={**PINS,'worker':l.hashed(w),'supervisor':l.hashed(sb)}
  with self.assertRaises(l.Hold):j.preflight(a,h,SET)
 def test_source_camera_aspect_mismatch_fails(self):
  with self.assertRaises(l.Hold):j.preflight(self.inputs,PINS,{**SET,'width':640})
 def test_empty_read_only_scan(self):
  r=self.fixture();q=self.scan(r);self.assertEqual(q['counts']['pending'],144);self.assertEqual(q['benchmarkCandidateIndices'],[0,23,47,48,71,95,96,119,143]);self.assertIsNone(q['renderedFrameCount']);self.assertEqual(sorted(x.name for x in r.iterdir()),['frames','receipts'])
 def test_first_declared_binding_after_empty_prior(self):
  r=self.fixture();a=self.scan(r);b=l.canonical(a);self.write(r);rr,rh=self.producer()
  q=self.scan(r,renderer_raw=rr,renderer_sha=rh,prior_raw=b,prior_sha=l.hashed(b))
  self.assertEqual(q['counts']['verified'],1);self.assertIsNone(q['renderedFrameCount']);self.assertFalse(q['rendererAdmission'])
 def test_png_without_bound_producer_is_hold(self):
  r=self.fixture();self.write(r);q=self.scan(r);self.assertTrue(q['terminal'].startswith('HOLD'));self.assertEqual(q['counts']['failed'],1);self.assertEqual(q['benchmarkCandidateIndices'],[])
 def test_previous_verified_missing_is_hold(self):
  r=self.fixture();self.write(r);rr,rh=self.producer();q=self.scan(r,renderer_raw=rr,renderer_sha=rh);prior=l.canonical(q);(r/'frames/frame-000000.png').unlink()
  w=self.scan(r,renderer_raw=rr,renderer_sha=rh,prior_raw=prior,prior_sha=l.hashed(prior));self.assertEqual(w['counts']['missing'],1);self.assertTrue(w['terminal'].startswith('HOLD'))
  # Even if the exact bytes return, the previously failed scope stays held.
  self.write(r);held=l.canonical(w);x=self.scan(r,renderer_raw=rr,renderer_sha=rh,prior_raw=held,prior_sha=l.hashed(held));self.assertTrue(x['priorHoldPreserved']);self.assertTrue(x['terminal'].startswith('HOLD'));self.assertEqual(x['benchmarkCandidateIndices'],[])
 def test_previous_verified_changed_pair_is_hold(self):
  r=self.fixture();self.write(r);rr,rh=self.producer();q=self.scan(r,renderer_raw=rr,renderer_sha=rh);prior=l.canonical(q);self.write(r,value=45)
  w=self.scan(r,renderer_raw=rr,renderer_sha=rh,prior_raw=prior,prior_sha=l.hashed(prior));self.assertEqual(w['counts']['failed'],1);self.assertTrue(w['terminal'].startswith('HOLD'))
 def test_old_ledger_conflict(self):
  r=self.fixture();(r/'ledger.json').write_text('{}')
  with self.assertRaises(l.Hold):self.scan(r)
 def test_bad_prior_hash(self):
  r=self.fixture()
  with self.assertRaises(l.Hold):self.scan(r,prior_raw=b'{}',prior_sha='0'*64)
if __name__=='__main__':unittest.main()
