#!/usr/bin/env python3
"""Read-only exact source transition guard. Never edits source or authorizes run."""
import hashlib,json,sys,os
from pathlib import Path
P=Path('/tmp/offline-cg-source-package-sar350-preview-1244');Q=Path(sys.argv[1]);D=Path(__file__).parent
intent=(D/'intent.json').read_bytes()
assert hashlib.sha256(intent).hexdigest()=='4e8ebcfda71afe723679be17cafd005c9bda0faa90f09214ab83e4fbfb33f77c'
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
assert x==(1244,'b701a32b68e8829090d2ee0cf613f89c01bb05d6bc2f0fee18a4a4546dde22a2') and y==(1246,'ab84a7273a5b8ab6354532a3bf6ef8faebf175bb61a0af5241925e3f7a07bc01')
diff={k:(a.get(k),b.get(k)) for k in a.keys()|b.keys() if a.get(k)!=b.get(k)}
assert diff=={i['path']:(i['before'],i['after']) for i in expected}
print('PASS_SOURCE_1246_EXACT_VIEW_SAVED_GLB_THREE_PATHS')
