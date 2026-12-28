#!/usr/bin/env python3
import os,hashlib,json,sys
from pathlib import Path
base,stage=map(Path,sys.argv[1:])
delta=json.loads("[{\"path\":\"src/components/Inspector.tsx\",\"size\":213298,\"sha256\":\"3f5bb606b87151a48689c69529deff40de4f34dceefcd65268dc86f3c30d7b47\",\"git\":\"ed34e3431d3327cd26dcfdd2f62ae2fc352c964d\"},{\"path\":\"src/components/InspectorDiagramMeasurementDisclosure.tsx\",\"size\":3746,\"sha256\":\"050bc969e0c1f0e9d15a45a4b8b119cb37e53959097d5d3f0e986bb7cc2eef44\",\"git\":\"5e51ab185f69a40d2df71c7df2f28d8fb4b17aa9\"},{\"path\":\"src/components/InspectorDiagramMeasurementDisclosure.css\",\"size\":976,\"sha256\":\"18e064f514b89f4b3de2ca1c92fca3fffbb66ddd961c6f7a8e562d3fcb9146f5\",\"git\":\"127b0b47d90f6b54d82c0792a859b0b5fbcc0f74\"},{\"path\":\"src/components/InspectorDiagramMeasurementDisclosure.test.tsx\",\"size\":7049,\"sha256\":\"b89d03f9a17b8f76e2e7596728b47fcf6c26ba079025cf63c7e4233c59b21218\",\"git\":\"f84d5d3c2f02d93235b6b2ba9d412812be95b722\"}]")
known={(1242,'28c9463654056c085318c6dd892144c0e16e12dbfe476c752fe1d7b79c7dedc6'):(1245,'c094113b2225a7aa2965277fbeb3b7e12d4e933c404a2092ddbcc99c7b1ab22e'),(1244,'b701a32b68e8829090d2ee0cf613f89c01bb05d6bc2f0fee18a4a4546dde22a2'):(1247,'ef6d676ec2735633b10202d8031f15ae2b36a2d576a3d3e68767366af4e7d90e')}
def inv(r):
 rows={}
 for dp,ds,fs in os.walk(r/'src',followlinks=True):
  for n in fs:
   p=Path(dp)/n;b=p.read_bytes();rows[p.relative_to(r).as_posix()]=[len(b),hashlib.sha256(b).hexdigest()]
 h=hashlib.sha256()
 for k,(size,s) in sorted(rows.items()):h.update((k+chr(0)+str(size)+chr(0)+s+chr(10)).encode())
 return rows,(len(rows),h.hexdigest())
a,x=inv(base);b,y=inv(stage);assert x in known and y==known[x]
diff={k:(a.get(k),b.get(k))for k in a.keys()|b.keys()if a.get(k)!=b.get(k)}
expected={d['path']:(None if i else [212449,'2c2d0b37b9db7c4bfa22915d9462fd20a9a0cd6c6c7ed394958e46b11eaf74fd'],[d['size'],d['sha256']])for i,d in enumerate(delta)}
assert diff==expected
for k in ['package.json','package-lock.json','tsconfig.app.json','tsconfig.node.json','vite.config.ts','scripts/offline-cg/contract.mjs','scripts/offline-cg/README.md','scripts/offline-cg/admissions.mjs']:
 assert (base/k).read_bytes()==(stage/k).read_bytes(),k
for k in ['assets','public','node_modules','artifacts','docs','evidence']:assert (base/k).resolve()==(stage/k).resolve(),k
print(json.dumps(dict(terminal='PASS_INSPECTOR_DIAGRAM_MEASUREMENT_EXACT_SOURCE_ONLY',base=x,candidate=y,delta=delta)))
