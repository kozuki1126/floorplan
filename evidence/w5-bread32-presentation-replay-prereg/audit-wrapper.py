"""Independent actual companion audit, existing historical audit preserved. No rendering."""
import argparse,ast,hashlib,io,json,pathlib,sys,contextlib
P=pathlib.Path;D=P(__file__).resolve().parent;sys.path.insert(0,str(D))
import binding as bind
OLD=P('/tmp/mugi-rimg-sales-bread1-source/audit.py')
OUT=P('/tmp/w5-bread32-presentation-replay-lowres-actual')
HIST=P('/tmp/mugi-rimg-sales-bread1-V2-actual')
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def transformed():
 assert H(OLD)=='eaf3f378c683389c725793b29b4936037a3fcd5480925cec1a1ec0d919542ffb'
 s=OLD.read_text();a="D=P('/tmp/mugi-rimg-sales-bread1-V2-actual')";b="D=P('/tmp/w5-bread32-presentation-replay-lowres-actual')";assert s.count(a)==1;s=s.replace(a,b);ast.parse(s);return s
def main():
 import numpy as np
 from PIL import Image
 p=argparse.ArgumentParser();p.add_argument('base',type=P);p.add_argument('base_sha');p.add_argument('audit',type=P);p.add_argument('audit_sha');p.add_argument('selection',type=P);p.add_argument('selection_sha');p.add_argument('replay_receipt_sha');a=p.parse_args()
 args=(a.base,a.base_sha,a.audit,a.audit_sha,a.selection,a.selection_sha)
 try:
  m,c,r,raw=bind.admission(*args);assert H(OUT/'receipt.json')==a.replay_receipt_sha
  q=json.loads((OUT/'receipt.json').read_bytes());assert q['presentationBinding']==m and q['presentationReplayTerminal']=='CAPTURED_W5_COMPANION_LOCAL_REPLAY_PENDING_INDEPENDENT' and q['w5SourceGraphSHA']==r['sourceGraphSha256'] and q['historicCompanionMasksDecodedExact'] and q['historicCompanionBDecodedExact']
  assert all(q[k] is False for k in bind.FLAGS)
  assert (OUT/'source-from-package.glb').read_bytes()==raw
  assert H(HIST/'receipt.json')==c['replay']['actualReceiptSha256'] and H(HIST/'source-owner-masks.npz')==c['replay']['actualMaskSha256']
  old=json.loads((HIST/'receipt.json').read_bytes());assert q['sourceMasks']['rows']==old['sourceMasks']['rows']
  with np.load(HIST/'source-owner-masks.npz',allow_pickle=False)as x,np.load(OUT/'source-owner-masks.npz',allow_pickle=False)as y:
   assert all(np.array_equal(x[k],y[k])for k in ('propIndex','nativeOwner'))
  assert H(HIST/'B.png')=='a5890d058ed765c2b5491ebb08ebf75f4002737f76ddd97d57e97915695d6975' and np.array_equal(np.asarray(Image.open(HIST/'B.png')),np.asarray(Image.open(OUT/'B.png')))
  stdout=io.StringIO()
  with contextlib.redirect_stdout(stdout):
   try:exec(compile(transformed(),str(OLD),'exec'),{'__name__':'__main__','__file__':str(OLD)})
   except SystemExit as e:assert e.code==0
  independent=json.loads(stdout.getvalue());assert independent['terminal']=='PASS_BREAD1_V2_INDEPENDENT_LOCAL_ONLY_WHOLE_VISUAL_REVIEW'and independent['actualReceiptSHA']==a.replay_receipt_sha and independent['firstHitPixels']==972 and independent['visible']==28 and independent['A0A1DecodedExact']
  v={'terminal':'PASS_PRIVATE_W5_COMPANION_LOWRES_REPLAY_LOCAL_ONLY_WHOLE_HOLD','presentationJobFingerprintSha256':m['presentationJobFingerprintSha256'],'sourceSceneSha256':m['job']['baseSceneSha256'],'replayReceiptSha256':a.replay_receipt_sha,'independentLegacyAudit':independent,'historicBDecodedExact':True,'historicOwnersDecodedExact':True,'renderedHighresFrames':0,'sourceGeometryAndNativeUnchanged':True,'wholeVisualReview':'PENDING; historical whole HOLD remains','profile':bind.PROFILE,**bind.FLAGS}
  print(json.dumps(v,sort_keys=True,indent=2));return 0
 except Exception as e:print(json.dumps({'terminal':'HOLD_PRIVATE_PRESENTATION_REPLAY_INDEPENDENT','reason':repr(e),**bind.FLAGS}));return 2
if __name__=='__main__':raise SystemExit(main())
