#!/usr/bin/env python3
"""Distinct current-pipeline repeat-gated temporal study. Never reclassifies V1 historical HOLD."""
import pathlib,hashlib,ast
P=pathlib.Path;H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
old=P('/tmp/mugi-six-frame-original-material-driver-v1.py')
assert H(old)=='e88685bc204438b0d555bccde52a8007bf7981ccc4af545de1de908e6e6584c5'
outer=old.read_text();end="exec(compile(s,str(old),'exec'),{'__name__':'__main__','__file__':str(old)})";assert outer.count(end)==1
env={};exec(compile(outer.replace(end,'composed=s'),str(old),'exec'),env);s=env['composed']
def rep(a,b):
 global s
 assert s.count(a)==1,a;s=s.replace(a,b)
rep("'frame0ControlExact':False","'freshRepeatControlExact':False,'historicalV1HoldReceiptSHA':'2687c5386e542f06633a348270d613d767f9e2802f1b73dd323bb1bcf774228e','historicalB4VersusV1PartialDecodedSHA':['aad8298c6dc6f7260062ec8861655b74e332cf1a71ccb273e006bddd5e6e2531','3ae52bc6c044f3e750d7c4ef278fbfd98579879ffc345f2da5c09e3d6467419b']")
rep("save();prevrows=None\nfor i,pose in enumerate(poses):",r"""# Exact prior HOLD must remain immutable. Two fresh independent current-pipeline controls;
# only after independent audit exact may sequence use control A0 frame0 and render 1..5.
prv=pathlib.Path('/tmp/mugi-six-frame-original-material-actual-v1')
assert H(prv/'receipt.json')==proof['historicalV1HoldReceiptSHA'] and H(prv/'frame-000000.png')=='8e6f08b0075b10b1f65d72e71ee20a3d465627b55500c66682be17e126ebee77'
mode=os.environ.get('MUGI_SIX_STUDY_ARM');assert mode in ('A0','A1','sequence')
proof['developmentScope']='new current-pipeline repeat-gated independent V2; historical V1 exact HOLD preserved; not reclassification'
proof['studyArm']=mode
proof['terminal']='MUGI_SIX_V2_CURRENT_PIPELINE_CAPTURE_PENDING'
save();prevrows=None;indices=[0]
if mode=='sequence':
 gate=pathlib.Path('/tmp/mugi-six-current-repeat-audit-v2.json');ga=json.loads(gate.read_text());assert ga['terminal']=='PASS_CURRENT_PIPELINE_REPEAT_EXACT_ONLY'and ga['allDecodedAndFloatExact']and ga['bothFreshControlsSourceExact']
 controls=[pathlib.Path('/tmp/mugi-six-current-control-'+a+'-v2')for a in ('A0','A1')]
 for a,p0 in zip(('A0','A1'),controls):
  assert H(p0/'receipt.json')==ga['controls'][a]['receiptSHA']
  rr=json.loads((p0/'receipt.json').read_text());assert rr['studyArm']==a and rr['terminal']=='MUGI_SIX_V2_CURRENT_PIPELINE_CONTROL_CAPTURED'
  assert rr['sourceGLBSHA']==proof['sourceGLBSHA'] and rr['sourceFingerprint']==initial and rr['sourceSupplementaryFinal']==supp_initial and rr['sceneLights']==actual_rig and rr['frames'][0]['camera']==poses[0]
  for row in [rr['frames'][0],rr['frames'][0]['ownerRays'],*rr['frames'][0]['guideFiles']]:
   f=p0/row['file'];assert H(f)==row['sha256'] and f.stat().st_size==row['bytes']
 a0=controls[0];rr=json.loads((a0/'receipt.json').read_text());row=rr['frames'][0]
 for v in [row,row['ownerRays'],*row['guideFiles']]:
  dest=out/v['file'];dest.parent.mkdir(parents=True,exist_ok=True);assert not dest.exists();dest.write_bytes((a0/v['file']).read_bytes());assert H(dest)==v['sha256']
 prevrows=list(struct.iter_unpack('<i3f',(out/row['ownerRays']['file']).read_bytes())); assert len(prevrows)==WPIX*HPIX
 proof['frames'].append(row);proof['freshRepeatControlExact']=True;proof['repeatGateSHA']=H(gate);proof['frame0Provenance']='exact copy of newly rendered independently accepted A0 frame0, not historical B4; no third duplicate render'
 save();indices=list(range(1,6))
for i in indices:
 pose=poses[i]""")
rep(" if i==0:assert rgb==prevRGB,'frame0 historical 4spp decoded exact HOLD';proof['frame0ControlExact']=True"," if i==0:proof['frame0ComparedWithHistoricalB4DecodedExact']=rgb==prevRGB;proof['frame0CurrentDecodedSHA']=hashlib.sha256(rgb).hexdigest()")
rep("proof.update(terminal='MUGI_SIX_FRAME_ORIGINAL_MATERIAL_CAPTURE_REVIEW_PENDING',sourceSupplementaryFinal=supplementary(imported));save();print(proof['terminal'],flush=True)","proof.update(terminal='MUGI_SIX_V2_CURRENT_PIPELINE_SEQUENCE_REVIEW_PENDING' if mode=='sequence' else 'MUGI_SIX_V2_CURRENT_PIPELINE_CONTROL_CAPTURED',sourceSupplementaryFinal=supplementary(imported));save();print(proof['terminal'],flush=True)")
ast.parse(s)
exec(compile(s,str(env['old']),'exec'),{'__name__':'__main__','__file__':str(env['old'])})
