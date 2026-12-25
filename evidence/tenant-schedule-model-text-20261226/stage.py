"""Root-operated immutable stage of exact NKB-120 wrapped model token on latest HR-reference-adopted base.
No tests, build, git ref operations. Writes new isolated clone only, excludes build outputs.
"""
import argparse,pathlib,hashlib,json,os,shutil,subprocess,tempfile
p=argparse.ArgumentParser();p.add_argument('--base',type=pathlib.Path,required=True);p.add_argument('--patch',type=pathlib.Path,required=True);p.add_argument('--out',type=pathlib.Path,required=True);a=p.parse_args()
base=a.base.resolve(strict=True);out=a.out.resolve();patch=a.patch.resolve(strict=True)
assert not out.exists() and out.parent.is_dir() and not out.is_relative_to(base) and not base.is_relative_to(out)
assert out.name.startswith('nkb-schedule-model-'),out
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
expected={'src/lib/equipmentSchedule.ts':('e1ef3a83850af357248f25b9664c33cab3b0ef122c3fb54fe9f9a404e3070719','ca86fbe4635be1dffefad167a3cff0b422fd6db0d0ffcc811fd1927a3c11dbde'),'src/lib/equipmentSchedule.test.ts':('8c8c437e2767a5613218307895b0f031ae20e4e5331ebff3f9bd6f0bfe8bb593','d87e60c42ec888dee88b707ae2f441bfed0c4c9637d6bb6057ff55ce60c85782')}
unchanged={'src/lib/exporters.ts':'978c877e9091dafc04a691d700b2c08560d843d931fc8cb676a21aba7a15d40f','src/lib/floorplanDraftJpFont.ts':'400cfa56ca8f1dbb7ca3bd50bb2514e5707d48badaee99e7321fad2b92687518','src/lib/nkb120DrawingReference.ts':'c52c8cc7c7ea050065ee01964747ccb55a5a14e8894d0d61bc531c1b39f977b0'}
assert sha(base/'dist/index.html')=='d0fa6ce7ad81dd6c974693311c26e2ee31b8e435b931a0d699a5610916595b47'
assert sha(patch)=='3470a3d1f8065f92f7986e30e3e43632116ccb63d25b233586194dd4f0be74a1'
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
