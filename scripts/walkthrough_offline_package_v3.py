#!/usr/bin/env python3
"""Create/verify a private frozen-source offline W5 v3 diagnostic package.

Not the live application's v2 profile. No rendering, encoding, model/native
mutation, producer authentication, execution admission, or source re-labeling.
Only the exact separately verified 1227 historical-30-control is supported.
"""
import argparse
import io
import json
import os
from pathlib import Path
import stat
import struct
import tempfile
import zipfile
import walkthrough_frame_ledger_v1 as l
import walkthrough_package_preflight_v1 as w
import walkthrough_camera_math_v1 as c

PROFILE='offline-source-diagnostic-receipts-v1'
ADMISSION='historical-30-control'
SOURCE_INVENTORY={'files':1227,'sha256':'90cf01fae55280367dec556425183478cda26e2c31b29480014e2116b6127bf6','algorithm':'sorted-src-path-NUL-size-NUL-sha256-LF-v1'}
PROJECT='business-sample-fictional-cafe-morning-light'
PINS={
 'native':'e95789f17a4b1c99762decba0dc460683cb89130fa88758569343e4a370fd2b7',
 'canonical':'540e8848632bf3cd45e7df611b5dc7defd509e32ffb358ffab8bafac4586f098',
 'sidecar':'5da23bda04620c8c09cd69def4f32be74ea65f95ecd66843d2ae18fa657f98a5',
 'scene':'12d92d61afc1c8c19f6066fe8c53d0962a2b109d64d6090bed11275f19313701',
 'producerManifest':'0d13d71a5c649a9fecd15205fc28aaf4c9a7b2d62d7356861feed2099c8735f5',
 'supervisor':'d04e7c8cfaa2a7eb2b9001577fc250108d930c60de8709cc5a1deb0350415a55',
 'worker':'e2319f2b75ced89e57498d017bd9243ff326b88c21ab9280e378564e5e0d8b6f',
}
CAPS={'native':c.NATIVE_MAX,'canonical':c.NATIVE_MAX,'sidecar':w.SIDECAR_MAX,'scene':w.GLB_MAX,'producerManifest':w.MANIFEST_MAX,'supervisor':l.RECEIPT_MAX,'worker':16*1024*1024}
BACKEND={'node':'24.24.0','three':'0.185.1','vitest':'4.1.10','canvas':'0.1.100','nativeBinarySha256':'059a0873c1114a8a59195f6c4bc76eab9c4e928251003cd501b59bc8aaaf3fa0'}
README=('floorplan 動画制作素材（非公開・オフライン参考 v3）\n'
        '保存済みの1227ソース診断結果（Skia CPU）をそのまま格納。ブラウザ・ライブv2とは別系統です。\n'
        'scene.cg.glb: 既存診断GLBの全バイト原本。安定出力プロファイルの追記・変換なし。\n'
        'walkthrough.floorplan-walkthrough.json: 原本に紐づく別カメラ計画（mm、秒、階ローカルFL）。\n'
        'manifest.json: 診断証跡SHA256・ソース・視点・形状ファイル参照。証跡原本との別照合が必要。\n'
        '描画品質・衝突・扉状態・施工未検証。レンダラー・動画・音声・アプリ実行の承認なし。\n').encode()
FLAGS={'rendererAdmission':False,'packageAdmission':False,'videoAdmission':False,'audio':'none','video':'none'}
def exact_inputs(inputs):
    l.need(type(inputs)is dict and set(inputs)==set(PINS),'offline-input-roster')
    for k,raw in inputs.items():
        l.need(type(raw)is bytes and 0<len(raw)<=CAPS[k]and l.hashed(raw)==PINS[k],'offline-pin-'+k)
def artifact(path,raw):
    return {'path':path,'bytes':len(raw),'sha256':l.hashed(raw)}
