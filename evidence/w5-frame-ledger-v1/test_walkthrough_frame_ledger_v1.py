#!/usr/bin/env python3
"""Frame ledger portable tests: synthetic positives, real old MUGI negative.
Filesystem tests require writable temporary directory, never a renderer."""
import copy
import json
import os
from pathlib import Path
import struct
import tempfile
import unittest
import zlib
import walkthrough_frame_ledger_v1 as l
import walkthrough_package_preflight_v1 as w
from test_walkthrough_package_preflight_v1 import fixture,pack,SOURCE,PROJECT

SETTINGS={'width':320,'height':180,'samples':4,'profile':'planned-blender-cycles-v1-not-admitted'}
def receipt():
    m,p,j,b=fixture();p['frameRate']=1;m['plan']['frameRate']=1;m['plan']['durationSeconds']=2
    for shot in p['shots']:
        shot['durationSeconds']=1;shot['position']['keys'][-1]['timeSeconds']=1;shot['aim']['track']['keys'][-1]['timeSeconds']=1
    z,g,_=pack(m,p,j,b);r=w.preflight(z,g,SOURCE,PROJECT,SETTINGS);raw=l.canonical(r)
    return raw,l.hashed(raw),r['jobFingerprintSha256'],r['job']
def producer(job_hash,job):
    return l.canonical({'schema':l.RENDERER_SCHEMA,'jobFingerprintSha256':job_hash,'source':job['source'],'sceneSha256':job['sceneSha256'],'sidecarSha256':job['sidecarSha256'],'settings':job['settings'],'renderer':{'name':'Blender Cycles','version':'4.3.2','buildSha256':'b'*64,'configurationSha256':'c'*64},'rendererAdmission':False,'scope':'declared-existing-frame-producer-only-not-authenticated','audio':'none','video':'none'})
def chunk(k,b):
    return struct.pack('>I',len(b))+k+b+struct.pack('>I',zlib.crc32(b,zlib.crc32(k))&0xffffffff)
def png(w=320,h=180,filter_byte=0,extra=b'',data=None):
    ih=struct.pack('>2I5B',w,h,8,2,0,0,0)
    rows=(bytes([filter_byte])+b'\x00\x01\x02'*w)*h if data is None else data
    return l.PNG_SIG+chunk(b'IHDR',ih)+extra+chunk(b'IDAT',zlib.compress(rows))+chunk(b'IEND',b'')
def frame_receipt(sp,job_hash,bind,data):
    return l.canonical({'schema':l.FRAME_SCHEMA,'jobFingerprintSha256':job_hash,'rendererReceiptSha256':bind['sha256'],**{k:sp[k]for k in ('index','shotId','levelId','localFrame','localTimeDenominator','path','width','height')},'bytes':len(data),'sha256':l.hashed(data),'rendererAdmission':False})
