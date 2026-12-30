"""Read-only final comparator wrapper on six actual terminal stills and two
actual probes. Never launch/render, grant ledger credit, or alter pre-existing
outputs. Independent root may copy the resulting stdout as evidence."""
import argparse,importlib.util,json,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
import trial_contract as tc
def main():
 p=argparse.ArgumentParser();p.add_argument("--plan",required=True,type=Path);p.add_argument("--plan-sha",required=True);a=p.parse_args()
 plan=tc.json_pinned(a.plan,a.plan_sha);root,workspace,paths=tc.validate_plan(plan)
 tc.need(paths["review"]==Path(__file__).resolve(),"review source")
 seal=json.loads((root/"plan-seal.json").read_bytes());tc.need(seal["planSha256"]==a.plan_sha,"sealed trial")
 step=tc.ORDER[-1]
 tc.prior_complete(root,step,a.plan_sha,seal["environmentFingerprintSha256"])
 cap=tc.stage_dir(root,step)/"capture.json";mon=tc.mon_dir(root,step)/"summary.json"
 c=json.loads(cap.read_bytes());m=json.loads(mon.read_bytes())
 tc.need(c["terminal"]=="CAPTURED_FOCAL_STILL_PENDING_INDEPENDENT_REVIEW" and m["terminal"]=="CHILD_EXIT0_MEMORY_OBSERVATION_ONLY" and m["captureSha256"]==tc.file_sha(cap) and c["planSha256"]==m["planSha256"]==a.plan_sha and c["environmentFingerprintSha256"]==m["environmentFingerprintSha256"]==seal["environmentFingerprintSha256"],"final arm HOLD")
 spec=importlib.util.spec_from_file_location("prior_comparison",paths["comparison"]);comp=importlib.util.module_from_spec(spec);spec.loader.exec_module(comp)
 result=comp.analyze(root,tc.json_pinned(paths["expectedRigs"],tc.PINS["expectedRigs"]),tc.json_pinned(paths["baselineReceipt"],tc.PINS["baselineReceipt"]),tc.json_pinned(paths["guardCamera"],tc.PINS["guardCamera"]))
 print(json.dumps(result,ensure_ascii=False,indent=2));return 0 if not result["failures"]else 2
if __name__=="__main__":raise SystemExit(main())
