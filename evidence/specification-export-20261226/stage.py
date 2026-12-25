"""Root-operated immutable stage of standalone current-floor specification CSV on latest reference-adopted base.
No tests, build, git ref operations. Writes new isolated clone only, excludes build outputs.
"""
import argparse,pathlib,hashlib,json,os,shutil,subprocess,tempfile
p=argparse.ArgumentParser();p.add_argument('--base',type=pathlib.Path,required=True);p.add_argument('--patch',type=pathlib.Path,required=True);p.add_argument('--out',type=pathlib.Path,required=True);a=p.parse_args()
base=a.base.resolve(strict=True);out=a.out.resolve();patch=a.patch.resolve(strict=True)
assert not out.exists() and out.parent.is_dir() and not out.is_relative_to(base) and not base.is_relative_to(out)
assert out.name.startswith('specification-csv-'),out
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
expected={'src/components/ExportPanel.tsx':('c6a4104699aed4f3beb72e9d81168ce995784be979e031e784d26950172781b8','2aed2f4022bd2521765b6fe404f9392ed81a38ddc1b8b70d4de7d0fd3ff6f69b'),'src/components/ExportPanel.test.ts':('35edcca89f12a32ebac7b9b3c78051e42e838e1d528d362671ab0cdabcf09c65','43b8dee0db8c1a4c98b71a9cbb9e32777e43154774322ce09ed9708a67f7400f')}
unchanged={'src/lib/fixtureSpecificationAudit.ts':'f3c5b4419ca3855e544c64f3cf7c46b0d63126a479681382e9f30deb96b9f784','src/lib/fixtureSpecificationAudit.test.ts':'d140f80fa14f57569afef1482c82bda573db65b2bdb61cb2505b00b8ff37a048'}
assert sha(base/'dist/index.html')=='c3a36c99246371feb81a71b9480dcc8e21b9fb846a03c3730f28f98e00cac2e9'
assert sha(patch)=='65a54d0539371beb85390718f6041a07a3678ef6abe78ba7a629ca0adf04f90b'
for f,pair in expected.items():assert (base/f).is_file() and not (base/f).is_symlink() and sha(base/f)==pair[0],f
for f,h in unchanged.items():assert sha(base/f)==h,f
assert (base/'scripts').is_symlink() and (base/'node_modules').is_symlink() and (base/'public').is_symlink()
skip={'.git','dist','dist-off','dist-optin'}
def inventory(root):
 rows={}
 for directory,dirs,files in os.walk(root,followlinks=False):
  d=pathlib.Path(directory)
  if d==root:
   dirs[:]=[n for n in dirs if n not in skip]
   files=[n for n in files if n not in skip]
  for name in list(dirs)+files:
   f=d/name;rel=f.relative_to(root).as_posix()
   if f.is_symlink():rows[rel]=['symlink',os.readlink(f)]
   elif f.is_file():rows[rel]=['file',sha(f)]
   elif f.is_dir():rows[rel]=['directory']
   else:raise AssertionError('unexpected filesystem entry '+str(f))
 return rows
original=inventory(base)
def ignore(directory,names):return [n for n in names if pathlib.Path(directory).resolve()==base and n in skip]
tmp=pathlib.Path(tempfile.mkdtemp(prefix=out.name+'-staging-',dir=out.parent));stage=tmp/'checkout'
try:
 shutil.copytree(base,stage,symlinks=True,ignore=ignore)
 assert inventory(stage)==original
 subprocess.run(['git','apply','--check',str(patch)],cwd=stage,check=True)
 subprocess.run(['git','apply',str(patch)],cwd=stage,check=True)
 for f,pair in expected.items():assert sha(stage/f)==pair[1],f
 for f,h in unchanged.items():assert sha(stage/f)==h,f
 actual=inventory(stage);assert set(actual)==set(original)
 changed=sorted(k for k in actual if actual[k]!=original[k]);assert changed==sorted(expected),changed
 assert inventory(base)==original,'original base changed during staging'
 assert not any((stage/n).exists() for n in skip)
 assert os.readlink(stage/'scripts')==os.readlink(base/'scripts')
 assert os.readlink(stage/'node_modules')==os.readlink(base/'node_modules')
 assert not out.exists();os.rename(stage,out);tmp.rmdir()
 print(json.dumps({'state':'EXACT_STAGE_NOT_TESTED','base':str(base),'output':str(out),'baselineBuildSha':sha(base/'dist/index.html'),'changedPaths':changed,'fileHashesBeforeAfter':expected,'unchangedDependencies':unchanged,'otherInventoryEntriesExact':len(actual)-len(changed),'symlinksPreserved':True,'excludedRootBuilds':sorted(skip),'patchSha256':sha(patch)},indent=2))
except Exception:
 print('HOLD: isolated staging retained',tmp);raise
