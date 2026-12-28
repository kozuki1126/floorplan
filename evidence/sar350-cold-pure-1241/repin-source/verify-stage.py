#!/usr/bin/env python3
import os,hashlib,sys,json
from pathlib import Path
P=Path('/tmp/offline-cg-source-package-checkout-preview-1239');Q=Path(sys.argv[1])
expected=json.loads("[{\"path\":\"src/lib/sar350PlacementTrial.test.ts\",\"change\":\"add\",\"before\":null,\"after\":{\"size\":7718,\"sha256\":\"a0b1115310d690146366e65717263565f00bcccb4b6bc9aeb6a289f4e8979a1b\"}},{\"path\":\"src/lib/sar350PlacementTrial.ts\",\"change\":\"add\",\"before\":null,\"after\":{\"size\":15211,\"sha256\":\"ac83005ad969f02b9fb97e7b8fffb46c0bc8bbe53015825cd7565f175f871cb4\"}}]")
def inv(r):
 rows={}
 for d,dirs,files in os.walk(r/'src',followlinks=True):
  for n in files:
   p=Path(d)/n;b=p.read_bytes();rows[p.relative_to(r).as_posix()]={'size':len(b),'sha256':hashlib.sha256(b).hexdigest()}
 h=hashlib.sha256()
 for k,v in sorted(rows.items()):h.update((k+chr(0)+str(v['size'])+chr(0)+v['sha256']+chr(10)).encode())
 return rows,(len(rows),h.hexdigest())
a,x=inv(P);b,y=inv(Q);assert x==(1239,'996b4dfe8b387a7dfa0e547921a94d4bb11dd5401893fa6b3bf1ff2e2671bd34') and y==(1241,'b9e0e86429691e3dd092d1a6c3d709c022661a5d706e8851a1b056953102dcd6')
diff={k:(a.get(k),b.get(k))for k in a.keys()|b.keys()if a.get(k)!=b.get(k)}
assert diff=={i['path']:(i['before'],i['after']) for i in expected}
print('PASS_SOURCE_1241_EXACT_SAR350_TWO_PURE_PATHS')
