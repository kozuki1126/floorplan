#!/usr/bin/env python3
"""Root explicit grant only. 1264 dormant exact private raw4 requalification.
No browser, app, ordinary exporter changes, or new render admission."""
from pathlib import Path
import argparse,hashlib,json,os,re,subprocess,time,sys
P=Path('/tmp/offline-cg-source-package-combined-storage-1255-phase2')
A=Path('/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo')
Q=Path('/tmp/offline-cg-source-package-combined-dormant-1264')
D=Path('/tmp')
OLD={'files':1255,'sha256':'f128aef2c3f0b6df2e03bab15e7899454b630177875e9ac5304a76b509d0d1eb','algorithm':'sorted-src-path-NUL-size-NUL-sha256-LF-v1'}
NEW={**OLD,'files':1264,'sha256':'4b94dfe83d46832f75f29e3f2df0d400a288dfcecd29155d75ffa8c82d03029f'}
OLD_CONTRACT='4b6d7957e97b475aa330cc12f057fe070c1085d6b05873a5006f913f6cd4466d'
NEW_CONTRACT='d4e1f51f94c1456efe61f5ca720c2545540e9417514ffd129e29f5af2c4c5cc9'
OLD_ADMISSIONS='72b0685b6757773deb1a0589aa00092e2d454f028bb5c7bfd491eed2880802f0'
NEW_ADMISSIONS='2adea30137d4b97b796556469eb7cfe2e76d18017e61ede48e75a9814bd4b83f'
OLD_PREDECESSOR='e2319f2b75ced89e57498d017bd9243ff326b88c21ab9280e378564e5e0d8b6f'
PREDECESSOR='258b4531b867590f87c56cd4702c0545c3a623b6eeaa4c9951bc7bb4c02c5037'
ADDED={
 'src/lib/kzBoardOneLinkIntentV1.test.ts':(6192,'ee782f62a261fdb0eee6b8383f5a9e8be7781b8262fa87fc477e8cf851b2777d'),
 'src/lib/kzBoardOneLinkIntentV1.ts':(8475,'5a3414288cf77b30d1d22e8e9b44c60bd77ac4740170b62c1e089ed30a8e1bd5'),
 'src/lib/exportOpaqueImagePlanning.test.ts':(4858,'d3c415a9d9a2d5676c3fbdfff76253d6fc2b065e43e25a085b6cf056a3e37f1c'),
 'src/lib/exportOpaqueImagePlanning.ts':(6909,'30871e77d1b83b1a56ce6ade329d791b3202d3428a093ee4dda8352f990b0e5d'),
 'src/lib/exportOpaqueImageStagingAdapter.ts':(15756,'eece9664d54f262680ec1aad5b97fefc9483e081e4adfd80a5f6670037121587'),
 'src/components/DesignAuthorityDisclosure.css':(1001,'cfe4e1c9e172c50a303f7db477563c0f7d9f13337e922c1e8faa046c8d5bdd79'),
 'src/components/DesignAuthorityDisclosure.test.tsx':(6748,'6ab5984304bf4d3238c31b408624ed0a6b22a04c420e6d381f49b1c02e25889e'),
 'src/components/DesignAuthorityDisclosure.tsx':(4528,'2c312d735c1187b36d7004d694ca99bedfff7ba4eea33e0b873b9412aa78024f'),
 'src/lib/designAuthorityStatus.ts':(5493,'f577e48f444d615deaa5b8d892bf1a97941581eba2f99e0b081be629435d56e7')}
