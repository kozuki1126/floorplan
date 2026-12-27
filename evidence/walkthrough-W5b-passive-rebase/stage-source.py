#!/usr/bin/env python3
"""Stage exact W5b after passive source, source-only, no build/test."""
from pathlib import Path
import hashlib,json,shutil,subprocess,sys
A=Path('floorplan-recovered-repo').resolve()
B=Path('/tmp/W5b-PASSIVE-v3-source')
DEPS=Path('/tmp/W5b-MUGI-v3-source/node_modules').resolve()
OLD='6f2ef1edd080a0a4385aeff54539e2bc668b3094592c4c0e504666fdc330a6d2'
NEW='ec4d5fa2a9db52244a6b1faa088a9d647b6592c92cf006514ad508e573d1868c'
DATA='7f054abdbcabb0e3f5ac7cb02081b0e17832f07088fea8a8676c894384c2b168'
PATCH='b6cbce4b0f35eb7f18046711437868a9c5a8a9f7a8a665f8608b456a558fd052'
ROWS=json.loads("{\"src/App.tsx\":[\"02c6820064cc95d096de1a2e8ae515f441f6fbe27e15403604a9ca3e6cad6bf6\",\"5107f69fc388fb7bed1042ddae800e7239c55624d58ea48de1798d1328f7143e\"],\"src/components/ExportPanel.tsx\":[\"91f1f064504b3de6eae6f7dc1269ce79b9814b9f579f72189ed2b422a57e674f\",\"c1e2d09290ff8d08f03f449faf4caf0024d116d6f7f6a5d0141c14be230731ff\"],\"src/components/WalkthroughProductionPackageExportControl.test.tsx\":[null,\"4dfb51e1089710b7d56c4b561f4cb3c4129d270b72c91539f8c97ad1af867e31\"],\"src/components/WalkthroughProductionPackageExportControl.tsx\":[null,\"2b7cdee6ef027ea7b493471411e6a71ba49a92734fb31e117588ac51ea512428\"],\"src/lib/useWalkthroughProductionPackageAppSession.test.ts\":[null,\"5e536b5f8d86c3834ac0c0f797138fd5238d0ca62efc8dcf6779b5d1c629f0d1\"],\"src/lib/useWalkthroughProductionPackageAppSession.ts\":[null,\"21cbc2e7491c3bc8f679ba549f6892ded4fd39de5a6ec01e02d85e0075a1d6ab\"],\"src/lib/useWalkthroughSidecarAppSession.test.ts\":[\"e9ef313c461e304b557d9b509db4552455ff21d70ad43dba90403a7ceae7d612\",\"7bcd4452c09e11db5ed97e1aeced7509971ea53beee4746bf86fb621c9c8da61\"],\"src/lib/useWalkthroughSidecarAppSession.ts\":[\"15868e55609e4bc17d50d93fe671992d5411a49b07d8ca31bf0d73e8808a3c33\",\"928a76d959a97aeb020c537013422680cdcb21dd872e8bb1f4d329045fb703ee\"],\"src/lib/walkthroughProductionPackageV1.test.ts\":[null,\"f84b8cf98796fc661638974fb4c799bd647106de521f1609ef2ab62bda2e1b24\"],\"src/lib/walkthroughProductionPackageV1.ts\":[null,\"24ab3ab2ea08072d7c0cc62bb94569db112de4e0d875ceb38df2a4061e7d1a5f\"]}")
def h(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def inv(r,groups):return {str(p.relative_to(r)):h(p)for g in groups.split('/')for p in(r/g).rglob('*')if p.is_file()}
def dig(m):return hashlib.sha256(json.dumps(m,sort_keys=True,separators=(',',':')).encode()).hexdigest()
assert len(sys.argv)==2
patch=Path(sys.argv[1]).resolve();assert h(patch)==PATCH
a=inv(A,'src');data=inv(A,'assets/public/scripts');ad=inv(A,'dist')
assert (len(a),dig(a),len(data),dig(data),len(ad),dig(ad))==(1189,OLD,318,DATA,7,'6d70b4c4c4342269ff04940c9819244c0c9df0946ae8da4937600a32f76ea563')
assert h(A/'dist/index.html')=='a0a90b6c1cb244cfa23f10a739f903b9ce485b7c2973b5decc50357a2fce8abd'
assert all(a.get(k)==v[0]for k,v in ROWS.items())
assert DEPS.is_dir() and not B.exists()
files=['index.html','package.json','package-lock.json','tsconfig.app.json','tsconfig.json','tsconfig.node.json','vite.config.ts']
links=['assets','public','scripts','docs','evidence']
subprocess.run(['git','apply','--check',str(patch)],cwd=A,check=True)
B.mkdir();shutil.copytree(A/'src',B/'src',copy_function=shutil.copy2)
for f in files:shutil.copy2(A/f,B/f)
for f in links:(B/f).symlink_to((A/f).resolve(),target_is_directory=True)
(B/'node_modules').symlink_to(DEPS,target_is_directory=True)
assert not(B/'dist').exists()
subprocess.run(['git','apply','--check',str(patch)],cwd=B,check=True)
subprocess.run(['git','apply',str(patch)],cwd=B,check=True)
b=inv(B,'src');assert len(b)==1195 and dig(b)==NEW
assert {k:[a.get(k),b.get(k)]for k in a.keys()|b.keys()if a.get(k)!=b.get(k)}==ROWS
assert inv(B,'assets/public/scripts')==data and inv(A,'src')==a and inv(A,'dist')==ad
assert all(h(B/f)==h(A/f)for f in files) and not(B/'dist').exists()
print(json.dumps({'scope':'source stage only, no build or test','stage':str(B),'sourceCount':len(b),'sourceSHA':dig(b),'dataCount':len(data),'dataSHA':dig(data),'delta':ROWS,'noDist':True},indent=2))
