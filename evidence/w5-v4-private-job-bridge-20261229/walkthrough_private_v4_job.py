#!/usr/bin/env python3
"""Private frozen W5 V4 native-library ZIP -> blocked source/pose/observed-frame plan.
No renderer, no public App admission, no journal mutation, no video/encoding."""
import argparse,io,json,struct,zipfile,stat
from pathlib import Path
import walkthrough_frame_ledger_v1 as l
import walkthrough_camera_math_v1 as c
import walkthrough_package_preflight_v1 as p
from verify_handoff_v4_bytes import verify_zip_bytes
SCHEMA='floorplan-private-v4-blocked-frame-job-v1'
PROFILE='planned-private-v4-cycles-not-admitted'
FLAGS={'rendererAdmission':False,'packageAdmission':False,'videoAdmission':False,'qualityAdmission':False,'browserAdmission':False,'audio':'none','video':'none'}
INPUTS={'archive':70*1024*1024,'native':2*1024*1024,'originalSidecar':512*1024,'worker':16*1024*1024,'supervisor':256*1024}
NAMES=['manifest.json','scene.cg.glb','source.canonical.floorplan.json','walkthrough.floorplan-walkthrough.json','README.txt']
CAPS=[512*1024,64*1024*1024,2*1024*1024,512*1024,64*1024]
EVENTS=['accepted-current','lease-begin','request-fresh-enter','token-owned','create-detailed-scene','export-glb-finished','token-completed','fresh-blob-returned','library-zip-returned','same-blob-hash','private-write','lease-finished']
def need(x,code):l.need(x,code)
def checked_input(inputs,pins):
 need(l.shape(inputs,' '.join(INPUTS))and l.shape(pins,' '.join(INPUTS)),'v4-input-keys')
 for k,cap in INPUTS.items():
  r=inputs[k];need(type(r)is bytes and 0<len(r)<=cap and l.sha_ok(pins[k])and l.hashed(r)==pins[k],'v4-input-pin-'+k)
def exact_zip(blob):
 # Classic ZIP local/central profile, 5 exact names and per-entry limits.
 end=len(blob)-22;need(end>=0,'v4-zip-eocd')
 sig,disk,cdisk,n1,n2,sz,coff,com=struct.unpack_from('<I4H2IH',blob,end)
 need((sig,disk,cdisk,n1,n2,com)==(0x06054b50,0,0,5,5,0)and coff+sz==end,'v4-zip-eocd')
 with zipfile.ZipFile(io.BytesIO(blob))as z:
  infos=z.infolist();need([x.filename for x in infos]==NAMES and not z.comment,'v4-zip-paths')
  offset=0;central=coff;out={}
  for x,name,cap in zip(infos,NAMES,CAPS):
   need(x.create_system==3 and stat.S_IFMT(x.external_attr>>16)==stat.S_IFREG and stat.S_IMODE(x.external_attr>>16)==0o644 and x.compress_type==zipfile.ZIP_STORED and x.flag_bits==0 and not x.extra and not x.comment and x.date_time==(1980,1,1,0,0,0),'v4-zip-entry-profile')
   need(0<x.file_size<=cap and x.compress_size==x.file_size and x.header_offset==offset and offset+30<=coff,'v4-zip-entry-size')
   f=struct.unpack_from('<I5H3I2H',blob,offset);sg,ver,fl,me,tm,dt,crc,cs,us,nl,xl=f
   need((sg,fl,me,tm,dt,crc,cs,us,xl)==(0x04034b50,0,0,0,33,x.CRC,x.file_size,x.file_size,0)and ver<=20,'v4-zip-local-header')
   enc=name.encode();start=offset+30+nl
   need(nl==len(enc)and blob[offset+30:start]==enc and start+us<=coff,'v4-zip-local-name')
   need(central+46<=end,'v4-zip-central-range')
   sg,cr,ne,cf,cm,ct,cd,cc,ccs,cus,cnl,cxl,ccl,cdi,ia,ea,lo=struct.unpack_from('<I6H3I5H2I',blob,central)
   need((sg,cf,cm,ct,cd,cc,ccs,cus,cxl,ccl,cdi,ea,lo)==(0x02014b50,0,0,0,33,x.CRC,us,us,0,0,0,x.external_attr,offset)and cr>>8==3 and ne<=20 and cnl==nl and blob[central+46:central+46+cnl]==enc,'v4-zip-central-header')
   data=z.read(x);need(len(data)==us and data==blob[start:start+us],'v4-zip-member');out[name]=data
   offset=start+us;central+=46+cnl
  need(offset==coff and central==end,'v4-zip-layout')
 return out
