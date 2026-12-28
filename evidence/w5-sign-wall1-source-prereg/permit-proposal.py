"""Print exact candidate permit proposal from actual probe; root must explicitly approve."""
import argparse,hashlib,json,pathlib
P=pathlib.Path;D=P(__file__).resolve().parent;H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
p=argparse.ArgumentParser();p.add_argument('probe_sha');a=p.parse_args()
rpath=P('/tmp/w5-sign-wall1-probe-actual/receipt.json');r=json.loads(rpath.read_bytes())
assert H(rpath)==a.probe_sha and r['terminal']=='PASS_SIGN_WALL1_ACTUAL_FACE_MASK_BINDING_ONLY'and r['baseSceneSha256']=='c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09'
print(json.dumps({'schema':'private-sign-wall1-one-lowres-aba-permit-v1','action':'one-private-local-sign-render-diagnostic','probeSha256':a.probe_sha,'driverSha256':H(D/'actual.py'),'materialSha256':H(D/'material.py'),'inkMaskSha256':H(D/'ink-mask.png'),'baseSceneSha256':r['baseSceneSha256'],'scope':'640x36032spp-seed17-no-base-ledger'},sort_keys=True,indent=2))
