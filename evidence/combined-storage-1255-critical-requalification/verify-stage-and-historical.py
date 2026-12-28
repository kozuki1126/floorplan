#!/usr/bin/env python3
"""Read-only critical source and historical receipt verifier. Not admission."""
from pathlib import Path
import hashlib,json,sys,os
P=Path('/tmp/offline-cg-source-package-view-saved-glb-1246')
Q=Path('/tmp/offline-cg-source-package-combined-storage-1255-phase1')
D=Path(__file__).parent
OLD=b'b3891161b4042d91d0678d9b6e706b1cba278faad0ff3956b415319a1b4e4ae5'
NEW=b'8309b764476f6fa84c4b67c09d9d7e78d522e1a8960d750a69b63fd0df4d6d62'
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
 intent=(D/'intent.json').read_bytes()
 assert sha(intent)=='d531262f428e2f3637b7162de8e82cabf3346357f02d1105c089aea8c91d079e'
 a,x=inv(P);b,y=inv(Q)
 assert x==(1246,'ab84a7273a5b8ab6354532a3bf6ef8faebf175bb61a0af5241925e3f7a07bc01')
 assert y==(1255,'f128aef2c3f0b6df2e03bab15e7899454b630177875e9ac5304a76b509d0d1eb')
 diff={k:(a.get(k),b.get(k)) for k in a.keys()|b.keys() if a.get(k)!=b.get(k)}
 assert diff=={i['path']:(i['before'],i['after']) for i in json.loads(intent)['approvedDiff']}
 c=(P/'scripts/offline-cg/contract.mjs').read_bytes(); n=(Q/'scripts/offline-cg/contract.mjs').read_bytes()
 assert c.count(OLD)==1 and n==c.replace(OLD,NEW).replace(b"files:1246,sha256:'ab84a7273a5b8ab6354532a3bf6ef8faebf175bb61a0af5241925e3f7a07bc01'",b"files:1255,sha256:'f128aef2c3f0b6df2e03bab15e7899454b630177875e9ac5304a76b509d0d1eb'")
 assert sha(n)=='1ed0d2e7fdbb388601f384c87e534753a8df5a69ce6fae198cf6c50f8870531d'
 assert sha((Q/'scripts/offline-cg/README.md').read_bytes())=='3ffc2fe53ffbbd1274a7a3b42f28d6bf4f3aa9504b3ba894fb8a23057d9de71e'
 oldScripts={str(p.relative_to(P)):sha(p.read_bytes()) for p in (P/'scripts').rglob('*') if p.is_file()}
 newScripts={str(p.relative_to(Q)):sha(p.read_bytes()) for p in (Q/'scripts').rglob('*') if p.is_file()}
 assert {k for k in oldScripts.keys()|newScripts.keys() if oldScripts.get(k)!=newScripts.get(k)}=={'scripts/offline-cg/contract.mjs','scripts/offline-cg/README.md'}
 assert oldScripts['scripts/offline-cg/admissions.mjs']=='72b0685b6757773deb1a0589aa00092e2d454f028bb5c7bfd491eed2880802f0'
 for k in ['package.json','package-lock.json','vite.config.ts','tsconfig.app.json','tsconfig.node.json','tsconfig.json','index.html','README.md']:
  assert (P/k).read_bytes()==(Q/k).read_bytes()
 print('PASS_EXACT_1255_PHASE1_SOURCE_AND_ONLY_STORAGE_PIN_CHANGE')
def historical():
 stage()
 prior=Path('/tmp/offline-cg-result-pack-view-saved-glb-1246-historical')
 fresh=Path('/tmp/offline-cg-result-pack-combined-storage-1255-phase1-historical')
 oldg=(prior/'worker/offline-diagnostic.glb').read_bytes()
 newg=(fresh/'worker/offline-diagnostic.glb').read_bytes()
 oldr=(prior/'worker/receipt.json').read_bytes()
 newr=(fresh/'worker/receipt.json').read_bytes()
 assert sha(oldg)=='12d92d61afc1c8c19f6066fe8c53d0962a2b109d64d6090bed11275f19313701' and newg==oldg
 assert sha(oldr)=='e2319f2b75ced89e57498d017bd9243ff326b88c21ab9280e378564e5e0d8b6f'
 assert oldr.count(OLD)==1 and newr==oldr.replace(OLD,NEW)
 op=json.loads(oldr);np=json.loads(newr)
 assert op['sourcePins']['src/lib/storage.ts']==OLD.decode() and np['sourcePins']['src/lib/storage.ts']==NEW.decode()
 assert np['terminal']=='OFFLINE_NODE_SKIA_SOURCE_EXPORT_DIAGNOSTIC_ONLY'
 assert all(np[k] is False for k in ['rendererAdmission','videoAdmission','packageAdmission'])
 assert np['sameBackendControl']['nonImageExact'] and np['sameBackendControl']['exactFields'] and np['sameBackendControl']['logicalPixelsExact'] and np['sameBackendControl']['logicalEncodedExact']
 assert np['serializedEncoder']['maxActive']==1 and np['serializedEncoder']['rejected']==0
 superv=json.loads((fresh/'supervisor.json').read_bytes())
 assert superv['terminal']=='OFFLINE_CG_DIAGNOSTIC_PASS_ONLY'
 print(json.dumps({'terminal':'HISTORICAL_STORAGE_CRITICAL_PIN_QUALIFIED_ONLY','oldGLBSha256':sha(oldg),'newGLBSha256':sha(newg),'oldReceiptSha256':sha(oldr),'actualNewReceiptSha256':sha(newr),'soleReceiptChange':'sourcePins.src/lib/storage.ts','oldStoragePin':OLD.decode(),'newStoragePin':NEW.decode(),'serialPhase2AllowedOnlyAfterRootReview':True,'rendererAdmission':False,'videoAdmission':False,'packageAdmission':False},indent=2))
if __name__=='__main__':
 assert len(sys.argv)==2 and sys.argv[1] in ['stage','historical']
 (stage if sys.argv[1]=='stage' else historical)()