def settings_ok(settings,aspect):
 need(l.shape(settings,'profile width height samples seed')and settings['profile']==PROFILE and l.int_ok(settings['width'],320,3840)and l.int_ok(settings['height'],180,2160)and l.int_ok(settings['samples'],1,4096)and l.int_ok(settings['seed'],0,2**31-1),'v4-settings')
 need(l.shape(aspect,'width height')and l.int_ok(aspect['width'],1,64)and l.int_ok(aspect['height'],1,64)and settings['width']*aspect['height']==settings['height']*aspect['width'],'v4-aspect')
def producer_bind(inputs,pins,manifest,members):
 worker=l.strict_json(inputs['worker'],'v4-worker-json');sup=l.strict_json(inputs['supervisor'],'v4-supervisor-json');need(type(worker)is dict and type(sup)is dict,'v4-producer-payload');w=worker.get('w5',{});need(type(w)is dict,'v4-producer-payload');scene=manifest['files']['scene']['sha256'];source=manifest['source']
 need(worker.get('terminal')==sup.get('terminal')=='MUGI_RAW_DISCOVERY_ONLY_NOT_ADMITTED' and worker.get('stage')=='terminal' and sup.get('mode')=='candidate-passive','v4-private-producer-terminal')
 need(all(x.get(k)is False for x in (worker,sup)for k in ('rendererAdmission','videoAdmission','packageAdmission')),'v4-private-producer-no-admission')
 need(sup.get('workerReceiptSha')==pins['worker'] and sup.get('workerExit')=={'code':0,'signal':None,'interrupted':None},'v4-producer-worker-bound')
 inventory=sup.get('sourceInventory');need(l.same(inventory,sup.get('sourceAfter'))and l.shape(inventory,'files sha256 algorithm')and l.int_ok(inventory['files'],1,100000)and l.sha_ok(inventory['sha256'])and inventory['algorithm']=='sorted-src-path-NUL-size-NUL-sha256-LF-v1','v4-producer-source-inventory')
 need(worker.get('nativeSha')==sup.get('nativeSha')==pins['native']and worker.get('canonicalSha')==sup.get('canonicalSha')==source['sha256'],'v4-producer-native-source')
 need(worker['output']['fileSha']==sup.get('outputSha')==scene and worker['output']['size']==sup.get('outputBytes')==len(members['scene.cg.glb']),'v4-producer-scene')
 need(w.get('scope')=='PRIVATE_HEADLESS_NATIVE_LIBRARY_ONLY_NOT_REACT_APP'and w.get('outcome')=='ok' and w.get('calls')==1 and type(w.get('calls'))is int and w.get('events')==EVENTS and w.get('leaseIdentity')is True and all(w.get(k)is False for k in ('privatePropsIncluded','browserAdmission','normalZipAdmission','rendererAdmission','videoAdmission','actualAppCommittedState','packageAdmission')),'v4-producer-lease')
 need(w.get('archiveSha')==pins['archive']and w.get('archiveBytes')==len(inputs['archive'])and w.get('producerBlobSha')==w.get('freshRawSha')==scene and w.get('sourceSHA')==source['sha256']and l.same(w.get('sourceLink'),source)and w.get('planId')==manifest['plan']['id'],'v4-producer-archive-bound')
 need(w.get('sidecarSHA')==pins['originalSidecar']and c.semantic(c.exact_json(inputs['originalSidecar'],'v4-original-sidecar',True),c.exact_json(members[NAMES[3]],'v4-package-sidecar',True)),'v4-producer-original-sidecar-semantic')
 need(l.same(worker.get('cgEvidence'),{k:v for k,v in manifest['cg'].items()if k!='importedFixtureCount'})and len(worker.get('fixtureRows',[]))==manifest['cg']['importedFixtureCount'],'v4-producer-cg-roster')
 return {'profile':w['scope'],'sourceInventory':inventory,'workerSha256':pins['worker'],'supervisorSha256':pins['supervisor'],'originalSidecarSha256':pins['originalSidecar'],'actualAppCommittedState':False}
