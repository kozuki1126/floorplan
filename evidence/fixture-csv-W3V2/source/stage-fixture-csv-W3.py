"""Private fixture CSV source-only stage. No dependency install, build, browser, root edits or dist copy."""
import argparse,hashlib,json,pathlib,shutil,subprocess
p=argparse.ArgumentParser();p.add_argument('--root',type=pathlib.Path,required=True);p.add_argument('--patch',type=pathlib.Path,required=True);p.add_argument('--out',type=pathlib.Path,required=True);p.add_argument('--adopted-commit',required=True);p.add_argument('--adopted-tree',required=True);a=p.parse_args();assert all(len(x)==40 and all(c in '0123456789abcdef'for c in x)for x in [a.adopted_commit,a.adopted_tree])
r=a.root.resolve();o=a.out.resolve();assert o.is_relative_to(pathlib.Path('/tmp'))and not o.exists()
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def git(p):
 b=p.read_bytes();return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def inv(root,groups):return {str(x.relative_to(root)):sha(x)for g in groups.split('/')for x in(root/g).rglob('*')if x.is_file()}
def dig(d):return hashlib.sha256(json.dumps(d,sort_keys=True,separators=(',',':')).encode()).hexdigest()
src=inv(r,'src');data=inv(r,'assets/public/scripts');dist=inv(r,'dist')
assert(len(src),dig(src))==(1173,'dcb2aead3215f63d6fcc3ab697f4677154a56362d73b0f46c681256476e3e8b7')
assert(len(data),dig(data))==(318,'7f054abdbcabb0e3f5ac7cb02081b0e17832f07088fea8a8676c894384c2b168')
assert(len(dist),dig(dist))==(7,'0cf70f1ebc000a644a5a95529110e6bb61e5a9e1e44f8f56ca0598a3f78b60b6')
assert sha(r/'dist/index.html')=='b0e16d972e1cb8e1036fafad7ffe154a095e0d155eeacb506181e29622d9635f'
assert git(a.patch)=='7b0e14b33e41b3745ad21fe9d94a92f2d5990361'
delta={'src/lib/exporters.ts':('5f9efa7458fa35b7f0b7244f9f98b43e42f932751789e4fefe167241ac2b578d','e4f0add33aadb472d8b1ed37d47b2ccc9c0c6949b87fe2339f6513086aca0a2b'),'src/lib/exporters.test.ts':('6c4188cf099eb43f58c1df21597646a8cb904d78da2b7240ec523ffbfd9e7c8c','6357fb95dfce557f70cc2b08a607ef62463ea8a6089b591c7431644afc2d65ac'),'src/lib/fixtureCsvPrecisionReference.ts':(None,'bddcd1762ebd85b68c9d1431b9ef5b1c42e2a64615d7f6bb8e047f8d2ec9ab1e'),'src/lib/fixtureCsvPrecisionReference.test.ts':(None,'d8f3ada80900741c5f38d90d4d069bc4abd3ced6ab9a64422bf4dec3d9783766')}
doc='docs/11_出力仕様書.md';dp=('f4170c332a01b034ab8a497dc97ffbb3c61670e0525a5e23d6ab03a5cdccd730','5fc5b431f9230739d5d022cb21ead1730b321c8d833f98e1913bbe19f54a6196')
assert all(src.get(k)==v[0]for k,v in delta.items())and sha(r/doc)==dp[0]
o.mkdir();shutil.copytree(r/'src',o/'src');(o/'docs').mkdir();shutil.copy2(r/doc,o/doc)
cfg=['index.html','package.json','package-lock.json','tsconfig.json','tsconfig.app.json','tsconfig.node.json','vite.config.ts'];meta={}
for k in cfg:
 if (r/k).is_file():shutil.copy2(r/k,o/k);meta[k]=sha(o/k)
assert inv(o,'src')==src
subprocess.run(['git','apply','--check',str(a.patch.resolve())],cwd=o,check=True);subprocess.run(['git','apply',str(a.patch.resolve())],cwd=o,check=True)
b=inv(o,'src');assert(len(b),dig(b))==(1175,'3554ca29717716b8cca5c07746bba813a623848e6813c659f6f96192c29c39e8')
assert {k:(src.get(k),b.get(k))for k in set(src)|set(b)if src.get(k)!=b.get(k)}==delta and sha(o/doc)==dp[1]
assert inv(r,'src')==src and inv(r,'assets/public/scripts')==data and inv(r,'dist')==dist and sha(r/doc)==dp[0]
assert not(o/'dist').exists()and not(o/'node_modules').exists()
proof={'status':'STATIC_SOURCE_ONLY_STAGE_PASS','remoteBaseVerifiedByRoot':a.adopted_commit,'remoteTree':a.adopted_tree,'precondition':'W3 V2 adoption and remote exact verification by root before execution','aSource':{'count':len(src),'digest':dig(src)},'bSource':{'count':len(b),'digest':dig(b)},'data':{'count':len(data),'digest':dig(data)},'distA':{'count':len(dist),'digest':dig(dist),'index':sha(r/'dist/index.html')},'delta':delta,'doc':{doc:dp},'patchGit':git(a.patch),'configFiles':meta,'dataInventory':data,'sourceInventoryA':src,'sourceInventoryB':b,'noDataOrDistCopy':True,'rootUnchanged':True,'targetTests':'NOT_RUN','tsc':'NOT_RUN','vite':'NOT_RUN','browser':'NOT_RUN'}
(o/'source-stage-proof.json').write_text(json.dumps(proof,indent=2,ensure_ascii=False)+'\n')
print(json.dumps({k:v for k,v in proof.items()if k not in('dataInventory','sourceInventoryA','sourceInventoryB')},ensure_ascii=False))
