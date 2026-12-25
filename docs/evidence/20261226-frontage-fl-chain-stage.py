"""Root-operated exact additive FL rail source stage. No tests/build/ref.
Baseline specified by root explicit checked build SHA; all source inventory preserved except 3 paths.
Hardlink existing unmodified files, detach all modified files first. Never write original checkout."""
import pathlib,hashlib,json,shutil,os,tempfile,subprocess,argparse
p=argparse.ArgumentParser();p.add_argument('--base',type=pathlib.Path,required=True);p.add_argument('--expected-build-sha',required=True);p.add_argument('--patch',type=pathlib.Path,required=True);p.add_argument('--out',type=pathlib.Path,required=True);a=p.parse_args()
base=a.base.resolve(strict=True);out=a.out.resolve();patch=a.patch.resolve(strict=True)
assert out.name.startswith('tenant-fl-chain-') and not out.exists() and out.parent.is_dir() and not out.is_relative_to(base) and not base.is_relative_to(out)
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
expected={'src/lib/tenantFrontageElevationSvg.ts':('987c2ba124501e275da7cb34c2823c27e69bf7e256d69958ca15124795f2f818','39aca42147682bfc971897549b49d3842bfd92f85171c913a63a3593e08d6be1'),'src/lib/tenantFrontageElevationSvg.test.ts':('8a490a47b643dfe060539332e6fe685115b0ca5f1af1acbd721e8d673d8c7a6a','639174e5d6022675435698cdb8046a2c91e3a84d5ad07daa989ac5aeb813ea5e'),'src/lib/tenantFrontageElevationPdf.test.ts':('f5d0859f2326d81eaafdd94f60175b001d4f8fba1759b765efe70dbf0d72357b','fc3b7e2c9be1aec4eb886518fb97acc288790bf00a94cc1a42d507d65cee5784')}
deps={'src/lib/tenantFrontageElevationPdf.ts':'e23d7313309b22d2327be3ca8c3a8cd3c17796d96581863e6122324818ec5067','src/lib/tenantFrontageElevationDxf.ts':'5b434426521bf47fac47a9df5233f874e74399208c7fe7416ca1c2fb1c3e0ba5','src/lib/tenantFrontagePdfFontCoverage.ts':'6b928bace0a9e5bedeecc61eafbb269df64ffa542d76c09b562a2838521e0ece'}
assert sha(base/'dist/index.html')==a.expected_build_sha and sha(patch)=='5e3ba7a41ff6e80e7e428a154a760500ceaa5cf1faabfe1425ba953dd1f12bec'
for k,(pre,post) in expected.items():assert (base/k).is_file() and not (base/k).is_symlink() and sha(base/k)==pre,k
for k,h in deps.items():assert sha(base/k)==h,k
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
 shutil.copytree(base,stage,copy_function=os.link,symlinks=True,ignore=ignore)
 assert inventory(stage)==original
 for k,(pre,_) in expected.items():
  f=stage/k;assert os.path.samefile(f,base/k)
  fd,temp=tempfile.mkstemp(prefix=f.name+'.detach-',dir=f.parent);os.close(fd);shutil.copy2(f,temp);os.replace(temp,f)
  assert not os.path.samefile(f,base/k) and sha(f)==pre,k
 subprocess.run(['git','apply','--check',str(patch)],cwd=stage,check=True)
 subprocess.run(['git','apply',str(patch)],cwd=stage,check=True)
 actual=inventory(stage);assert set(actual)==set(original)
 changed=sorted(k for k in actual if actual[k]!=original[k]);assert changed==sorted(expected),changed
 for k,(pre,post) in expected.items():assert sha(stage/k)==post and sha(base/k)==pre and not os.path.samefile(stage/k,base/k),k
 for k,h in deps.items():assert sha(stage/k)==h,k
 assert inventory(base)==original
 for k,v in original.items():
  if k not in expected and v[0]=='file':assert os.path.samefile(stage/k,base/k),k
 assert not out.exists();os.rename(stage,out);tmp.rmdir()
 print(json.dumps({'state':'EXACT_STAGE_NOT_TESTED','base':str(base),'out':str(out),'buildSha':a.expected_build_sha,'patchSha':sha(patch),'changedPaths':changed,'hashes':expected,'dependenciesUnchanged':deps,'allOtherInventoryExact':len(actual)-len(changed),'changedPathsDetached':True,'allUnchangedFilesHardlinked':True},indent=2))
except Exception:
 print('HOLD preserved isolated staging',tmp);raise