# old manifest / supervisor / worker receipt / raw GLB / trace hashes pinned, in that order.
ARMS={
 'historical':('phase1-historical','7ee11c735f82b1358dc1964851fb0064010217a22e5c185ff71a0968a9dc3aeb','d0d41dc6575881464605e85ae4e6b126c5fcb5524980fb2e726122fb847ebc11',PREDECESSOR,'12d92d61afc1c8c19f6066fe8c53d0962a2b109d64d6090bed11275f19313701','67e5dcb1cc61f7cca2fd8c563a3f20022807381aa833140a09dbacff00e23c23'),
 'p0':('phase2-p0','d776ae34acf898bfcb7a27c6271a6b8ae7e8ea39474b6f3247ce92742eaa1b67','0be21c690a4f9a34d0dc6de02f83b497817233be4f4d7feec0cbb3fda2443092','45fd66367ee9bbddb6b4435d80548641a4e5873889cba6dd869a6398da8ac342','e77fedb4f4006d9e1fbc4d0bef5c45f73d8b9591c65eb5cfd9bb57f6ebc2aa9d','a525171ae60b8fcfc6cb28dfd39ed6556fd5d7c8021540f90e2e12eadb3df653'),
 'active':('phase2-active','3eb4ba0a6baf9e186e9a60f114f249ec217f082978b9d666ad3f282ae4ec4231','10d10a890ef42ddfb9cd38673bdbc8a7d4b95859ac42775dcc8188ae26977c81','1bdd0ac858fdae7cab60a17097afae21bd1389a7f62ddf89452fe5a69bfc5a36','65e92ec78742f2a5f63f0040d0298c97b43681cc6b2342fec11a0b332807ecf5','b69a8db278fbc07bb49fa0cdb29425fbfffbd0c5ee4068f632960aab395824a8'),
 'passive':('phase2-passive','94467f6205c4fd24da9131b8e06f61976047f4584b1106b85a910a0356d21a72','8a0584714cf383ed3474ec9fec4a21afb5db1ae64ddaaa5d501eaf39215d9da7','6b8d45d7687be4d5727b28c57f1df2630966e91665af22f2294fcf5f96131e88','76cb140ec8ceaf07954661fa43b5c408d2477b980d47e377877f8ff90d3038ce','9cde0ce87146d7153b546d181e74e5087ba6bdef645f60cb83bacc7937dedba2')}
FIELDS=['manifest.json','supervisor.json','worker/receipt.json','worker/offline-diagnostic.glb','worker/trace.jsonl']
def sha(b):return hashlib.sha256(b).hexdigest()
def get(p,expected=None,real=True):
 assert p.is_file()and not p.is_symlink()and (not real or p.resolve()==p),str(p)
 raw=p.read_bytes()
 if expected:assert sha(raw)==expected,str(p)
 return raw
def fresh(p):assert not os.path.lexists(p),str(p)
def inv(r,k,strict=False):
 result={}
 for p in (r/k).rglob('*'):
  if strict:assert not p.is_symlink(),str(p)
  if p.is_file():result[str(p.relative_to(r))]=(p.stat().st_size,sha(p.read_bytes()))
 return result
def digest(m):return hashlib.sha256(''.join(f'{k}\0{n}\0{h}\n'for k,(n,h)in sorted(m.items())).encode()).hexdigest()
def out(mode):return D/('offline-cg-result-pack-combined-dormant-1264-'+mode)
def prev(mode):return D/('offline-cg-result-pack-combined-storage-1255-'+ARMS[mode][0])
def rd(mode):return [get(prev(mode)/f,h)for f,h in zip(FIELDS,ARMS[mode][1:])]
def stage(require_repin=True):
 x=inv(P,'src',True);y=inv(Q,'src',True);a=inv(A,'src',True)
 assert x==a and len(x)==OLD['files'] and digest(x)==OLD['sha256']
 assert not x.keys()&ADDED.keys() and y=={**x,**ADDED} and len(y)==NEW['files'] and digest(y)==NEW['sha256']
 s0=inv(P,'scripts',True);s1=inv(Q,'scripts',True);key='scripts/offline-cg/contract.mjs'
 assert s0[key][1]==OLD_CONTRACT
 old=get(P/key,OLD_CONTRACT)
 oldpin=b"files:1255,sha256:'"+OLD['sha256'].encode()+b"'";newpin=b"files:1264,sha256:'"+NEW['sha256'].encode()+b"'"
 assert old.count(oldpin)==1
 changed=old.replace(oldpin,newpin);assert changed.replace(newpin,oldpin)==old and sha(changed)==NEW_CONTRACT
 assert s1==({**s0,key:(len(changed),NEW_CONTRACT)} if require_repin else s0)
 assert get(Q/key,NEW_CONTRACT if require_repin else OLD_CONTRACT)==(changed if require_repin else old)
 if require_repin:assert (Q/key).stat().st_ino!=(P/key).stat().st_ino
 assert inv(P,'assets')==inv(Q,'assets') and inv(P,'public')==inv(Q,'public')
 for k in ['package.json','package-lock.json','vite.config.ts','tsconfig.app.json','tsconfig.node.json','tsconfig.json','index.html','README.md']:assert (P/k).read_bytes()==(Q/k).read_bytes(),k
 olda=get(Path('/tmp/offline-cg-source-package-combined-storage-1255-phase1')/'scripts/offline-cg/admissions.mjs',OLD_ADMISSIONS)
 newa=get(Q/'scripts/offline-cg/admissions.mjs',NEW_ADMISSIONS)
 assert olda.count(OLD_PREDECESSOR.encode())==3 and olda.replace(OLD_PREDECESSOR.encode(),PREDECESSOR.encode())==newa
 for mode in ARMS:
  mb,sb,rb,gb,tb=rd(mode);m=json.loads(mb);s=json.loads(sb);r=json.loads(rb)
  assert m['sourceInventory']==OLD and s['sourceAfter']==OLD and s['preflight']['sourceInventory']==OLD and s['manifestSha']==sha(mb)
  assert s['terminal']==s['verified']['terminal']=='OFFLINE_CG_DIAGNOSTIC_PASS_ONLY' and s['workerExit']=={'code':0,'signal':None,'interrupted':None}
  assert s['workerReceiptSha']==sha(rb) and s['verified']['outputSha']==sha(gb) and r['terminal']=='OFFLINE_NODE_SKIA_SOURCE_EXPORT_DIAGNOSTIC_ONLY'
  assert all(s[k] is r[k] is False for k in ('rendererAdmission','videoAdmission','packageAdmission'))
  for value in [m['native'],*m['controls'].values()]:get(Path(value['path']),value['sha256'])
 print('PASS_EXACT_DORMANT_SOURCE_ADD9_AND_'+('ONE_INVENTORY_PIN'if require_repin else 'UNMODIFIED_CONTRACT'),flush=True)
