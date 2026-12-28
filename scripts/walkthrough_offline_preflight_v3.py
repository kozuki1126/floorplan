#!/usr/bin/env python3
"""Read-only preflight adapter for the separate frozen offline W5 v3 profile.

Not compatible with the live-v2 job admission. Never render, dispatch, encode,
modify a journal, accept stale producer data, or mint execution authorization.
"""
import argparse
import json
from pathlib import Path
import struct
import walkthrough_offline_package_v3 as v
import walkthrough_frame_ledger_v1 as l
import walkthrough_package_preflight_v1 as w
import walkthrough_camera_math_v1 as c

JOB_SCHEMA='floorplan-offline-v3-blocked-job-fingerprint-v1'
RECEIPT_TERMINAL='OFFLINE_V3_PREFLIGHT_PASS_RENDER_BLOCKED'
SETTINGS_PROFILE='planned-blender-cycles-offline-v3-not-admitted'
RANGE_SEMANTICS='zero-based half-open; local shot time=localFrame/frameRate; hard cuts; no camera interpolation across shots'
GATES=['frozen offline diagnostic producer only; not current live project or authenticated live request',
       'offline v3 ledger/handoff profile not yet admitted','collision','door-state','geometry-quality','render-quality','renderer execution admission']
FLAGS={'rendererAdmission':False,'packageAdmission':False,'videoAdmission':False,'audio':'none','video':'none'}

def validate_settings(settings,aspect=None):
    n=l.need
    n(l.shape(settings,'width height samples profile')and settings['profile']==SETTINGS_PROFILE and l.int_ok(settings['width'],320,3840)and l.int_ok(settings['height'],180,2160)and l.int_ok(settings['samples'],1,4096),'offline-v3-settings')
    if aspect is not None:
        n(l.shape(aspect,'width height')and l.int_ok(aspect['width'],1,64)and l.int_ok(aspect['height'],1,64)and settings['width']*aspect['height']==settings['height']*aspect['width'],'offline-v3-aspect')
    return settings

def preflight(archive,expected_archive_sha,inputs,settings):
    validate_settings(settings)
    l.need(type(archive)is bytes and 0<len(archive)<=w.ARCHIVE_MAX and l.sha_ok(expected_archive_sha)and l.hashed(archive)==expected_archive_sha,'offline-v3-archive-pin')
    # v3 verification requires externally pinned producer manifest, supervisor
    # and worker receipts, native/canonical bytes, sidecar and exact scene;
    # it recomputes the complete deterministic package. No v2 re-label.
    m=v.verify(archive,inputs)
    validate_settings(settings,m['plan']['aspect'])
    archive_members=w.zip_members(archive)
    l.need(m['version']==3 and m['provenance']==v.PROFILE and all(m[k]is False for k in ('rendererAdmission','packageAdmission','videoAdmission')) and 'binarySerializationPolicy'not in m['cg'],'offline-v3-profile')
    frame_count=m['frameCount'];fps=m['plan']['frameRate'];shots=m['shotIntervals']
    l.need(l.int_ok(fps,1,60)and l.int_ok(frame_count,1,min(l.MAX_FRAMES,600*fps))and shots and shots[0]['firstFrame']==0 and shots[-1]['endFrameExclusive']==frame_count,'offline-v3-frame-range')
    job={'schema':JOB_SCHEMA,'source':m['source'],'offlineProducer':m['offlineProducer'],'archiveSha256':expected_archive_sha,
         'manifestSha256':l.hashed(archive_members['manifest.json']),'sceneSha256':m['files']['scene']['sha256'],'sidecarSha256':m['files']['sidecar']['sha256'],'readmeSha256':m['files']['readme']['sha256'],
         'coordinates':m['coordinates'],'cg':m['cg'],'settings':dict(settings),'cameraSourceMathPoseSetSha256':m['cameraSourceMathPoseSetSha256'],
         'frameRate':fps,'frameCount':frame_count,'frameRange':[0,frame_count],'frameRangeSemantics':RANGE_SEMANTICS,'shots':shots,**FLAGS}
    # Reuse the existing pure frame slot format, not its live-v2 admission.
    specs=list(l.specs(job))
    l.need(len(specs)==frame_count and all(sp['index']==i for i,sp in enumerate(specs)),'offline-v3-slot-coverage')
    return {'terminal':RECEIPT_TERMINAL,'scope':'separate offline v3 preflight and frame-slot identity only; no live-v2 admission or runner access',
            'jobFingerprintSha256':l.hashed(l.canonical(job)),'job':job,'structuralCounts':m['structuralCounts'],'slotSpecsSha256':l.hashed(l.canonical(specs)),'remainingGates':list(GATES),**FLAGS}

