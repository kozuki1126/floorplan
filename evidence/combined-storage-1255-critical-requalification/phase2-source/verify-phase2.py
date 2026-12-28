#!/usr/bin/env python3
"""Read-only exact phase2 source/receipt requalification. No execution/admission."""
from pathlib import Path
import hashlib,json,sys,os
P=Path('/tmp/offline-cg-source-package-combined-storage-1255-phase1')
Q=Path('/tmp/offline-cg-source-package-combined-storage-1255-phase2')
R=Path('/tmp/offline-cg-result-pack-combined-storage-1255-phase1-historical')
BASE='/tmp/offline-cg-result-pack-view-saved-glb-1246-'
OLD=b'b3891161b4042d91d0678d9b6e706b1cba278faad0ff3956b415319a1b4e4ae5'
NEW=b'8309b764476f6fa84c4b67c09d9d7e78d522e1a8960d750a69b63fd0df4d6d62'
PRE=b'e2319f2b75ced89e57498d017bd9243ff326b88c21ab9280e378564e5e0d8b6f'
ACT=b'258b4531b867590f87c56cd4702c0545c3a623b6eeaa4c9951bc7bb4c02c5037'
TO0=b'72b0685b6757773deb1a0589aa00092e2d454f028bb5c7bfd491eed2880802f0'
TO1=b'2adea30137d4b97b796556469eb7cfe2e76d18017e61ede48e75a9814bd4b83f'
def sha(b):return hashlib.sha256(b).hexdigest()
def inv(r):
 assert r.resolve()==r and not r.is_symlink()
 rows={}
 for d,dirs,files in os.walk(r/'src',followlinks=False):
  for n in dirs:assert not (Path(d)/n).is_symlink()
  for n in files:
   p=Path(d)/n;assert p.is_file() and not p.is_symlink()
   b=p.read_bytes();rows[p.relative_to(r).as_posix()]={'size':len(b),'sha256':sha(b)}
 h=hashlib.sha256()
 for k,v in sorted(rows.items()):h.update((k+chr(0)+str(v['size'])+chr(0)+v['sha256']+chr(10)).encode())
 return rows,(len(rows),h.hexdigest())
def stage():
 x,xi=inv(P);y,yi=inv(Q)
 assert x==y and xi==yi==(1255,'f128aef2c3f0b6df2e03bab15e7899454b630177875e9ac5304a76b509d0d1eb')
 old=(Path(BASE+'historical')/'worker/receipt.json').read_bytes();actual=(R/'worker/receipt.json').read_bytes()
 assert sha(old)==PRE.decode() and sha(actual)==ACT.decode() and old.count(OLD)==1 and old.replace(OLD,NEW)==actual
 assert (Path(BASE+'historical')/'worker/offline-diagnostic.glb').read_bytes()==(R/'worker/offline-diagnostic.glb').read_bytes()
 assert json.loads((R/'supervisor.json').read_bytes())['terminal']=='OFFLINE_CG_DIAGNOSTIC_PASS_ONLY'
 a=(P/'scripts/offline-cg/admissions.mjs').read_bytes();b=(Q/'scripts/offline-cg/admissions.mjs').read_bytes()
 assert sha(a)==TO0.decode() and a.count(PRE)==3 and b==a.replace(PRE,ACT) and sha(b)==TO1.decode()
 assert b.replace(ACT,PRE)==a
 c=(P/'scripts/offline-cg/contract.mjs').read_bytes();d=(Q/'scripts/offline-cg/contract.mjs').read_bytes()
 assert c.count(TO0)==1 and d==c.replace(TO0,TO1) and sha(d)=='4b6d7957e97b475aa330cc12f057fe070c1085d6b05873a5006f913f6cd4466d'
 assert sha((Q/'scripts/offline-cg/README.md').read_bytes())=='488bd38143dbf9045e343475f58cceac8e7d911ae7ef08d2847332d230ac6810'
 oldScripts={str(p.relative_to(P)):sha(p.read_bytes()) for p in (P/'scripts').rglob('*') if p.is_file()}
 newScripts={str(p.relative_to(Q)):sha(p.read_bytes()) for p in (Q/'scripts').rglob('*') if p.is_file()}
 assert {k for k in oldScripts.keys()|newScripts.keys() if oldScripts.get(k)!=newScripts.get(k)}=={'scripts/offline-cg/admissions.mjs','scripts/offline-cg/contract.mjs','scripts/offline-cg/README.md'}
 for k in ['package.json','package-lock.json','vite.config.ts','tsconfig.app.json','tsconfig.node.json','tsconfig.json','index.html','README.md']:assert (P/k).read_bytes()==(Q/k).read_bytes()
 print('PASS_EXACT_PHASE2_ACTUAL_PREDECESSOR_ONLY')
def serial(mode):
 assert mode in ['p0','active','passive']
 stage()
 prior=Path(BASE+mode);fresh=Path('/tmp/offline-cg-result-pack-combined-storage-1255-phase2-'+mode)
 oldg=(prior/'worker/offline-diagnostic.glb').read_bytes();newg=(fresh/'worker/offline-diagnostic.glb').read_bytes()
 oldr=(prior/'worker/receipt.json').read_bytes();newr=(fresh/'worker/receipt.json').read_bytes()
 assert newg==oldg and oldr.count(OLD)==1 and oldr.count(PRE)==1 and newr==oldr.replace(OLD,NEW).replace(PRE,ACT)
 r=json.loads(newr);assert r['terminal']=='OFFLINE_NODE_SKIA_SOURCE_EXPORT_DIAGNOSTIC_ONLY'
 assert r['sourcePins']['src/lib/storage.ts']==NEW.decode() and r['sameBackendControlPredecessor']['receiptSha']==ACT.decode()
 assert all(r[k] is False for k in ['rendererAdmission','videoAdmission','packageAdmission'])
 assert r['serializedEncoder']['maxActive']==1 and r['serializedEncoder']['rejected']==0
 assert json.loads((fresh/'supervisor.json').read_bytes())['terminal']=='OFFLINE_CG_DIAGNOSTIC_PASS_ONLY'
 print(json.dumps({'terminal':'SERIAL_STORAGE_CRITICAL_PIN_QUALIFIED_ONLY','mode':mode,'oldGLBSha256':sha(oldg),'newGLBSha256':sha(newg),'oldReceiptSha256':sha(oldr),'actualNewReceiptSha256':sha(newr),'soleReceiptChanges':['sourcePins.src/lib/storage.ts','sameBackendControlPredecessor.receiptSha'],'actualPredecessorReceiptSha256':ACT.decode(),'rendererAdmission':False,'videoAdmission':False,'packageAdmission':False},indent=2))
if __name__=='__main__':
 assert len(sys.argv)==2
 stage() if sys.argv[1]=='stage' else serial(sys.argv[1])
