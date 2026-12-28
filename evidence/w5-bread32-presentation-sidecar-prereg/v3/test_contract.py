"""Small contract tests using frozen source-derived descriptor; no Blender."""
import copy,json,unittest
import contract as c
from pathlib import Path
class Sidecar(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.d=c.load();cls.expected=c.derive(cls.d);cls.candidate=json.loads(Path(__file__).with_name('candidate.json').read_bytes())
 def test_exact_candidate(self):self.assertTrue(c.verify(self.candidate,self.expected))
 def test_native_raw_and_job_bound(self):
  self.assertEqual(self.expected['source']['sceneSha256'],c.SCENE)
  self.assertEqual(self.expected['source']['nativeRawSha256'],c.INPUT['native'][1])
  self.assertEqual(len(self.expected['props']),32)
 def test_default_off_no_native_admission(self):
  for k in c.FLAGS:self.assertIs(self.expected[k],c.FLAGS[k])
 def test_source_stale(self):
  d=dict(self.d);d['native']=d['native']+b' '
  with self.assertRaisesRegex(ValueError,'all-frozen-inputs'):c.derive(d)
 def bad(self,f):
  a=copy.deepcopy(self.candidate);f(a)
  with self.assertRaisesRegex(ValueError,'sidecar-closure-not-exact'):c.verify(a,self.expected)
 def test_no_arbitrary_builder(self):self.bad(lambda a:a['replay'].update(builderSha256='0'*64))
 def test_no_enable(self):self.bad(lambda a:a.update(enabled=True))
 def test_no_price(self):self.bad(lambda a:a.update(priceYen=200))
 def test_no_host_move(self):self.bad(lambda a:a['hosts'][1]['rawWorldMatrixColumnMajor'].__setitem__(12,0.0))
 def test_no_prop_transform_change(self):self.bad(lambda a:a['props'][0]['hostLocalTranslationGltfM'].__setitem__(0,0.0))
 def test_no_duplicate_prop(self):self.bad(lambda a:a['props'].append(a['props'][0]))
 def test_no_old48_substitution(self):self.bad(lambda a:a['source'].update(sceneSha256=a['rejectedAlternate']['sourceRawSha256']))
 def test_no_owner_alias_drop(self):self.bad(lambda a:a['hosts'][1]['rawSelectableAliasNodes'].pop())
 def test_no_fake_support_claim(self):self.bad(lambda a:a.update(physicalSupportAdmission=True))
if __name__=='__main__':unittest.main()