def runtime():
 # Full source regression already run by parent, verify literal terminal counts and local output identity.
 f=(D/'combined-dormant-1264-full.log').read_text()
 assert re.search(r'Test Files\s+476 passed \(476\)',f)and re.search(r'Tests\s+4913 passed \(4913\)',f)
 for name in ('app-tsc','node-tsc'):assert (D/f'combined-dormant-1264-{name}.log').read_text().strip()=='TSC_PASS'
 orig=inv(A,'dist');cand=inv(Q,'dist')
 assert len(orig)==len(cand)==8 and orig==cand and orig['dist/index.html'][1]=='3bb77d02492a727305b4173bfd42085ace94fbfa4c7ae503af0654bc9569bd3e'
 for p in orig:assert (A/p).read_bytes()==(Q/p).read_bytes()
 print('PASS_ACTUAL_FULL476_4913_AND_DEFAULT_RUNTIME8_BYTE_EXACT',flush=True)
def call(cmd):
 return subprocess.run(cmd,cwd=Q,check=True,stdout=subprocess.PIPE).stdout
def pure():
 log=D/'combined-dormant-1264-raw4-contract-pure.log'
 fresh(log)
 with log.open('xb')as f:subprocess.run(['node','--test','scripts/offline-cg/contract.unit.mjs','scripts/offline-cg/repin-transition.unit.mjs'],cwd=Q,stdout=f,stderr=subprocess.STDOUT,check=True)
 t=log.read_text();assert 'ℹ tests 27' in t and 'ℹ pass 27' in t and 'ℹ fail 0' in t
 a=(D/'combined-storage-1255-phase2-default-files.log').read_text().splitlines()
 r=call([str(Q/'node_modules/.bin/vitest'),'list','--filesOnly','--exclude','evidence/**','src','scripts']);b=r.decode().splitlines()
 assert len(a)==len(set(a))==473 and len(b)==len(set(b))==476 and set(a)<=set(b)
 assert set(b)-set(a)=={p for p in ADDED if p.endswith(('.test.ts','.test.tsx'))}
 z=call([str(Q/'node_modules/.bin/vitest'),'list','--filesOnly','--config','scripts/offline-cg/vitest.offline.config.ts'])
 assert z==(D/'combined-storage-1255-phase2-optin-files.log').read_bytes()and b'officialSourceDiagnostic.worker' in z and not any('officialSourceDiagnostic.worker'in x for x in b)
 for name,raw in [('default',r),('optin',z)]:
  p=D/f'combined-dormant-1264-raw4-{name}-files.log';fresh(p);p.write_bytes(raw)
 print('PASS_CONTRACT27_DISCOVERY476_AND_PRIVATE_OPTIN1',flush=True)
def memory():
 for i in range(19):
  m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',Path('/proc/meminfo').read_text(),re.M).group(1))
  if m>=4194304:return
  print('MEMORY_GATE_WAIT',m,i*5,flush=True)
  if i<18:time.sleep(5)
 raise RuntimeError('memory gate HOLD')
