#!/usr/bin/env python3
"""Pure synthetic sample-offset merge/partition guard tests. No Blender, source, or actual image I/O."""
import importlib.util,pathlib,hashlib,unittest
import numpy as np
P=pathlib.Path;p=P(__file__).with_name('mugi-sample-offset-audit-v1.py')
assert hashlib.sha256(p.read_bytes()).hexdigest()=='efd42e5547d51ebe560363a88f61300ed60ef75376ffb9ee09fe10d4f250f0c7'
s=importlib.util.spec_from_file_location('audit',p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
def slot(offset,count,value,identity='source'):
 a=np.full((2,2,3),value,dtype='<f4');return {'identity':identity,'offset':offset,'count':count,'rgb':a,'alpha':np.ones(a.shape,dtype='<f4'),'sampleCountNormalized':np.ones(a.shape,dtype='<f4')}
class Partition(unittest.TestCase):
 def test_equal_and_order_independent(self):
  a,b=slot(0,32,2),slot(32,32,6);v=m.merge_partition([a,b]);self.assertEqual(v.dtype,np.dtype('<f4'));self.assertTrue(np.array_equal(v,np.full(v.shape,4,dtype='<f4')));self.assertEqual(v.tobytes(),m.merge_partition([b,a]).tobytes())
 def test_unequal_counts_weighted(self):
  v=m.merge_partition([slot(0,16,2),slot(16,48,6)]);self.assertTrue(np.array_equal(v,np.full(v.shape,5,dtype='<f4')))
 def test_overlap_and_gap_missing(self):
  for bad in ([slot(0,32,1),slot(31,33,2)],[slot(0,32,1),slot(33,31,2)],[slot(0,32,1)],[slot(0,32,1),slot(0,32,2)],[slot(0,65,1)]):
   with self.assertRaises(AssertionError):m.merge_partition(bad)
 def test_source_identity_mismatch(self):
  with self.assertRaises(AssertionError):m.merge_partition([slot(0,32,1),slot(32,32,2,'other')])
 def test_alpha_and_normalized_count_not_full(self):
  for k,v in [('alpha',.5),('sampleCountNormalized',.75)]:
   b=slot(32,32,2);b[k][0,0,0]=v
   with self.assertRaises(AssertionError):m.merge_partition([slot(0,32,1),b])
 def test_bad_rgb_and_shape(self):
  for v in [float('nan'),float('inf'),-1]:
   with self.assertRaises(AssertionError):m.merge_partition([slot(0,32,1),slot(32,32,v)])
  b=slot(32,32,2);b['rgb']=np.ones((3,2,3),dtype='<f4')
  with self.assertRaises(AssertionError):m.merge_partition([slot(0,32,1),b])
 def test_summation_bound_float32_reasoned(self):
  a=np.ones((2,2,3),dtype='<f4');b=np.nextafter(a,np.full(a.shape,np.inf,dtype='<f4'));self.assertTrue(m.summation_bound(a,b)['pass'])
  c=(a+.001).astype('<f4');self.assertFalse(m.summation_bound(a,c)['pass']);self.assertTrue(m.summation_bound(a,a)['pass'])
 def test_zero_no_fudge(self):
  a=np.zeros((2,2,3),dtype='<f4');b=a.copy();b[0,0,0]=1e-8;self.assertFalse(m.summation_bound(a,b)['pass'])
if __name__=='__main__':unittest.main()
