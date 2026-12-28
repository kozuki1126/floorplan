#!/usr/bin/env python3
import os,hashlib,json,sys
from pathlib import Path
prior=Path('/workspace/scratch/ccdb7c42ce26/checkout-placement-pair-runtime-1237')
base=Path('/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo')
stage=Path(sys.argv[1])
expected=json.loads("[{\"path\":\"src/components/ViewPanel.tsx\",\"before\":{\"size\":49668,\"sha256\":\"ed63b1a43484769b0139b5a091762c39e80c3e982098b7bb1c52c4402aee132b\",\"git\":\"0350ec056860f734100656bdea7314d9bdbb6821\"},\"after\":{\"size\":51341,\"sha256\":\"f284ea00dc1ffd30c4a0607c4f32448cefeaf716ee01771c5f8eed839e4ac32e\",\"git\":\"f49e9a600f32b2f1f366735c8334ad903629c854\"}},{\"path\":\"src/components/ViewPanelSavedGlbGroup.css\",\"before\":null,\"after\":{\"size\":666,\"sha256\":\"a1cd234d3a5ec6ce8cf2c2d98837ef7477272649ec337b08895e2f8312038c2c\",\"git\":\"d87e59b925b1f18b6c74d29e793fedc2d92f68b6\"}},{\"path\":\"src/components/ViewPanelSavedGlbGroup.test.ts\",\"before\":null,\"after\":{\"size\":6321,\"sha256\":\"1a60e6468ee6da182dc961abcbe2d88747518b6871b8a72887ef7e2196d1992e\",\"git\":\"659b1c1624e6dc4a318ce08abfcace8789bea537\"}}]")
pins=json.loads("{\"package.json\":\"33b31a6c080d951a017c884a384c7fb3aa26b8d8868bfeca867697dcb4599882\",\"package-lock.json\":\"2fa1935afbdf4d32802e55b05903a842f7284c5221ff5027ba5d80be0291ef5d\",\"tsconfig.app.json\":\"13be63b3bfc9c0ee08500ff4e46c105b2dcc59a89807d871b63afd5cddd42387\",\"tsconfig.json\":\"770b4140bbb581e2dfd9ea9946ffc9c75a1d86ba7d2db5f77c83e37cbdf9d808\",\"tsconfig.node.json\":\"7bcafaef7cb494b44fc1123b4de6bf3d99d03885d9a16c6eca31bac60bc4a586\",\"vite.config.ts\":\"d2d1dd00bb77530bd35d9ed685e8b1c46a10ba1f7ebe575f79dc64124eac4e98\",\"index.html\":\"b014a7e5d65a005d7a0fab88d0600ef87c3268df0a465be176a81f8596eb58fd\",\"scripts/offline-cg/contract.mjs\":\"16b4e381d8c3630953c86d2209254124ac18fbe73f074f160a31bfe0a8ba386f\",\"scripts/offline-cg/README.md\":\"9405cf63d14e20fd466305ab5745b3d3e3a361263305066f8953f61f010bfd87\",\"scripts/offline-cg/admissions.mjs\":\"72b0685b6757773deb1a0589aa00092e2d454f028bb5c7bfd491eed2880802f0\"}")
def inv(r):
 rows={}
 for dp,ds,fs in os.walk(r/'src',followlinks=True):
  for f in fs:
   p=Path(dp)/f;b=p.read_bytes();rows[p.relative_to(r).as_posix()]={'size':len(b),'sha256':hashlib.sha256(b).hexdigest()}
 h=hashlib.sha256()
 for k,v in sorted(rows.items()):h.update((k+chr(0)+str(v['size'])+chr(0)+v['sha256']+chr(10)).encode())
 return rows,(len(rows),h.hexdigest())
a,ad=inv(base);p,pd=inv(prior);b,bd=inv(stage)
assert ad==pd==(1237,'65a1f559313b14474f65a171112055b88098c7fc4e258926b1be9a41dcdb1574') and a==p
assert bd==(1239,'0cfe820d4e3cddc378e7918a2308efba36c44903e4fab0768d546c319239916d')
diff={k:(a.get(k),b.get(k)) for k in a.keys()|b.keys() if a.get(k)!=b.get(k)}
def only(v):return None if v is None else {k:v[k] for k in ('size','sha256')}
assert diff=={x['path']:(only(x['before']),only(x['after'])) for x in expected}
for k,h in pins.items():
 assert all(hashlib.sha256((r/k).read_bytes()).hexdigest()==h for r in (base,prior,stage)),k
for k in ('assets','public','node_modules','artifacts','docs','evidence'):
 assert (stage/k).resolve()==(prior/k).resolve()==(base/k).resolve(),k
print(json.dumps({'terminal':'SOURCE_VIEW_SAVED_GLB_GROUP_REBASE_EXACT','base':ad,'candidate':bd,'diff':expected,'pins':pins},indent=2))
