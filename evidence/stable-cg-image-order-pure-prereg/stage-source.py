#!/usr/bin/env python3
"""Source-only stage for stable CG pure serializer; no runtime wiring or build."""
from pathlib import Path
import hashlib,json,shutil,subprocess,sys
A=Path('/tmp/cg-passive-ceiling-MUGI-v2-source')
B=Path('/tmp/stable-cg-image-order-PASSIVE-pure-source')
ROWS=json.loads("{\"src/lib/cgGlbStableImageOrderV1.ts\":\"085bc3fa21b64052e48a9fbc0726191dac6432ac08dfc641f5121a75636c90c1\",\"src/lib/cgGlbStableImageOrderV1.test.ts\":\"883e4f0384d6f5fa257a55a0eb5e6d62768995893a938d8c8bb80ed582903e0b\",\"src/lib/__fixtures__/cgImageOrderActualV1.bin\":\"29f549e76355a77ec27b6bffed2e0a47adf4d7ab951882ddd07bb69e0abeb68f\"}")
def h(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def inv(r,groups):return {str(p.relative_to(r)):h(p)for g in groups.split('/')for p in(r/g).rglob('*')if p.is_file()}
def d(m):return hashlib.sha256(json.dumps(m,sort_keys=True,separators=(',',':')).encode()).hexdigest()
assert len(sys.argv)==3
patch=Path(sys.argv[1]).resolve();fixture=Path(sys.argv[2]).resolve()
assert h(patch)=='df6d0ab830996ecd2e447b213df642f58244a54b2b6f561fd83b33666663a459'
assert fixture.stat().st_size==291228 and h(fixture)==ROWS['src/lib/__fixtures__/cgImageOrderActualV1.bin']
a=inv(A,'src');data=inv(A,'assets/public/scripts');dist=inv(A,'dist')
assert (len(a),d(a),len(data),d(data),len(dist),d(dist))==(1189,'6f2ef1edd080a0a4385aeff54539e2bc668b3094592c4c0e504666fdc330a6d2',318,'7f054abdbcabb0e3f5ac7cb02081b0e17832f07088fea8a8676c894384c2b168',7,'6d70b4c4c4342269ff04940c9819244c0c9df0946ae8da4937600a32f76ea563')
assert not B.exists() and not set(a)&set(ROWS)
files=['index.html','package.json','package-lock.json','tsconfig.app.json','tsconfig.json','tsconfig.node.json','vite.config.ts']
links=['assets','public','scripts','docs','evidence','node_modules']
assert all((A/f).is_file()for f in files)and all((A/f).is_symlink()for f in links)
B.mkdir();shutil.copytree(A/'src',B/'src',copy_function=shutil.copy2)
for f in files:shutil.copy2(A/f,B/f)
for f in links:(B/f).symlink_to((A/f).resolve(),target_is_directory=True)
subprocess.run(['git','apply','--check',str(patch)],cwd=B,check=True)
subprocess.run(['git','apply',str(patch)],cwd=B,check=True)
p=B/'src/lib/__fixtures__/cgImageOrderActualV1.bin';p.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(fixture,p)
b=inv(B,'src');assert len(b)==1192 and d(b)=='b65d3fa1afe09addba9abf48de339f78cee97246eb214c9c316f25bcf5fac31e'
assert {k:b[k]for k in b.keys()&ROWS.keys()}==ROWS and {k:b[k]for k in a}==a
assert inv(A,'src')==a and inv(A,'dist')==dist and inv(B,'assets/public/scripts')==data and not(B/'dist').exists()
print(json.dumps({'scope':'source-only pure serializer, no runtime wiring/build','stage':str(B),'sourceCount':len(b),'sourceSHA':d(b),'delta':ROWS,'dataSHA':d(data),'noDist':True},indent=2))
