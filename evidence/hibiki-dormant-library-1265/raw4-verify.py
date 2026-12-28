#!/usr/bin/env python3
"""Root explicit grant only. 1265 dormant opaque adapter exact private raw4 requalification.
No browser, app, ordinary exporter changes, or new render admission."""
from pathlib import Path
import argparse,hashlib,json,os,re,subprocess,time,sys
P=Path('/tmp/offline-cg-source-package-combined-dormant-1264')
A=Path('/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo')
Q=Path('/tmp/offline-cg-source-package-hibiki-dormant-adapter-1265')
D=Path('/tmp')
OLD={'files':1264,'sha256':'4b94dfe83d46832f75f29e3f2df0d400a288dfcecd29155d75ffa8c82d03029f','algorithm':'sorted-src-path-NUL-size-NUL-sha256-LF-v1'}
NEW={**OLD,'files':1265,'sha256':'ab801262ff5b9ea790ecc4693bf3903f76db8443b9e33378ca5e53f46ccb913a'}
OLD_CONTRACT='d4e1f51f94c1456efe61f5ca720c2545540e9417514ffd129e29f5af2c4c5cc9'
NEW_CONTRACT='30f2595b0d97c46a4fe0c64730d4d846afd1a98c899a174030eb5d8ce80cbc41'
ADMISSIONS='2adea30137d4b97b796556469eb7cfe2e76d18017e61ede48e75a9814bd4b83f'
PREDECESSOR='258b4531b867590f87c56cd4702c0545c3a623b6eeaa4c9951bc7bb4c02c5037'
REPLACED={'src/lib/exportOpaqueImageStagingAdapter.ts':(30766,'dc7f6f3528788fdefbedf6cefe278b505e0ef9c42cdea768bb4329f7e027f204')}
ADDED={'src/lib/exportOpaqueImageStagingAdapter.test.ts':(5747,'1dc548e05b3321664ea35435cf7a50d7a09260bd49de2fa5d63ff852290dfe60')}
ARMS={
'historical':('a07b5c04903957e9f974f307a6c59847aa6ff0344d290bc46563077baf376534', 'fd66f866542339dea24652b87e0b8748ffcb2e253b9a8e0c53cd08a4b7118a41', '258b4531b867590f87c56cd4702c0545c3a623b6eeaa4c9951bc7bb4c02c5037', '12d92d61afc1c8c19f6066fe8c53d0962a2b109d64d6090bed11275f19313701', '3ba6999ffca0df4ec7521f3b6fa1d78bf6d4ff7c2cb54860edbe9118261bc1a3'),
'p0':('93609d12e1b1d80bba433d0c5f59eedb203443c11d45389fc31c00cd7df62eea', '3eb1b28fe4a6d2a4eb42a0215f53a7560d258a78bad0e025a79fbb7060ff6917', '45fd66367ee9bbddb6b4435d80548641a4e5873889cba6dd869a6398da8ac342', 'e77fedb4f4006d9e1fbc4d0bef5c45f73d8b9591c65eb5cfd9bb57f6ebc2aa9d', 'd8779fd116720497916dd338d482615b780b1c5405b997c90016f62e6c60fe5e'),
'active':('28509cdcdb398d999472844f565131bd97d1fc99524042b3eb0ab1349a2ee505', '68d82c8835f496eabc96dd6dc77b971cae5686ee196e7f4e970cde3228a034ee', '1bdd0ac858fdae7cab60a17097afae21bd1389a7f62ddf89452fe5a69bfc5a36', '65e92ec78742f2a5f63f0040d0298c97b43681cc6b2342fec11a0b332807ecf5', 'ab9d2e369a5a9fbe93cf43e358b0abbbe246c69f1721f7fbb9de224e20e38fbd'),
'passive':('49a443da26c0b38ae5227e89ccf55328b35572bc69a33289b536667915f953d3', 'ba540002841843b26a2052187c549b37f823ece5b0ece847f60a01707bd9d2bb', '6b8d45d7687be4d5727b28c57f1df2630966e91665af22f2294fcf5f96131e88', '76cb140ec8ceaf07954661fa43b5c408d2477b980d47e377877f8ff90d3038ce', '62e3d53618cd44efaac80f56a4f28f4b7cf1200885bbdc4434f771253a88fad2'),
}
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
def out(mode):return D/('offline-cg-result-pack-hibiki-dormant-1265-'+mode)
def prev(mode):return D/('offline-cg-result-pack-combined-dormant-1264-'+mode)
def rd(mode):return [get(prev(mode)/f,h)for f,h in zip(FIELDS,ARMS[mode])]
def stage(require_repin=True):
 x=inv(P,'src',True);y=inv(Q,'src',True)
 assert len(x)==OLD['files'] and digest(x)==OLD['sha256'] and x['src/lib/exportOpaqueImageStagingAdapter.ts']==(15756,'eece9664d54f262680ec1aad5b97fefc9483e081e4adfd80a5f6670037121587')
 assert not x.keys()&ADDED.keys() and y=={**x,**REPLACED,**ADDED} and len(y)==NEW['files'] and digest(y)==NEW['sha256']
 s0=inv(P,'scripts',True);s1=inv(Q,'scripts',True);key='scripts/offline-cg/contract.mjs'
 assert s0[key][1]==OLD_CONTRACT
 old=get(P/key,OLD_CONTRACT)
 oldpin=b"files:1264,sha256:'"+OLD['sha256'].encode()+b"'";newpin=b"files:1265,sha256:'"+NEW['sha256'].encode()+b"'"
 assert old.count(oldpin)==1
 changed=old.replace(oldpin,newpin);assert changed.replace(newpin,oldpin)==old and sha(changed)==NEW_CONTRACT
 assert s1==({**s0,key:(len(changed),NEW_CONTRACT)} if require_repin else s0)
 assert get(Q/key,NEW_CONTRACT if require_repin else OLD_CONTRACT)==(changed if require_repin else old)
 if require_repin:assert (Q/key).stat().st_ino!=(P/key).stat().st_ino
 assert inv(P,'assets')==inv(Q,'assets') and inv(P,'public')==inv(Q,'public')
 for k in ['package.json','package-lock.json','vite.config.ts','tsconfig.app.json','tsconfig.node.json','tsconfig.json','index.html','README.md']:assert (P/k).read_bytes()==(Q/k).read_bytes(),k
 assert get(P/'scripts/offline-cg/admissions.mjs',ADMISSIONS)==get(Q/'scripts/offline-cg/admissions.mjs',ADMISSIONS)
 for mode in ARMS:
  mb,sb,rb,gb,tb=rd(mode);m=json.loads(mb);s=json.loads(sb);r=json.loads(rb)
  assert m['sourceInventory']==OLD and s['sourceAfter']==OLD and s['preflight']['sourceInventory']==OLD and s['manifestSha']==sha(mb)
  assert s['terminal']==s['verified']['terminal']=='OFFLINE_CG_DIAGNOSTIC_PASS_ONLY' and s['workerExit']=={'code':0,'signal':None,'interrupted':None}
  assert s['workerReceiptSha']==sha(rb) and s['verified']['outputSha']==sha(gb) and r['terminal']=='OFFLINE_NODE_SKIA_SOURCE_EXPORT_DIAGNOSTIC_ONLY'
  assert all(s[k] is r[k] is False for k in ('rendererAdmission','videoAdmission','packageAdmission'))
  for value in [m['native'],*m['controls'].values()]:get(Path(value['path']),value['sha256'])
 print('PASS_EXACT_DORMANT_ADAPTER_REPLACE1_ADD1_AND_'+('ONE_INVENTORY_PIN'if require_repin else 'UNMODIFIED_CONTRACT'),flush=True)
