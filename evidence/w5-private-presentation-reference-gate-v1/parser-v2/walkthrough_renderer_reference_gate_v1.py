#!/usr/bin/env python3
"""Dormant W5 private presentation reference gate; no renderer launch, source or output mutation."""
import hashlib,json
from pathlib import Path
import walkthrough_renderer_image_alias_v1 as rimg
import walkthrough_private_v4_job as v4
import walkthrough_frame_ledger_v1 as ledger
H=lambda b:hashlib.sha256(b).hexdigest()
assert H(Path(rimg.__file__).read_bytes())=='c6542bbd38dc2427d8dd1e9fe31b69e7f45c45c2ec79fb04235b6faf4b470239'
assert H(Path(v4.__file__).read_bytes())=='bdb744694a53514e7cbe3de93ddf22f88c506a7c917f7e048c8cb64d5f5253fa'
assert H(Path(ledger.__file__).read_bytes())=='32c3fd9daf0eff7a8b98fd445c8e380b083c8ac30766eee0e33a4797561c758a'
if not __debug__:raise RuntimeError('private reference gate requires strict guards')
SCHEMA='floorplan-private-presentation-reference-v1'
MODE='private-source-qualification-only'
MUGI_RAW='c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09'
MUGI_ALIAS='ea741c8af100e2380d3704893445f1f9d9e3173d3e0207f74ecd45ca92b8264e'
MUGI_ARCHIVE='4731388b5216fdbea6ecd4a4b6afc2e5ccc48efc6c9e7953c5bd1e3b94ee83d7'
MUGI_SOURCE={'projectId':'fictional-bakery-mugi-20261227','documentVersion':4,'profile':'native-v4-scene-no-view-time-sha256-v1','sha256':'2bb505687985b92e123b47481fb919fc1ac0b2ba77073f4950d8b53451a515a7'}
PROOFS={
 'static':('d900f0210cd5e9a3a099c690e28619efac7c83bd82310be59b35b43ff575cf76','RENDERER_IMAGE_ALIAS_REFERENCE_READY_ONLY',65536),
 'import':('ca75563800cc65457bbac0f99dc18ba036ba911dc789b3d9d29aadbf1b3f0bfc','PASS_RENDER_IMAGE_ALIAS_ACTUAL_IMPORT_LOCAL_MEMORY_ONLY',65536),
 'external':('9ba49201dcce866f9495cc06592e6966e9ebb103c86c2dd4329c60fb03979b77','PASS_EXTERNAL_AND_INTERNAL_LOCAL_MEMORY_ONLY',65536),
 'fixedStill':('865e95747b2a80262590551b995a64cca956bd70b4a278f56a83c8cd3ccaae3a','PASS_RIMG_FIXED_SALES_ALIAS_ACTUAL_STILL_PIXEL_EXACT_ONLY',65536),
 'fixedStillArm':('acb7d8977485432b2beae3dab682987bd374b03d378d5a9e7ffee57b141403eb','CAPTURED_RIMG_FIXED_SALES_ALIAS_STILL_PENDING_COMPARE',65536),
}
FLAGS={'rendererAdmission':False,'packageAdmission':False,'videoAdmission':False,'nativeMutation':False,'qualityAdmission':False,'browserAdmission':False,'publicAdmission':False,'frameDispatchAllowed':False,'audio':'none','video':'none'}
def need(v,c):ledger.need(v,c)
STATIC_NDJSON_V1_EXPECTED=[{"cachePolicy":"call-local; immutable output; no retained cache or source disposal","candidateBytes":10601160,"candidateImageRows":16,"candidateSHA":"ea741c8af100e2380d3704893445f1f9d9e3173d3e0207f74ecd45ca92b8264e","enabled":True,"materialCount":273,"materialSlotWrapperSamplerUVUnchanged":True,"nativeAdmission":False,"nonImageJSONExact":True,"originalImageIndexTotals":{"encodedBytes":19222812,"fullMipRgbaBytes":130721988,"rgbaBytes":98041856},"originalImageRows":365,"rendererAdmission":False,"scope":"structural renderer-only reference; theoretical RGBA cost; no renderer/public/native/video admission","sourceAdmissionScope":"MUGI_BL039_RIMG1","sourceBINExact":True,"sourceBytes":10616772,"sourceSHA":"c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09","terminal":"RENDERER_IMAGE_ALIAS_REFERENCE_READY_ONLY","textureWrapperCount":367,"uniqueResourceTotals":{"encodedBytes":1483332,"fullMipRgbaBytes":8738112,"rgbaBytes":6553600},"videoAdmission":False},{"cachePolicy":"call-local; immutable output; no retained cache or source disposal","candidateBytes":12959680,"candidateImageRows":19,"candidateSHA":"1620cde65d016947df9df24cb8c11fae547c5c11cbd777ebe5ffe9c1a1784758","enabled":True,"materialCount":370,"materialSlotWrapperSamplerUVUnchanged":True,"nativeAdmission":False,"nonImageJSONExact":True,"originalImageIndexTotals":{"encodedBytes":1490048,"fullMipRgbaBytes":9459012,"rgbaBytes":7094272},"originalImageRows":19,"rendererAdmission":False,"scope":"structural renderer-only reference; theoretical RGBA cost; no renderer/public/native/video admission","sourceAdmissionScope":"HIBIKI_RIMG1_NOOP","sourceBINExact":True,"sourceBytes":12959680,"sourceSHA":"1620cde65d016947df9df24cb8c11fae547c5c11cbd777ebe5ffe9c1a1784758","terminal":"RENDERER_IMAGE_ALIAS_REFERENCE_READY_ONLY","textureWrapperCount":567,"uniqueResourceTotals":{"encodedBytes":1490048,"fullMipRgbaBytes":9459012,"rgbaBytes":7094272},"videoAdmission":False}]
def parse_static_ndjson_v1(raw):
 # Historical exact source qualification artifact is TWO NDJSON records:
 # MUGI derivative first and HIBIKI byte-exact no-op second. No other format,
 # order, terminal, source, scope, or record count is accepted.
 need(type(raw)is bytes and H(raw)==PROOFS['static'][0],'reference-proof-pin-static')
 need(raw.endswith(b'\\n') and raw.count(b'\\n')==2 and b'\\r' not in raw,'reference-static-ndjson-v1-framing')
 rows=raw[:-1].split(b'\\n');need(len(rows)==2 and all(rows),'reference-static-ndjson-v1-count')
 parsed=[ledger.strict_json(x,'reference-static-ndjson-v1-json-'+str(i))for i,x in enumerate(rows)]
 need(all(type(x)is dict for x in parsed)and ledger.same(parsed,STATIC_NDJSON_V1_EXPECTED),'reference-static-ndjson-v1-records')
 # Both full records have been validated; only MUGI is eligible in this V4 gate.
 return parsed[0]
