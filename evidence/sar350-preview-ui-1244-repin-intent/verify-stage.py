#!/usr/bin/env python3
"""Read-only exact source transition guard. Never edits source or authorizes run."""
import hashlib,json,sys,os
from pathlib import Path
P=Path('/tmp/offline-cg-source-package-dense-schedule-1242');Q=Path(sys.argv[1]);D=Path(__file__).parent
intent=(D/'intent.json').read_bytes()
assert hashlib.sha256(intent).hexdigest()=='5ac40712083db79299259b3b4b355b82337f8fe0fe0541495e1e1c4da62ed0c0'
expected=json.loads(intent)['approvedDiff']
def inv(r):
 rows={}
 for d,dirs,files in os.walk(r/'src',followlinks=False):
  for n in dirs:assert not (Path(d)/n).is_symlink()
  for n in files:
   p=Path(d)/n;assert not p.is_symlink();b=p.read_bytes();rows[p.relative_to(r).as_posix()]={'size':len(b),'sha256':hashlib.sha256(b).hexdigest()}
 h=hashlib.sha256()
 for k,v in sorted(rows.items()):h.update((k+chr(0)+str(v['size'])+chr(0)+v['sha256']+chr(10)).encode())
 return rows,(len(rows),h.hexdigest())
a,x=inv(P);b,y=inv(Q)
assert x==(1242,'28c9463654056c085318c6dd892144c0e16e12dbfe476c752fe1d7b79c7dedc6') and y==(1244,'b701a32b68e8829090d2ee0cf613f89c01bb05d6bc2f0fee18a4a4546dde22a2')
diff={k:(a.get(k),b.get(k)) for k in a.keys()|b.keys() if a.get(k)!=b.get(k)}
assert diff=={i['path']:(i['before'],i['after']) for i in expected}
print('PASS_SOURCE_1244_EXACT_SAR350_PREVIEW_FIVE_PATHS')
