"""Private frozen offline package tests; actual exact fixture is opt-in."""
import json
import os
from pathlib import Path
import tempfile
import unittest
import walkthrough_offline_package_v3 as v
import walkthrough_frame_ledger_v1 as l
import walkthrough_package_preflight_v1 as w

class OfflinePackageTests(unittest.TestCase):
    def test_exact_pin_roster_and_unknown_bytes_rejected(self):
        with self.assertRaisesRegex(l.Hold,'^offline-input-roster$'):v.exact_inputs({})
        fake={k:b'x'for k in v.PINS}
        with self.assertRaisesRegex(l.Hold,'^offline-pin-native$'):v.exact_inputs(fake)
        self.assertFalse(v.FLAGS['packageAdmission']or v.FLAGS['rendererAdmission']or v.FLAGS['videoAdmission'])
    def test_zip_deterministic_and_strict_v2_parser_not_changed(self):
        files=dict(zip(w.NAMES,[b'{"version":3}',b'scene',b'sidecar',b'readme']))
        raw=v.zip_bytes(files);self.assertEqual(raw,v.zip_bytes(files));self.assertEqual(w.zip_members(raw),files)
        with self.assertRaisesRegex(l.Hold,'^offline-zip-roster$'):v.zip_bytes({**files,'extra':b'x'})
        with self.assertRaises(w.Hold):w.zip_members(raw+b'x')
    def test_live_v2_not_accepted_as_offline_v3(self):
        files=dict(zip(w.NAMES,[b'{"version":2,"provenance":"same-live-native-document-cg-request-v1"}',b'scene',b'sidecar',b'readme']))
        with self.assertRaisesRegex(l.Hold,'^offline-package-profile$'):v.verify(v.zip_bytes(files),{})
        files['manifest.json']=b'[]'
        with self.assertRaisesRegex(l.Hold,'^offline-package-profile$'):v.verify(v.zip_bytes(files),{})
    def test_exclusive_output_no_overwrite(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/'test.zip';v.exclusive_output(p,b'first')
            with self.assertRaisesRegex(l.Hold,'^offline-output-exists$'):v.exclusive_output(p,b'second')
            self.assertEqual(p.read_bytes(),b'first');self.assertEqual(list(Path(d).iterdir()),[p])
            elsewhere=Path(d)/'link.zip'
            try:elsewhere.symlink_to(p)
            except (OSError,NotImplementedError):return
            with self.assertRaisesRegex(l.Hold,'^offline-output-exists$'):v.exclusive_output(elsewhere,b'other')
            self.assertEqual(p.read_bytes(),b'first')
    @unittest.skipUnless(os.environ.get('FLOORPLAN_OFFLINE_V3_ACTUAL')=='1','explicit exact frozen1227 source required')
    def test_actual_frozen_offline_pack_and_live_v2_rejection(self):
        base=Path(os.environ['FLOORPLAN_OFFLINE_V3_PRODUCER']);src=Path(os.environ['FLOORPLAN_OFFLINE_V3_NATIVE'])
        paths={'native':src/'cafe.floorplan.json','canonical':src/'cafe-canonical-source.json','sidecar':src/'cafe-walkthrough-plan-v1.json','scene':base/'worker/offline-diagnostic.glb','producerManifest':base/'manifest.json','supervisor':base/'supervisor.json','worker':base/'worker/receipt.json'}
        inputs={k:l.safe_read(p,v.CAPS[k])for k,p in paths.items()}
        raw,m=v.create(inputs);self.assertEqual(v.verify(raw,inputs),m)
        self.assertEqual(m['version'],3);self.assertEqual(m['provenance'],v.PROFILE);self.assertEqual(m['frameCount'],312);self.assertEqual(m['structuralCounts']['importedFixtureCount'],30)
        self.assertEqual(m['offlineProducer']['sourceInventory'],v.SOURCE_INVENTORY);self.assertIs(m['offlineProducer']['priorBackendRawExact'],False)
        self.assertNotIn('binarySerializationPolicy',m['cg']);self.assertFalse(m['rendererAdmission']or m['packageAdmission']or m['videoAdmission'])
        fields=w.zip_members(raw);self.assertEqual(fields['scene.cg.glb'],inputs['scene']);self.assertEqual(fields['walkthrough.floorplan-walkthrough.json'],inputs['sidecar'])
        with self.assertRaisesRegex(w.Hold,'^manifest-profile$'):w.preflight(raw,inputs['scene'],v.PINS['canonical'],v.PROJECT,{'width':1280,'height':720,'samples':32,'profile':'planned-blender-cycles-v1-not-admitted'})
        changed={**inputs,'scene':inputs['scene']+b'x'}
        with self.assertRaisesRegex(l.Hold,'^offline-pin-scene$'):v.create(changed)
        changed={**inputs,'worker':inputs['worker']+b' '}
        with self.assertRaisesRegex(l.Hold,'^offline-pin-worker$'):v.verify(raw,changed)
        wrong=json.loads(fields['manifest.json']);wrong.update(provenance='same-live-native-document-cg-request-v1')
        fields['manifest.json']=l.canonical(wrong)
        with self.assertRaisesRegex(l.Hold,'^offline-package-profile$'):v.verify(v.zip_bytes(fields),inputs)
        self.assertEqual({k:l.hashed(p.read_bytes())for k,p in paths.items()},v.PINS)
if __name__=='__main__':unittest.main()
