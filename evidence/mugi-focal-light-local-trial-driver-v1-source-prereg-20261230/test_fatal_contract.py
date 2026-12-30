"""Pure/fatal tests only: synthetic data, no permit creation/persistence,
no bpy, no child launch. One read-only archived PNG decode parity."""
import copy,importlib.util,sys,unittest
from pathlib import Path
import trial_contract as t
import trial_worker as w
import trial_supervisor as sup
import review_trial as review
P=Path(__file__).parent
PLAN_ROOT="/tmp/mugi-focal-light-v1-trial-0123456789abcdef"
def plan():
 return {"schema":"mugi-focal-light-v1-local-trial-input-plan","root":PLAN_ROOT,"workspace":"/tmp","paths":{k:"/tmp/synthetic-not-real/"+k for k in set(t.PINS)|set(t.NEW)},"newCodeSha256":{k:"a"*64 for k in t.NEW},"sourcePins":t.PINS.copy(),"steps":[list(s)for s in t.ORDER],"scope":"private-light-only-diagnostic-not-ledger"}
def fakepermit(p,step,prior=[],probe=None,auth=None,cfg=None,nonce="9"*32):
 return {"schema":"mugi-focal-light-v1-external-root-step-permit","scope":"private-light-only-diagnostic-not-ledger","action":"probe-only-not-render"if step[0]=="probe"else"capture-private-still-not-ledger",
 "planSha256":"b"*64,"step":list(step),"environmentFingerprintSha256":"c"*64,"prior":prior,"workerSha256":p["newCodeSha256"]["worker"],"blenderBinarySha256":t.PINS["blender"],"probeSha256":probe,"sourceAuthorityReceiptSha256":auth,"expectedConfigurationSha256":cfg,"nonce":nonce}
class Fatal(unittest.TestCase):
 def test_render_never_precedes_two_actual_probes(self):
  self.assertEqual(t.ORDER[:2],(("probe","production-guard","A0"),("probe","slot48","A0")))
  self.assertEqual(t.ORDER[2:5],tuple(("render","production-guard",a)for a in ("A0","B","A1")))
  self.assertEqual(t.ORDER[5:],tuple(("render","slot48",a)for a in ("A0","B","A1")))
  with self.assertRaises(ValueError):t.prior_complete(Path(PLAN_ROOT),t.ORDER[2])
 def test_resource_gates_no_relaxation(self):
  t.resource_start(4500000,419430400,419430400)
  for args in [(4499999,419430400,419430400),(4500000,419430399,419430400),(4500000,419430400,419430399)]:
   with self.assertRaises(ValueError):t.resource_start(*args)
 def test_wrong_root_or_slot_rejected(self):
  for path in ("/tmp/w5-v4-slot48-render-actual","/workspace/fake","/tmp/mugi-focal-light-v1-trial-short"):
   with self.assertRaises(ValueError):t.trial_root(path)
  with self.assertRaises(ValueError):t.stage_dir(Path(PLAN_ROOT),("render","slot49","B"))
 def test_plan_frozen_pins_alias_and_order(self):
  p=plan();t.validate_plan(p,verify=False)
  for mut in (lambda q:q["sourcePins"].update(native=t.CANONICAL),lambda q:q["steps"].reverse(),lambda q:q["paths"].update(aliasB=q["paths"]["archive"]),lambda q:q["paths"].update(archive=PLAN_ROOT+"/inside")):
   q=copy.deepcopy(p);mut(q)
   with self.assertRaises(ValueError):t.validate_plan(q,verify=False)
 def test_old_permit_and_missing_render_probe_refused(self):
  p=plan();s=t.ORDER[0];permit=fakepermit(p,s)
  t.validate_permit(permit,"b"*64,p,s,"c"*64,[],None,None,None)
  old={"schema":"floorplan-private-v4-one-frame-local-permit-v1","action":"capture-one-private-benchmark-not-ledger"}
  with self.assertRaises(ValueError):t.validate_permit(old,"b"*64,p,s,"c"*64,[],None,None,None)
  q=fakepermit(p,t.ORDER[3])
  with self.assertRaises(ValueError):t.validate_permit(q,"b"*64,p,t.ORDER[3],"c"*64,[],None,None,None)
 def test_wrong_stage_config_nonce_or_history_rejected(self):
  p=plan();s=t.ORDER[3];prior=[{"permitNonce":"9"*32}];ph,au,cf="d"*64,"e"*64,"f"*64
  for kw in ({"nonce":"9"*32},{"cfg":"0"*64},{"probe":"0"*64},{"auth":"0"*64},{"prior":[]}):
   args={"prior":prior,"probe":ph,"auth":au,"cfg":cf,"nonce":"8"*32};args.update(kw);q=fakepermit(p,s,**args)
   with self.assertRaises(ValueError):t.validate_permit(q,"b"*64,p,s,"c"*64,prior,ph,au,cf)
 def test_old_source_ast_extract_without_blender(self):
  q=P/"historic-driver.py";self.assertEqual(t.file_sha(q),t.PINS["historicDriver"])
  ns={};w.extract_old_driver(q,ns)
  self.assertTrue({"source_graph","source_graph_record","owner_rays","config","setup_slot"}<=ns.keys())
  self.assertEqual(t.file_sha(P/"historic-guard.py"),t.PINS["historicGuard"])
 def test_existing_png_readonly_decode_exact(self):
  ledgerPath=Path("/tmp/w5-v4-frame-observation-1375-stage/scripts/walkthrough_frame_ledger_v1.py")
  self.assertEqual(t.file_sha(ledgerPath),t.PINS["walkthrough_frame_ledger_v1.py"])
  s=importlib.util.spec_from_file_location("test_ledger",ledgerPath);m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
  path=Path("/tmp/w5-v4-frame-observation-1369-fixture/png.png")
  self.assertEqual(t.file_sha(path),"e0c52265c04f6e263d6e890ec9ca62f83bcfd17c29ac67076f73a1ab0c29d6f7")
  sha,info=w.decoded_rgb_sha(path,m)
  self.assertEqual(sha,"e7b9b9df6fc23724dc4afb88eccc31ff4c2ecfee8fc38a16d52d047b3d8e8c86")
  self.assertEqual(info["inflatedScanlinesSha256"],"458b308b931080f09fcf2ef9ee1ed414f96a5fce0b0cf80bb6bf0087c14c579b")
if __name__=="__main__":unittest.main(verbosity=2)
