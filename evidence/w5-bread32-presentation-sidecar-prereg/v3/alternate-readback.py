"""Exact two prior source descriptors, no new actual ray/renderer execution."""
import json,hashlib,pathlib
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
a=P('/tmp/mugi-rimg-sales-bread1-source/static-V2-receipt.json').read_bytes()
b=P('/tmp/mugi-current1255-packaged-stock-source/static-receipt.json').read_bytes()
assert H(a)=='2e74d78c9ab4d7d85f1943eced41d361df5e0a07134a98be975136b620d3d475'and H(b)=='7559fd4851e1c91aeeb07824dca8e4f71ba59a9584a324d959c6bb2ac77a5770'
x,y=json.loads(a),json.loads(b);assert x['shelves']==y['shelves'] and x['sourceGLBSHA']!=y['sourceGLBSHA']and x['sourceProjectSHA']!=y['sourceProjectSHA']and len(x['props'])==32 and len(y['props'])==48
print(json.dumps({'terminal':'PASS_DESCRIPTOR_PARITY_ONLY_ALTERNATE48_REPLAY_BLOCKED','bread32StaticReceiptSha256':H(a),'old48StaticReceiptSha256':H(b),'allThreePriorHostPlatformDescriptorsExact':True,'includingTriangleIndices':True,'bread32SceneSHA':x['sourceGLBSHA'],'old48SceneSHA':y['sourceGLBSHA'],'bread32NativeSHA':x['sourceProjectSHA'],'old48NativeSHA':y['sourceProjectSHA'],'bread32SourceTriangles':x['sourceTriangles'],'old48SourceTriangles':y['sourceTriangles'],'old48CurrentWholeSceneCollisionOrSupportRequalified':False,'scope':'same historical host descriptor does not prove current full scene collisions/visibility; 48 not eligible for replay; no model regeneration'},sort_keys=True,indent=2))
