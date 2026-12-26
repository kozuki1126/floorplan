"""Root-only source stage of tenant service reference audit CSV pure helper/tests.
Two new pure paths plus two detached UI paths only. No build/test, no Git refs.
Preimage source dependency hashes and all existing inventory preserved; hardlink original files.
"""
import argparse,hashlib,json,os,pathlib,shutil,tempfile,subprocess
p=argparse.ArgumentParser();p.add_argument('--base',type=pathlib.Path,required=True);p.add_argument('--patch',type=pathlib.Path,required=True);p.add_argument('--out',type=pathlib.Path,required=True);a=p.parse_args()
base=a.base.resolve(strict=True);out=a.out.resolve();patch=a.patch.resolve(strict=True)
assert out.name.startswith('tenant-service-audit-') and not out.exists() and out.parent.is_dir() and not out.is_relative_to(base) and not base.is_relative_to(out)
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
deps={'src/lib/tenantServiceReferenceCoordinationV1.ts':'5e8b75530fea047c9dfc3b917e968effdd0df5c0edfd4f4e206df471d9cd039b','src/lib/tenantServiceReferenceMetadataV1.ts':'491488b9ce86d4c81490c5846f3b0656404c6a5d252a5b88d9083fa126458d43','src/lib/tenantLeaseReferenceSvg.ts':'6dc5af936f99defab9e14abee28770d4ef2d41301ad3f7b01a710df166a3d31f','src/lib/fixtureSpecificationAudit.ts':'f3c5b4419ca3855e544c64f3cf7c46b0d63126a479681382e9f30deb96b9f784','src/components/TenantServiceReferencePanel.tsx':'6b1315e4a48b5e4152a7bd3a6a977a7d9c98505d75a7d264845b9f826e8341f7'}
expected={'src/lib/tenantServiceReferenceAuditCsv.ts':'2cfb85f28c21cf77c88f7f485126068b1247877269ee13de4c8e187e30e310eb','src/lib/tenantServiceReferenceAuditCsv.test.ts':'8fa713833393d0dcd7c8b625087c6524db5af76ad5985a0841de17bbec431d82'}
changed={'src/components/TenantServiceReferencePanel.tsx':('6b1315e4a48b5e4152a7bd3a6a977a7d9c98505d75a7d264845b9f826e8341f7','a20ce9047f34d6b3f89886fd7d5d45c36739603ce46d77b9a7b9d3f3512c5b1e'),'src/components/TenantServiceReferencePanel.test.tsx':('a6f236224dfdfb2c9314cdde533efa11d263e23b23d94beb290b37345da95918','82a1ecda136ecb168647ff564162fa1c42da23da9806f3900a5a5e300d386b64')}
assert base.name=='detail-lg90-v3-section-box-compact-current' and sha(base/'dist/index.html')=='a05c7336976918eae6adc087d71b8ead0a3f4df494df6c6f78b0ac49844b2f14'
assert sha(base/'src/App.tsx')=='de302073ae66617edbd54a9ffeaf4a032d1bd1bca339d59cccd3bb5d6407e33d'
for k,(pre,post) in changed.items():assert sha(base/k)==pre,k
assert sha(patch)=='1e4165994716688a17516c170530695119f0ab0fade1c6d2ab46bb4be8f50262'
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
 for k,(pre,post) in changed.items():assert sha(base/k)==pre and sha(stage/k)==post,k
 for k,h in expected.items():assert (stage/k).is_file() and sha(stage/k)==h and not (base/k).exists(),k
 assert inventory(base)==original
 for k,v in original.items():
  if v[0]=='file' and k not in changed:assert os.path.samefile(stage/k,base/k),k
 assert not out.exists();os.rename(stage,out);tmp.rmdir()
 print(json.dumps({'state':'EXACT_STAGE_NOT_TESTED','base':str(base),'out':str(out),'patchSha256':sha(patch),'newPaths':expected,'changedPaths':changed,'dependencyPreimages':deps,'allOtherInventoryExact':len(original)-len(changed),'allOtherExistingFilesHardlinked':True},indent=2))
except Exception:
 print('HOLD isolated stage retained',tmp);raise
