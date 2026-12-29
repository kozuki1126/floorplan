"""Opt-in pure (default) and exact archived W5 private-source gate tests."""
import unittest,hashlib,json,argparse
from pathlib import Path
import walkthrough_renderer_reference_gate_v1 as gate
import walkthrough_frame_ledger_v1 as ledger
H=lambda b:hashlib.sha256(b).hexdigest()
class NegativeTests(unittest.TestCase):
 def test_off_identity_no_receipt(self):
  raw=b'ordinary bytes, not parsed'
  result,receipt=gate.prepare(raw)
  self.assertIs(result,raw);self.assertIsNone(receipt)
 def test_off_cannot_carry_private_args(self):
  with self.assertRaises(ledger.Hold):gate.prepare(b'x',proofs={})
 def test_unknown_mode(self):
  with self.assertRaises(ledger.Hold):gate.prepare(b'x',mode='render')
 def test_unqualified_source_fail_closed(self):
  for bad in (b'',b'arbitrary',bytes.fromhex(gate.MUGI_RAW)):
   with self.subTest(bad=bad[:4]):
    with self.assertRaises(ledger.Hold):gate.prepare(bad,mode=gate.MODE)
 def test_proof_missing_or_extra(self):
  for bad in ({},{k:b'x'for k in gate.PROOFS}|{'extra':b'x'}):
   with self.assertRaises(ledger.Hold):gate.proof_set(bad)
 def test_proof_forged(self):
  with self.assertRaises(ledger.Hold):gate.proof_set({k:json.dumps({'terminal':t}).encode()for k,(_,t,_)in gate.PROOFS.items()})
 def test_static_ndjson_requires_full_exact_two_record_bytes(self):
  expected=gate.STATIC_NDJSON_V1_EXPECTED
  raw=('\\n'.join(json.dumps(x,sort_keys=True)for x in expected)+'\\n').encode()
  # Synthetic reconstruction validates only parser framing, not possession of source proof.
  self.assertEqual(H(raw),gate.PROOFS['static'][0])
  self.assertEqual(gate.parse_static_ndjson_v1(raw),expected[0])
  first,second=raw.splitlines(True)
  for bad in (first,second+first,first+second+second,raw+b'\\n',first+second.replace(b'HIBIKI_RIMG1_NOOP',b'MUGI_BL039_RIMG1')):
   with self.subTest(bad=bad[:20]):
    with self.assertRaises(ledger.Hold):gate.parse_static_ndjson_v1(bad)
 def test_consume_unpinned_or_disabled(self):
  with self.assertRaises(ledger.Hold):gate.consume_for_private_qualification(b'x',b'y',b'z','0'*64,mode=gate.MODE)
  with self.assertRaises(ledger.Hold):gate.consume_for_private_qualification(b'x',b'y',b'z',H(b'z'),mode='off')
def actual_test(manifest):
 # Explicit caller-supplied real archived input files, no network, no file writes.
 z=json.loads(Path(manifest).read_bytes())
 assert set(z)=={'inputs','pins','settings','proofs','expectedJobSha','expectedFrameManifestSha'}
 inputs={k:Path(p).read_bytes()for k,p in z['inputs'].items()}
 proofs={k:Path(p).read_bytes()for k,p in z['proofs'].items()}
 assert gate.parse_static_ndjson_v1(proofs['static'])==gate.STATIC_NDJSON_V1_EXPECTED[0]
 assert all(H(v)==z['pins'][k]for k,v in inputs.items())
 raw=gate.v4.exact_zip(inputs['archive'])['scene.cg.glb'];assert H(raw)==gate.MUGI_RAW
 args={'mode':gate.MODE,'inputs':inputs,'pins':z['pins'],'settings':z['settings'],'expected_job_sha':z['expectedJobSha'],'expected_frame_manifest_sha':z['expectedFrameManifestSha'],'proofs':proofs}
 a,r=gate.prepare(raw,**args);assert H(a)==gate.MUGI_ALIAS and gate.consume_for_private_qualification(raw,a,r,H(r),**args)==a
 assert json.loads(r)['frameDispatchAllowed']is False and json.loads(r)['sceneSha256']==gate.MUGI_RAW
 assert gate.prepare(raw)==(raw,None)and H(raw)==gate.MUGI_RAW
 for field in ('expected_job_sha','expected_frame_manifest_sha'):
  bad={**args,field:'0'*64}
  try:gate.consume_for_private_qualification(raw,a,r,H(r),**bad)
  except ledger.Hold:pass
  else:raise AssertionError('stale '+field)
 for bad in (a+b'x',a[:-1]):
  try:gate.consume_for_private_qualification(raw,bad,r,H(r),**args)
  except ledger.Hold:pass
  else:raise AssertionError('modified derivative')
 try:gate.prepare(raw,**{**args,'proofs':{**proofs,'external':proofs['external']+b'x'}})
 except ledger.Hold:pass
 else:raise AssertionError('changed proof accepted')
 assert H(raw)==gate.MUGI_RAW and all(H(v)==z['pins'][k]for k,v in inputs.items())
 print('PASS_EXACT_W5_PRIVATE_PRESENTATION_REFERENCE_GATE_ONLY_RENDER_BLOCKED')
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--actual-manifest');a=p.parse_args()
 if a.actual_manifest:actual_test(a.actual_manifest)
 else:unittest.main(argv=[__file__])
