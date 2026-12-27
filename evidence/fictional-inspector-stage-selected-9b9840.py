"""Private source-only stage; no dependency install, build, browser, root edits or dist copy."""
import argparse,hashlib,json,pathlib,shutil,subprocess
p=argparse.ArgumentParser();p.add_argument('--root',type=pathlib.Path,required=True);p.add_argument('--patch',type=pathlib.Path,required=True);p.add_argument('--out',type=pathlib.Path,required=True);a=p.parse_args()
r=a.root.resolve();o=a.out.resolve();assert o.is_relative_to(pathlib.Path('/tmp')) and not o.exists()
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def git(p):
 b=p.read_bytes();return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def inv(root,groups):return {str(x.relative_to(root)):sha(x)for g in groups.split('/')for x in(root/g).rglob('*')if x.is_file()}
def dig(d):return hashlib.sha256(json.dumps(d,sort_keys=True,separators=(',',':')).encode()).hexdigest()
src=inv(r,'src');data=inv(r,'assets/public/scripts');dist=inv(r,'dist')
assert (len(src),dig(src))==(1163,'b6ed527ff757cfff79d5c72a0e708dcd542539b43435151c38a2cd4db514d8ae')
assert (len(data),dig(data))==(318,'7f054abdbcabb0e3f5ac7cb02081b0e17832f07088fea8a8676c894384c2b168')
assert (len(dist),dig(dist))==(7,'43a00c1e225fd6fcd55bcc29b2d510086ad2f6ba51840e16c7828f1e3eeb1727')
assert sha(r/'dist/index.html')=='5fcec98261fe8e4922ee6be6fdeb868ec51df962425d0be9624c08c81fb72dc0'
assert git(a.patch)=='c8a8737cd5e501c52af87467a329e97d6013f9d3'
delta={'src/components/Inspector.tsx':('ea54122493f8dcb6441cd8ba29ab2bb23f3e356e6a4813ed1cbda139515e5fff','a871d5018341f003e98ad096fdfdd8b33ccca748f24cb55bde23e52f613cc7c5'),'src/components/Inspector.test.tsx':('7b9675c0a2b8450d499ec8952c30902ecba1c4a8e8b8b39e79bad0289c146a7a','37c735f8f39248ad01b4b312c6bf9a60f4abc9066d3a19f03450df88563be185'),'src/components/SelectedFixturePlacement.css':(None,'1001a1ac0a6282668e8a97ca031de1f9d5801e15e116fcc3759ae77d0d80600e')}
assert all(src.get(k)==v[0]for k,v in delta.items())
o.mkdir();shutil.copytree(r/'src',o/'src')
cfg=['index.html','package.json','package-lock.json','tsconfig.json','tsconfig.app.json','tsconfig.node.json','vite.config.ts']
meta={}
for k in cfg:
 if (r/k).is_file():shutil.copy2(r/k,o/k);meta[k]=sha(o/k)
assert inv(o,'src')==src
subprocess.run(['git','apply','--check',str(a.patch.resolve())],cwd=o,check=True)
subprocess.run(['git','apply',str(a.patch.resolve())],cwd=o,check=True)
b=inv(o,'src');assert (len(b),dig(b))==(1164,'00e5c6e937fb58cb466ff37801886544c69c6e3e2dd5f32f2287bf221decb2a7')
assert {k:(src.get(k),b.get(k))for k in set(src)|set(b)if src.get(k)!=b.get(k)}==delta
assert inv(r,'src')==src and inv(r,'assets/public/scripts')==data and inv(r,'dist')==dist
assert not(o/'dist').exists()and not(o/'node_modules').exists()
proof={'status':'STATIC_SOURCE_ONLY_STAGE_PASS','remoteBaseVerifiedByRoot':'9b9840c7d5d6eb0d1bfc20b0e5b3512feb57bf3b','remoteTree':'63f73abe49b41a597b324d13ee1fd4a072ff35bc','aSource':{'count':len(src),'digest':dig(src)},'bSource':{'count':len(b),'digest':dig(b)},'data':{'count':len(data),'digest':dig(data)},'distA':{'count':len(dist),'digest':dig(dist),'index':sha(r/'dist/index.html')},'delta':delta,'patchGit':git(a.patch),'configFiles':meta,'dataInventory':data,'sourceInventoryA':src,'sourceInventoryB':b,'noDataOrDistCopy':True,'rootUnchanged':True,'targetTests':'NOT_RUN','tsc':'NOT_RUN','vite':'NOT_RUN','browser':'NOT_RUN'}
(o/'source-stage-proof.json').write_text(json.dumps(proof,indent=2,ensure_ascii=False)+'\n')
print(json.dumps({k:v for k,v in proof.items()if k not in('dataInventory','sourceInventoryA','sourceInventoryB')},ensure_ascii=False))
