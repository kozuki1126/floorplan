import json,sys
from pathlib import Path
assert len(sys.argv)==5
a,b,c=[Path(x) for x in sys.argv[1:4]];out=Path(sys.argv[4]);assert not out.exists()
r=[json.loads((p/"receipt.json").read_text()) for p in (a,b,c)]
o={"outcome":"HOLD","scope":"same source and actual 2D gesture observation, no optimization adoption","errors":[]}
def canon(p):return {k:v for k,v in json.loads(p.read_text()).items() if k!="updatedAt"}
try:
 assert [x["lane"] for x in r]==["A0","B","A1"]
 assert [x["outcome"] for x in r]==["STRICT_CONTROL_PASS","STRICT_REFERENCE_OBSERVATION_PASS","STRICT_CONTROL_PASS"]
 for k in ("sample","build","sourceSha","manifestSha","path","beforeSvgSha","movedSvgSha","undoSvgSha","beforeImage","movedImage","undoImage"):
  assert r[0][k]==r[1][k]==r[2][k],k
 for phase in ("before","moved","undo"):assert (a/(phase+".png")).read_bytes()==(b/(phase+".png")).read_bytes()==(c/(phase+".png")).read_bytes(),phase+" full PNG mismatch"
 for phase in ("loaded","moved","undo"): assert canon(a/(phase+".json"))==canon(b/(phase+".json"))==canon(c/(phase+".json")),phase+" canonical JSON mismatch"
 guides=lambda x:[(z["ordinal"],z["position"],z["guides"],z["svgSha"]) for z in x["steps"]]
 inputs=lambda x:[(z["ordinal"],z["trusted"],z["client"]) for z in x["externalObservation"]["events"]]
 assert guides(r[0])==guides(r[1])==guides(r[2]),"guide/coordinate parity"
 assert inputs(r[0])==inputs(r[1])==inputs(r[2]),"actual trusted input sequence parity"
 assert all(x["oneUndoExact"] for x in r)
 o.update(outcome="STRICT_OBSERVATION_PASS_NOT_ADOPTION",pngExact=True,documentAndGuideExact=True,pureReferenceP95AllMs=r[1]["pureReferenceP95AllMs"],pureReferenceP95MatchedMs=r[1]["pureReferenceP95MatchedMs"],appMutationP95Ms=[x["appMutationP95Ms"] for x in r],appMutationMatchedCount=[x["appMutationMatchedCount"] for x in r],referenceRatioOfAppMutationP95=r[1]["referenceRatioOfAppMutationP95"],renderEntryToLayoutEffectP95Ms=r[1]["renderEntryToLayoutEffectP95Ms"],cacheCandidateEligible=r[1]["cacheCandidateEligible"],hostCDPDispatchMs=[[z["hostCDPDispatchMs"] for z in x["steps"]] for x in r])
except (KeyError,ValueError,TypeError,AssertionError) as e:o["errors"].append(str(e))
out.write_text(json.dumps(o,indent=2));print(o["outcome"],o.get("cacheCandidateEligible"),o["errors"]);raise SystemExit(0 if o["outcome"]!="HOLD" else 1)
