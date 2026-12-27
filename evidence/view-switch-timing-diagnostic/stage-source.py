#!/usr/bin/env python3
"""Stage private diagnostic source only. Never adopt or deploy."""
from pathlib import Path
import hashlib,json,shutil,subprocess,sys
A=Path('/tmp/cg-passive-ceiling-MUGI-v2-source');B=Path('/tmp/view-lifecycle-diagnostic-PASSIVE-source')
ROWS=json.loads("{\"src/App.tsx\":[\"02c6820064cc95d096de1a2e8ae515f441f6fbe27e15403604a9ca3e6cad6bf6\",\"34fe61a3fc2e2e2f706aadca0a597bd127376b3897301117d9c132998adb25f1\"],\"src/components/Header.tsx\":[\"2bdb97f73022c0a7103f2af3fbc1197e0c9f0e102c626ce33fff4ff65c5f0df9\",\"ac3a472791df816ad0a3eace2514bbf09b17fbca91309fefe76cc8d9dfc739f1\"],\"src/components/ThreePreview.tsx\":[\"785dde2039484af4010d954e7ddbc09ec3f269f27058c12d7414f44f2d57802b\",\"1aba5cac5999b17f5878675630e1fdab84cee4fe9fc8174ebff876b384e3a7b0\"],\"src/lib/viewLifecycleDiagnostic.ts\":[null,\"6f3111806de5fb5f27a6aea4d0a88df4a4c5b1ea2123033ea14fd2083b1c1a60\"]}")
def h(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def inv(r,groups):return {str(p.relative_to(r)):h(p)for g in groups.split('/')for p in(r/g).rglob('*')if p.is_file()}
def d(m):return hashlib.sha256(json.dumps(m,sort_keys=True,separators=(',',':')).encode()).hexdigest()
assert len(sys.argv)==2
patch=Path(sys.argv[1]).resolve();assert h(patch)=='f1117055e3e66a4ae61ff8d1e39ca7a3dfe633d66d1cd8a1b5b19b25ac239902'
a=inv(A,'src');data=inv(A,'assets/public/scripts');dist=inv(A,'dist')
assert (len(a),d(a),len(data),d(data),len(dist),d(dist))==(1189,'6f2ef1edd080a0a4385aeff54539e2bc668b3094592c4c0e504666fdc330a6d2',318,'7f054abdbcabb0e3f5ac7cb02081b0e17832f07088fea8a8676c894384c2b168',7,'6d70b4c4c4342269ff04940c9819244c0c9df0946ae8da4937600a32f76ea563')
assert h(A/'dist/index.html')=='a0a90b6c1cb244cfa23f10a739f903b9ce485b7c2973b5decc50357a2fce8abd' and not B.exists()
assert all(a.get(k)==v[0]for k,v in ROWS.items())
files=['index.html','package.json','package-lock.json','tsconfig.app.json','tsconfig.json','tsconfig.node.json','vite.config.ts']
links=['assets','public','scripts','docs','evidence','node_modules']
assert all((A/f).is_file()for f in files)and all((A/f).is_symlink()for f in links)
B.mkdir();shutil.copytree(A/'src',B/'src',copy_function=shutil.copy2)
for f in files:shutil.copy2(A/f,B/f)
for f in links:(B/f).symlink_to((A/f).resolve(),target_is_directory=True)
subprocess.run(['git','apply','--check',str(patch)],cwd=B,check=True)
subprocess.run(['git','apply',str(patch)],cwd=B,check=True)
b=inv(B,'src');assert len(b)==1190 and d(b)=='24b372777f374b3a4ee36a38f03486247585934ccbb7846fb0393e1d81f2fb4f'
assert {k:[a.get(k),b.get(k)]for k in a.keys()|b.keys()if a.get(k)!=b.get(k)}==ROWS
assert inv(A,'src')==a and inv(A,'dist')==dist and inv(B,'assets/public/scripts')==data and not(B/'dist').exists()
print(json.dumps({'scope':'private source-only diagnostic; no build/run/adoption','stage':str(B),'sourceCount':len(b),'sourceSHA':d(b),'dataSHA':d(data),'delta':ROWS,'noDist':True},indent=2))
