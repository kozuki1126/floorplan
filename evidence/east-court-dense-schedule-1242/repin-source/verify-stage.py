#!/usr/bin/env python3
import os,hashlib,sys,json
from pathlib import Path
P=Path('/tmp/offline-cg-source-package-sar350-1241');Q=Path(sys.argv[1])
expected=json.loads("[{\"path\":\"src/lib/planSvg.ts\",\"change\":\"modify\",\"before\":{\"size\":280716,\"sha256\":\"9602561cfda659f56f4055710c6a39f9cf39f6aa0fa06b50c4052189f691a50a\"},\"after\":{\"size\":285471,\"sha256\":\"3484931f7cd804f9694bb0298420de3c522339e15ab3c7b6b421da8eb23f9c54\"}},{\"path\":\"src/lib/planSvgDenseScheduleLegibility.test.ts\",\"change\":\"add\",\"before\":null,\"after\":{\"size\":15775,\"sha256\":\"f12fefe5a9fb5e3bfaf6b0a16d1891973d58335e6ad54767e78cddc09c7defd4\"}}]")
def inv(r):
 rows={}
 for d,dirs,files in os.walk(r/'src',followlinks=True):
  for n in files:
   p=Path(d)/n;b=p.read_bytes();rows[p.relative_to(r).as_posix()]={'size':len(b),'sha256':hashlib.sha256(b).hexdigest()}
 h=hashlib.sha256()
 for k,v in sorted(rows.items()):h.update((k+chr(0)+str(v['size'])+chr(0)+v['sha256']+chr(10)).encode())
 return rows,(len(rows),h.hexdigest())
a,x=inv(P);b,y=inv(Q);assert x==(1241,'b9e0e86429691e3dd092d1a6c3d709c022661a5d706e8851a1b056953102dcd6') and y==(1242,'28c9463654056c085318c6dd892144c0e16e12dbfe476c752fe1d7b79c7dedc6')
diff={k:(a.get(k),b.get(k))for k in a.keys()|b.keys()if a.get(k)!=b.get(k)}
assert diff=={i['path']:(i['before'],i['after']) for i in expected}
print('PASS_SOURCE_1242_EXACT_DENSE_SCHEDULE_TWO_PATHS')