def proof_set(proofs):
 need(type(proofs)is dict and set(proofs)==set(PROOFS),'reference-proof-roster')
 out={}
 for name,(pin,terminal,cap)in PROOFS.items():
  b=proofs[name];need(type(b)is bytes and 0<len(b)<=cap and H(b)==pin,'reference-proof-pin-'+name)
  x=parse_static_ndjson_v1(b)if name=='static'else ledger.strict_json(b,'reference-proof-json-'+name);need(type(x)is dict and x.get('terminal')==terminal,'reference-proof-terminal-'+name);out[name]=x
 a=out['static'];need(a['sourceSHA']==MUGI_RAW and a['candidateSHA']==MUGI_ALIAS and a['originalImageRows']==365 and a['candidateImageRows']==16 and a['textureWrapperCount']==367 and all(a[k]is True for k in ('sourceBINExact','nonImageJSONExact','materialSlotWrapperSamplerUVUnchanged')),'reference-static')
 i=out['import'];e=out['external'];need(i['actualGeometryMaterialPixelsExact']is True and i['memoryBenefit']is True and i['imageObjects']==e['imageObjects']==[365,16,365]and i['memoryDecision']['actualPeakRssKiB']==e['externalPeakRssKiB']==e['internalPeakRssKiB']==[540092,406328,540116]and e['minimumObservedGainKiB']==133764 and i['memoryDecision']['minimumObservedGainKiB']==133764>=e['requiredMarginKiB'],'reference-import-memory')
 f=out['fixedStill'];arm=out['fixedStillArm'];need(f['actualGeometryCameraMasksExact']is True and f['allDecodedRGBAAndNonTimingChunksExact']is True and len(f['actualImages'])==3 and {x['decodedRGBASHA']for x in f['actualImages']}=={'de8b408ab658aaaf65f1dcb7de1b72ad06980dac82e69a783976760eba38f3d7'}and f['receipts'][1]==H(proofs['fixedStillArm'])and arm['arm']=='B' and arm['rawSHA']==MUGI_ALIAS and arm['pngSHA']==f['actualImages'][1]['fileSHA'],'reference-fixed-still')
 return out
