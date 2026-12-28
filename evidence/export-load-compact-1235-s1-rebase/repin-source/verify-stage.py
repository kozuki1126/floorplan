#!/usr/bin/env python3
import os,hashlib,json,sys
from pathlib import Path
P=Path('/tmp/offline-cg-source-package-s1-1233')
Q=Path(sys.argv[1])
def inv(r):
 rows={}
 for d,dirs,files in os.walk(r/'src',followlinks=True):
  for n in files:
   p=Path(d)/n;b=p.read_bytes();rows[p.relative_to(r).as_posix()]={'size':len(b),'sha256':hashlib.sha256(b).hexdigest()}
 h=hashlib.sha256()
 for k,v in sorted(rows.items()):h.update((k+chr(0)+str(v['size'])+chr(0)+v['sha256']+chr(10)).encode())
 return rows,(len(rows),h.hexdigest())
a,x=inv(P);b,y=inv(Q)
assert x==(1233,'88db9695af12eb7fa509602c70f0144716a1bcbf0c34fc90f7f022e4f43f9db8')
assert y==(1235,'964e079e5fbf4bbb2f33ccf2f495f1b37c388baf1c45ad0cb4b68452fb71db80')
diff={k:(a.get(k),b.get(k))for k in a.keys()|b.keys()if a.get(k)!=b.get(k)}
assert diff=={
 'src/components/ExportPanel.tsx':({'size':35090,'sha256':'91f1f064504b3de6eae6f7dc1269ce79b9814b9f579f72189ed2b422a57e674f'},{'size':35916,'sha256':'9e0666955065b6abe9a0cc7b79e31369b2a6e08ae3b6e3037bb3d411c8dac1c7'}),
 'src/components/ExportPanelBusinessSamplesDisclosure.css':(None,{'size':956,'sha256':'d7501584d6046a270dcb2a04ae87e629078537687780951f06f18640ecca4d1d'}),
 'src/components/ExportPanelBusinessSamplesDisclosure.test.ts':(None,{'size':3201,'sha256':'129201d6de0380c3df4c0f69a9d08f93bad1c94360ec4e5b829684dcf7fc6439'})
}
assert a['src/lib/planSvg.ts']==b['src/lib/planSvg.ts']
print('PASS_SOURCE_1235_EXACT_S1_PLUS_3_PATHS')
