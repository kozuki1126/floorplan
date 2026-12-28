#!/usr/bin/env python3
"""Explicit offline v3 journal and cold-slot handoff; no renderer/runner.

Only the separate offline v3 receipt can enter. The default live-v2 ledger
is not changed. A write is limited to the explicitly requested private v3
journal (init/resume/cancel). Handoff is read-only and never a render lease.
"""
from pathlib import Path
import walkthrough_frame_ledger_v1 as l
import walkthrough_offline_preflight_v3 as p
import walkthrough_camera_math_v1 as c

SCHEMA='floorplan-offline-v3-frame-ledger-v1'
HANDOFF_SCHEMA='floorplan-offline-v3-cold-handoff-v1'
JOURNAL_NAME='ledger.offline-v3.json'
PROFILE='private-frozen-offline-source-observations-only'
FLAGS={'rendererAdmission':False,'packageAdmission':False,'videoAdmission':False,'audio':'none','video':'none'}

def verified_job(context):
    l.need(l.shape(context,'receipt receiptSha jobSha archive archiveSha inputs settings'),'offline-v3-ledger-context')
    # Mandatory actual frozen package/source/producer bytes every operation;
    # never pass v3 through the historical live-v2 admission path.
    return p.job_from_receipt(context['receipt'],context['receiptSha'],context['jobSha'],context['archive'],context['archiveSha'],context['inputs'],context['settings'])

def reject_path(path,code):
    try:path.lstat()
    except FileNotFoundError:return
    raise l.Hold(code)

def distinct_root(root):
    root=l.directory(root)
    reject_path(root/'ledger.json','offline-v3-live-ledger-conflict')
    return root

def body(job,context,binding,rows,revision,previous,cancelled):
    # Existing generic frame/receipt observations are not live-v2 admission.
    # Their job hash and exact settings are v3-specific. The outer journal
    # provides a distinct profile/schema and its own complete integrity hash.
    inner=l.journal_body(job,context['jobSha'],context['receiptSha'],binding,rows,revision,previous,cancelled)
    outer={'schema':SCHEMA,'profile':PROFILE,'jobFingerprintSha256':context['jobSha'],'preflightReceiptSha256':context['receiptSha'],'observed':inner,**FLAGS}
    return {**outer,'integritySha256':l.hashed(l.canonical(outer))}

def validate(raw,job,context):
    outer=l.strict_json(raw,'offline-v3-journal-json')
    l.need(l.shape(outer,'schema profile jobFingerprintSha256 preflightReceiptSha256 observed rendererAdmission packageAdmission videoAdmission audio video integritySha256')and outer['schema']==SCHEMA and outer['profile']==PROFILE and outer['jobFingerprintSha256']==context['jobSha']and outer['preflightReceiptSha256']==context['receiptSha'],'offline-v3-journal-profile')
    inner=l.validate_journal(l.canonical(outer['observed']),job,context['jobSha'],context['receiptSha'])
    l.need(l.same(outer,body(job,context,inner['rendererBinding'],inner['frames'],inner['revision'],inner['previousJournalSha256'],inner['cancelled'])),'offline-v3-journal-integrity')
    return outer

def update(root,operation,context,expected_previous_sha=None,renderer_raw=None,renderer_sha=None):
    job=verified_job(context);root=distinct_root(root)
    l.need(operation in ('init','resume','cancel'),'offline-v3-operation')
    l.need((expected_previous_sha is None)if operation=='init'else l.sha_ok(expected_previous_sha),'offline-v3-previous-pin')
    l.need((renderer_raw is None and renderer_sha is None)if operation in ('init','cancel')else type(renderer_raw)is bytes and l.sha_ok(renderer_sha),'offline-v3-producer-pair')
    frames=l.directory(root/'frames');receipts=l.directory(root/'receipts');jp=root/JOURNAL_NAME
    with l.lock(root):
        distinct_root(root)
        # Cancellation preserves existing observations even when producer
        # files changed; it never reads or adopts any new frame data.
        before=None if operation=='cancel'else l.snapshot(frames,receipts,job['frameCount'])
        if operation=='init':
            l.need(not before,'offline-v3-init-existing-frames')
            out=body(job,context,None,[l.inspect_frame(sp,context['jobSha'],None,None,None,None)for sp in l.specs(job)],0,None,False)
            previous=None
        else:
            raw=l.safe_read(jp,l.JOURNAL_MAX);previous=l.hashed(raw)
            l.need(previous==expected_previous_sha,'offline-v3-journal-stale')
            old=validate(raw,job,context)['observed'];l.need(not old['cancelled'],'offline-v3-journal-cancelled')
            if operation=='cancel':
                out=body(job,context,old['rendererBinding'],old['frames'],old['revision']+1,previous,True)
            else:
                # Generic existing-frame receipt must carry the DISJOINT v3
                # exact job fingerprint/source/settings; no v2 receipt copy.
                binding=l.renderer_binding(renderer_raw,renderer_sha,context['jobSha'],job)
                l.need(old['rendererBinding']is None or l.same(old['rendererBinding'],binding),'offline-v3-producer-collision')
                rows=[]
                for sp,prior in zip(l.specs(job),old['frames']):
                    i=sp['index'];png=None;rr=None
                    try:
                        if ('png',i)in before:png=l.safe_read(root/sp['path'],l.PNG_MAX)
                        if ('json',i)in before:rr=l.safe_read(root/sp['receiptPath'],l.RECEIPT_MAX)
                        rows.append(l.inspect_frame(sp,context['jobSha'],binding,png,rr,prior))
                    except l.Hold as e:rows.append({**sp,'status':'failed','issue':str(e),'accepted':prior['accepted']})
                out=body(job,context,binding,rows,old['revision']+1,previous,False)
        distinct_root(root)
        if before is not None:l.need(l.snapshot(frames,receipts,job['frameCount'])==before,'offline-v3-directory-race')
        l.atomic_write(jp,out,previous)
        return out

