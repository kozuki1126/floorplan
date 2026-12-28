"""Private presentation replay binding, no Blender. Requires future explicit local selection."""
import argparse,hashlib,json,pathlib,sys
P=pathlib.Path
sys.path.insert(0,'/tmp/w5-bread32-sidecar-v3-source')
import contract as c
import walkthrough_frame_ledger_v1 as l
D=P('/tmp/w5-bread32-presentation-replay-source')
CAND=P('/tmp/w5-bread32-sidecar-v3-source/candidate.json');CAND_SHA='e8f604f6110d86a2cbbcf8064218914e55e0e75b19282b9696566b5e2e8dba35'
BASE=P('/tmp/w5-v4-slot48-render-actual/receipt.json');BASE_PROBE=P('/tmp/w5-v4-slot48-probe-actual/receipt.json')
BASE_CONFIG='ff62cd6487eb915ebf5bcefb5f56452e701908dcfe2284362804048363857e27'
PROFILE={'profile':'private-presentation-bread32-legacy-rimg-replay-640-not-highres','width':640,'height':360,'samples':32,'seed':17,'threads':1,'device':'CPU','engine':'CYCLES','adaptive':False,'denoise':False,'display':'AgX','exposure':0,'gamma':1,'lensMm':24,'sensorWidthMm':36,'lightCount':15,'nativeLights':'OFF','illustrativeProxyOnly':True}
FLAGS={'rendererAdmission':False,'videoAdmission':False,'qualityAdmission':False,'nativePlacementAdmission':False,'inventoryAdmission':False,'priceAdmission':False,'physicalSupportAdmission':False,'ledgerAdmission':False}
def need(x,k):
 if not x:raise ValueError(k)
def H(b):return hashlib.sha256(b).hexdigest()
def exact(path,sha,cap=2*1024*1024):
 b=l.safe_read(path,cap);need(H(b)==sha,'sha:'+path.name);return b
def validate_baseline(receipt,rs,audit,as_):
 need(receipt==BASE,'baseline-fixed-path')
 r=json.loads(exact(receipt,rs));a=json.loads(exact(audit,as_))
 p=json.loads(exact(BASE_PROBE,'c6a68f9015386a9a0118d04a2599c132c8814378d4c3e49422a855dfe9c045ed'))
 need(r['terminal']=='CAPTURED_PRIVATE_V4_SLOT48_BENCHMARK_PENDING_INDEPENDENT_REVIEW'and a['terminal']=='PASS_PRIVATE_V4_SLOT48_CAPTURE_STRUCTURE_ONLY_VISUAL_AND_LEDGER_BLOCKED','baseline-technical-capture')
 need(all(p[k]==r[k]for k in ('jobFingerprintSha256','frameManifestSha256','frameIdentitySha256','sourceSha256','blenderBinarySha256','sourceGraphSha256','configurationSha256','owner','slot')),'baseline-probe-exact')
 need(r['configurationSha256']==BASE_CONFIG and r['configuration']['samples']==96 and r['configuration']['size']==[1280,720] and r['configuration']['seed']==17 and len(r['configuration']['rig'])==15,'baseline-frozen-profile')
 need(a['jobFingerprintSha256']==r['jobFingerprintSha256']and a['frameIdentitySha256']==r['frameIdentitySha256']and a['configurationSha256']==r['configurationSha256']and a['ownerCounts']==r['owner']['subjectPixels'],'baseline-independent-bind')
 need(all(r[k]is a[k]is False for k in ('rendererAdmission','packageAdmission','videoAdmission','qualityAdmission','browserAdmission')),'baseline-no-admission')
 png=l.safe_read(receipt.parent/'candidate-slot-000048.png',l.PNG_MAX);st=l.png_structure(png,1280,720)
 need(a['png']==st and r['candidate']=={'path':'candidate-slot-000048.png',**st},'baseline-actual-png-exact')
 need(H(l.safe_read(receipt.parent/'source-from-package.glb',64*1024*1024))==r['sourceSha256'],'baseline-source-file')
 return r,a
