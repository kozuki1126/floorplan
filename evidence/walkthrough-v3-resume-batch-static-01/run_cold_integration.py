"""Read-only actual frozen cafe 312-pending integration. No producer or writes."""
import hashlib,json
from pathlib import Path
import walkthrough_frame_ledger_v1 as l
import walkthrough_offline_package_v3 as v
import walkthrough_offline_ledger_v3 as o
import walkthrough_offline_batch_v3 as b
TMP=Path("/tmp")
N=TMP/"W5b-recovered-inputs"
P=TMP/"offline-cg-result-pack-sar-header-1227-historical"
ROOT=TMP/"floorplan-cafe-offline-v3-ledger-actual"
J="4a73ad63deed3922933f54b184df44a5b859da301cfb47cb71b98f380071e045"
R="5a36c7c658f6239b95a23f9a96562e9a86268f0874bd2c625d58ff518c491661"
JOB="b7692d5b674ca179f583d08d02b421c9352c3fb641a3ba425fbebbc48e142100"
ARC="8933e28cab98c12364cf8ab03af33b9520095f55af2753003ecbd8fc9ea905e5"
BIN="0dfe9af0f3e67643ecf15327fa5e14e7315f61d1a81afdcafe76a71b1918e2b4"
OLD="cc1792e537e4798bd69d8e5d90a4184e58fa3d6f9649db2e95583edf167c33cd"
POLICY={"maxFramesPerBatch":8,"budgetMs":300000,"budgetBytes":64*1024*1024}
def current_binary_hash():
    h=hashlib.sha256()
    path=Path("/usr/bin/blender")
    assert path.resolve()==path and path.is_file()
    with path.open("rb")as f:
        for chunk in iter(lambda:f.read(1024*1024),b""):h.update(chunk)
    return h.hexdigest()
def main():
    paths={"native":N/"cafe.floorplan.json","canonical":N/"cafe-canonical-source.json","sidecar":N/"cafe-walkthrough-plan-v1.json","scene":P/"worker/offline-diagnostic.glb","producerManifest":P/"manifest.json","supervisor":P/"supervisor.json","worker":P/"worker/receipt.json"}
    inputs={k:l.safe_read(f,v.CAPS[k])for k,f in paths.items()}
    raw=l.safe_read(TMP/"floorplan-cafe-offline-v3-preflight-receipt.json",l.RECEIPT_MAX)
    archive=l.safe_read(TMP/"floorplan-cafe-offline-v3-frozen1227.zip",16*1024*1024)
    ctx={"receipt":raw,"receiptSha":R,"jobSha":JOB,"archive":archive,"archiveSha":ARC,"inputs":inputs,"settings":{"width":1280,"height":720,"samples":32,"profile":"planned-blender-cycles-offline-v3-not-admitted"}}
    original=l.safe_read(ROOT/o.JOURNAL_NAME,l.JOURNAL_MAX);assert l.hashed(original)==J
    assert current_binary_hash()==BIN
    old=l.safe_read(TMP/"floorplan-cafe-offline-v3-frame120-collision-v2-unverified"/"receipt.json",l.RECEIPT_MAX)
    assert l.hashed(old)==OLD
    history=json.loads(old)
    assert history["blenderBinarySha256"]==BIN and history["configuration"]["render"]["device"]=="CPU" and history["visualFidelity"]=="HOLD_INVERSE_WINDING_SOURCE_FACE_REMOVAL" and history["inverseWindingDuplicatesRemoved"]==64 and history["rendererAdmission"]is False
    # The historical CPU render is evidence of previous operation ONLY.
    # Its HOLD and lack of producer binding bar it from calibration.
    result=b.next_batch(ROOT,ctx,J,POLICY)
    assert result["state"]=="COLD_BENCHMARK_ONLY" and result["counts"]=={"pending":312,"verified":0,"missing":0,"failed":0}
    assert result["benchmarkCandidateIndices"]==[0,59,119,120,215,311] and result["frames"]==[] and result["deviceObservation"]is None and result["estimate"]is None
    assert all(result[k]is False for k in ("rendererAdmission","packageAdmission","videoAdmission"))
    for pin,policy,device,ds,expected in [
        ("a"*64,POLICY,None,None,"offline-v3-journal-stale"),
        (J,{**POLICY,"maxFramesPerBatch":0},None,None,"batch-policy"),
        (J,POLICY,b"unbound",None,"batch-device-pair")]:
        try:b.next_batch(ROOT,ctx,pin,policy,device,ds)
        except l.Hold as e:assert str(e)==expected,(str(e),expected)
        else:raise AssertionError(expected)
    assert l.safe_read(ROOT/o.JOURNAL_NAME,l.JOURNAL_MAX)==original
    assert not any((ROOT/"frames").iterdir()) and not any((ROOT/"receipts").iterdir())
    print(json.dumps({"terminal":"COLD_READ_ONLY_INTEGRATION_PASS_NO_RENDER","result":result,"priorCPU":{"historicalReceiptSha256":OLD,"matchingInstalledBinarySha256":BIN,"version":history["blenderVersion"],"durationSecondsObserved":history["durationSecondsObserved"],"visualFidelity":history["visualFidelity"],"currentRuntimeAvailabilityNotProbed":True,"calibrationAdmitted":False},"negativeControls":3,"journalUnchanged":True},sort_keys=True,indent=2))
if __name__=="__main__":main()
