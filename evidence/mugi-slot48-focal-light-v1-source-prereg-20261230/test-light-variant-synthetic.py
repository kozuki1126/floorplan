"""Lightweight fake object logic only; no Blender import, renderer, or actual scene."""
import copy,importlib.util,json,types,unittest
from pathlib import Path
p=Path(__file__).parent
spec=importlib.util.spec_from_file_location("variant",p/"light-only-variant.py");v=importlib.util.module_from_spec(spec);spec.loader.exec_module(v)
EXPECTED=json.loads((p/"expected-rigs.json").read_text())
class Data:
 def __init__(self,r,i):self.type="AREA";self.energy=r[3];self.shape=r[4];self.size=r[5];self.size_y=r[6];self.color=r[7];self.ptr=i
 def as_pointer(self):return self.ptr
def scene():
 rows=EXPECTED["A"]["rig"]
 return types.SimpleNamespace(objects=[types.SimpleNamespace(type="LIGHT",name=r[0],location=r[1],rotation_euler=r[2],parent=None,data=Data(r,i)) for i,r in enumerate(rows)]+[types.SimpleNamespace(type="MESH",name="nonLightControl",immutable="untouched")])
class Variant(unittest.TestCase):
 def test_expected_rig_source(self):
  a,b=v.validate_expected(EXPECTED);self.assertEqual(len(a),15);self.assertEqual(sum(x!=y for x,y in zip(a,b)),4)
 def test_read_only_controls(self):
  for arm in ("A0","A1"):
   s=scene();r=v.apply_after_independent_preflight(s,EXPECTED,arm)
   self.assertEqual(r["before"],r["after"]);self.assertEqual(r["changed"],[]);self.assertEqual(s.objects[-1].immutable,"untouched")
 def test_four_only(self):
  s=scene();r=v.apply_after_independent_preflight(s,EXPECTED,"B")
  self.assertEqual(r["after"],EXPECTED["B"]["rig"]);self.assertEqual(set(r["changed"]),set(v.CHANGES))
  self.assertEqual(s.objects[-1].immutable,"untouched")
  with self.assertRaises(AssertionError):v.apply_after_independent_preflight(s,EXPECTED,"B")
 def test_shared_or_missing_rejected(self):
  s=scene();s.objects[1].data=s.objects[0].data
  with self.assertRaises(AssertionError):v.apply_after_independent_preflight(s,EXPECTED,"B")
  s=scene();s.objects.pop(0)
  with self.assertRaises(AssertionError):v.apply_after_independent_preflight(s,EXPECTED,"B")
 def test_mismatched_input_configuration_rejected(self):
  s=scene();s.objects[0].data.energy=1
  with self.assertRaises(AssertionError):v.apply_after_independent_preflight(s,EXPECTED,"B")
  m=copy.deepcopy(EXPECTED);m["B"]["rig"][0][3]+=1
  with self.assertRaises(AssertionError):v.validate_expected(m)
if __name__=="__main__":unittest.main(verbosity=2)
