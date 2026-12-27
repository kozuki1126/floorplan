"""Private source-only stage; no dependency install, build, browser, root edits or dist copy."""
import argparse,hashlib,json,pathlib,shutil,subprocess
p=argparse.ArgumentParser();p.add_argument('--root',type=pathlib.Path,required=True);p.add_argument('--patch',type=pathlib.Path,required=True);p.add_argument('--out',type=pathlib.Path,required=True);p.add_argument('--adopted-commit',required=True);p.add_argument('--adopted-tree',required=True);a=p.parse_args();assert all(len(x)==40 and all(c in '0123456789abcdef' for c in x) for x in [a.adopted_commit,a.adopted_tree])
r=a.root.resolve();o=a.out.resolve();assert o.is_relative_to(pathlib.Path('/tmp')) and not o.exists()
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def git(p):
 b=p.read_bytes();return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def inv(root,groups):return {str(x.relative_to(root)):sha(x)for g in groups.split('/')for x in(root/g).rglob('*')if x.is_file()}
def dig(d):return hashlib.sha256(json.dumps(d,sort_keys=True,separators=(',',':')).encode()).hexdigest()
src=inv(r,'src');data=inv(r,'assets/public/scripts');dist=inv(r,'dist')
assert (len(src),dig(src))==(1163,'5795a0fac6f561df35ca9471221105f2604c132ab367f761c428ffd6c1d83efc')
assert (len(data),dig(data))==(318,'7f054abdbcabb0e3f5ac7cb02081b0e17832f07088fea8a8676c894384c2b168')
assert (len(dist),dig(dist))==(7,'f79f73fb9e69190ac64c4b9ae105e795550dab588a4ea1c65c27b62e50c059a9')
assert sha(r/'dist/index.html')=='bc96c0eedd3c4d11470b3f124c4d5882390b2b6a1330c1851a42047d74386a26'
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
b=inv(o,'src');assert (len(b),dig(b))==(1164,'204dd017198c4263e532cfe7ff45a25ccc545ee56662f0ba982a27ffe46bd029')
assert {k:(src.get(k),b.get(k))for k in set(src)|set(b)if src.get(k)!=b.get(k)}==delta
assert inv(r,'src')==src and inv(r,'assets/public/scripts')==data and inv(r,'dist')==dist
assert not(o/'dist').exists()and not(o/'node_modules').exists()
proof={'status':'STATIC_SOURCE_ONLY_STAGE_PASS','remoteBaseVerifiedByRoot':a.adopted_commit,'remoteTree':a.adopted_tree,'precondition':'W1 adopted and remote exact verified by root before execution','aSource':{'count':len(src),'digest':dig(src)},'bSource':{'count':len(b),'digest':dig(b)},'data':{'count':len(data),'digest':dig(data)},'distA':{'count':len(dist),'digest':dig(dist),'index':sha(r/'dist/index.html')},'delta':delta,'patchGit':git(a.patch),'configFiles':meta,'dataInventory':data,'sourceInventoryA':src,'sourceInventoryB':b,'noDataOrDistCopy':True,'rootUnchanged':True,'targetTests':'NOT_RUN','tsc':'NOT_RUN','vite':'NOT_RUN','browser':'NOT_RUN'}
(o/'source-stage-proof.json').write_text(json.dumps(proof,indent=2,ensure_ascii=False)+'\n')
print(json.dumps({k:v for k,v in proof.items()if k not in('dataInventory','sourceInventoryA','sourceInventoryB')},ensure_ascii=False))
