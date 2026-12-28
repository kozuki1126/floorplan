#!/usr/bin/env python3
"""Read-only W5 batch/benchmark handoff for already declared offline artifacts.

No renderer, subprocess, file writes, recovery mutation, execution lease,
collision/quality approval, encoding, or video admission. Explicit fresh scan
and exact source/job/dispatch pins are required for a selected handoff.
"""
import argparse
import json
from pathlib import Path
import struct
import walkthrough_frame_ledger_v1 as ledger
import walkthrough_package_preflight_v1 as preflight
import walkthrough_camera_math_v1 as camera
import walkthrough_dispatch_plan_v1 as dispatch

SCHEMA='floorplan-blocked-batch-handoff-v1'
MAX_POLICY=64*1024
MAX_CALIBRATION=256*1024

def pinned_json(raw,expected,limit,code):
    ledger.need(type(raw)is bytes and 0<len(raw)<=limit and ledger.sha_ok(expected) and ledger.hashed(raw)==expected,code)
    return ledger.strict_json(raw,code)

def check_unlocked(root):
    # Do not create/acquire the ledger's cooperative lock here: no writes.
    # A handoff is not an execution lease, and a later writer can invalidate it.
    try:(root/'.frame-ledger.lock').lstat()
    except FileNotFoundError:return
    raise ledger.Hold('journal-locked')

def fresh_snapshot(root,journal,expected):
    ledger.need(ledger.sha_ok(expected),'journal-sha')
    check_unlocked(root)
    jp=root/'ledger.json'
    ledger.need(ledger.hashed(ledger.safe_read(jp,ledger.JOURNAL_MAX))==expected,'journal-stale')
    frames=ledger.directory(root/'frames');receipts=ledger.directory(root/'receipts')
    before=ledger.snapshot(frames,receipts,journal['job']['frameCount'])
    for row in journal['frames']:
        i=row['index'];status=row['status']
        if status=='pending':
            ledger.need(('png',i)not in before and ('json',i)not in before,'pending-slot-changed-rescan')
        elif status=='verified':
            ledger.need(('png',i)in before and ('json',i)in before,'verified-slot-missing-rescan')
            acc=row['accepted']
            # The original ledger already structurally decoded these accepted
            # exact bytes. Require the current raw pair (including receipt) to
            # match exactly; never re-accept a changed PNG or receipt here.
            png=ledger.safe_read(root/row['path'],ledger.PNG_MAX)
            rr=ledger.safe_read(root/row['receiptPath'],ledger.RECEIPT_MAX)
            ledger.need(len(png)==acc['fileBytes'] and ledger.hashed(png)==acc['fileSha256'] and ledger.hashed(rr)==acc['receiptSha256'],'verified-slot-changed-rescan')
        else:
            raise ledger.Hold('missing-or-failed-preserve-receipts')
    return frames,receipts,before

def verify_after(root,frames,receipts,before,journal,expected):
    check_unlocked(root)
    ledger.need(ledger.directory(root/'frames')==frames and ledger.directory(root/'receipts')==receipts,'directory-changed-rescan')
    ledger.need(ledger.snapshot(frames,receipts,journal['job']['frameCount'])==before,'frame-directory-changed-rescan')
    ledger.need(ledger.hashed(ledger.safe_read(root/'ledger.json',ledger.JOURNAL_MAX))==expected,'journal-stale')
    check_unlocked(root)

