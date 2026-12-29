"""Explicit historical job receipt fixture tests, no renderer. CLI requires actual package pins."""
import argparse,copy,json,unittest
from pathlib import Path
import walkthrough_private_v4_work_manifest_v1 as w
import walkthrough_private_v4_frame_observation_fixture_v1 as f
class Tests(unittest.TestCase):
    def setUp(self):
        self.inputs=f.load(FIXTURE);self.q=json.loads(self.inputs['job']);self.obs=f.o.validate(self.inputs,f.PIN)
        self.r={'hostAvailableKiB':5000000,'tmpFreeKiB':500000,'activeChildren':0}
    def plan(self,**kw):return w.plan(self.q,kw.pop('index',48),kw.pop('resources',self.r),**kw)
    def prior(self,value):
        b=w.l.canonical(value);return {'previous':b,'previous_sha':w.l.hashed(b)}
    def test_exact_determinism(self):
        a=self.plan();self.assertEqual(a,self.plan());self.assertEqual(a['identity']['frameIdentitySha256'],self.q['frames'][48]['frameIdentitySha256']);self.assertEqual(a['frameProgress']['declaredSlots'],144);self.assertIsNone(a['futureExecutionContract']['rendererCommand']);self.assertFalse(a['futureExecutionContract']['dispatchAllowed'])
    def test_real_observation(self):
        a=self.plan(observation=self.obs);self.assertEqual(a['state'],'STAGED_PREVIEW_ONLY');self.assertEqual(a['observation']['png'],self.obs['png']);self.assertEqual(a['frameProgress']['stagedCandidatesForThisManifest'],1);self.assertIsNone(a['frameProgress']['acceptedFrames'])
    def test_resources(self):
        for k,v in [('hostAvailableKiB',4194303),('tmpFreeKiB',262143),('activeChildren',1)]:
            with self.subTest(k=k):self.assertEqual(self.plan(resources={**self.r,k:v})['state'],'RESOURCE_HOLD')
    def test_resource_resume_dry_run_only(self):
        old=self.plan(resources={**self.r,'activeChildren':1});a=self.plan(**self.prior(old));self.assertEqual(a['state'],'DRY_RUN_PREVIEW_PENDING');self.assertFalse(a['futureExecutionContract']['resumeDispatchAllowed'])
    def test_cancel_terminal(self):
        a=self.plan(cancel=True);self.assertEqual(a['state'],'CANCELLED_PRESERVE')
        with self.assertRaises(w.l.Hold):self.plan(**self.prior(a))
        self.assertEqual(self.plan(cancel=True,**self.prior(a))['state'],'CANCELLED_PRESERVE')
    def test_prior_stale_slot(self):
        with self.assertRaises(w.l.Hold):self.plan(index=49,**self.prior(self.plan()))
    def test_prior_observation_preserve(self):
        a=self.plan(observation=self.obs)
        with self.assertRaises(w.l.Hold):self.plan(**self.prior(a))
        self.assertEqual(self.plan(cancel=True,observation=self.obs,**self.prior(a))['state'],'CANCELLED_PRESERVE')
    def test_wrong_observation(self):
        with self.assertRaises(w.l.Hold):self.plan(index=49,observation=self.obs)
    def test_frame_identity_tamper(self):
        self.q['frames'][48]['pose']['index']=49;self.q['frameManifestSha256']=w.digest(self.q['frames'])
        with self.assertRaises(w.l.Hold):self.plan()
    def test_prior_pin(self):
        p=self.prior(self.plan());p['previous_sha']='0'*64
        with self.assertRaises(w.l.Hold):self.plan(**p)
    def test_package_fail_closed(self):
        with self.assertRaises(w.l.Hold):w.build({}, {}, self.q['job']['settings'],48,self.r)
if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('--fixture-dir',required=True,type=Path);a=ap.parse_args();FIXTURE=a.fixture_dir;unittest.main(argv=['test','-v'])
