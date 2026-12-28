"""Pure selection and declared device observation tests; no renderer."""
import unittest
import walkthrough_frame_ledger_v1 as l
import walkthrough_offline_batch_v3 as b

class BatchTests(unittest.TestCase):
    def test_resume_never_crosses_verified_or_cut(self):
        shots=[{"firstFrame":0,"endFrameExclusive":4},{"firstFrame":4,"endFrameExclusive":8}]
        rows=[{"status":s}for s in ("verified","pending","pending","verified","pending","pending","pending","pending")]
        self.assertEqual(b.next_indices(rows,shots,8),[1,2])
        rows[1]["status"]=rows[2]["status"]="verified"
        self.assertEqual(b.next_indices(rows,shots,2),[4,5])
        rows[3]["status"]="pending"
        self.assertEqual(b.next_indices(rows,shots,8),[3])
        rows[0]["status"]="failed"
        with self.assertRaisesRegex(l.Hold,"batch-failed-preserve"):b.next_indices(rows,shots,8)
    def test_device_no_fallback_wrong_engine_or_stale_pin(self):
        binding={"sha256":"a"*64,"renderer":{"buildSha256":"b"*64,"configurationSha256":"c"*64}}
        job="d"*64
        v={"schema":"floorplan-declared-device-observation-v1","jobFingerprintSha256":job,"rendererReceiptSha256":binding["sha256"],"buildSha256":"b"*64,"configurationSha256":"c"*64,"requested":"CPU","observed":"CPU","backend":"CPU","deviceId":"declared test only","available":True,"fallback":False}
        def check(v):raw=l.canonical(v);return b.observed_profile(raw,l.hashed(raw),job,binding)
        self.assertEqual(check(v),v)
        for diff in [{"fallback":True},{"available":False},{"requested":"GPU"},{"backend":"CUDA"},{"configurationSha256":"e"*64}]:
            with self.assertRaises(l.Hold):check({**v,**diff})
        with self.assertRaisesRegex(l.Hold,"batch-device-pin"):b.observed_profile(l.canonical(v),"f"*64,job,binding)
if __name__=="__main__":unittest.main()
