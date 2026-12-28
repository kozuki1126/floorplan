#!/usr/bin/env python3
"""Source-only test plan for explicit private FOS6 RIMG allowlist. No renderer/ordinary output changes.
Restore pinned utility and exact actual V2 proof before running. Run only with coordinator CPU permission."""
import contextlib,hashlib,importlib.util,io,json,pathlib,runpy,sys,tempfile,unittest
from unittest.mock import patch
P=pathlib.Path
MODULE=P('/tmp/rimg-fos6-source-v2.py')
assert hashlib.sha256(MODULE.read_bytes()).hexdigest()=='1b3b87b4c45bd8e59e0f54a18f1e64b978d46563f5e059cb4753b74f52d245f1'
spec=importlib.util.spec_from_file_location('rimg_fos6_candidate',MODULE);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
ARGS=(P('/tmp/localmart-fos6-raw-v1/B/receipt.json'),P('/tmp/fos6-image-alias-v1/alias-independent.json'),P('/tmp/fos6-memory-audit-v2.json'),P('/tmp/fos6-memory-audit-v1.json'))
RAW=P(m.CASES['FOS6'][0]);EXISTING=P('/tmp/fos6-image-alias-v1/private-import-only-image-alias.glb')
class FOS6PrivateAlias(unittest.TestCase):
 def test_exact_old_label_mapping(self):
  self.assertEqual(m.CASES['MUGI'],('/tmp/offline-cg-result-mugi-current1255-bl039-cg-link-v1/worker/offline-diagnostic.glb','c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09'))
  self.assertEqual(m.CASES['HIBIKI'],('/tmp/hibiki-retail-1258-facade-fallback-isolation-native-raw-v2/offline-diagnostic.glb','1620cde65d016947df9df24cb8c11fae547c5c11cbd777ebe5ffe9c1a1784758'))
 def test_disabled_default_no_fos6_output_or_candidate_call(self):
  # Use actual module main (no mocked candidate) with default arguments, compare prior utility exact stdout.
  old=P('/tmp/mugi-render-image-alias.py')
  self.assertEqual(m.H(old.read_bytes()),'cecb181786701a6e76470918e857daf4355e71ff4f7f2135c37cee8570ba1444')
  def run(p):
   capture=io.StringIO()
   with patch.object(sys,'argv',[str(p)]),contextlib.redirect_stdout(capture):runpy.run_path(str(p),run_name='__main__')
   return capture.getvalue()
  a,b=run(old),run(MODULE);self.assertEqual(a,b);self.assertEqual(set(json.loads(b)),{'MUGI','HIBIKI'})
 def test_hibiki_existing_unique_noop_exact(self):
  b,r=m.candidate('HIBIKI');self.assertEqual(b,P(m.CASES['HIBIKI'][0]).read_bytes());self.assertEqual(r['originalImageRows'],19);self.assertEqual(r['candidateImageRows'],19)
 def test_missing_explicit_proofs_stop_before_any_output(self):
  with tempfile.TemporaryDirectory(prefix='rimg-fos6-test-')as d:
   out=P(d)/'not-created'
   with patch.object(sys,'argv',[str(MODULE),'--write-fos6-dir',str(out)]):
    with self.assertRaises(AssertionError):runpy.run_path(str(MODULE),run_name='__main__')
   self.assertFalse(out.exists())
 def test_proof_args_without_explicit_flag_fail_closed(self):
  with patch.object(sys,'argv',[str(MODULE),'--fos6-raw-receipt',str(ARGS[0])]):
   with self.assertRaises(AssertionError):runpy.run_path(str(MODULE),run_name='__main__')
 def test_wrong_source_pin_rejects(self):
  with patch.dict(m.CASES,{'FOS6':(str(RAW),'0'*64)}):
   with self.assertRaises(AssertionError):m.candidate('FOS6')
 def test_wrong_proof_sha_and_mixed_scope_reject_before_output(self):
  with tempfile.TemporaryDirectory(prefix='rimg-fos6-test-')as d:
   out=P(d)/'not-created';wrong=P(d)/'wrong.json';wrong.write_text('{"terminal":"MEMORY_INDEPENDENT_KERNEL_AND_PROC_METRIC_REDUCTION_PASS_ONLY"}')
   with self.assertRaises(AssertionError):m.write_fos6_only(out,ARGS[0],ARGS[1],wrong,ARGS[3])
   self.assertFalse(out.exists())
   argv=[str(MODULE),'--write-mugi-dir',str(P(d)/'mugi'),'--write-fos6-dir',str(out),'--fos6-raw-receipt',str(ARGS[0]),'--fos6-static-proof',str(ARGS[1]),'--fos6-memory-proof',str(ARGS[2]),'--fos6-prior-hold',str(ARGS[3])]
   with patch.object(sys,'argv',argv):
    with self.assertRaises(AssertionError):runpy.run_path(str(MODULE),run_name='__main__')
   self.assertFalse(out.exists());self.assertFalse((P(d)/'mugi').exists())
 def test_exact_alias_and_strict_private_admission(self):
  before=m.H(RAW.read_bytes());b,r,audit=m.fos6_private_candidate(*ARGS)
  self.assertEqual(b,EXISTING.read_bytes());self.assertEqual(m.H(b),m.FOS6_DERIVATIVE)
  self.assertEqual(m.H(RAW.read_bytes()),before);self.assertEqual(audit,ARGS[1].read_bytes())
  self.assertEqual(r['sourcePNGCRCCount'],16);self.assertEqual(r['originalImageRows'],345);self.assertEqual(r['candidateImageRows'],16);self.assertEqual(r['textureWrapperCount'],351)
  self.assertEqual(r['terminal'],'PASS_FOS6_EXPLICIT_PRIVATE_IMPORT_REFERENCE_ONLY');self.assertTrue(r['privateImportOnly']);self.assertTrue(r['ordinarySourceUnchanged'])
  for k in ('rendererAdmission','nativeAdmission','videoAdmission','productionAdmission'):self.assertFalse(r[k])
 def test_output_fresh_only_and_exact_import_contract(self):
  with tempfile.TemporaryDirectory(prefix='rimg-fos6-test-')as d:
   out=P(d)/'new';r=m.write_fos6_only(out,*ARGS)
   self.assertEqual(set(x.name for x in out.iterdir()),{'private-import-only-image-alias.glb','alias-independent.json','receipt.json'})
   self.assertEqual((out/'alias-independent.json').read_bytes(),ARGS[1].read_bytes());self.assertEqual((out/'private-import-only-image-alias.glb').read_bytes(),EXISTING.read_bytes())
   before={x.name:m.H(x.read_bytes())for x in out.iterdir()}
   with self.assertRaises(AssertionError):m.write_fos6_only(out,*ARGS)
   self.assertEqual({x.name:m.H(x.read_bytes())for x in out.iterdir()},before)
 def exact_padded_view(self):
  j,bin=m.parse(RAW.read_bytes());v=j['bufferViews'][3566];start=v['byteOffset'];return bin[start:start+v['byteLength']]
 def test_valid_exact_source_padding_and_crc(self):
  d=self.exact_padded_view();self.assertEqual(len(d),9192);self.assertEqual(m.fos6_aligned_png_crc(d),(9190,2));self.assertEqual(d[-2:],b'\0\0')
 def test_nonzero_padding_rejected(self):
  d=self.exact_padded_view()
  with self.assertRaises(AssertionError):m.fos6_aligned_png_crc(d[:-1]+b'\x01')
 def test_excess_zero_padding_rejected(self):
  d=self.exact_padded_view()
  with self.assertRaises(AssertionError):m.fos6_aligned_png_crc(d+b'\0'*4)
 def test_short_padding_rejected(self):
  d=self.exact_padded_view()
  with self.assertRaises(AssertionError):m.fos6_aligned_png_crc(d[:-1])
 def test_wrong_chunk_crc_rejected_even_with_valid_alignment(self):
  d=bytearray(self.exact_padded_view());d[16]^=1
  with self.assertRaises(AssertionError):m.fos6_aligned_png_crc(bytes(d))
if __name__=='__main__':unittest.main()