def check_idle(root):
    distinct_root(root)
    reject_path(root/'.frame-ledger.lock','offline-v3-journal-locked')

def cold_handoff(root,context,expected_journal_sha,mode='describe',expected_plan_sha=None,benchmark_index=None):
    job=verified_job(context);root=distinct_root(root);check_idle(root)
    l.need((mode=='describe'and expected_plan_sha is None and benchmark_index is None)or (mode=='benchmark'and l.sha_ok(expected_plan_sha)and l.int_ok(benchmark_index,0,job['frameCount']-1)),'offline-v3-handoff-selector')
    jp=root/JOURNAL_NAME;raw=l.safe_read(jp,l.JOURNAL_MAX)
    l.need(l.sha_ok(expected_journal_sha)and l.hashed(raw)==expected_journal_sha,'offline-v3-journal-stale')
    journal=validate(raw,job,context)['observed'];l.need(not journal['cancelled'],'offline-v3-journal-cancelled')
    frames=l.directory(root/'frames');receipts=l.directory(root/'receipts');before=l.snapshot(frames,receipts,job['frameCount'])
    pending=[]
    for row in journal['frames']:
        i=row['index']
        if row['status']=='pending':
            l.need(('png',i)not in before and ('json',i)not in before,'offline-v3-pending-changed-rescan');pending.append(i)
        elif row['status']=='verified':
            l.need(('png',i)in before and ('json',i)in before,'offline-v3-accepted-missing-rescan')
            acc=row['accepted'];png=l.safe_read(root/row['path'],l.PNG_MAX);rr=l.safe_read(root/row['receiptPath'],l.RECEIPT_MAX)
            l.need(len(png)==acc['fileBytes']and l.hashed(png)==acc['fileSha256']and l.hashed(rr)==acc['receiptSha256'],'offline-v3-accepted-changed-rescan')
        else:raise l.Hold('offline-v3-missing-or-failed-preserve')
    pose=c.audit(context['inputs']['native'],context['inputs']['canonical'],context['inputs']['sidecar'],job['offlineProducer']['nativeRawSha256'],job['source']['sha256'],job['sidecarSha256'])
    l.need(pose['poseSetSha256']==job['cameraSourceMathPoseSetSha256']and pose['identity']['frameRate']==job['frameRate']and pose['identity']['frameCount']==job['frameCount']and l.same(pose['identity']['shotIntervals'],job['shots']),'offline-v3-camera-source-mismatch')
    available=set(pending);candidates=[]
    # First/middle/last per authored shot, as in the prior cold-start planner.
    # This is only a benchmark candidate list, not a calibrated dispatch batch.
    for shot in job['shots']:
        a=shot['firstFrame'];z=shot['endFrameExclusive']-1
        candidates.extend(i for i in sorted({a,(a+z)//2,z})if i in available)
    plan={'schema':HANDOFF_SCHEMA,'sourceProfile':PROFILE,'jobFingerprintSha256':context['jobSha'],'preflightReceiptSha256':context['receiptSha'],'journalSha256':expected_journal_sha,'journalRevision':journal['revision'],'archiveSha256':job['archiveSha256'],'sceneSha256':job['sceneSha256'],'sidecarSha256':job['sidecarSha256'],'poseSetSha256':pose['poseSetSha256'],'settings':job['settings'],'counts':journal['counts'],'frameRate':job['frameRate'],'frameCount':job['frameCount'],'candidateIndices':candidates,'state':'ALL_EXISTING_VERIFIED_NO_ENCODE'if not pending else 'COLD_BENCHMARKS_ONLY_RENDER_BLOCKED',**FLAGS}
    plan_sha=l.hashed(l.canonical(plan));selected=None
    if mode=='benchmark':
        l.need(expected_plan_sha==plan_sha,'offline-v3-handoff-stale')
        l.need(benchmark_index in candidates,'offline-v3-benchmark-not-current')
        row=journal['frames'][benchmark_index];f=pose['frames'][benchmark_index]
        l.need(row['status']=='pending'and row['index']==f['index']and row['shotId']==f['shotId']and row['levelId']==f['levelId']and row['localFrame']==f['localFrame'],'offline-v3-pose-slot')
        selected={'slot':{k:row[k]for k in ('index','shotId','levelId','localFrame','localTimeDenominator','path','receiptPath','width','height')},'pose':f}
    check_idle(root)
    l.need(l.snapshot(frames,receipts,job['frameCount'])==before and l.hashed(l.safe_read(jp,l.JOURNAL_MAX))==expected_journal_sha,'offline-v3-handoff-race')
    check_idle(root)
    result={'terminal':'OFFLINE_V3_COLD_HANDOFF_RENDER_BLOCKED','mode':mode,'plan':plan,'planSha256':plan_sha,'selected':selected,**FLAGS,'scope':'read-only observation, no execution lease or calibrated dispatch; re-scan before consumption'}
    return {**result,'handoffSha256':l.hashed(l.canonical(result))}