def handoff(root,package_raw,scene_raw,native_raw,canonical_raw,sidecar_raw,
            preflight_raw,expected_preflight_sha,expected_job_sha,expected_journal_sha,
            expected_native_sha,expected_source_sha,expected_sidecar_sha,
            policy_raw,expected_policy_sha,calibration_raw=None,expected_calibration_sha=None,
            mode='describe',expected_dispatch_sha=None,batch_sha=None,benchmark_index=None):
    n=ledger.need
    n(mode in ('describe','batch','benchmark'),'handoff-mode')
    n((mode=='describe' and expected_dispatch_sha is None and batch_sha is None and benchmark_index is None)
      or (mode=='batch'and ledger.sha_ok(expected_dispatch_sha)and ledger.sha_ok(batch_sha)and benchmark_index is None)
      or (mode=='benchmark'and ledger.sha_ok(expected_dispatch_sha)and batch_sha is None and ledger.int_ok(benchmark_index,0,ledger.MAX_FRAMES-1)),'handoff-selector')
    policy=pinned_json(policy_raw,expected_policy_sha,MAX_POLICY,'policy-sha-or-json')
    n((calibration_raw is None)==(expected_calibration_sha is None),'calibration-pair')
    cal=pinned_json(calibration_raw,expected_calibration_sha,MAX_CALIBRATION,'calibration-sha-or-json') if calibration_raw is not None else None
    job=ledger.job_from_receipt(preflight_raw,expected_preflight_sha,expected_job_sha)
    n(job['source']['sha256']==expected_source_sha and job['sidecarSha256']==expected_sidecar_sha,'handoff-source')
    n(0<len(package_raw)<=preflight.ARCHIVE_MAX and 0<len(scene_raw)<=preflight.GLB_MAX and ledger.hashed(package_raw)==job['archiveSha256']and ledger.hashed(scene_raw)==job['sceneSha256'],'handoff-artifact')
    # Recompute structural preflight against actual supplied bytes, not just
    # caller-provided receipt JSON or a mutable path's remembered hash.
    regenerated=preflight.preflight(package_raw,scene_raw,expected_source_sha,job['source']['projectId'],job['settings'])
    n(ledger.same(regenerated,ledger.strict_json(preflight_raw,'preflight-json')),'preflight-current-mismatch')
    root=ledger.directory(root);check_unlocked(root)
    jr=ledger.safe_read(root/'ledger.json',ledger.JOURNAL_MAX)
    n(ledger.sha_ok(expected_journal_sha)and ledger.hashed(jr)==expected_journal_sha,'journal-stale')
    journal=ledger.validate_journal(jr,job,expected_job_sha,expected_preflight_sha)
    n(not journal['cancelled'],'journal-cancelled')
    frames,receipts,before=fresh_snapshot(root,journal,expected_journal_sha)
    poses=camera.audit(native_raw,canonical_raw,sidecar_raw,expected_native_sha,expected_source_sha,expected_sidecar_sha,preflight_raw,expected_preflight_sha,expected_job_sha)
    plan=dispatch.plan(preflight_raw,expected_preflight_sha,expected_job_sha,jr,expected_journal_sha,poses['identity']['source'],job['sceneSha256'],expected_sidecar_sha,policy,cal)
    selected=[];assignment=None
    if mode!='describe':
        n(plan['dispatchPlanSha256']==expected_dispatch_sha,'dispatch-stale')
        if mode=='batch':
            n(plan['state']=='PLANNED_BLOCKED','dispatch-not-planned')
            matches=[b for b in plan['batches']if b['batchSha256']==batch_sha]
            n(len(matches)==1,'batch-not-current')
            assignment=matches[0];selected=assignment['frameIndices']
        else:
            n(plan['reason']=='calibration-unavailable'and benchmark_index in plan['benchmarkCandidateIndices'],'benchmark-not-current')
            selected=[benchmark_index]
            assignment={'kind':'cold-start-single-frame-observation','frameIndex':benchmark_index}
    rows=[]
    for i in selected:
        slot=journal['frames'][i];pose=poses['frames'][i]
        n(slot['status']=='pending'and slot['index']==pose['index']and slot['shotId']==pose['shotId']and slot['levelId']==pose['levelId']and slot['localFrame']==pose['localFrame'],'pose-slot-mismatch')
        rows.append({'slot':{k:slot[k]for k in ('index','shotId','levelId','localFrame','localTimeDenominator','path','receiptPath','width','height')},'pose':pose})
    verify_after(root,frames,receipts,before,journal,expected_journal_sha)
    body={'schema':SCHEMA,'terminal':'DESCRIBED_RENDER_BLOCKED'if mode=='describe'else 'HANDOFF_RENDER_BLOCKED','mode':mode,
          'source':job['source'],'nativeRawSha256':expected_native_sha,'archiveSha256':job['archiveSha256'],'sceneSha256':job['sceneSha256'],'sidecarSha256':job['sidecarSha256'],
          'preflightReceiptSha256':expected_preflight_sha,'jobFingerprintSha256':expected_job_sha,'journalSha256':expected_journal_sha,'journalRevision':journal['revision'],'poseSetSha256':poses['poseSetSha256'],
          'policyRawSha256':expected_policy_sha,'calibrationRawSha256':expected_calibration_sha,'dispatchPlanSha256':plan['dispatchPlanSha256'],'dispatchState':plan['state'],'dispatchReason':plan['reason'],
          'frameRate':job['frameRate'],'frameCount':job['frameCount'],'counts':journal['counts'],'settings':job['settings'],'rendererReceiptSha256':plan['rendererReceiptSha256'],'remainingGates':regenerated['remainingGates'],
          'availableBatches':plan['batches']if mode=='describe'else [],'benchmarkCandidateIndices':plan['benchmarkCandidateIndices']if mode=='describe'else [],
          'assignment':assignment,'frames':rows,'rendererAdmission':False,'videoAdmission':False,'packageAdmission':False,'audio':'none','video':'none',
          'scope':'read-only observed local snapshot and source camera handoff; not an execution lease, authenticated producer, collision/quality assessment, or authorization; re-scan before any consumption'}
    return {**body,'handoffSha256':ledger.hashed(ledger.canonical(body))}