def runtime():
 # Full source regression already run by parent, verify literal terminal counts and local output identity.
 f=(D/'hibiki-dormant-1265-full.log').read_text()
 assert re.search(r'Test Files\s+477 passed \(477\)',f)and re.search(r'Tests\s+4928 passed \(4928\)',f)
 for name in ('app-tsc','node-tsc'):assert (D/f'hibiki-dormant-1265-{name}.log').read_text().strip()=='TSC_PASS'
 orig=inv(P,'dist');cand=inv(Q,'dist')
 assert len(orig)==len(cand)==8 and orig==cand and orig['dist/index.html'][1]=='3bb77d02492a727305b4173bfd42085ace94fbfa4c7ae503af0654bc9569bd3e'
 for p in orig:assert (P/p).read_bytes()==(Q/p).read_bytes()
 print('PASS_ACTUAL_FULL477_4928_AND_DEFAULT_RUNTIME8_BYTE_EXACT',flush=True)
def call(cmd):
 return subprocess.run(cmd,cwd=Q,check=True,stdout=subprocess.PIPE).stdout
def pure():
 log=D/'hibiki-dormant-1265-raw4-contract-pure.log'
 fresh(log)
 with log.open('xb')as f:subprocess.run(['node','--test','scripts/offline-cg/contract.unit.mjs','scripts/offline-cg/repin-transition.unit.mjs'],cwd=Q,stdout=f,stderr=subprocess.STDOUT,check=True)
 t=log.read_text();assert 'ℹ tests 27' in t and 'ℹ pass 27' in t and 'ℹ fail 0' in t
 a=(D/'combined-dormant-1264-raw4-default-files.log').read_text().splitlines()
 r=call([str(Q/'node_modules/.bin/vitest'),'list','--filesOnly','--exclude','evidence/**','src','scripts']);b=r.decode().splitlines()
 assert len(a)==len(set(a))==476 and len(b)==len(set(b))==477 and set(a)<=set(b)
 assert set(b)-set(a)=={p for p in ADDED if p.endswith(('.test.ts','.test.tsx'))}
 z=call([str(Q/'node_modules/.bin/vitest'),'list','--filesOnly','--config','scripts/offline-cg/vitest.offline.config.ts'])
 assert z==(D/'combined-dormant-1264-raw4-optin-files.log').read_bytes()and b'officialSourceDiagnostic.worker' in z and not any('officialSourceDiagnostic.worker'in x for x in b)
 for name,raw in [('default',r),('optin',z)]:
  p=D/f'hibiki-dormant-1265-raw4-{name}-files.log';fresh(p);p.write_bytes(raw)
 print('PASS_CONTRACT27_DISCOVERY477_AND_PRIVATE_OPTIN1',flush=True)
def memory():
 for i in range(19):
  m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',Path('/proc/meminfo').read_text(),re.M).group(1))
  if m>=4194304:return
  print('MEMORY_GATE_WAIT',m,i*5,flush=True)
  if i<18:time.sleep(5)
 raise RuntimeError('memory gate HOLD')
def exact_manifest(mode):
 old=json.loads(rd(mode)[0]);old['sourceRoot']=str(Q);old['sourceInventory']=NEW;old['outputDir']=str(out(mode))
 assert old['toolPins']['admissionsSha256']==ADMISSIONS
 if mode!='historical':
  assert old['controls']['serialHistoricalReceipt']['sha256']==PREDECESSOR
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
 prefix=D/('offline-cg-pack-hibiki-dormant-1265-'+mode);mp=Path(str(prefix)+'.manifest.json');lp=Path(str(prefix)+'.log');vp=Path(str(prefix)+'.verify.json')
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
 print(json.dumps({'terminal':'DORMANT1265_RAW4_WORKER_RECEIPT_GLB_EXACT_ONLY','arms':r,'publicAdmission':False},indent=2))
if __name__=='__main__':main()