class PureTests(unittest.TestCase):
    def setUp(self):
        self.raw,self.rs,self.jh,self.job=receipt();self.pr=producer(self.jh,self.job);self.ps=l.hashed(self.pr);self.binding=l.renderer_binding(self.pr,self.ps,self.jh,self.job)
        self.specs=list(l.specs(self.job));self.sp=self.specs[0];self.png=png();self.fr=frame_receipt(self.sp,self.jh,self.binding,self.png)
    def hold(self,code,fn,*args):
        with self.assertRaisesRegex(l.Hold,'^'+code+'$'):fn(*args)
    def test_real_preflight_synthetic_only_fingerprint_and_schedule(self):
        self.assertEqual(l.job_from_receipt(self.raw,self.rs,self.jh),self.job)
        self.assertEqual([(s['index'],s['shotId'],s['localFrame'],s['localTimeDenominator'])for s in self.specs],[(0,'exterior',0,1),(1,'interior',0,1)])
        self.assertIs(self.job['rendererAdmission'],False)
        self.hold('preflight-receipt-sha',l.job_from_receipt,self.raw,'a'*64,self.jh)
        v=json.loads(self.raw);v['job']['frameCount']=3;raw=l.canonical(v);self.hold('job-fingerprint',l.job_from_receipt,raw,l.hashed(raw),self.jh)
    def test_synthetic_declared_producer_no_renderer_admission(self):
        v=json.loads(self.pr);v['rendererAdmission']=True;raw=l.canonical(v);self.hold('renderer-receipt-job',l.renderer_binding,raw,l.hashed(raw),self.jh,self.job)
        v=json.loads(self.pr);v['source']['sha256']='d'*64;raw=l.canonical(v);self.hold('renderer-receipt-job',l.renderer_binding,raw,l.hashed(raw),self.jh,self.job)
        v=json.loads(self.pr);v['settings']['samples']=5;raw=l.canonical(v);self.hold('renderer-receipt-job',l.renderer_binding,raw,l.hashed(raw),self.jh,self.job)
    def test_png_structural_dimensions_crc_inflate_and_sha(self):
        r=l.png_structure(self.png,320,180);self.assertEqual(r['inflatedScanlineBytes'],180*(320*3+1));self.assertEqual(r['fileSha256'],l.hashed(self.png))
        self.hold('png-dimensions',l.png_structure,self.png,640,360)
        bad=bytearray(self.png);bad[-1]^=1;self.hold('png-crc',l.png_structure,bytes(bad),320,180)
        self.hold('png-inflate-size',l.png_structure,png(data=b'\x00'*10),320,180)
        self.hold('png-inflate-size',l.png_structure,png(data=b'\x00'*(180*(320*3+1)+1)),320,180)
        self.hold('png-row-filter',l.png_structure,png(filter_byte=5),320,180)
        self.hold('png-unsupported-chunk',l.png_structure,png(extra=chunk(b'acTL',b'\0'*8)),320,180)
        self.hold('png-iend',l.png_structure,self.png+b'x',320,180)
    def test_frame_status_pending_missing_failed_verified(self):
        f=lambda x,y,prior=None:l.inspect_frame(self.sp,self.jh,self.binding,x,y,prior)
        self.assertEqual(f(None,None)['status'],'pending');self.assertEqual(f(None,self.fr)['status'],'missing')
        self.assertEqual(f(self.png,None)['issue'],'frame-receipt-missing')
        self.assertEqual(f(self.png+b'x',self.fr)['issue'],'frame-receipt-hash')
        accepted=f(self.png,self.fr);self.assertEqual(accepted['status'],'verified')
        self.assertEqual(f(None,None,accepted)['status'],'missing')
        self.assertEqual(f(self.png,self.fr,accepted),accepted)
        # Same slot with different structurally valid PNG and matching new receipt
        # must not replace an already accepted file.
        new=png(filter_byte=1);rr=frame_receipt(self.sp,self.jh,self.binding,new)
        failed=f(new,rr,accepted);self.assertEqual(failed['issue'],'frame-accepted-collision');self.assertEqual(failed['accepted'],accepted['accepted'])
    def test_stale_receipt_wrong_slot_and_wrong_renderer(self):
        for k,v,issue in [('jobFingerprintSha256','e'*64,'frame-receipt-job'),('rendererReceiptSha256','e'*64,'frame-receipt-job'),('index',1,'frame-receipt-slot'),('path','../frame-000000.png','frame-receipt-slot'),('localFrame',1,'frame-receipt-slot'),('width',640,'frame-receipt-slot')]:
            rr=json.loads(self.fr);rr[k]=v
            self.assertEqual(l.inspect_frame(self.sp,self.jh,self.binding,self.png,l.canonical(rr),None)['issue'],issue)
    def test_journal_integrity_cancel_and_complete_never_admitted(self):
        rows=[l.inspect_frame(sp,self.jh,self.binding,self.png,frame_receipt(sp,self.jh,self.binding,self.png),None)for sp in self.specs]
        a=l.journal_body(self.job,self.jh,self.rs,self.binding,rows,0,None,False);self.assertEqual(a['status'],'ALL_FRAMES_VERIFIED_RENDER_BLOCKED')
        self.assertIs(a['rendererAdmission'],False);self.assertIs(a['videoAdmission'],False);self.assertEqual(a['audio'],'none')
        self.assertEqual(l.validate_journal(l.canonical(a),self.job,self.jh,self.rs),a)
        tampered=copy.deepcopy(a);tampered['frames'][0]['accepted']['fileBytes']+=1
        self.hold('journal-integrity',l.validate_journal,l.canonical(tampered),self.job,self.jh,self.rs)
        cancelled=l.journal_body(self.job,self.jh,self.rs,self.binding,rows,1,l.hashed(l.canonical(a)),True);self.assertEqual(cancelled['status'],'CANCELLED')
        self.assertIs(cancelled['rendererAdmission'],False)
    @unittest.skipUnless(os.environ.get('FLOORPLAN_MUGI_OLD_DIAGNOSTIC'),'optional exact historical MUGI actual frame0/receipt')
    def test_real_old_mugi_diagnostic_even_matching_dimensions_rejected(self):
        r=Path(os.environ['FLOORPLAN_MUGI_OLD_DIAGNOSTIC']);data=(r/'frame-000000.png').read_bytes();raw=(r/'walkthrough-receipt.json').read_bytes()
        self.assertEqual(l.hashed(data),'2c2298be4339f74969a7b1756a494c5ad5de82add1593ec63720088e57ea399f')
        self.assertEqual(l.hashed(raw),'a596de87dfca27f14342915acc14279e3a723c5a303f2a228797a7f10e5a196f')
        old=json.loads(raw);self.assertEqual(old['header']['expectedFrameCount'],20);self.assertEqual(old['header']['fps'],8)
        self.assertEqual(l.png_structure(data,320,180)['fileSha256'],l.hashed(data))
        self.assertNotEqual(old['header']['sourceFingerprint'],self.job['source']['sha256'])
        self.hold('renderer-receipt-job',l.renderer_binding,raw,l.hashed(raw),self.jh,self.job)
        self.assertEqual(l.inspect_frame(self.sp,self.jh,self.binding,data,raw,None)['issue'],'frame-receipt-job')
