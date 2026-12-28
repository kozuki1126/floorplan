#!/usr/bin/env python3
import os,hashlib,sys
from pathlib import Path
P=Path('/tmp/offline-cg-source-package-sample-disclosure-1235');Q=Path(sys.argv[1])
def inv(r):
 rows={}
 for d,dirs,files in os.walk(r/'src',followlinks=True):
  for n in files:
   p=Path(d)/n;b=p.read_bytes();rows[p.relative_to(r).as_posix()]={'size':len(b),'sha256':hashlib.sha256(b).hexdigest()}
 h=hashlib.sha256()
 for k,v in sorted(rows.items()):h.update((k+chr(0)+str(v['size'])+chr(0)+v['sha256']+chr(10)).encode())
 return rows,(len(rows),h.hexdigest())
a,x=inv(P);b,y=inv(Q);assert x==(1235,'964e079e5fbf4bbb2f33ccf2f495f1b37c388baf1c45ad0cb4b68452fb71db80') and y==(1237,'65a1f559313b14474f65a171112055b88098c7fc4e258926b1be9a41dcdb1574')
diff={k:(a.get(k),b.get(k))for k in a.keys()|b.keys()if a.get(k)!=b.get(k)}
assert diff=={'src/lib/checkoutPlacementTrial.test.ts':(None,{'size':7065,'sha256':'ad1ee63d0c3edd2401894584c4560568695231078d821e443689a5e6c90cd7f1'}),'src/lib/checkoutPlacementTrial.ts':(None,{'size':14652,'sha256':'d8f8ad06fd72e370ba03cf1270626bdb93eff82d5e97bba21973ecc3e25150e0'})}
print('PASS_SOURCE_1237_EXACT_UI_PLUS_TWO_PURE_PATHS')
