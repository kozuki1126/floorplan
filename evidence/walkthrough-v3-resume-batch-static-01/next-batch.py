"""Offline v3 next serial batch descriptor; read-only, NEVER a renderer or lease.

Requires current exact frozen source, journal, declared producer, device probe
and per-shot observations. Device observations are caller evidence, not proof of
GPU availability. No fallback. A consumer must independently re-probe device
and acquire a separate write lease before any rendering; none is supplied here.
"""
import walkthrough_frame_ledger_v1 as l
import walkthrough_offline_ledger_v3 as o
import walkthrough_camera_math_v1 as c

SCHEMA="floorplan-offline-v3-next-serial-batch-v1"
BACKENDS={"CPU":{"CPU"},"GPU":{"CUDA","OPTIX","HIP","METAL","ONEAPI"}}

def observed_profile(raw,expected,job_sha,binding):
    l.need(type(raw)is bytes and 0<len(raw)<=65536 and l.sha_ok(expected) and l.hashed(raw)==expected,"batch-device-pin")
    v=l.strict_json(raw,"batch-device-json")
    l.need(l.shape(v,"schema jobFingerprintSha256 rendererReceiptSha256 buildSha256 configurationSha256 requested observed backend deviceId available fallback") and v["schema"]=="floorplan-declared-device-observation-v1" and v["jobFingerprintSha256"]==job_sha and v["rendererReceiptSha256"]==binding["sha256"] and v["buildSha256"]==binding["renderer"]["buildSha256"] and v["configurationSha256"]==binding["renderer"]["configurationSha256"],"batch-device-binding")
    l.need(type(v["requested"])is str and v["requested"]in BACKENDS and v["observed"]==v["requested"] and type(v["backend"])is str and v["backend"]in BACKENDS[v["requested"]] and type(v["deviceId"])is str and 0<len(v["deviceId"])<=256 and v["available"] is True and v["fallback"] is False,"batch-device-unavailable-or-fallback")
    return v

def next_indices(rows,shots,cap):
    """Only earliest contiguous pending run; stop at verified gap or hard cut."""
    l.need(l.int_ok(cap,1,120),"batch-cap")
    l.need(all(r["status"]in ("pending","verified")for r in rows),"batch-failed-preserve")
    for shot in shots:
        selected=[]
        for i in range(shot["firstFrame"],shot["endFrameExclusive"]):
            if rows[i]["status"]=="pending":
                selected.append(i)
                if len(selected)==cap:return selected
            elif selected:return selected
        if selected:return selected
    return []

