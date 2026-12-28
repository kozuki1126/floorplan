#!/usr/bin/env python3
"""Create explicit S1 permit after root grant only, no Blender or rendering."""
import ast,hashlib,json,pathlib,sys
P=pathlib.Path;driver,dest=map(P,sys.argv[1:]);assert not dest.exists()
source=driver.read_bytes();sha=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
assert hashlib.sha256(source).hexdigest()=='2c9eb882f5ba2cc74a07ea866602b5d315aa907b66917b9d796a041455eed35b'
vals={}
for n in ast.parse(source).body:
 if isinstance(n,ast.Assign)and len(n.targets)==1 and isinstance(n.targets[0],ast.Name):
  k=n.targets[0].id
  if k in ('ANCHOR_METHOD','ANCHOR','ROUTE','GEOMETRY','PRIOR_STILL','BINARY','NATIVE','RAW','PRIVATE','PROFILE'):vals[k]=ast.literal_eval(n.value)
assert len(vals)==10
for k,p in [('ANCHOR_METHOD','/tmp/gate_east_light_anchors.py'),('ANCHOR','/tmp/east-court-light-anchors-v1.json'),('ROUTE','/tmp/east-court-combined-preflight-v2.json'),('GEOMETRY','/tmp/east-S1-geometry-v1.json'),('PRIOR_STILL','/tmp/east-court-context-stills-v1/receipt.json'),('NATIVE','/tmp/cafe-east-court-v1.floorplan.json'),('RAW','/tmp/offline-cg-result-east-court-b-v1/worker/offline-diagnostic.glb'),('PRIVATE','/tmp/east-court-directed-private-v1/private-import-only.glb')]:assert sha(p)==vals[k],k
g=json.loads(P('/tmp/east-S1-geometry-v1.json').read_text());assert g['terminal']=='PASS_EAST_S1_FIXED_CAMERA_GEOMETRY_ONLY' and not g['sourceApronMaterialTrialEligible']
permit={'schema':'east-court-S1-same-current-B-still-cpu1-permit-v1','action':'render-S1-A0-A1-same-current-East-B','rendererDriverSha256':sha(driver),'geometryReceiptSHA256':vals['GEOMETRY'],'combinedPreflightSHA256':vals['ROUTE'],'current14AnchorReceiptSHA256':vals['ANCHOR'],'anchorMethodSHA256':vals['ANCHOR_METHOD'],'priorActualContextStillSHA256':vals['PRIOR_STILL'],'sourceNativeSHA256':vals['NATIVE'],'sourceRawSHA256':vals['RAW'],'sourcePrivateSHA256':vals['PRIVATE'],'blenderBinarySHA256':vals['BINARY'],'profile':vals['PROFILE']}
with dest.open('x')as f:json.dump(permit,f,indent=2);f.write('\n')
print(sha(dest))