class FilesystemTests(unittest.TestCase):
    """Writable-only unique tests; no duplicated pure test methods."""
    hold=PureTests.hold
    def setUp(self):
        PureTests.setUp(self);self.tmp=tempfile.TemporaryDirectory();self.addCleanup(self.tmp.cleanup);self.root=Path(self.tmp.name);(self.root/'frames').mkdir();(self.root/'receipts').mkdir()
    def update(self,op,pr=None):
        return l.update(self.root,op,self.raw,self.rs,self.jh,pr,l.hashed(pr)if pr is not None else None)
    def files(self,i,data=None,write_receipt=True):
        sp=self.specs[i];data=self.png if data is None else data;(self.root/sp['path']).write_bytes(data)
        if write_receipt:(self.root/sp['receiptPath']).write_bytes(frame_receipt(sp,self.jh,self.binding,data))
    def test_atomic_init_resume_all_and_cancel(self):
        initial=self.update('init');self.assertEqual(initial['counts']['pending'],2)
        raw=(self.root/'ledger.json').read_bytes();self.assertEqual(l.validate_journal(raw,self.job,self.jh,self.rs),initial)
        self.files(0);one=self.update('resume',self.pr);self.assertEqual(one['counts']['verified'],1);self.assertEqual(one['previousJournalSha256'],l.hashed(raw))
        self.files(1);two=self.update('resume',self.pr);self.assertEqual(two['status'],'ALL_FRAMES_VERIFIED_RENDER_BLOCKED')
        self.assertIs(two['rendererAdmission'],False);self.assertIs(two['videoAdmission'],False)
        cancelled=self.update('cancel');self.assertEqual(cancelled['status'],'CANCELLED');self.assertTrue((self.root/self.sp['path']).exists())
        self.hold('journal-cancelled',self.update,'resume',self.pr)
    def test_no_stale_existing_files_no_global_path_collision(self):
        self.files(0,write_receipt=False);self.hold('init-existing-frames',self.update,'init');(self.root/self.sp['path']).unlink()
        self.update('init');before=(self.root/'ledger.json').read_bytes()
        (self.root/'frames'/'frame-000002.png').write_bytes(self.png)
        self.hold('unexpected-frame-path',self.update,'resume',self.pr);self.assertEqual((self.root/'ledger.json').read_bytes(),before)
        # Cancellation remains available despite bad producer path; no deletion.
        self.assertEqual(self.update('cancel')['status'],'CANCELLED')
        self.assertTrue((self.root/'frames'/'frame-000002.png').exists())
    def test_file_symlink_lock_and_wrong_renderer_never_overwrite(self):
        self.update('init');before=(self.root/'ledger.json').read_bytes()
        outside=self.root/'outside.png';outside.write_bytes(self.png)
        try:(self.root/self.sp['path']).symlink_to(outside)
        except (OSError,NotImplementedError):self.skipTest('symlink unavailable')
        self.hold('path-not-regular',self.update,'resume',self.pr);self.assertEqual((self.root/'ledger.json').read_bytes(),before)
        (self.root/self.sp['path']).unlink();(self.root/'.frame-ledger.lock').write_bytes(b'held')
        self.hold('journal-locked',self.update,'resume',self.pr);(self.root/'.frame-ledger.lock').unlink()
        self.files(0);self.update('resume',self.pr);before=(self.root/'ledger.json').read_bytes()
        pr=json.loads(self.pr);pr['renderer']['buildSha256']='d'*64;self.hold('renderer-receipt-collision',self.update,'resume',l.canonical(pr));self.assertEqual((self.root/'ledger.json').read_bytes(),before)
    def test_missing_accepted_and_changed_bytes_keep_identity(self):
        self.update('init');self.files(0);a=self.update('resume',self.pr);accepted=a['frames'][0]['accepted']
        (self.root/self.sp['path']).unlink();m=self.update('resume',self.pr);self.assertEqual(m['frames'][0]['status'],'missing');self.assertEqual(m['frames'][0]['accepted'],accepted)
        self.files(0,png(filter_byte=1));b=self.update('resume',self.pr);self.assertEqual(b['frames'][0]['issue'],'frame-accepted-collision');self.assertEqual(b['frames'][0]['accepted'],accepted)
        self.files(0);c=self.update('resume',self.pr);self.assertEqual(c['frames'][0]['status'],'verified');self.assertEqual(c['frames'][0]['accepted'],accepted)
if __name__=='__main__':unittest.main(verbosity=2)