def manifest(inputs):
    exact_inputs(inputs)
    m=l.strict_json(inputs['producerManifest'],'offline-producer-manifest-json')
    s=l.strict_json(inputs['supervisor'],'offline-supervisor-json')
    r=l.strict_json(inputs['worker'],'offline-worker-json')
    n=l.need
    n(m['admissionId']==s['admissionId']==r['admissionId']==ADMISSION and m['scope']=='source-diagnostic-only','offline-admission')
    n(m['sourceInventory']==s['preflight']['sourceInventory']==s['sourceAfter']==SOURCE_INVENTORY and m['backend']==s['preflight']['backend']==BACKEND,'offline-inventory-backend')
    n(m['native']['sha256']==s['preflight']['nativeSha']==s['verified']['sourceSha']==r['nativeSha']==PINS['native'] and m['native']['canonicalSha256']==s['preflight']['canonicalSha']==s['verified']['canonicalSha']==r['canonicalSha']==PINS['canonical'] and m['native']['projectId']==PROJECT and m['native']['version']==4,'offline-source-receipt')
    n(s['terminal']==s['verified']['terminal']=='OFFLINE_CG_DIAGNOSTIC_PASS_ONLY' and s['workerExit']=={'code':0,'signal':None,'interrupted':None} and r['terminal']=='OFFLINE_NODE_SKIA_SOURCE_EXPORT_DIAGNOSTIC_ONLY','offline-terminal')
    n(s['manifestSha']==PINS['producerManifest'] and s['workerReceiptSha']==PINS['worker'] and s['verified']['outputSha']==r['output']['fileSha']==PINS['scene'] and s['verified']['outputBytes']==r['output']['size']==len(inputs['scene']),'offline-producer-artifact')
    n(all(x[k]is False for x in (s,s['verified'],r)for k in ('rendererAdmission','packageAdmission','videoAdmission')),'offline-admission-flags')
    n(m['policy']=={'levelId':'level_ground','ceilingPolicy':'include-registered','ceilingSurfacePolicy':'none'}and s['verified']['fixtureCount']==30 and s['verified']['assetCount']==12,'offline-policy')
    n(r['sameBackendControl']['rawExact']is False and all(r['sameBackendControl'][k]is True for k in ('logicalPixelsExact','logicalEncodedExact','exactFields','nonImageExact')),'offline-control')
    camera=c.audit(inputs['native'],inputs['canonical'],inputs['sidecar'],PINS['native'],PINS['canonical'],PINS['sidecar'])
    n(camera['terminal']=='SOURCE_CAMERA_MATH_PASS_NO_PACKAGE_ADMISSION'and all(camera[k]is False for k in ('rendererAdmission','packageAdmission','videoAdmission')),'offline-camera-math')
    doc=c.native_source(inputs['native'],inputs['canonical'],PINS['native'],PINS['canonical'])
    plan=l.strict_json(inputs['sidecar'],'offline-sidecar-json')
    n(doc['project']['id']==PROJECT and len(doc['fixtures'])==30 and len(doc['assets'])==12 and doc['ceilings']==[],'offline-native-roster')
    n(len(r['fixtureRows'])==30 and len(r['assetRoster'])==12 and {x['id']for x in r['fixtureRows']}=={x['id']for x in doc['fixtures']} and {x['id']for x in r['assetRoster']}=={x['id']for x in doc['assets']},'offline-receipt-roster')
    cg={**r['cgEvidence'],'importedFixtureCount':30}
    n(w.shape(cg,'version ceilingPolicy registeredCeilingIds includedCeilingIds removedPlanningRows importedFixtureCount')and cg['version']==1 and cg['ceilingPolicy']=='include-registered' and cg['registeredCeilingIds']==cg['includedCeilingIds']==[],'offline-cg-policy')
    zones={x['id']for x in doc['zones']};pairs={(x['zoneId'],x['role'])for x in cg['removedPlanningRows']}
    n(len(pairs)==len(cg['removedPlanningRows'])and all(z in zones and role in ('tint','kind-surface')for z,role in pairs) and {z for z,role in pairs if role=='tint'}==zones,'offline-cg-roster')
    scene=inputs['scene'];n(len(scene)>=28,'offline-glb')
    json_len=struct.unpack_from('<I',scene,12)[0];n(0<json_len<=len(scene)-28,'offline-glb')
    file={**artifact('scene.cg.glb',scene),'jsonChunkSha256':l.hashed(scene[20:20+json_len]),'binChunkSha256':l.hashed(scene[28+json_len:])}
    coords=camera['identity']['coordinates'];levels={x['id']:x['elevationM']for x in coords['levels']}
    # Reuse the strict structural checker without modifying/adding the live v2
    # binarySerializationPolicy. Actual immutable raw bytes are the scope here.
    counts=w.glb_structure(scene,cg,levels,file)
    n(counts['importedFixtureCount']==30 and counts['nodes']==r['output']['nodes']and counts['meshes']==r['output']['meshes']and counts['accessors']==r['output']['accessors']and counts['logicalImages']==r['output']['imageCount'],'offline-structural-receipt')
    source=camera['identity']['source'];w.source(source,PINS['canonical'],PROJECT)
    summary=c.plan_summary(plan);schedule,framecount=w.plan_schedule(plan,summary,levels,PINS['canonical'],PROJECT)
    n(camera['identity']['shotIntervals']==schedule and framecount==camera['identity']['frameCount']==312,'offline-camera-schedule')
    return {'app':'floorplan-walkthrough-production-package','version':3,'scope':'private-offline-diagnostic-input-only','provenance':PROFILE,'source':source,
            'offlineProducer':{'admissionId':ADMISSION,'sourceInventory':SOURCE_INVENTORY,'backend':BACKEND,'producerManifestSha256':PINS['producerManifest'],'supervisorReceiptSha256':PINS['supervisor'],'workerReceiptSha256':PINS['worker'],'nativeRawSha256':PINS['native'],'rawSerialization':'frozen-existing-offline-diagnostic-bytes-no-stable-export-profile','fixtureCount':30,'assetCount':12,'priorBackendRawExact':False,'priorBackendLogicalPixelsAndNonImageExact':True},
            'cg':cg,'coordinates':coords,'plan':summary,'frameCount':framecount,'shotIntervals':schedule,'cameraSourceMathPoseSetSha256':camera['poseSetSha256'],'structuralCounts':counts,
            'files':{'scene':file,'sidecar':artifact('walkthrough.floorplan-walkthrough.json',inputs['sidecar']),'readme':artifact('README.txt',README)},'limitations':{'collision':'not-assessed','doorState':'not-assessed','geometryQuality':'not-assessed','renderQuality':'not-assessed','producerAuthentication':'offline-exact-known-diagnostic-receipts-only','liveV2Compatibility':False,**FLAGS},**FLAGS}
