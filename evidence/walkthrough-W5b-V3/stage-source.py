#!/usr/bin/env python3
"""Materialize private W5b V3 (UTC-only) source; no build/test, no dist copy."""
from pathlib import Path
import hashlib,json,shutil,subprocess,sys
V2=Path('/tmp/W5b-MUGI-v2-source')
V3=Path('/tmp/W5b-MUGI-v3-source')
PATCH='e2a5a827ebc44808b36c1a7682d0bf0434ac97e14068eda0e86bf64a0e1cc06a'
OLD='7848f7125b4f58783823c70d1bd6992de461e29f720cb0fc2e6348f5abc65ca2'
NEW='5ddb94198806671938a1c609ada8c3186753945c9bb827f492b748a791ca393b'
DATA='7f054abdbcabb0e3f5ac7cb02081b0e17832f07088fea8a8676c894384c2b168'
ROWS={
 'src/lib/walkthroughProductionPackageV1.ts':('bfed2769c123783ccff9f3433b4cfbde57f306832fd4277d797dd95c5eef8574','b18b5a9accc45afeb5d34507db912b5f8477d4e79d24fc9688f7baa6037fbd08'),
 'src/lib/walkthroughProductionPackageV1.test.ts':('634295cd7de662546d544db39953134c0bd1344efcf8be0b186b6a39711048d3','4e497bd96519f9d335ba72b313998d8fe87f8014eca66ea6bc7f7b0e57e3258e')}
def h(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def inv(root,groups):return {str(p.relative_to(root)):h(p) for g in groups.split('/') for p in (root/g).rglob('*') if p.is_file()}
def dig(m):return hashlib.sha256(json.dumps(m,sort_keys=True,separators=(',',':')).encode()).hexdigest()
assert len(sys.argv)==2
patch=Path(sys.argv[1]).resolve();assert h(patch)==PATCH
a=inv(V2,'src');data=inv(V2,'assets/public/scripts');assert len(a)==1194 and dig(a)==OLD and len(data)==318 and dig(data)==DATA
for k,(old,new) in ROWS.items():assert a[k]==old
assert not V3.exists()
# All config documents copied exact; only known immutable data/dependency symlink targets.
files=['index.html','package.json','package-lock.json','tsconfig.app.json','tsconfig.json','tsconfig.node.json','vite.config.ts']
links=['assets','public','scripts','docs','evidence','node_modules']
assert all((V2/f).is_file() for f in files) and all((V2/f).is_symlink() for f in links)
V3.mkdir();shutil.copytree(V2/'src',V3/'src',copy_function=shutil.copy2)
for f in files:shutil.copy2(V2/f,V3/f)
for f in links:(V3/f).symlink_to((V2/f).resolve(),target_is_directory=True)
assert not (V3/'dist').exists()
subprocess.run(['git','apply','--check',str(patch)],cwd=V3,check=True)
subprocess.run(['git','apply',str(patch)],cwd=V3,check=True)
b=inv(V3,'src');assert len(b)==1194 and dig(b)==NEW
assert {k:(a.get(k),b.get(k))for k in a.keys()|b.keys()if a.get(k)!=b.get(k)}==ROWS
assert inv(V3,'assets/public/scripts')==data and inv(V2,'src')==a
assert all(h(V2/f)==h(V3/f) for f in files) and not(V3/'dist').exists()
print(json.dumps({'stage':str(V3),'sourceCount':len(b),'sourceSHA':dig(b),'dataCount':len(data),'dataSHA':dig(data),'delta':ROWS,'configs':{f:h(V3/f)for f in files},'symlinks':links,'noDist':True,'scope':'source-only not built/tested'},indent=2))
