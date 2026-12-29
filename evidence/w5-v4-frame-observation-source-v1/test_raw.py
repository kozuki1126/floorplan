"""Raw contract tests. Positive fixture is existing ATELIER guide EXR, synthetic metadata only;
not a W5 source/renderer claim or new render. Real W5 no raw must reject."""
import unittest,json,hashlib
from pathlib import Path as P
import raw_exr_diagnostic as m
import walkthrough_private_v4_frame_observation_v1 as o
class Test(unittest.TestCase):
 def test_actual_w5_slot48_no_raw(self):
  p=P('/tmp/w5-v4-frame-observation-source-v1/actual-readonly.json');c=P('/tmp/w5-slot48-existing-receipt-inspect.json')
  with self.assertRaises(o.l.Hold):m.check(p.read_bytes(),o.l.hashed(p.read_bytes()),c.read_bytes(),P('/tmp/atelier-u4-guide-actual-v1/U4-guides.exr'),'0'*64)
 def test_synthetic_binding_existing_atelier_real_raw(self):
  # Fixture identity fields are synthetic test values; raw bytes are independently archived genuine ATELIER output only.
  p=P('/tmp/atelier-u4-guide-actual-v1/U4-guides.exr');h=m.s.file_sha(p);fake='1'*64
  c={'frameIdentitySha256':fake,'configurationSha256':fake,'sourceSha256':fake,'rawEXR':{'sameRender':True,'fileSha256':h,'fileBytes':p.stat().st_size,'pngSha256':fake,'profile':'cycles-float-zip-combined-genuine-guides11-v1','width':640,'height':360}};b=o.l.canonical(c)
  v={'schema':o.SCHEMA,'terminal':'PASS_PRIVATE_STAGED_FRAME_IDENTITY_AND_RESOURCE_OBSERVATION_ONLY','state':'STAGED_PREVIEW_ONLY_VISUAL_HOLD_NO_DISPATCH','inputs':{'capture':o.l.hashed(b)},'frameIdentitySha256':fake,'configurationSha256':fake,'sceneSha256':fake,'settings':{'width':640,'height':360},'png':{'fileSha256':fake},**o.FLAGS};v['observationIntegritySha256']=o.digest(v);z=o.l.canonical(v)
  out=m.check(z,o.l.hashed(z),b,p,h);self.assertEqual(out['pixelCount'],230400);self.assertTrue(out['genuineGuideRangeValid']);self.assertFalse(out['filterApplied']);self.assertFalse(out['frameAcceptance'])
 def test_synthetic_binding_pin_mismatch(self):
  p=P('/tmp/w5-v4-frame-observation-source-v1/actual-readonly.json')
  with self.assertRaises(o.l.Hold):m.check(p.read_bytes(),'0'*64,b'{}',P('/tmp/atelier-u4-guide-actual-v1/U4-guides.exr'),'0'*64)
if __name__=='__main__':unittest.main(verbosity=2)
