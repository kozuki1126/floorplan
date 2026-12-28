"""Static source transformation tests only; no historical or fresh rendering."""
import unittest,importlib.util,pathlib,ast,hashlib
P=pathlib.Path;D=P(__file__).resolve().parent
import binding
def mod(name):
 p=D/(name+'.py');s=importlib.util.spec_from_file_location(name,p);o=importlib.util.module_from_spec(s);s.loader.exec_module(o);return o
class Static(unittest.TestCase):
 @classmethod
 def setUpClass(cls):cls.r=mod('actual-wrapper').transformed();cls.a=mod('audit-wrapper').transformed()
 def test_sources_compile(self):compile(self.r,'renderer-source-only','exec');compile(self.a,'audit-source-only','exec')
 def test_output_distinct(self):
  self.assertIn("out)=='/tmp/w5-bread32-presentation-replay-lowres-actual'",self.r)
  self.assertNotIn("out)=='/tmp/mugi-rimg-sales-bread1-V2-actual'",self.r)
 def test_original_builder_frozen(self):
  self.assertEqual(self.r.count("prop.build(scene,bv,os,anc)"),2);self.assertEqual(self.r.count("prop.remove(scene,C,props)"),2)
  self.assertIn('4c7610a0908b8c19acb36e8ccc582d0af06e89c9dd3d6c41c113e13baa53fab9',self.r)
 def test_profile_separate(self):self.assertEqual((binding.PROFILE['width'],binding.PROFILE['height'],binding.PROFILE['samples'],binding.PROFILE['seed']),(640,360,32,17))
 def test_guards_both_builds(self):self.assertEqual(self.r.count('W5_CHECK_PROPS('),2);self.assertIn('W5_REVALIDATE()',self.r);self.assertIn('W5_CHECK_MASK(m,native)',self.r)
 def test_historical_B_exact(self):self.assertIn("np.array_equal(b,png_rgb(W5_HIST/'B.png'))",self.r)
 def test_no_acceptance(self):self.assertTrue(all(x is False for x in binding.FLAGS.values()))
if __name__=='__main__':unittest.main()