def job_from_receipt(raw,expected_receipt_sha,expected_job_sha,archive,expected_archive_sha,inputs,settings):
    # Unlike the historical v2 parser, this version requires the actual frozen
    # source/package/receipt inputs every time. No receipt-only shortcut.
    l.need(type(raw)is bytes and 0<len(raw)<=l.RECEIPT_MAX and l.sha_ok(expected_receipt_sha)and l.hashed(raw)==expected_receipt_sha and l.sha_ok(expected_job_sha),'offline-v3-receipt-pin')
    received=l.strict_json(raw,'offline-v3-receipt-json')
    l.need(type(received)is dict and received.get('terminal')==RECEIPT_TERMINAL and received.get('jobFingerprintSha256')==expected_job_sha,'offline-v3-receipt-profile')
    current=preflight(archive,expected_archive_sha,inputs,settings)
    l.need(current['jobFingerprintSha256']==expected_job_sha and l.same(received,current),'offline-v3-receipt-source-mismatch')
    return current['job']

def main(argv=None):
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--mode',choices=['preflight','verify-receipt'],required=True)
    for k in ('native','canonical','sidecar','scene','producer-manifest','supervisor','worker','package'):
        p.add_argument('--'+k,type=Path,required=True)
    for k in ('native','source','sidecar','scene','archive'):
        p.add_argument('--expected-'+k+'-sha256',required=True)
    p.add_argument('--width',type=int,required=True);p.add_argument('--height',type=int,required=True);p.add_argument('--samples',type=int,required=True)
    p.add_argument('--receipt',type=Path);p.add_argument('--expected-receipt-sha256');p.add_argument('--expected-job-fingerprint')
    a=p.parse_args(argv)
    try:
        need=(a.receipt is not None,a.expected_receipt_sha256 is not None,a.expected_job_fingerprint is not None)
        l.need(all(need)if a.mode=='verify-receipt'else not any(need),'offline-v3-receipt-mode')
        l.need((a.expected_native_sha256,a.expected_source_sha256,a.expected_sidecar_sha256,a.expected_scene_sha256)==(v.PINS['native'],v.PINS['canonical'],v.PINS['sidecar'],v.PINS['scene']),'offline-v3-external-pins')
        paths={k:getattr(a,'producer_manifest'if k=='producerManifest'else k)for k in v.PINS}
        inputs={k:l.safe_read(path,v.CAPS[k])for k,path in paths.items()};archive=l.safe_read(a.package,w.ARCHIVE_MAX)
        settings={'width':a.width,'height':a.height,'samples':a.samples,'profile':SETTINGS_PROFILE}
        if a.mode=='preflight':
            result=preflight(archive,a.expected_archive_sha256,inputs,settings)
        else:
            job=job_from_receipt(l.safe_read(a.receipt,l.RECEIPT_MAX),a.expected_receipt_sha256,a.expected_job_fingerprint,archive,a.expected_archive_sha256,inputs,settings)
            result={'terminal':'OFFLINE_V3_PREFLIGHT_RECEIPT_REVERIFIED_RENDER_BLOCKED','jobFingerprintSha256':a.expected_job_fingerprint,'receiptSha256':a.expected_receipt_sha256,'frameCount':job['frameCount'],'slotSpecsSha256':l.hashed(l.canonical(list(l.specs(job)))),**FLAGS}
        print(json.dumps(result,ensure_ascii=False,separators=(',',':'),allow_nan=False));return 0
    except (l.Hold,w.Hold,c.Hold)as e:issue=str(e)
    except (OSError,ValueError,TypeError,KeyError,IndexError,OverflowError,RecursionError,ArithmeticError,struct.error):issue='malformed-or-unreadable-input'
    print(json.dumps({'terminal':'HOLD','issue':issue,**FLAGS}));return 1
if __name__=='__main__':raise SystemExit(main())