def next_batch(root,context,journal_sha,policy,device_raw=None,device_sha=None,calibration=None):
    n=l.need
    n(l.shape(policy,"maxFramesPerBatch budgetMs budgetBytes") and l.int_ok(policy["maxFramesPerBatch"],1,120) and l.int_ok(policy["budgetMs"],1,10**12) and l.int_ok(policy["budgetBytes"],1,10**12),"batch-policy")
    # Existing handoff does complete source/preflight/accepted pair revalidation,
    # excludes pending files and stops on failed/missing or cancelled.
    fresh=o.cold_handoff(root,context,journal_sha)
    job=o.verified_job(context);root=o.distinct_root(root)
    raw=l.safe_read(root/o.JOURNAL_NAME,l.JOURNAL_MAX)
    n(l.hashed(raw)==journal_sha,"batch-journal-stale")
    j=o.validate(raw,job,context)["observed"]
    rows=j["frames"];binding=j["rendererBinding"]
    pending=j["counts"]["pending"]
    selected=[];estimate=None;profile=None;cal_sha=None
    n((device_raw is None)==(device_sha is None),"batch-device-pair")
    if not pending:state="ALL_VERIFIED_NO_ENCODE"
    elif binding is None or device_raw is None or calibration is None:state="COLD_BENCHMARK_ONLY"
    else:
        profile=observed_profile(device_raw,device_sha,context["jobSha"],binding)
        n(l.shape(calibration,"schema jobFingerprintSha256 journalSha256 rendererReceiptSha256 deviceSha256 startupMs samples") and calibration["schema"]=="floorplan-offline-v3-declared-benchmark-v1" and calibration["jobFingerprintSha256"]==context["jobSha"] and calibration["journalSha256"]==journal_sha and calibration["rendererReceiptSha256"]==binding["sha256"] and calibration["deviceSha256"]==device_sha and l.int_ok(calibration["startupMs"],0,10**9),"batch-calibration-binding")
        samples=calibration["samples"]
        n(type(samples)is list and 3<=len(samples)<=120,"batch-calibration-count")
        seen=set();shots=set();times=[];sizes=[]
        for a in samples:
            n(l.shape(a,"index frameSha256 receiptSha256 durationMs peakOutputBytes") and l.int_ok(a["index"],0,len(rows)-1) and a["index"]not in seen,"batch-calibration-index")
            row=rows[a["index"]];acc=row["accepted"]
            n(row["status"]=="verified" and acc is not None and a["frameSha256"]==acc["fileSha256"] and a["receiptSha256"]==acc["receiptSha256"] and l.int_ok(a["durationMs"],1,10**9) and l.int_ok(a["peakOutputBytes"],acc["fileBytes"],10**10),"batch-calibration-observation")
            seen.add(a["index"]);shots.add(row["shotId"]);times.append(a["durationMs"]);sizes.append(a["peakOutputBytes"])
        n(shots=={s["shotId"]for s in job["shots"]},"batch-calibration-shot-coverage")
        cap=min(policy["maxFramesPerBatch"],max(0,(policy["budgetMs"]-calibration["startupMs"])//max(times)),policy["budgetBytes"]//max(sizes))
        cal_sha=l.hashed(l.canonical(calibration))
        estimate={"maxObservedFrameMs":max(times),"maxObservedOutputBytes":max(sizes),"startupMs":calibration["startupMs"],"scope":"declared observations only; no duration/free-disk guarantee"}
        if cap:
            selected=next_indices(rows,job["shots"],cap);state="NEXT_BATCH_DESCRIBED_RENDER_BLOCKED"
        else:state="BUDGET_HOLD"
    pose=c.audit(context["inputs"]["native"],context["inputs"]["canonical"],context["inputs"]["sidecar"],job["offlineProducer"]["nativeRawSha256"],job["source"]["sha256"],job["sidecarSha256"])
    n(pose["poseSetSha256"]==job["cameraSourceMathPoseSetSha256"],"batch-pose-source")
    slots=[]
    for i in selected:
        row=rows[i];f=pose["frames"][i]
        n(all(row[k]==f[k]for k in ("index","shotId","levelId","localFrame")) and row["status"]=="pending","batch-pose-slot")
        slots.append({"slot":{k:row[k]for k in ("index","shotId","levelId","localFrame","localTimeDenominator","path","receiptPath","width","height")},"pose":f})
    # No lease. Repeat exact read-only handoff immediately before returning.
    n(l.same(fresh,o.cold_handoff(root,context,journal_sha)),"batch-freshness")
    body={"schema":SCHEMA,"state":state,"jobFingerprintSha256":context["jobSha"],"preflightReceiptSha256":context["receiptSha"],"journalSha256":journal_sha,"journalRevision":j["revision"],"archiveSha256":job["archiveSha256"],"sceneSha256":job["sceneSha256"],"sidecarSha256":job["sidecarSha256"],"poseSetSha256":pose["poseSetSha256"],"settings":job["settings"],"counts":j["counts"],"policy":policy,"deviceObservation":profile,"deviceObservationSha256":device_sha if profile else None,"calibrationSha256":cal_sha,"estimate":estimate,"benchmarkCandidateIndices":fresh["plan"]["candidateIndices"] if state=="COLD_BENCHMARK_ONLY" else [],"frames":slots,**o.FLAGS,"scope":"serial read-only descriptor, not render authorization, producer authentication, physical quality, or video admission"}
    return {**body,"batchSha256":l.hashed(l.canonical(body))}