def preflight(inputs,pins,settings):
 checked_input(inputs,pins);members=exact_zip(inputs['archive']);o=verify_zip_bytes(inputs['archive']);need(o['terminal']=='PASS_V4_ARCHIVE_INPUT_CLOSURE_ONLY_LIVE_REQUEST_NOT_ATTESTED','v4-independent-zip')
 m=l.strict_json(members[NAMES[0]],'v4-package-manifest');plan=l.strict_json(members[NAMES[3]],'v4-package-sidecar')
 need(l.shape(m,'app version scope provenance source cg resources coordinates plan files limitations rendererAdmission videoAdmission qualityAdmission')and m['limitations'].get('stableGlbByteReproducibility')=='not-assessed','v4-manifest-profile')
 raw=o['raw'];resources={'logicalImages':raw['logicalImages'],'logicalTextures':raw['logicalTextures'],'uniqueEmbeddedImageViews':raw['uniqueEmbeddedImageViews'],'materialTextureRoleRows':raw['materialTextureRoleRows'],'bufferViews':raw['views'],'externalUris':0}
 need(l.same(m['resources'],resources),'v4-resource-summary')
 producer=producer_bind(inputs,pins,m,members)
 settings_ok(settings,m['plan']['aspect'])
 # Bounded private job size before pose array allocation; validate authored schedule first.
 schedule,count=p.plan_schedule(plan,m['plan'],{q['id']:q['elevationM']for q in m['coordinates']['levels']},m['source']['sha256'],m['source']['projectId']);need(1<=count<=3600,'v4-private-frame-budget')
 pose=c.audit(inputs['native'],members[NAMES[2]],members[NAMES[3]],pins['native'],m['source']['sha256'],m['files']['sidecar']['sha256'])
 need(pose['terminal']=='SOURCE_CAMERA_MATH_PASS_NO_PACKAGE_ADMISSION'and pose['identity']['frameCount']<=l.MAX_FRAMES,'v4-source-camera')
 pi=pose['identity'];coords=pi['coordinates'];need(c.semantic(m['coordinates'],{k:coords[k]for k in ('profile','frontageM','depthM','levels')})and c.semantic(m['plan'],c.plan_summary(plan))and l.same(schedule,pi['shotIntervals'])and count==pi['frameCount'],'v4-package-camera-metadata')
 job={'schema':SCHEMA,'source':m['source'],'frozenProducer':producer,'nativeRawSha256':pins['native'],'archiveSha256':pins['archive'],'manifestSha256':l.hashed(members[NAMES[0]]),'sceneSha256':m['files']['scene']['sha256'],'sidecarSha256':m['files']['sidecar']['sha256'],'canonicalSha256':m['files']['canonical']['sha256'],'readmeSha256':m['files']['readme']['sha256'],'coordinates':m['coordinates'],'cg':m['cg'],'resources':resources,'settings':settings,'poseSetSha256':pose['poseSetSha256'],'frameRate':pi['frameRate'],'frameCount':pi['frameCount'],'frameRange':pi['frameRange'],'shots':pi['shotIntervals'],**FLAGS}
 jh=l.hashed(l.canonical(job));slots=list(l.specs(job));need(len(slots)==len(pose['frames'])==job['frameCount'],'v4-slot-count')
 frames=[]
 for slot,f in zip(slots,pose['frames']):
  need(slot['index']==f['index']and slot['shotId']==f['shotId']and slot['levelId']==f['levelId']and slot['localFrame']==f['localFrame'],'v4-pose-slot')
  ph=l.hashed(l.canonical(f));frames.append({'slot':slot,'pose':f,'poseSha256':ph,'frameIdentitySha256':l.hashed(l.canonical({'jobFingerprintSha256':jh,'slot':slot,'poseSha256':ph}))})
 # Editorial static holds are explicitly distinct from motion; no file/image replication or "rendered" credit.
 holds=[]
 for shot,interval in zip(plan['shots'],job['shots']):
  pos=shot['position']['keys'];tracks=[shot['aim']['track']]if shot['aim']['kind']=='target'else[shot['aim']['yaw'],shot['aim']['pitch']]
  constant=lambda ks:all({k:v for k,v in x.items()if k!='timeSeconds'}=={k:v for k,v in ks[0].items()if k!='timeSeconds'}for x in ks)
  if constant(pos)and all(constant(t['keys'])for t in tracks):
   holds.append({'shotId':shot['id'],'range':[interval['firstFrame'],interval['endFrameExclusive']],'representativeIndex':interval['firstFrame'],'scope':'authored stationary editorial hold only; no image reuse or rendered-frame credit'})
 return {'terminal':'PASS_PRIVATE_V4_JOB_FRAME_IDENTITY_ONLY_RENDER_BLOCKED','jobFingerprintSha256':jh,'job':job,'frames':frames,'frameManifestSha256':l.hashed(l.canonical(frames)),'stationaryEditorialHolds':holds,'remainingGates':['actual renderer configuration/geometry/BVH/collision/door state/optics','actual frame capture and independent source-camera witness','quality review','explicit execution/video admission'],**FLAGS}