def zip_bytes(files):
    l.need(list(files)==w.NAMES,'offline-zip-roster')
    stream=io.BytesIO()
    with zipfile.ZipFile(stream,'w',compression=zipfile.ZIP_STORED,allowZip64=False)as z:
        for name,data in files.items():
            i=zipfile.ZipInfo(name,(1980,1,1,0,0,0));i.create_system=3;i.external_attr=(stat.S_IFREG|0o644)<<16;i.compress_type=zipfile.ZIP_STORED
            z.writestr(i,data)
    raw=stream.getvalue()
    l.need(w.zip_members(raw)==files,'offline-zip-roundtrip')
    return raw
def create(inputs):
    m=manifest(inputs)
    files=dict(zip(w.NAMES,[l.canonical(m),inputs['scene'],inputs['sidecar'],README]))
    raw=zip_bytes(files)
    return raw,m
def verify(raw,inputs):
    # External exact receipts/source required, not trust in package metadata.
    files=w.zip_members(raw);m=l.strict_json(files['manifest.json'],'offline-package-manifest-json')
    l.need(type(m)is dict and m.get('version')==3 and m.get('provenance')==PROFILE,'offline-package-profile')
    expected=manifest(inputs)
    l.need(l.same(m,expected)and files['scene.cg.glb']==inputs['scene']and files['walkthrough.floorplan-walkthrough.json']==inputs['sidecar']and files['README.txt']==README,'offline-package-content')
    l.need(raw==zip_bytes(dict(zip(w.NAMES,[l.canonical(expected),inputs['scene'],inputs['sidecar'],README]))),'offline-package-reproducibility')
    return expected
def exclusive_output(path,raw):
    path=Path(os.path.abspath(path));parent=l.directory(path.parent)
    l.need(not path.exists()and not path.is_symlink(),'offline-output-exists')
    fd,tmp=tempfile.mkstemp(prefix='.offline-package-v3-',suffix='.tmp',dir=parent)
    try:
        with os.fdopen(fd,'wb')as f:f.write(raw);f.flush();os.fsync(f.fileno())
        os.link(tmp,path)  # atomic exclusive final publication; no overwrite
        if hasattr(os,'O_DIRECTORY'):
            dfd=os.open(parent,os.O_RDONLY|os.O_DIRECTORY)
            try:os.fsync(dfd)
            finally:os.close(dfd)
    finally:os.unlink(tmp)

def main(argv=None):
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--mode',choices=['build','verify'],required=True)
    for k in ('native','canonical','sidecar','scene','producer-manifest','supervisor','worker','package'):
        p.add_argument('--'+k,type=Path,required=True)
    p.add_argument('--expected-native-sha256',required=True);p.add_argument('--expected-source-sha256',required=True);p.add_argument('--expected-sidecar-sha256',required=True);p.add_argument('--expected-scene-sha256',required=True)
    a=p.parse_args(argv)
    try:
        l.need((a.expected_native_sha256,a.expected_source_sha256,a.expected_sidecar_sha256,a.expected_scene_sha256)==(PINS['native'],PINS['canonical'],PINS['sidecar'],PINS['scene']),'offline-external-pins')
        paths={k:getattr(a,'producer_manifest'if k=='producerManifest'else k)for k in PINS}
        inputs={k:l.safe_read(path,CAPS[k])for k,path in paths.items()}
        if a.mode=='build':
            raw,m=create(inputs);verify(raw,inputs);exclusive_output(a.package,raw)
        else:raw=l.safe_read(a.package,w.ARCHIVE_MAX);m=verify(raw,inputs)
        print(json.dumps({'terminal':'OFFLINE_V3_PACKAGE_CREATED_RENDER_BLOCKED'if a.mode=='build'else 'OFFLINE_V3_PACKAGE_VERIFIED_RENDER_BLOCKED','archiveSha256':l.hashed(raw),'archiveBytes':len(raw),'manifestSha256':l.hashed(l.canonical(m)),'source':m['source'],'frameCount':m['frameCount'],'structuralCounts':m['structuralCounts'],**FLAGS},ensure_ascii=False));return 0
    except (l.Hold,w.Hold,c.Hold)as e:issue=str(e)
    except (OSError,ValueError,TypeError,KeyError,IndexError,OverflowError,RecursionError,struct.error):issue='malformed-or-unreadable-input'
    print(json.dumps({'terminal':'HOLD','issue':issue,**FLAGS}));return 1
if __name__=='__main__':raise SystemExit(main())