def main(argv=None):
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--mode',choices=['describe','batch','benchmark'],required=True)
    for name in ('root','package','scene','native-json','canonical-source-json','sidecar','preflight','policy'):
        p.add_argument('--'+name,type=Path,required=True)
    for name in ('preflight-sha256','job-fingerprint','journal-sha256','native-json-sha256','source-sha256','sidecar-sha256','policy-sha256'):
        p.add_argument('--expected-'+name,required=True)
    p.add_argument('--calibration',type=Path);p.add_argument('--expected-calibration-sha256')
    p.add_argument('--expected-dispatch-plan-sha256');p.add_argument('--batch-sha256');p.add_argument('--benchmark-index',type=int)
    a=p.parse_args(argv)
    try:
        ledger.need((a.calibration is None)==(a.expected_calibration_sha256 is None),'calibration-pair')
        read=ledger.safe_read
        out=handoff(a.root,read(a.package,preflight.ARCHIVE_MAX),read(a.scene,preflight.GLB_MAX),read(a.native_json,camera.NATIVE_MAX),read(a.canonical_source_json,camera.NATIVE_MAX),read(a.sidecar,preflight.SIDECAR_MAX),read(a.preflight,ledger.RECEIPT_MAX),a.expected_preflight_sha256,a.expected_job_fingerprint,a.expected_journal_sha256,a.expected_native_json_sha256,a.expected_source_sha256,a.expected_sidecar_sha256,read(a.policy,MAX_POLICY),a.expected_policy_sha256,read(a.calibration,MAX_CALIBRATION)if a.calibration else None,a.expected_calibration_sha256,a.mode,a.expected_dispatch_plan_sha256,a.batch_sha256,a.benchmark_index)
        print(json.dumps(out,ensure_ascii=False,separators=(',',':'),allow_nan=False));return 0
    except (ledger.Hold,preflight.Hold,camera.Hold) as e:issue=str(e)
    except (OSError,ValueError,TypeError,KeyError,IndexError,OverflowError,RecursionError,ArithmeticError,struct.error):issue='malformed-or-unreadable-input'
    print(json.dumps({'terminal':'HOLD','issue':issue,'rendererAdmission':False,'videoAdmission':False,'packageAdmission':False,'audio':'none','video':'none'}));return 1
if __name__=='__main__':raise SystemExit(main())