def scan(inputs,pins,settings,root,renderer_raw=None,renderer_sha=None,prior_raw=None,prior_sha=None):
 # Pure read-only existing-observation resume; no creates, writes, dispatch or render.
 b=preflight(inputs,pins,settings);job=b['job'];jh=b['jobFingerprintSha256'];root=l.directory(root)
 def idle():
  for bad in ('ledger.json','ledger.offline-v3.json','.frame-ledger.lock'):
   need(not (root/bad).exists()and not (root/bad).is_symlink(),'v4-distinct-idle-root')
 idle()
 frames=l.directory(root/'frames');receipts=l.directory(root/'receipts');before=l.snapshot(frames,receipts,job['frameCount'])
 need((renderer_raw is None)==(renderer_sha is None),'v4-renderer-pair')
 binding=None if renderer_raw is None else l.renderer_binding(renderer_raw,renderer_sha,jh,job)
 prior=None;prior_hold=False
 need((prior_raw is None)==(prior_sha is None),'v4-prior-pair')
 if prior_raw is not None:
  need(type(prior_raw)is bytes and l.sha_ok(prior_sha)and l.hashed(prior_raw)==prior_sha,'v4-prior-pin')
  q=l.strict_json(prior_raw,'v4-prior-json');need(type(q)is dict,'v4-prior-payload');need(q.get('terminal') in ('PRIVATE_V4_OBSERVED_CHECKPOINT_RENDER_BLOCKED','HOLD_PRIVATE_V4_CHECKPOINT_PRESERVE')and q.get('jobFingerprintSha256')==jh and q.get('frameManifestSha256')==b['frameManifestSha256'],'v4-prior-source')
  prior=q['rows'];need(type(prior)is list and len(prior)==job['frameCount']and all(type(row)is dict for row in prior)and all(q.get(k)==v for k,v in FLAGS.items()),'v4-prior-rows');oldbinding=q.get('rendererBinding');need(l.same(oldbinding,binding)or(oldbinding is None and binding is not None and all(row.get('status')=='pending'and row.get('accepted')is None for row in prior)),'v4-prior-producer-collision')
  need(q.get('checkpointIntegritySha256')==l.hashed(l.canonical({k:v for k,v in q.items()if k!='checkpointIntegritySha256'})),'v4-prior-integrity')
  for row,frame in zip(prior,b['frames']):l.row_valid(row,frame['slot'],oldbinding)
  prior_hold=q['terminal']=='HOLD_PRIVATE_V4_CHECKPOINT_PRESERVE' or any(row['status'] in ('missing','failed')for row in prior)
 rows=[]
 for f in b['frames']:
  sp=f['slot'];i=sp['index'];png=rr=None
  try:
   if ('png',i)in before:png=l.safe_read(root/sp['path'],l.PNG_MAX)
   if ('json',i)in before:rr=l.safe_read(root/sp['receiptPath'],l.RECEIPT_MAX)
   rows.append(l.inspect_frame(sp,jh,binding,png,rr,None if prior is None else prior[i]))
  except l.Hold as e:rows.append({**sp,'status':'failed','issue':str(e),'accepted':None if prior is None else prior[i]['accepted']})
 need(l.snapshot(frames,receipts,job['frameCount'])==before,'v4-checkpoint-directory-race')
 idle()
 counts=l.count_status(rows);blocked=prior_hold or bool(counts['missing']or counts['failed']);pending=[q['index']for q in rows if q['status']=='pending'];candidates=[]
 if not blocked:
  for sh in job['shots']:
   a,z=sh['firstFrame'],sh['endFrameExclusive']-1;candidates.extend(i for i in sorted({a,(a+z)//2,z})if i in pending)
 body={'terminal':'HOLD_PRIVATE_V4_CHECKPOINT_PRESERVE'if blocked else'PRIVATE_V4_OBSERVED_CHECKPOINT_RENDER_BLOCKED','jobFingerprintSha256':jh,'frameManifestSha256':b['frameManifestSha256'],'rendererBinding':binding,'previousCheckpointSha256':prior_sha,'priorHoldPreserved':prior_hold,'rows':rows,'counts':counts,'pendingIndices':pending,'benchmarkCandidateIndices':candidates,'verifiedMeans':'existing PNG structure and declared external file receipt only; NOT actual camera/renderer execution or visual admission','renderedFrameCount':None,'scope':'read-only local observations; no execution or resume permission, re-scan before use',**FLAGS}
 return {**body,'checkpointIntegritySha256':l.hashed(l.canonical(body))}
def main():
 ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--mode',choices=['preflight','scan'],required=True)
 for k in INPUTS:ap.add_argument('--'+k,type=Path,required=True);ap.add_argument('--expected-'+k,required=True)
 for k in ('width','height','samples','seed'):ap.add_argument('--'+k,type=int,required=True)
 ap.add_argument('--root',type=Path);ap.add_argument('--renderer-receipt',type=Path);ap.add_argument('--expected-renderer-sha');ap.add_argument('--prior-checkpoint',type=Path);ap.add_argument('--expected-prior-sha')
 a=ap.parse_args()
 try:
  inputs={k:l.safe_read(getattr(a,k),cap)for k,cap in INPUTS.items()};pins={k:getattr(a,'expected_'+k)for k in INPUTS};st={'profile':PROFILE,**{k:getattr(a,k)for k in ('width','height','samples','seed')}}
  if a.mode=='preflight':
   need(all(x is None for x in (a.root,a.renderer_receipt,a.expected_renderer_sha,a.prior_checkpoint,a.expected_prior_sha)),'v4-preflight-no-scan');v=preflight(inputs,pins,st)
  else:
   need(a.root is not None,'v4-scan-root');v=scan(inputs,pins,st,a.root,l.safe_read(a.renderer_receipt,l.RECEIPT_MAX)if a.renderer_receipt else None,a.expected_renderer_sha,l.safe_read(a.prior_checkpoint,l.JOURNAL_MAX)if a.prior_checkpoint else None,a.expected_prior_sha)
  print(json.dumps(v,ensure_ascii=False,separators=(',',':'),allow_nan=False));return 2 if v['terminal'].startswith('HOLD')else 0
 except (l.Hold,p.Hold,c.Hold)as e:issue=str(e)
 except (OSError,ValueError,TypeError,KeyError,IndexError,OverflowError,RecursionError,ArithmeticError,struct.error,zipfile.BadZipFile):issue='v4-malformed-or-unreadable-input'
 print(json.dumps({'terminal':'HOLD_PRIVATE_V4_JOB','issue':issue,**FLAGS}));return 2
if __name__=='__main__':raise SystemExit(main())
