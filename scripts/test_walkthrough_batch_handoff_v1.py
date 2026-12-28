"""Read-only handoff synthetic positive/negative tests, no renderer or video."""
import tempfile
import contextlib
import io
import json
from pathlib import Path
import unittest
from unittest.mock import patch
import walkthrough_batch_handoff_v1 as h
import walkthrough_frame_ledger_v1 as l
import walkthrough_package_preflight_v1 as w
import walkthrough_camera_math_v1 as c
from test_walkthrough_package_preflight_v1 import fixture,pack
from test_walkthrough_camera_math_v1 import source_fixture
from test_walkthrough_frame_ledger_v1 import producer,png,frame_receipt

class HandoffTests(unittest.TestCase):
    def setUp(self):
        native=source_fixture();self.native=c.canonical(native);self.canon=c.canonical({**native,'updatedAt':'1970-01-01T00:00:00.000Z','viewSettings':c.NEUTRAL})
        m,p,j,b=fixture();source={**p['source'],'sha256':c.sha(self.canon)};m['source']=source;p['source']=source
        p['frameRate']=4;m['plan']['frameRate']=4;m['plan']['durationSeconds']=2
        for s in p['shots']:
            s['durationSeconds']=1;s['position']['keys'][-1]['timeSeconds']=1;s['aim']['track']['keys'][-1]['timeSeconds']=1
        self.package,self.scene,entries=pack(m,p,j,b);self.side=entries[2][1]
        r=w.preflight(self.package,self.scene,source['sha256'],native['project']['id'],{'width':320,'height':180,'samples':4,'profile':'planned-blender-cycles-v1-not-admitted'})
        self.pre=l.canonical(r);self.ps=l.hashed(self.pre);self.jh=r['jobFingerprintSha256'];self.job=r['job'];self.specs=list(l.specs(self.job))
        self.pr=producer(self.jh,self.job);self.bs=l.hashed(self.pr);self.binding=l.renderer_binding(self.pr,self.bs,self.jh,self.job);self.data=png()
        self.tmp=tempfile.TemporaryDirectory();self.addCleanup(self.tmp.cleanup);self.root=Path(self.tmp.name);(self.root/'frames').mkdir();(self.root/'receipts').mkdir()
        l.update(self.root,'init',self.pre,self.ps,self.jh)
        self.policy=l.canonical({'tier':'diagnostic-preview','maxFramesPerBatch':3,'workerCount':1,'budgetMs':2500,'budgetBytes':20000})
    def current(self):return l.hashed((self.root/'ledger.json').read_bytes())
    def state(self):return {str(p.relative_to(self.root)):p.read_bytes()for p in self.root.rglob('*')if p.is_file()}
    def run_handoff(self,**changes):
        args=dict(root=self.root,package_raw=self.package,scene_raw=self.scene,native_raw=self.native,canonical_raw=self.canon,sidecar_raw=self.side,preflight_raw=self.pre,expected_preflight_sha=self.ps,expected_job_sha=self.jh,expected_journal_sha=self.current(),expected_native_sha=l.hashed(self.native),expected_source_sha=l.hashed(self.canon),expected_sidecar_sha=l.hashed(self.side),policy_raw=self.policy,expected_policy_sha=l.hashed(self.policy))
        args.update(changes);before=self.state()
        try:return h.handoff(**args)
        finally:self.assertEqual(before,self.state())
    def hold(self,code,**kw):
        with self.assertRaisesRegex(l.Hold,'^'+code+'$'):self.run_handoff(**kw)
    def files(self,i):
        s=self.specs[i];(self.root/s['path']).write_bytes(self.data);(self.root/s['receiptPath']).write_bytes(frame_receipt(s,self.jh,self.binding,self.data))
    def warm(self):
        for i in [0,2,5]:self.files(i)
        j=l.update(self.root,'resume',self.pre,self.ps,self.jh,self.pr,self.bs)
        cal={'schema':'floorplan-declared-runtime-samples-v1','jobFingerprintSha256':self.jh,'journalSha256':self.current(),'rendererReceiptSha256':self.bs,'startupMs':500,'samples':[{'index':i,'frameSha256':j['frames'][i]['accepted']['fileSha256'],'receiptSha256':j['frames'][i]['accepted']['receiptSha256'],'durationMs':1000,'peakOutputBytes':3000}for i in [0,2,5]]}
        raw=l.canonical(cal);return dict(calibration_raw=raw,expected_calibration_sha=l.hashed(raw))
    def test_cold_describe_and_explicit_benchmark(self):
        a=self.run_handoff();self.assertEqual(a,self.run_handoff());self.assertEqual(a['terminal'],'DESCRIBED_RENDER_BLOCKED');self.assertEqual(a['dispatchReason'],'calibration-unavailable');self.assertEqual(a['counts']['pending'],8);self.assertEqual(a['benchmarkCandidateIndices'],[0,1,3,4,5,7]);self.assertEqual(a['frames'],[])
        b=self.run_handoff(mode='benchmark',expected_dispatch_sha=a['dispatchPlanSha256'],benchmark_index=4)
        self.assertEqual(b['terminal'],'HANDOFF_RENDER_BLOCKED');self.assertEqual(b['assignment']['frameIndex'],4);self.assertEqual(len(b['frames']),1)
        row=b['frames'][0];self.assertEqual(row['slot']['path'],'frames/frame-000004.png');self.assertEqual(row['slot']['receiptPath'],'receipts/frame-000004.json');self.assertEqual(row['pose']['localFrame'],0);self.assertEqual(row['pose']['transitionAtFirstFrame']['reason'],'closed-door-reference')
        for x in (a,b):
            self.assertFalse(x['rendererAdmission']or x['videoAdmission']or x['packageAdmission']);self.assertEqual(x['audio'],x['video']);self.assertEqual(x['audio'],'none')
            self.assertEqual(x['handoffSha256'],l.hashed(l.canonical({k:v for k,v in x.items()if k!='handoffSha256'})))
    def test_warm_batch_exact_pending_pose_order_and_resume(self):
        cal=self.warm();a=self.run_handoff(**cal);self.assertEqual(a['counts']['verified'],3);self.assertEqual([b['frameIndices']for b in a['availableBatches']],[[1],[3],[4],[6,7]])
        selected=a['availableBatches'][-1];b=self.run_handoff(**cal,mode='batch',expected_dispatch_sha=a['dispatchPlanSha256'],batch_sha=selected['batchSha256'])
        self.assertEqual([r['slot']['index']for r in b['frames']],[6,7]);self.assertEqual([r['pose']['index']for r in b['frames']],[6,7]);self.assertEqual({r['slot']['shotId']for r in b['frames']},{'interior'})
        old=self.current();self.files(6);l.update(self.root,'resume',self.pre,self.ps,self.jh,self.pr,self.bs)
        self.hold('journal-stale',expected_journal_sha=old)
        self.hold('calibration-binding',**cal)
        now=self.run_handoff();self.assertEqual(now['counts']['verified'],4);self.assertNotEqual(now['dispatchPlanSha256'],a['dispatchPlanSha256'])
    def test_stale_pending_and_verified_receipts(self):
        a=self.run_handoff();self.files(0)
        self.hold('pending-slot-changed-rescan',mode='benchmark',expected_dispatch_sha=a['dispatchPlanSha256'],benchmark_index=0)
        l.update(self.root,'resume',self.pre,self.ps,self.jh,self.pr,self.bs)
        rr=self.root/self.specs[0]['receiptPath'];raw=rr.read_bytes();rr.write_bytes(raw+b' ')
        self.hold('verified-slot-changed-rescan');rr.write_bytes(raw)
        p=self.root/self.specs[0]['path'];p.unlink();self.hold('verified-slot-missing-rescan')
    def test_source_artifact_and_dispatch_selector_mismatch(self):
        a=self.run_handoff()
        self.hold('handoff-artifact',scene_raw=self.scene+b'x')
        self.hold('handoff-artifact',package_raw=self.package+b'x')
        self.hold('handoff-source',expected_source_sha='a'*64)
        self.hold('policy-sha-or-json',expected_policy_sha='a'*64)
        self.hold('dispatch-stale',mode='benchmark',expected_dispatch_sha='a'*64,benchmark_index=0)
        self.hold('benchmark-not-current',mode='benchmark',expected_dispatch_sha=a['dispatchPlanSha256'],benchmark_index=2)
        self.hold('handoff-selector',mode='describe',benchmark_index=0)
        self.hold('calibration-pair',calibration_raw=b'{}')
        cal=self.warm();b=self.run_handoff(**cal)
        self.hold('batch-not-current',**cal,mode='batch',expected_dispatch_sha=b['dispatchPlanSha256'],batch_sha='a'*64)
    def test_preserve_cancel_failure_and_busy_journal(self):
        lock=self.root/'.frame-ledger.lock';lock.write_bytes(b'held');self.hold('journal-locked');lock.unlink()
        self.files(0);(self.root/self.specs[0]['receiptPath']).unlink();l.update(self.root,'resume',self.pre,self.ps,self.jh,self.pr,self.bs)
        self.hold('missing-or-failed-preserve-receipts')
        l.update(self.root,'cancel',self.pre,self.ps,self.jh);self.hold('journal-cancelled')
    def test_directory_race_and_unexpected_path(self):
        (self.root/'frames'/'bad.png').write_bytes(b'x');self.hold('unexpected-frame-path');(self.root/'frames'/'bad.png').unlink()
        original=l.snapshot;calls=0
        def changed(*args):
            nonlocal calls
            calls+=1;value=original(*args)
            if calls==2:return {**value,('png',0):('different',)}
            return value
        with patch.object(l,'snapshot',side_effect=changed):self.hold('frame-directory-changed-rescan')
    def test_native_camera_hash_and_policy_duplicate(self):
        with self.assertRaisesRegex(c.Hold,'^source-byte-hash$'):self.run_handoff(expected_native_sha='a'*64)
        dup=b'{"tier":"diagnostic-preview","tier":"offline-reference"}'
        self.hold('policy-sha-or-json',policy_raw=dup,expected_policy_sha=l.hashed(dup))
    def test_cli_stdout_only_describe_and_selected_benchmark(self):
        files={'package':self.package,'scene':self.scene,'native-json':self.native,'canonical-source-json':self.canon,'sidecar':self.side,'preflight':self.pre,'policy':self.policy}
        args=['--root',str(self.root)]
        for name,raw in files.items():
            path=self.root/(name+'.input');path.write_bytes(raw);args.extend(['--'+name,str(path)])
        for name,expected in [('preflight-sha256',self.ps),('job-fingerprint',self.jh),('journal-sha256',self.current()),('native-json-sha256',l.hashed(self.native)),('source-sha256',l.hashed(self.canon)),('sidecar-sha256',l.hashed(self.side)),('policy-sha256',l.hashed(self.policy))]:
            args.extend(['--expected-'+name,expected])
        before=self.state()
        out=io.StringIO()
        with contextlib.redirect_stdout(out):self.assertEqual(h.main(['--mode','describe',*args]),0)
        described=json.loads(out.getvalue());self.assertEqual(described['terminal'],'DESCRIBED_RENDER_BLOCKED')
        out=io.StringIO()
        with contextlib.redirect_stdout(out):self.assertEqual(h.main(['--mode','benchmark','--benchmark-index','4','--expected-dispatch-plan-sha256',described['dispatchPlanSha256'],*args]),0)
        self.assertEqual(json.loads(out.getvalue())['frames'][0]['slot']['index'],4)
        self.assertEqual(self.state(),before)
    def test_complete_no_video_or_batch(self):
        for i in range(8):self.files(i)
        l.update(self.root,'resume',self.pre,self.ps,self.jh,self.pr,self.bs)
        a=self.run_handoff();self.assertEqual(a['dispatchReason'],'all-existing-frames-verified-no-encode');self.assertEqual(a['counts']['verified'],8);self.assertFalse(a['videoAdmission']);self.assertEqual(a['availableBatches'],[])
        self.hold('dispatch-not-planned',mode='batch',expected_dispatch_sha=a['dispatchPlanSha256'],batch_sha='a'*64)
if __name__=='__main__':unittest.main()
