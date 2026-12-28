"""Separate v3 preflight/slot receipt, no live-v2 compatibility or renderer."""
import copy
import os
from pathlib import Path
import unittest
import walkthrough_frame_ledger_v1 as l
import walkthrough_offline_package_v3 as v
import walkthrough_offline_preflight_v3 as p

SETTINGS={'width':1280,'height':720,'samples':32,'profile':p.SETTINGS_PROFILE}
class AdapterTests(unittest.TestCase):
    def test_settings_exact_types_and_aspect(self):
        self.assertEqual(p.validate_settings(SETTINGS,{'width':16,'height':9}),SETTINGS)
        for fields in ({'width':True},{'samples':0},{'height':2161},{'profile':'planned-blender-cycles-v1-not-admitted'},{'extra':1}):
            with self.assertRaisesRegex(l.Hold,'^offline-v3-settings$'):p.validate_settings({**SETTINGS,**fields})
        with self.assertRaisesRegex(l.Hold,'^offline-v3-aspect$'):p.validate_settings({**SETTINGS,'width':640},{'width':16,'height':9})
    def test_bad_archive_external_pin_and_wrong_receipt_type(self):
        with self.assertRaisesRegex(l.Hold,'^offline-v3-archive-pin$'):p.preflight(b'x','a'*64,{},SETTINGS)
        r=b'[]'
        with self.assertRaisesRegex(l.Hold,'^offline-v3-receipt-profile$'):p.job_from_receipt(r,l.hashed(r),'a'*64,b'x','a'*64,{},SETTINGS)
        with self.assertRaisesRegex(l.Hold,'^offline-v3-receipt-pin$'):p.job_from_receipt(r,'a'*64,'a'*64,b'x','a'*64,{},SETTINGS)
    @unittest.skipUnless(os.environ.get('FLOORPLAN_OFFLINE_V3_PREFLIGHT_ACTUAL')=='1','explicit exact frozen v3 actual source required')
    def test_actual_v3_preflight_and_distinct_receipt_job(self):
        base=Path(os.environ['FLOORPLAN_OFFLINE_V3_PRODUCER']);src=Path(os.environ['FLOORPLAN_OFFLINE_V3_NATIVE']);package=Path(os.environ['FLOORPLAN_OFFLINE_V3_PACKAGE'])
        paths={'native':src/'cafe.floorplan.json','canonical':src/'cafe-canonical-source.json','sidecar':src/'cafe-walkthrough-plan-v1.json','scene':base/'worker/offline-diagnostic.glb','producerManifest':base/'manifest.json','supervisor':base/'supervisor.json','worker':base/'worker/receipt.json'}
        inputs={k:l.safe_read(path,v.CAPS[k])for k,path in paths.items()};archive=package.read_bytes();expected=l.hashed(archive)
        self.assertEqual(expected,'8933e28cab98c12364cf8ab03af33b9520095f55af2753003ecbd8fc9ea905e5')
        receipt=p.preflight(archive,expected,inputs,SETTINGS);job=receipt['job'];raw=l.canonical(receipt);jh=receipt['jobFingerprintSha256'];ph=l.hashed(raw)
        self.assertEqual(receipt,p.preflight(archive,expected,inputs,SETTINGS))
        self.assertEqual(p.job_from_receipt(raw,ph,jh,archive,expected,inputs,SETTINGS),job)
        self.assertEqual(job['schema'],p.JOB_SCHEMA);self.assertFalse(job['rendererAdmission']or job['packageAdmission']or job['videoAdmission']);self.assertNotIn('binarySerializationPolicy',job['cg'])
        self.assertEqual(job['frameCount'],312);self.assertEqual(job['frameRate'],24);self.assertEqual(job['shots'][1]['firstFrame'],120)
        slots=list(l.specs(job));self.assertEqual(len(slots),312);self.assertEqual(slots[120]['localFrame'],0);self.assertEqual(slots[120]['path'],'frames/frame-000120.png');self.assertEqual(slots[-1]['localFrame'],191);self.assertEqual(receipt['slotSpecsSha256'],l.hashed(l.canonical(slots)))
        with self.assertRaisesRegex(l.Hold,'^preflight-profile$'):l.job_from_receipt(raw,ph,jh)
        bad=copy.deepcopy(receipt);bad['rendererAdmission']=True
        with self.assertRaisesRegex(l.Hold,'^offline-v3-receipt-source-mismatch$'):p.job_from_receipt(l.canonical(bad),l.hashed(l.canonical(bad)),jh,archive,expected,inputs,SETTINGS)
        with self.assertRaisesRegex(l.Hold,'^offline-v3-receipt-source-mismatch$'):p.job_from_receipt(raw,ph,jh,archive,expected,inputs,{**SETTINGS,'samples':64})
        self.assertEqual({k:l.hashed(path.read_bytes())for k,path in paths.items()},v.PINS);self.assertEqual(l.hashed(package.read_bytes()),expected)
if __name__=='__main__':unittest.main()
