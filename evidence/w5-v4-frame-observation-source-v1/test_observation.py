"""Read-only actual archived W5 slot48 fixture + negative schema mutations. No new renderer."""
import unittest,json,copy
from pathlib import Path as P
import walkthrough_private_v4_frame_observation_v1 as m
PATHS={'job':'/tmp/w5-v4-existing-preflight-inspect.json','capture':'/tmp/w5-slot48-existing-receipt-inspect.json','independent':'/tmp/w5-slot48-existing-audit-inspect.json','memory':'/tmp/w5-slot48-existing-guard-inspect.json','permit':'/tmp/w5-slot48-existing-permit-inspect.json','png':'/tmp/w5-slot48-existing-png-inspect.png'}
class Test(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.inputs={k:P(p).read_bytes()for k,p in PATHS.items()};cls.pins={k:m.l.hashed(v)for k,v in cls.inputs.items()}
 def update(self,key,fn):
  b=dict(self.inputs);p=dict(self.pins);v=json.loads(b[key]);fn(v);b[key]=m.l.canonical(v);p[key]=m.l.hashed(b[key]);return b,p
 def check(self,key,fn):
  b,p=self.update(key,fn)
  with self.assertRaises(m.l.Hold):m.validate(b,p)
 def test_actual_staged_only(self):
  v=m.validate(self.inputs,self.pins);self.assertEqual(v['frameSlot']['index'],48);self.assertEqual(v['frameProgress']['declaredSlots'],144);self.assertIsNone(v['frameProgress']['renderedFrameCount']);self.assertFalse(v['frameProgress']['resumeDispatchAllowed']);self.assertFalse(v['rawEXR']['streamingAnalysisAllowed']);self.assertFalse(v['rawEXR']['OIDNAutomatic'])
 def test_pin_change(self):
  b=dict(self.inputs);b['png']+=b'x'
  with self.assertRaises(m.l.Hold):m.validate(b,self.pins)
 def test_wrong_pose(self):self.check('capture',lambda v:v['slot']['pose']['blenderEyeM'].__setitem__(0,0))
 def test_wrong_scene(self):self.check('capture',lambda v:v.__setitem__('sourceSha256','0'*64))
 def test_wrong_config(self):self.check('capture',lambda v:v['configuration'].__setitem__('samples',32))
 def test_missing_frame(self):self.check('job',lambda v:v['frames'].pop())
 def test_bad_permit(self):self.check('permit',lambda v:v.__setitem__('action','render-all'))
 def test_independent_false_admission(self):self.check('independent',lambda v:v.__setitem__('qualityAdmission',True))
 def test_guard_stop(self):self.check('memory',lambda v:v.__setitem__('stopReason','mem'))
 def test_cancel_terminal(self):
  v=m.validate(self.inputs,self.pins,cancel=True);r=m.l.canonical(v)
  self.assertEqual(v['state'],'CANCELLED_OBSERVATION_PRESERVED')
  with self.assertRaises(m.l.Hold):m.validate(self.inputs,self.pins,cancel=False,previous=r,previous_sha=m.l.hashed(r))
 def test_previous_integrity(self):
  v=m.validate(self.inputs,self.pins);r=m.l.canonical(v);x=m.validate(self.inputs,self.pins,previous=r,previous_sha=m.l.hashed(r));self.assertEqual(x['previousObservationSha256'],m.l.hashed(r));self.assertFalse(x['frameProgress']['resumeDispatchAllowed'])
  v['inputs']['png']='0'*64;r=m.l.canonical(v)
  with self.assertRaises(m.l.Hold):m.validate(self.inputs,self.pins,previous=r,previous_sha=m.l.hashed(r))
if __name__=='__main__':unittest.main(verbosity=2)