def exact_manifest(mode):
 old=json.loads(rd(mode)[0]);old['sourceRoot']=str(Q);old['sourceInventory']=NEW;old['outputDir']=str(out(mode))
 if mode=='historical':
  assert old['toolPins']['admissionsSha256']==OLD_ADMISSIONS;old['toolPins']['admissionsSha256']=NEW_ADMISSIONS
 else:
  assert old['toolPins']['admissionsSha256']==NEW_ADMISSIONS and old['controls']['serialHistoricalReceipt']['sha256']==PREDECESSOR
  control=out('historical')/'worker/receipt.json';assert get(control,PREDECESSOR)==rd('historical')[2]
  old['controls']['serialHistoricalReceipt']['path']=str(control)
 return old
def validate(mode):
 mb,sb,rb,gb,tb=rd(mode);prior_s=json.loads(sb);oldr=json.loads(rb);m=exact_manifest(mode);o=out(mode)
 fresh_m=get(o/'manifest.json');fresh_s=json.loads(get(o/'supervisor.json'));fresh_r=get(o/'worker/receipt.json');fresh_g=get(o/'worker/offline-diagnostic.glb');trace=get(o/'worker/trace.jsonl')
 assert json.loads(fresh_m)==m and fresh_r==rb and fresh_g==gb
 assert fresh_s['manifestSha']==sha(fresh_m) and fresh_s['workerReceiptSha']==sha(fresh_r)
 expect_pf={**prior_s['preflight'],'sourceInventory':NEW};assert fresh_s['preflight']==expect_pf
 assert fresh_s['sourceAfter']==NEW and fresh_s['verified']==prior_s['verified'] and fresh_s['workerExit']==prior_s['workerExit']
 assert fresh_s['terminal']=='OFFLINE_CG_DIAGNOSTIC_PASS_ONLY' and all(fresh_s[k]is False for k in('rendererAdmission','videoAdmission','packageAdmission'))
 # Timestamps and memory in traces are diagnostic, not exact byte controls.
 trace_rows=[json.loads(x)for x in trace.splitlines()];assert [x['seq']for x in trace_rows]==list(range(1,len(trace_rows)+1))and sum(x['stage']=='terminal'for x in trace_rows)==1
 result={'terminal':'RAW_DORMANT_SOURCE_EXACT_ONLY','mode':mode,'glbSha256':sha(fresh_g),'glbBytes':len(fresh_g),'workerReceiptSha256':sha(fresh_r),'workerReceiptBytes':len(fresh_r),'rawAndReceiptByteExact':True,'verifiedSupervisorExactExceptManifestSourceAndTimes':True,'oldTraceSha256':sha(tb),'freshTraceSha256':sha(trace),'freshTraceRows':len(trace_rows),'rendererAdmission':False,'videoAdmission':False,'packageAdmission':False}
 return result
def run(mode):
 m=exact_manifest(mode);o=out(mode);fresh(o)
 prefix=D/('offline-cg-pack-combined-dormant-1264-'+mode);mp=Path(str(prefix)+'.manifest.json');lp=Path(str(prefix)+'.log');vp=Path(str(prefix)+'.verify.json')
 for p in (mp,lp,vp):fresh(p)
 memory()
 cmd=['node','scripts/offline-cg/make-manifest.mjs',m['admissionId'],m['sourceRoot'],m['native']['path'],m['outputDir'],*[k+'='+v['path']for k,v in m['controls'].items()]]
 raw=call(cmd);assert json.loads(raw)==m and raw==(json.dumps(m,ensure_ascii=False,indent=2)+'\n').encode();mp.write_bytes(raw)
 with lp.open('xb')as log:subprocess.run(['node','scripts/offline-cg/supervisor.mjs','--manifest',str(mp),'--sha256',sha(raw)],cwd=Q,stdout=log,stderr=subprocess.STDOUT,check=True)
 result=validate(mode);vp.write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result),flush=True)
def main():
 p=argparse.ArgumentParser();p.add_argument('mode',choices=['prepatch','stage','run','verify']);a=p.parse_args()
 if a.mode=='prepatch':stage(False);return
 stage();runtime()
 if a.mode=='stage':return
 if a.mode=='run':
  memory();pure()
  for mode in ARMS:run(mode)
 stage();runtime()
 r=[validate(mode)for mode in ARMS]
 print(json.dumps({'terminal':'DORMANT1264_RAW4_WORKER_RECEIPT_GLB_EXACT_ONLY','arms':r,'publicAdmission':False},indent=2))
if __name__=='__main__':main()