def prepare(scene_raw,*,mode='off',inputs=None,pins=None,settings=None,expected_job_sha=None,expected_frame_manifest_sha=None,proofs=None):
 # Default does not recompute anything, produce a receipt or modify the ordinary source.
 need(type(scene_raw)is bytes and mode in ('off',MODE),'reference-mode')
 if mode=='off':
  need(all(v is None for v in (inputs,pins,settings,expected_job_sha,expected_frame_manifest_sha,proofs)),'reference-off-no-extra')
  return scene_raw,None
 need(H(scene_raw)==MUGI_RAW,'reference-unqualified-scene') # East/FOS/HIBIKI cannot be accidentally admitted here.
 need(ledger.sha_ok(expected_job_sha)and ledger.sha_ok(expected_frame_manifest_sha),'reference-current-job-pins')
 p=v4.preflight(inputs,pins,settings)
 need(p['terminal']=='PASS_PRIVATE_V4_JOB_FRAME_IDENTITY_ONLY_RENDER_BLOCKED'and p['jobFingerprintSha256']==expected_job_sha and p['frameManifestSha256']==expected_frame_manifest_sha,'reference-stale-job')
 j=p['job'];need(j['archiveSha256']==MUGI_ARCHIVE and j['sceneSha256']==MUGI_RAW and ledger.same(j['source'],MUGI_SOURCE)and j['rendererAdmission']is False and j['videoAdmission']is False,'reference-source-authority')
 # Re-read original scene from independently verified archive, never replace scene.cg.glb.
 need(v4.exact_zip(inputs['archive'])['scene.cg.glb']==scene_raw,'reference-original-archive-scene')
 proof=proof_set(proofs);out,static=rimg.prepare_renderer_reference(scene_raw,enabled=True,expected_source_sha=MUGI_RAW)
 need(H(out)==MUGI_ALIAS and static['candidateSHA']==MUGI_ALIAS and static['sourceBINExact'] and static['nonImageJSONExact'] and static['materialSlotWrapperSamplerUVUnchanged'],'reference-derived-bytes')
 body={'schema':SCHEMA,'terminal':'PRIVATE_PRESENTATION_REFERENCE_READY_RENDER_BLOCKED','mode':mode,'jobFingerprintSha256':expected_job_sha,'frameManifestSha256':expected_frame_manifest_sha,'source':j['source'],'archiveSha256':j['archiveSha256'],'sceneSha256':MUGI_RAW,'sidecarSha256':j['sidecarSha256'],'poseSetSha256':j['poseSetSha256'],'settings':j['settings'],'reference':{'kind':'private-import-only-image-alias','sha256':MUGI_ALIAS,'bytes':len(out),'sourceSha256':MUGI_RAW},'proofs':{k:H(v)for k,v in proofs.items()},'qualification':{'scope':'historical same-source fixed sales still and import-only memory; no authored walkthrough pose qualification','fixedStillPose':proof['fixedStillArm']['pose'],'importMinimumGainKiB':133764,'fixedStillDecodedRGBASHA':'de8b408ab658aaaf65f1dcb7de1b72ad06980dac82e69a783976760eba38f3d7'},**FLAGS}
 receipt=ledger.canonical({**body,'referenceBindingSha256':H(ledger.canonical(body))})
 return out,receipt
def consume_for_private_qualification(scene_raw,derivative,receipt,expected_receipt_sha,**current):
 # Recompute source/lease/preflight before private import use; no use if project/job/proof stale.
 need(type(receipt)is bytes and type(derivative)is bytes and ledger.sha_ok(expected_receipt_sha)and H(receipt)==expected_receipt_sha and current.get('mode')==MODE,'reference-consume-pin')
 expected,ref=prepare(scene_raw,**current)
 need(receipt==ref and derivative==expected,'reference-consume-stale-or-modified')
 # A future runner can create fresh job-owned scratch; this is NOT a render dispatch authority.
 return derivative
