import copy,unittest
import walkthrough_frame_ledger_v1 as l
import walkthrough_package_preflight_v1 as w
from test_walkthrough_package_preflight_v1 import fixture,pack,SOURCE,PROJECT
from test_walkthrough_frame_ledger_v1 import producer,png,frame_receipt
from walkthrough_dispatch_plan_v1 import plan

class DispatchTests(unittest.TestCase):
    def setUp(self):
        m,p,g,b=fixture();p['frameRate']=4;m['plan']['frameRate']=4;m['plan']['durationSeconds']=2
        for s in p['shots']:
            s['durationSeconds']=1;s['position']['keys'][-1]['timeSeconds']=1;s['aim']['track']['keys'][-1]['timeSeconds']=1
        z,raw,_=pack(m,p,g,b);self.pre=w.preflight(z,raw,SOURCE,PROJECT,{'width':320,'height':180,'samples':4,'profile':'planned-blender-cycles-v1-not-admitted'});self.pr=l.canonical(self.pre);self.ps=l.hashed(self.pr);self.jh=self.pre['jobFingerprintSha256'];self.job=self.pre['job'];self.binding=l.renderer_binding((r:=producer(self.jh,self.job)),l.hashed(r),self.jh,self.job);self.specs=list(l.specs(self.job));self.data=png();self.rows=[l.inspect_frame(s,self.jh,self.binding,self.data,frame_receipt(s,self.jh,self.binding,self.data),None) if s['index'] in [0,2,5] else l.inspect_frame(s,self.jh,None,None,None,None) for s in self.specs];self.policy={'tier':'diagnostic-preview','maxFramesPerBatch':3,'workerCount':1,'budgetMs':2500,'budgetBytes':20000}
    def run_plan(self,rows=None,cal=True,cancel=False,mutate=None,policy=None,source=None,scene=None,sidecar=None):
        rows=self.rows if rows is None else rows;jr=l.canonical(l.journal_body(self.job,self.jh,self.ps,self.binding,rows,0,None,cancel));js=l.hashed(jr)
        c={'schema':'floorplan-declared-runtime-samples-v1','jobFingerprintSha256':self.jh,'journalSha256':js,'rendererReceiptSha256':self.binding['sha256'],'startupMs':500,'samples':[{'index':i,'frameSha256':rows[i]['accepted']['fileSha256'],'receiptSha256':rows[i]['accepted']['receiptSha256'],'durationMs':1000,'peakOutputBytes':3000} for i in [0,2,5]]} if cal else None
        if mutate:mutate(c)
        return plan(self.pr,self.ps,self.jh,jr,js,self.job['source'] if source is None else source,self.job['sceneSha256']if scene is None else scene,self.job['sidecarSha256']if sidecar is None else sidecar,self.policy if policy is None else policy,c)
    def test_gap_cut_and_budget(self):
        x=self.run_plan();self.assertEqual(x['state'],'PLANNED_BLOCKED');self.assertEqual([b['frameIndices']for b in x['batches']],[[1],[3],[4],[6,7]]);self.assertEqual(x['durationRational'],[8,4]);self.assertEqual(x['frames'][4]['localTimeNumerator'],0);self.assertEqual(x['frames'][4]['ptsNumerator'],4);self.assertEqual(x['estimatedTotalMs'],7000);self.assertEqual(x['estimatedOutputBytes'],15000);self.assertEqual(x,self.run_plan());self.assertFalse(x['rendererAdmission'] or x['videoAdmission'] or x['packageAdmission'])
    def test_cold_and_budget_holds(self):
        x=self.run_plan(cal=False);self.assertEqual(x['reason'],'calibration-unavailable');self.assertEqual(x['batches'],[]);self.assertEqual(x['benchmarkCandidateIndices'],[1,3,4,7]);self.assertIsNone(x['estimatedTotalMs']);y=self.run_plan(policy={**self.policy,'budgetMs':1499});self.assertEqual(y['reason'],'budget-insufficient');self.assertEqual(y['batches'],[]);z=self.run_plan(policy={**self.policy,'budgetBytes':14999});self.assertEqual(z['reason'],'budget-insufficient');self.assertEqual(z['batches'],[])
    def test_failure_cancel_missing(self):
        for status in ['missing','failed']:
            r=copy.deepcopy(self.rows);r[1]['status']=status;r[1]['issue']='file-missing';x=self.run_plan(rows=r);self.assertEqual(x['reason'],'missing-or-failed-preserve-receipts');self.assertEqual(x[status],[1]);self.assertEqual(x['batches'],[])
        self.assertEqual(self.run_plan(cancel=True)['reason'],'cancelled')
    def test_source_pin(self):
        for kw in [{'source':{**self.job['source'],'sha256':'f'*64}},{'scene':'f'*64},{'sidecar':'f'*64}]:
            with self.assertRaisesRegex(l.Hold,'current-source-or-artifact-mismatch'):self.run_plan(**kw)
    def test_calibration_pin_and_dup(self):
        for mut in [lambda c:c.update(journalSha256='f'*64),lambda c:c.update(rendererReceiptSha256='f'*64),lambda c:c['samples'][2].update(index=0),lambda c:c['samples'][0].update(frameSha256='f'*64)]:
            with self.assertRaises(l.Hold):self.run_plan(mutate=mut)
    def test_invalid_policy(self):
        for patch in [{'workerCount':2},{'tier':'unknown'},{'budgetBytes':True},{'maxFramesPerBatch':0}]:
            with self.assertRaisesRegex(l.Hold,'dispatch-policy'):self.run_plan(policy={**self.policy,**patch})
    def test_complete_blocked(self):
        r=[l.inspect_frame(s,self.jh,self.binding,self.data,frame_receipt(s,self.jh,self.binding,self.data),None) for s in self.specs];x=self.run_plan(rows=r);self.assertEqual(x['reason'],'all-existing-frames-verified-no-encode');self.assertEqual(x['batches'],[]);self.assertFalse(x['videoAdmission'])
if __name__=='__main__':unittest.main()