def prepare(receipt,rs,audit,as_):
 data=c.load();candidate=c.derive(data);raw=exact(CAND,CAND_SHA);c.verify(l.strict_json(raw,'candidate-json'),candidate)
 r,a=validate_baseline(receipt,rs,audit,as_)
 need(r['jobFingerprintSha256']==candidate['source']['jobFingerprintSha256']and r['frameIdentitySha256']==candidate['source']['referenceFrameIdentitySha256']and r['sourceGraphSha256']==candidate['source']['sourceGraphSha256'],'base-companion-provenance')
 expected={'schema':'floorplan-private-presentation-replay-selection-v1','action':'explicit-root-authorize-one-lowres-ABA-replay-only','baseJobFingerprintSha256':r['jobFingerprintSha256'],'baseFrameIdentitySha256':r['frameIdentitySha256'],'baseCaptureReceiptSha256':rs,'baseIndependentAuditSha256':as_,'baseConfigurationSha256':BASE_CONFIG,'baseSceneSha256':r['sourceSha256'],'companionFileSha256':H(raw),'companionCanonicalSha256':H(l.canonical(candidate)),'builderSha256':candidate['replay']['builderSha256'],'replayWrapperSha256':H((D/'actual-wrapper.py').read_bytes()),'profile':PROFILE,'oneStillSlotOnly':48,'explicitPrivateSelection':True,'noBaseLedgerWrite':True}
 return data,candidate,r,a,expected
def admission(receipt,rs,audit,as_,selection,ss):
 data,candidate,r,a,expected=prepare(receipt,rs,audit,as_);raw=exact(selection,ss);need(l.same(l.strict_json(raw,'selection-json'),expected),'explicit-selection-not-exact')
 body={'schema':'floorplan-private-presentation-replay-job-v1','baseJobFingerprintSha256':r['jobFingerprintSha256'],'baseSlotFrameIdentitySha256':r['frameIdentitySha256'],'baseSceneSha256':r['sourceSha256'],'baseCaptureReceiptSha256':rs,'baseIndependentAuditSha256':as_,'baseSourceGraphSha256':r['sourceGraphSha256'],'baseConfigurationSha256':BASE_CONFIG,'companionFileSha256':CAND_SHA,'companionCanonicalSha256':expected['companionCanonicalSha256'],'selectionReceiptSha256':ss,'builderSha256':expected['builderSha256'],'rendererWrapperSha256':expected['replayWrapperSha256'],'profile':PROFILE,'framesPlanned':1,**FLAGS}
 return {'presentationJobFingerprintSha256':H(l.canonical(body)),'job':body,'scope':'private separate lowres replay diagnostic; no base W5 modification/ledger/quality/video','source':candidate['source'],'selection':expected},candidate,r,w5scene(data)
def w5scene(data):
 return c.w.exact_zip(data['archive'])['scene.cg.glb']
def args_parser():
 p=argparse.ArgumentParser();p.add_argument('mode',choices=['proposal','check']);p.add_argument('base',type=P);p.add_argument('base_sha');p.add_argument('audit',type=P);p.add_argument('audit_sha');p.add_argument('--selection',type=P);p.add_argument('--selection-sha');return p
def main():
 a=args_parser().parse_args()
 try:
  if a.mode=='proposal':need(a.selection is a.selection_sha is None,'proposal-no-selection');v=prepare(a.base,a.base_sha,a.audit,a.audit_sha)[-1];v={'scope':'proposal only; root must explicitly authorize before writing selection receipt','expectedSelection':v,'rendererExecution':False}
  else:need(a.selection and a.selection_sha,'selection-required');v=admission(a.base,a.base_sha,a.audit,a.audit_sha,a.selection,a.selection_sha)[0];v={**v,'terminal':'PASS_PRIVATE_PRESENTATION_REPLAY_BINDING_ONLY','rendererExecution':False}
  print(json.dumps(v,sort_keys=True,indent=2));return 0
 except Exception as e:
  print(json.dumps({'terminal':'HOLD_PRIVATE_PRESENTATION_REPLAY_BINDING','reason':str(e),'rendererExecution':False,**FLAGS}));return 2
if __name__=='__main__':raise SystemExit(main())
