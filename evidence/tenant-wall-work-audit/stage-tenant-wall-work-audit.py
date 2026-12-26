"""Root-only source stage of tenant wall work envelope reference audit helper/tests.
One new test path plus one detached append-only source path. No build/test, no Git refs.
Preimage source dependency hashes and all existing inventory preserved; hardlink original files.
"""
import argparse,hashlib,json,os,pathlib,shutil,tempfile,subprocess
p=argparse.ArgumentParser();p.add_argument('--base',type=pathlib.Path,required=True);p.add_argument('--patch',type=pathlib.Path,required=True);p.add_argument('--out',type=pathlib.Path,required=True);a=p.parse_args()
base=a.base.resolve(strict=True);out=a.out.resolve();patch=a.patch.resolve(strict=True)
assert out.name.startswith('tenant-wall-work-audit-') and not out.exists() and out.parent.is_dir() and not out.is_relative_to(base) and not base.is_relative_to(out)
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
deps={'src/types.ts':'81b69ce49447b4eff271b165d3803d729aff373d2e4959cdf98f8b8466725551','src/lib/tenantConstraintAuditV1.test.ts':'b9759f1661685c3594a6a79d02d52b81e43ba639b24d1f9d03345da124dbe918','src/lib/tenantLeaseReferenceSvg.ts':'6dc5af936f99defab9e14abee28770d4ef2d41301ad3f7b01a710df166a3d31f','src/components/TenantServiceReferencePanel.tsx':'a20ce9047f34d6b3f89886fd7d5d45c36739603ce46d77b9a7b9d3f3512c5b1e','src/lib/tenantServiceReferenceAuditCsv.ts':'2cfb85f28c21cf77c88f7f485126068b1247877269ee13de4c8e187e30e310eb'}
expected={'src/lib/tenantWallWorkAuditV1.test.ts':'c56815e8a704a89bb55e23526c87023d58bd2978462f470f2d74df37dd8c1e87'}
changed={'src/lib/tenantConstraintAuditV1.ts':('d85b3947a2d3f954a367cbfcf8099ae385575ad66df2dfba443ef1e5c0ccf2a8','2176810c0a901373a201c7438592a52d139a98fe8f661f2a665e2908217b83c1')}
assert base.name=='tenant-service-audit-public-price-current' and sha(base/'dist/index.html')=='54ae54efbcdd956acce0bea83f01dfa9bfa999a7ab72e5e363c94694f1f0ec6f'
assert sha(base/'src/App.tsx')=='de302073ae66617edbd54a9ffeaf4a032d1bd1bca339d59cccd3bb5d6407e33d'
for k,(pre,post) in changed.items():assert sha(base/k)==pre,k
assert sha(patch)=='b68f55ecf79a99cc626dffe18d322cdab5d7730c991034b6591a6762a1fa3220'
for k,h in deps.items():assert sha(base/k)==h,k
for k in expected:assert not (base/k).exists() and not (base/k).is_symlink(),k
skip={'.git','dist','dist-optin','dist-off'}
def inventory(root):
 result={}
 for directory,dirs,files in os.walk(root,followlinks=False):
  d=pathlib.Path(directory)
  if d==root:
   dirs[:]=[n for n in dirs if n not in skip]
   files=[n for n in files if n not in skip]
  for n in list(dirs)+files:
   f=d/n;k=f.relative_to(root).as_posix()
   if f.is_symlink():result[k]=['symlink',os.readlink(f)]
   elif f.is_file():result[k]=['file',sha(f)]
   elif f.is_dir():result[k]=['directory']
   else:raise AssertionError(str(f))
 return result
original=inventory(base)
def ignore(directory,names):return [n for n in names if pathlib.Path(directory).resolve()==base and n in skip]
subprocess.run(['git','apply','--check',str(patch)],cwd=base,check=True)
tmp=pathlib.Path(tempfile.mkdtemp(prefix=out.name+'-staging-',dir=out.parent));stage=tmp/'checkout'
try:
 shutil.copytree(base,stage,copy_function=os.link,symlinks=True,ignore=ignore);assert inventory(stage)==original
 for k in changed:
  f=stage/k;assert os.path.samefile(f,base/k)
  temp=f.with_name(f.name+'.detached-source');shutil.copy2(f,temp);os.replace(temp,f);assert not os.path.samefile(f,base/k)
 subprocess.run(['git','apply','--check',str(patch)],cwd=stage,check=True)
 subprocess.run(['git','apply',str(patch)],cwd=stage,check=True)
 actual=inventory(stage);assert set(actual)-set(original)==set(expected) and all(actual[k]==v for k,v in original.items() if k not in changed)
 for k,(pre,post) in changed.items():assert sha(base/k)==pre and sha(stage/k)==post and (stage/k).read_bytes().startswith((base/k).read_bytes()),k
 for k,h in expected.items():assert (stage/k).is_file() and sha(stage/k)==h and not (base/k).exists(),k
 assert inventory(base)==original
 for k,v in original.items():
  if v[0]=='file' and k not in changed:assert os.path.samefile(stage/k,base/k),k
 assert not out.exists();os.rename(stage,out);tmp.rmdir()
 print(json.dumps({'state':'EXACT_STAGE_NOT_TESTED','base':str(base),'out':str(out),'patchSha256':sha(patch),'newPaths':expected,'changedPaths':changed,'dependencyPreimages':deps,'allOtherInventoryExact':len(original)-len(changed),'allOtherExistingFilesHardlinked':True},indent=2))
except Exception:
 print('HOLD isolated stage retained',tmp);raise
