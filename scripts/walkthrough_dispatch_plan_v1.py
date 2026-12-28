#!/usr/bin/env python3
"""Pure planning extension of exact existing W5 blocked preflight/ledger.
No renderer, filesystem writes, execution, promotion, or encoding.
Caller supplies independently pinned current identity and fresh ledger scan.
"""
import walkthrough_frame_ledger_v1 as l

SCHEMA='floorplan-blocked-dispatch-plan-v1'
# Separate, explicit tiers; dimensions are still exact receipt settings, no rescale.
TIERS={'diagnostic-preview':(1280,720,64),'offline-reference':(3840,2160,4096)}

def plan(preflight_raw,preflight_sha,job_sha,journal_raw,journal_sha,expected_source,expected_scene,expected_sidecar,policy,calibration=None):
    n=l.need
    j=l.job_from_receipt(preflight_raw,preflight_sha,job_sha)
    n(l.same(j['source'],expected_source) and j['sceneSha256']==expected_scene and j['sidecarSha256']==expected_sidecar,'current-source-or-artifact-mismatch')
    n(l.sha_ok(journal_sha) and l.hashed(journal_raw)==journal_sha,'fresh-journal-sha')
    ledger=l.validate_journal(journal_raw,j,job_sha,preflight_sha)
    n(l.shape(policy,'tier maxFramesPerBatch workerCount budgetMs budgetBytes') and policy['tier'] in TIERS and l.int_ok(policy['maxFramesPerBatch'],1,120) and type(policy['workerCount'])is int and policy['workerCount']==1 and l.int_ok(policy['budgetMs'],1,10**12) and l.int_ok(policy['budgetBytes'],1,10**12),'dispatch-policy')
    w,h,s=TIERS[policy['tier']]; settings=j['settings']
    n(settings['width']<=w and settings['height']<=h and settings['samples']<=s,'tier-settings')
    rows=ledger['frames']; verified=[r['index']for r in rows if r['status']=='verified']; pending=[r['index']for r in rows if r['status']=='pending']; missing=[r['index']for r in rows if r['status']=='missing']; failed=[r['index']for r in rows if r['status']=='failed']
    estimate=None; cap=policy['maxFramesPerBatch'];cal_sha=None
    if calibration is not None:
        n(l.shape(calibration,'schema jobFingerprintSha256 journalSha256 rendererReceiptSha256 samples startupMs') and calibration['schema']=='floorplan-declared-runtime-samples-v1' and calibration['jobFingerprintSha256']==job_sha and calibration['journalSha256']==journal_sha and ledger['rendererBinding'] is not None and calibration['rendererReceiptSha256']==ledger['rendererBinding']['sha256'] and l.int_ok(calibration['startupMs'],0,10**9),'calibration-binding')
        samples=calibration['samples'];n(type(samples)is list and 3<=len(samples)<=min(120,len(verified)),'calibration-sample-count')
        seen=set();times=[];sizes=[]
        for a in samples:
            n(l.shape(a,'index frameSha256 receiptSha256 durationMs peakOutputBytes') and l.int_ok(a['index'],0,len(rows)-1) and a['index'] not in seen and rows[a['index']]['status']=='verified','calibration-frame')
            acc=rows[a['index']]['accepted'];n(a['frameSha256']==acc['fileSha256'] and a['receiptSha256']==acc['receiptSha256'] and l.int_ok(a['durationMs'],1,10**9) and l.int_ok(a['peakOutputBytes'],acc['fileBytes'],10**10),'calibration-observation')
            seen.add(a['index']);times.append(a['durationMs']);sizes.append(a['peakOutputBytes'])
        # Observations declared by caller, not measured here. Worst observed is
        # intentionally not a guarantee (scene complexity varies by shot).
        ptime=max(times);psize=max(sizes);start=calibration['startupMs'];cap=min(cap,max(0,(policy['budgetMs']-start)//ptime),policy['budgetBytes']//psize)
        estimate={'scope':'declared-same-job-observed-max-not-guaranteed','sampleCount':len(samples),'maxObservedFrameMs':ptime,'maxObservedFrameOutputBytes':psize,'startupMs':start,'calibrationSha256':l.hashed(l.canonical(calibration))}
        cal_sha=estimate['calibrationSha256']
    blocked='cancelled' if ledger['cancelled'] else 'missing-or-failed-preserve-receipts' if missing or failed else 'all-existing-frames-verified-no-encode' if not pending else 'calibration-unavailable' if estimate is None else 'budget-insufficient' if cap==0 or len(pending)*estimate['maxObservedFrameOutputBytes']>policy['budgetBytes'] else None
    batches=[]
    if blocked is None:
        # No hard-cut crossing and never reassign an already verified slot.
        pset=set(pending)
        for sh in j['shots']:
            run=[]
            def flush():
                if not run:return
                indices=run[:];run.clear();first=indices[0];last=indices[-1]+1
                b={'shotId':sh['shotId'],'range':[first,last],'frameIndices':indices,'estimatedMs':estimate['startupMs']+len(indices)*estimate['maxObservedFrameMs'],'estimatedOutputBytes':len(indices)*estimate['maxObservedFrameOutputBytes']}
                b['batchSha256']=l.hashed(l.canonical({'jobFingerprintSha256':job_sha,'journalSha256':journal_sha,'policy':policy,'calibrationSha256':cal_sha,'batch':b}));batches.append(b)
            for i in range(sh['firstFrame'],sh['endFrameExclusive']):
                if i not in pset:flush();continue
                if len(run)==cap:flush()
                run.append(i)
            flush()
        n([i for b in batches for i in b['frameIndices']]==pending,'pending-allocation')
    # Cold-start benchmark proposals only, never actual dispatch.
    benchmark=[]
    if blocked=='calibration-unavailable':
        for sh in j['shots']:
            a=sh['firstFrame'];z=sh['endFrameExclusive']-1
            benchmark.extend(i for i in sorted({a,(a+z)//2,z}) if i in pending)
    frames=[{'index':r['index'],'shotId':r['shotId'],'localTimeNumerator':r['localFrame'],'ptsNumerator':r['index'],'timeDenominator':j['frameRate'],'status':r['status']}for r in rows]
    body={'schema':SCHEMA,'state':'PLANNED_BLOCKED' if blocked is None else 'HOLD_BLOCKED','reason':blocked,'source':j['source'],'sourceArchiveSha256':j['archiveSha256'],'sceneSha256':j['sceneSha256'],'sidecarSha256':j['sidecarSha256'],'preflightReceiptSha256':preflight_sha,'jobFingerprintSha256':job_sha,'journalSha256':journal_sha,'journalRevision':ledger['revision'],'rendererReceiptSha256':ledger['rendererBinding']['sha256'] if ledger['rendererBinding'] else None,'settings':settings,'policy':policy,'durationRational':[j['frameCount'],j['frameRate']],'frameRate':j['frameRate'],'frameCount':j['frameCount'],'frames':frames,'verified':verified,'pending':pending,'missing':missing,'failed':failed,'batches':batches,'benchmarkCandidateIndices':benchmark,'estimate':estimate,'estimatedTotalMs':sum(b['estimatedMs']for b in batches)if blocked is None else None,'estimatedOutputBytes':sum(b['estimatedOutputBytes']for b in batches)if blocked is None else None,'rendererAdmission':False,'packageAdmission':False,'videoAdmission':False,'audio':'none','video':'none','scope':'pure planning; fresh journal caller-pinned only; re-scan before use; no execution, quality, authorization or guaranteed runtime'}
    return {**body,'dispatchPlanSha256':l.hashed(l.canonical(body))}
