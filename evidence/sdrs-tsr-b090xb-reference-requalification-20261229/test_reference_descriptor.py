import copy,unittest
from pathlib import Path
from reference_descriptor import data,validate,trial
class Ref(unittest.TestCase):
    def setUp(self):self.d,self.raw,self.lods=data()
    def reject(self,key,value):
        self.d[key]=value
        with self.assertRaises(ValueError):validate(self.d,self.raw,self.lods)
    def test_exact(self):self.assertEqual(validate(self.d,self.raw,self.lods)['status'],'PASS_ISOLATED_REFERENCE_IDENTITY_ONLY')
    def test_wrong_sku(self):self.reject('identity','SDRS TSR-F090X')
    def test_wrong_mode(self):self.reject('mode','native')
    def test_native_id(self):self.reject('nativeAssetPresetId','tsr-b090xb')
    def test_raw_changed(self):
        with self.assertRaises(ValueError):validate(self.d,self.raw+b' ',self.lods)
    def test_lod_changed(self):
        self.lods['mid']+=b'x'
        with self.assertRaises(ValueError):validate(self.d,self.raw,self.lods)
    def test_wrong_size(self):self.reject('nominalWdhMm',[900,650,1000])
    def test_wrong_visual(self):self.reject('visual','PASS')
    def test_admission(self):
        for k in self.d['admission']:
            with self.subTest(k=k):
                d=copy.deepcopy(self.d);d['admission'][k]=True
                with self.assertRaises(ValueError):validate(d,self.raw,self.lods)
    def test_native_trial(self):
        p=Path('/tmp/cafe-asset-lane/east34.floorplan.json').read_bytes()
        a=trial(p);self.assertEqual(a['fixtures'],34)
        self.assertTrue(all(not x['admitted'] for x in a['trials']))
        with self.assertRaises(ValueError):trial(p+b' ')
if __name__=='__main__':unittest.main(verbosity=2)
