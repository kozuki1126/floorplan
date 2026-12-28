"""Separate v3 journal/handoff tests. Synthetic PNG observations are not renders."""
import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import walkthrough_frame_ledger_v1 as l
import walkthrough_offline_package_v3 as v
import walkthrough_offline_ledger_v3 as o
from test_walkthrough_frame_ledger_v1 import producer,png,frame_receipt

class RejectTests(unittest.TestCase):
    def test_invalid_context_and_default_ledger_root_rejected(self):
        with self.assertRaisesRegex(l.Hold,'^offline-v3-ledger-context$'):o.verified_job({})
        with tempfile.TemporaryDirectory()as d:
            root=Path(d);(root/'ledger.json').write_bytes(b'unchanged')
            with self.assertRaisesRegex(l.Hold,'^offline-v3-live-ledger-conflict$'):o.distinct_root(root)
            self.assertEqual((root/'ledger.json').read_bytes(),b'unchanged')

@unittest.skipUnless(os.environ.get('FLOORPLAN_OFFLINE_V3_LEDGER_ACTUAL')=='1','exact frozen package/preflight required; no renderer')
class ActualSourceTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        base=Path(os.environ['FLOORPLAN_OFFLINE_V3_PRODUCER']);src=Path(os.environ['FLOORPLAN_OFFLINE_V3_NATIVE']);package=Path(os.environ['FLOORPLAN_OFFLINE_V3_PACKAGE']);receipt=Path(os.environ['FLOORPLAN_OFFLINE_V3_PREFLIGHT_RECEIPT'])
        paths={'native':src/'cafe.floorplan.json','canonical':src/'cafe-canonical-source.json','sidecar':src/'cafe-walkthrough-plan-v1.json','scene':base/'worker/offline-diagnostic.glb','producerManifest':base/'manifest.json','supervisor':base/'supervisor.json','worker':base/'worker/receipt.json'}
        inputs={k:l.safe_read(path,v.CAPS[k])for k,path in paths.items()};archive=package.read_bytes();raw=receipt.read_bytes();data=json.loads(raw)
        cls.ctx={'receipt':raw,'receiptSha':l.hashed(raw),'jobSha':data['jobFingerprintSha256'],'archive':archive,'archiveSha':l.hashed(archive),'inputs':inputs,'settings':data['job']['settings']}
        if cls.ctx['receiptSha']!='5a36c7c658f6239b95a23f9a96562e9a86268f0874bd2c625d58ff518c491661' or cls.ctx['jobSha']!='b7692d5b674ca179f583d08d02b421c9352c3fb641a3ba425fbebbc48e142100':raise AssertionError('wrong actual preflight receipt')
        cls.job=o.verified_job(cls.ctx);cls.specs=list(l.specs(cls.job));cls.pr=producer(cls.ctx['jobSha'],cls.job);cls.bs=l.hashed(cls.pr);cls.binding=l.renderer_binding(cls.pr,cls.bs,cls.ctx['jobSha'],cls.job);cls.data=png(1280,720)
        cls.paths=paths;cls.package=package;cls.receipt_path=receipt
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.addCleanup(self.tmp.cleanup);self.root=Path(self.tmp.name);(self.root/'frames').mkdir();(self.root/'receipts').mkdir()
        self.jp=self.root/o.JOURNAL_NAME
    def tearDown(self):
        self.assertEqual({k:l.hashed(path.read_bytes())for k,path in self.paths.items()},v.PINS)
        self.assertEqual(l.hashed(self.package.read_bytes()),self.ctx['archiveSha']);self.assertEqual(l.hashed(self.receipt_path.read_bytes()),self.ctx['receiptSha'])
    def current(self):return l.hashed(self.jp.read_bytes())
    def update(self,op,**kw):return o.update(self.root,op,self.ctx,**kw)
    def init(self):return self.update('init')
    def resume(self):return self.update('resume',expected_previous_sha=self.current(),renderer_raw=self.pr,renderer_sha=self.bs)
    def handoff(self,**kw):
        before={str(p.relative_to(self.root)):p.read_bytes()for p in self.root.rglob('*')if p.is_file()}
        try:return o.cold_handoff(self.root,self.ctx,self.current(),**kw)
        finally:self.assertEqual(before,{str(p.relative_to(self.root)):p.read_bytes()for p in self.root.rglob('*')if p.is_file()})
    def files(self,i):
        sp=self.specs[i];(self.root/sp['path']).write_bytes(self.data);(self.root/sp['receiptPath']).write_bytes(frame_receipt(sp,self.ctx['jobSha'],self.binding,self.data))
    def test_actual_source_init_and_cold_benchmark_exact_pose(self):
        a=self.init();self.assertEqual(a['schema'],o.SCHEMA);self.assertEqual(a['observed']['counts']['pending'],312)
        self.assertEqual(o.validate(self.jp.read_bytes(),self.job,self.ctx),a)
        with self.assertRaisesRegex(l.Hold,'^journal-job$'):l.validate_journal(self.jp.read_bytes(),self.job,self.ctx['jobSha'],self.ctx['receiptSha'])
        p=self.handoff();self.assertEqual(p['plan']['candidateIndices'],[0,59,119,120,215,311]);self.assertEqual(p,self.handoff());self.assertIsNone(p['selected'])
        b=self.handoff(mode='benchmark',expected_plan_sha=p['planSha256'],benchmark_index=120)
        self.assertEqual(b['selected']['slot']['path'],'frames/frame-000120.png');self.assertEqual(b['selected']['pose']['localFrame'],0);self.assertEqual(b['selected']['pose']['transitionAtFirstFrame']['reason'],'closed-door-reference')
        self.assertEqual(b['plan']['poseSetSha256'],self.job['cameraSourceMathPoseSetSha256']);self.assertFalse(b['rendererAdmission']or b['packageAdmission']or b['videoAdmission'])
    def test_synthetic_observation_resume_fresh_hash_and_no_reassignment(self):
        self.init();before=self.current();plan=self.handoff();self.files(120)
        with self.assertRaisesRegex(l.Hold,'^offline-v3-pending-changed-rescan$'):self.handoff()
        resumed=self.resume();self.assertEqual(resumed['observed']['counts']['verified'],1);self.assertEqual(resumed['observed']['previousJournalSha256'],before)
        with self.assertRaisesRegex(l.Hold,'^offline-v3-journal-stale$'):self.update('cancel',expected_previous_sha=before)
        nextplan=self.handoff();self.assertNotIn(120,nextplan['plan']['candidateIndices'])
        with self.assertRaisesRegex(l.Hold,'^offline-v3-handoff-stale$'):self.handoff(mode='benchmark',expected_plan_sha=plan['planSha256'],benchmark_index=120)
        with self.assertRaisesRegex(l.Hold,'^offline-v3-benchmark-not-current$'):self.handoff(mode='benchmark',expected_plan_sha=nextplan['planSha256'],benchmark_index=120)
    def test_wrong_job_producer_and_changed_accepted_pair_cancel_preserved(self):
        self.init();before=self.jp.read_bytes();wrong=producer('a'*64,self.job)
        with self.assertRaisesRegex(l.Hold,'^renderer-receipt-job$'):self.update('resume',expected_previous_sha=self.current(),renderer_raw=wrong,renderer_sha=l.hashed(wrong))
        self.assertEqual(self.jp.read_bytes(),before)
        self.files(0);a=self.resume();rr=self.root/self.specs[0]['receiptPath'];rr.write_bytes(rr.read_bytes()+b' ')
        with self.assertRaisesRegex(l.Hold,'^offline-v3-accepted-changed-rescan$'):self.handoff()
        cancelled=self.update('cancel',expected_previous_sha=self.current());self.assertTrue(cancelled['observed']['cancelled']);self.assertEqual(cancelled['observed']['frames'][0]['accepted'],a['observed']['frames'][0]['accepted']);self.assertTrue(rr.exists())
        with self.assertRaisesRegex(l.Hold,'^offline-v3-journal-cancelled$'):self.handoff()
    def test_tampered_outer_and_handoff_race(self):
        a=self.init();raw=self.jp.read_bytes();a['packageAdmission']=True
        with self.assertRaisesRegex(l.Hold,'^offline-v3-journal-integrity$'):o.validate(l.canonical(a),self.job,self.ctx)
        self.assertEqual(self.jp.read_bytes(),raw)
        original=l.snapshot;calls=0
        def altered(*args):
            nonlocal calls
            calls+=1;value=original(*args)
            return {**value,('png',0):('different',)}if calls==2 else value
        with patch.object(l,'snapshot',side_effect=altered):
            with self.assertRaisesRegex(l.Hold,'^offline-v3-handoff-race$'):self.handoff()
if __name__=='__main__':unittest.main()
