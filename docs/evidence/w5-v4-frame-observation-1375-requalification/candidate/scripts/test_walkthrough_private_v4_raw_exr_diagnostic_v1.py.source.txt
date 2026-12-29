"""Synthetic FLOAT ZIP scanline fixture tests. No real W5 raw capture or filter claim."""
import hashlib,json,struct,tempfile,unittest
from pathlib import Path
import walkthrough_private_v4_frame_observation_v1 as o
from test_walkthrough_private_v4_frame_observation_v1 import synthetic_case,pins
try:
 import numpy as np
 import walkthrough_private_v4_raw_exr_diagnostic_v1 as r
 import walkthrough_streamed_exr_v1 as s
except ImportError:
 np=None
def exr_fixture(p,guides=False,bad=False):
 w,h=320,180
 names=['ViewLayer.Combined.'+k for k in 'RGBA']+(['ViewLayer.Denoising Albedo.'+k for k in 'RGB']+['ViewLayer.Denoising Normal.'+k for k in 'XYZ']+['ViewLayer.Denoising Depth.Z']if guides else['ViewLayer.Debug Sample Count.X'])
 def attr(n,t,v):return n.encode()+b'\0'+t.encode()+b'\0'+struct.pack('<I',len(v))+v
 ch=b''.join(n.encode()+b'\0'+struct.pack('<iB3xii',2,0,1,1)for n in names)+b'\0'
 win=struct.pack('<4i',0,0,w-1,h-1)
 header=b'\x76\x2f\x31\x01'+struct.pack('<I',2)+attr('channels','chlist',ch)+attr('compression','compression',b'\3')+attr('dataWindow','box2i',win)+attr('displayWindow','box2i',win)+attr('lineOrder','lineOrder',b'\0')+b'\0'
 rows=[];offset=len(header)+8*((h+15)//16);offs=[]
 for y in range(0,h,16):
  nr=min(16,h-y);v=np.zeros((nr,len(names),w),dtype='<f4')
  for i in range(len(names)):v[:,i,:]=.1+.03*i
  v[:,3,:]=1
  if guides:
   v[:,4,:]=1.1 if bad else .2;v[:,5,:]=.4;v[:,6,:]=.6;v[:,7,:]=-.3;v[:,8,:]=.4;v[:,9,:]=.8;v[:,10,:]=4
  else:v[:,4,:]=.5 if bad else 1
  b=v.tobytes();row=struct.pack('<ii',y,len(b))+b;offs.append(offset);rows.append(row);offset+=len(row)
 p.write_bytes(header+struct.pack('<'+'Q'*len(offs),*offs)+b''.join(rows));return hashlib.sha256(p.read_bytes()).hexdigest()
def binding(p,guides=False,bad=False):
 h=exr_fixture(p,guides,bad);b=synthetic_case();c=json.loads(b['capture']);c['rawEXR']={'sameRender':True,'fileSha256':h,'fileBytes':p.stat().st_size,'pngSha256':o.l.hashed(b['png']),'profile':'cycles-float-zip-combined-genuine-guides11-v1'if guides else'cycles-float-zip-combined-sample-count5-v1','width':320,'height':180};b['capture']=o.l.canonical(c);v=o.validate(b,pins(b));z=o.l.canonical(v);return z,o.l.hashed(z),b['capture'],p,h
@unittest.skipIf(np is None,'optional NumPy raw decoder dependency absent')
class Test(unittest.TestCase):
 def test_synthetic_fixed_sample_raw(self):
  with tempfile.TemporaryDirectory()as t:
   z=binding(Path(t)/'synthetic.exr');v=r.check(*z);self.assertEqual(v['fixedSampleCountPixels'],57600);self.assertFalse(v['filterApplied']);self.assertFalse(v['frameAcceptance'])
 def test_synthetic_genuine_guide_profile(self):
  with tempfile.TemporaryDirectory()as t:
   z=binding(Path(t)/'synthetic.exr',True);v=r.check(*z);self.assertTrue(v['genuineGuideRangeValid']);self.assertEqual(v['normalNonzeroPixels'],57600);self.assertFalse(v['OIDNAutomatic'])
 def test_invalid_guide_no_clamp(self):
  with tempfile.TemporaryDirectory()as t:
   z=binding(Path(t)/'synthetic.exr',True,True)
   with self.assertRaises(ValueError):r.check(*z)
 def test_invalid_sample_count(self):
  with tempfile.TemporaryDirectory()as t:
   z=binding(Path(t)/'synthetic.exr',False,True)
   with self.assertRaises(ValueError):r.check(*z)
 def test_no_posthoc_raw(self):
  with tempfile.TemporaryDirectory()as t:
   p=Path(t)/'synthetic.exr';h=exr_fixture(p);b=synthetic_case();v=o.validate(b,pins(b));z=o.l.canonical(v)
   with self.assertRaises(o.l.Hold):r.check(z,o.l.hashed(z),b['capture'],p,h)
 def test_wrong_raw_sha(self):
  with tempfile.TemporaryDirectory()as t:
   z=list(binding(Path(t)/'synthetic.exr'));z[-1]='0'*64
   with self.assertRaises(ValueError):r.check(*z)
 def test_source_symlink(self):
  with tempfile.TemporaryDirectory()as t:
   z=list(binding(Path(t)/'synthetic.exr'));p=Path(t)/'link'
   try:p.symlink_to(z[-2])
   except (OSError,NotImplementedError):self.skipTest('symlink not supported')
   z[-2]=p
   with self.assertRaises(ValueError):r.check(*z)
 def test_raw_change_during_stream(self):
  with tempfile.TemporaryDirectory()as t:
   p=Path(t)/'synthetic.exr';h=exr_fixture(p);size=p.stat().st_size
   def tamper(y,b):
    if y==0:
     with p.open('ab')as f:f.write(b'x')
   with self.assertRaises(ValueError):s.stream_pinned(p,h,size,(320,180),['ViewLayer.Combined.R'],tamper)
if __name__=='__main__':unittest.main(verbosity=2)
