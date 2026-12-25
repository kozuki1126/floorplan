"""Root-operated immutable stage of A3 print-scale witness on latest metrics-adopted base.
No tests, build, git ref operations. Writes new isolated clone only, excludes build outputs.
"""
import argparse,pathlib,hashlib,json,os,shutil,subprocess,tempfile
p=argparse.ArgumentParser();p.add_argument('--base',type=pathlib.Path,required=True);p.add_argument('--patch',type=pathlib.Path,required=True);p.add_argument('--out',type=pathlib.Path,required=True);a=p.parse_args()
base=a.base.resolve(strict=True);out=a.out.resolve();patch=a.patch.resolve(strict=True)
assert not out.exists() and out.parent.is_dir() and not out.is_relative_to(base) and not base.is_relative_to(out)
assert out.name.startswith('tenant-print-scale-'),out
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
expected={'src/lib/tenantFrontageElevationSvg.ts':('c3f39147f413f24ef92859d2a0359c89df2604b3047039edeebaa80ccbff7548','987c2ba124501e275da7cb34c2823c27e69bf7e256d69958ca15124795f2f818'),'src/lib/tenantFrontageElevationSvg.test.ts':('dceab13d0bfe0b2173516bafad6ae7ffa8da33799f185325a13cd553cd238092','8a490a47b643dfe060539332e6fe685115b0ca5f1af1acbd721e8d673d8c7a6a'),'src/lib/tenantFrontageElevationPdf.test.ts':('28b6e6f82c238b04c8159f05b8bf694e5c1d75ed5f11ce0de3e05b7f3403c8d9','f5d0859f2326d81eaafdd94f60175b001d4f8fba1759b765efe70dbf0d72357b')}
unchanged={'src/lib/tenantFrontageElevationPdf.ts':'e23d7313309b22d2327be3ca8c3a8cd3c17796d96581863e6122324818ec5067','src/lib/tenantFrontageElevationDxf.ts':'5b434426521bf47fac47a9df5233f874e74399208c7fe7416ca1c2fb1c3e0ba5','src/lib/tenantFrontagePdfFontCoverage.ts':'6b928bace0a9e5bedeecc61eafbb269df64ffa542d76c09b562a2838521e0ece'}
assert sha(base/'dist/index.html')=='faea60ad888ffd661d94c67be58e69d0768023b634af38ae6f545528cd8c7863'
assert sha(patch)=='b4649e3ffdc931a87bc7610efc932de03b409d65464259e02a0ed57cc371446e'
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
