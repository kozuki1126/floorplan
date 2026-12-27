"""Stage the viewing-only template candidate only after exact CG A0 proves a user access deficit."""
import argparse,hashlib,json,pathlib,shutil,subprocess
p=argparse.ArgumentParser();p.add_argument('--root',type=pathlib.Path,required=True);p.add_argument('--patch',type=pathlib.Path,required=True);p.add_argument('--baseline-proof',type=pathlib.Path,required=True);p.add_argument('--out',type=pathlib.Path,required=True);a=p.parse_args()
r=a.root.resolve();o=a.out.resolve();assert o.is_relative_to(pathlib.Path('/tmp'))and not o.exists()
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def git(p):
 b=p.read_bytes();return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def inv(root,g):return {str(x.relative_to(root)):sha(x)for y in g.split('/')for x in(root/y).rglob('*')if x.is_file()}
def dig(d):return hashlib.sha256(json.dumps(d,sort_keys=True,separators=(',',':')).encode()).hexdigest()
src=inv(r,'src');data=inv(r,'assets/public/scripts');dist=inv(r,'dist')
assert(len(src),dig(src))==(1177,'41688f55d3245c960517f5b46cd753b46a6fc089e132ac5a0e0a2006c1ff6fc3')
assert(len(data),dig(data))==(318,'7f054abdbcabb0e3f5ac7cb02081b0e17832f07088fea8a8676c894384c2b168')
assert(len(dist),dig(dist))==(7,'7a3599df11c1645856946fde191becd7b23f4b699f3c8dd4faece3512388e927')
assert sha(r/'dist/index.html')=='624101f35eb7fc3af338e946c8cdb924fda202433b4140ac287ef2c24789c7b3'
base=json.loads(a.baseline_proof.read_bytes());assert base['terminal']=='A0_ACCESS_DEFICIT_ADMIT'and base['base']=='65c1791826e0bbd1c36a5bad84b8d028783979af'and base['sourceA']==[len(src),dig(src)]and base['width']==390 and base['view']=='plan'and base['arms']['A0']['first']['visibleCount']<4 and base['arms']['A0']['wheelCount']>0
assert git(a.patch)=='3337e7b3a167f7b0480533e94405d29fe9085faa'
delta={'src/components/ViewPanel.tsx':('93c8392e4b50b37fefc6e19253372ff7f9e6ea581d13d95ce81459fed631d681','d13f37cca6bf6c3adb9f08d54e9c72e07ff7145ff67ef8be90e59978b3206309'),'src/components/ViewPanelViewingTemplatePriority.test.tsx':(None,'cba7e2ddc8bd48efa27234a16c49bea1ab30393553ffc8f7ffeed09e6b0a3aec')}
assert all(src.get(k)==v[0]for k,v in delta.items())
o.mkdir();shutil.copytree(r/'src',o/'src')
cfg=['index.html','package.json','package-lock.json','tsconfig.json','tsconfig.app.json','tsconfig.node.json','vite.config.ts'];meta={}
for k in cfg:
 if (r/k).is_file():shutil.copy2(r/k,o/k);meta[k]=sha(o/k)
assert inv(o,'src')==src
subprocess.run(['git','apply','--check',str(a.patch.resolve())],cwd=o,check=True);subprocess.run(['git','apply',str(a.patch.resolve())],cwd=o,check=True)
b=inv(o,'src');assert(len(b),dig(b))==(1178,'44fe4491d7e22867cf3130518b8594d4464ac77006119812a04e72db72081e30')
assert {k:(src.get(k),b.get(k))for k in set(src)|set(b)if src.get(k)!=b.get(k)}==delta
assert inv(r,'src')==src and inv(r,'assets/public/scripts')==data and inv(r,'dist')==dist
proof={'status':'STATIC_AFTER_A0_ACCESS_DEFICIT_STAGE_PASS','base':'65c1791826e0bbd1c36a5bad84b8d028783979af','tree':'74a51d8b356e5abe9bdb2746e06d66eb60ffa025','a0ProofSHA':sha(a.baseline_proof),'a0VisibleCount':base['arms']['A0']['first']['visibleCount'],'a0WheelCount':base['arms']['A0']['wheelCount'],'aSource':{'count':len(src),'digest':dig(src)},'bSource':{'count':len(b),'digest':dig(b)},'dataDigest':dig(data),'distA':dig(dist),'delta':delta,'patchGit':git(a.patch),'config':meta,'rootUnchanged':True,'targetTests':'NOT_RUN','tsc':'NOT_RUN','vite':'NOT_RUN','browserB':'NOT_RUN'}
(o/'source-stage-proof.json').write_text(json.dumps(proof,indent=2,ensure_ascii=False)+'\n');print(json.dumps(proof,ensure_ascii=False))
