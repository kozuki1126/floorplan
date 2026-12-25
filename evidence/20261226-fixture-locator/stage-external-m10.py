"""Root-operated isolated fixture locator stage. Read-only planning receipt is separate.
Preserves exact RCS + combined disclosure + checkout comparison + M10 ceiling baseline; separate external locator; do not stage over internal HOLD; execute only after parent confirms full adoption; no build, test, Git commit/ref, deployment.
Hardlink unmodified regular files, preserve symlinks; detach every existing changed path before application."""
import argparse,hashlib,json,os,pathlib,shutil,subprocess,tempfile
p=argparse.ArgumentParser();p.add_argument('--base',type=pathlib.Path,required=True);p.add_argument('--patch',type=pathlib.Path,required=True);p.add_argument('--out',type=pathlib.Path,required=True);a=p.parse_args()
base=a.base.resolve(strict=True);patch=a.patch.resolve(strict=True);out=a.out.resolve()
assert base.name=='disclosure-adopted-m10-ceiling-app-static-current'
assert out.name.startswith('fixture-locator-external-m10-') and not out.exists() and out.parent.is_dir() and not out.is_relative_to(base) and not base.is_relative_to(out)
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
expected={'src/components/ExportPanel.tsx':('2aed2f4022bd2521765b6fe404f9392ed81a38ddc1b8b70d4de7d0fd3ff6f69b','4829a9dc7841bf959315e91938090eafbbc4729b60b2ee27343d48a60ea034d7'),'src/lib/fixtureLocatorReference.ts':(None,'9bfc01baa1d71aa060122c716d4adecfca82357d0f72a4b7b246fcaf47531a9f'),'src/lib/fixtureLocatorReference.test.ts':(None,'0121575bf47fe9c107e4a46983e1093fba7f701740ddcf10b43d7843b7a57f4c')}
assert sha(base/'dist/index.html')=='c0748ece32368f9f29bad2bc52a6c35e6e7d1371187d408d7a9fba342210d4ff'
assert sha(patch)=='31101b1d56fef6b71c4d9c4f3e736025afd3350cef15eb47d32720ea04e3bbf3'
for k,(before,after) in expected.items():
 f=base/k
 assert (not f.exists() and not f.is_symlink()) if before is None else (f.is_file() and not f.is_symlink() and sha(f)==before),k
for n in ('scripts','node_modules','public'):assert (base/n).is_symlink()
skip={'.git','dist','dist-off','dist-optin'}
def inventory(root):
 rows={}
 for directory,dirs,files in os.walk(root,followlinks=False):
  d=pathlib.Path(directory)
  if d==root:
   dirs[:]=[n for n in dirs if n not in skip]
   files=[n for n in files if n not in skip]
  for n in list(dirs)+files:
   f=d/n;rel=f.relative_to(root).as_posix()
   if f.is_symlink():rows[rel]=['symlink',os.readlink(f)]
   elif f.is_file():rows[rel]=['file',sha(f)]
   elif f.is_dir():rows[rel]=['directory']
   else:raise AssertionError('unexpected entry '+str(f))
 return rows
before=inventory(base)
def ignore(directory,names):return [n for n in names if pathlib.Path(directory).resolve()==base and n in skip]
subprocess.run(['git','apply','--check',str(patch)],cwd=base,check=True)
tmp=pathlib.Path(tempfile.mkdtemp(prefix=out.name+'-staging-',dir=out.parent));stage=tmp/'checkout'
try:
 shutil.copytree(base,stage,symlinks=True,copy_function=os.link,ignore=ignore)
 assert inventory(stage)==before
 for k,(prior,_) in expected.items():
  if prior is None:continue
  f=stage/k;assert os.path.samefile(f,base/k)
  fd,temp=tempfile.mkstemp(prefix=f.name+'.detach-',dir=f.parent);os.close(fd)
  shutil.copy2(f,temp);os.replace(temp,f)
  assert not os.path.samefile(f,base/k) and sha(f)==prior
 subprocess.run(['git','apply','--check',str(patch)],cwd=stage,check=True)
 subprocess.run(['git','apply',str(patch)],cwd=stage,check=True)
 after=inventory(stage)
 changed=sorted(k for k in set(before)|set(after) if before.get(k)!=after.get(k))
 assert changed==sorted(expected),changed
 for k,(prior,post) in expected.items():
  f=stage/k;assert f.is_file() and not f.is_symlink() and sha(f)==post,k
  if prior is not None:assert not os.path.samefile(f,base/k) and sha(base/k)==prior,k
  else:assert not (base/k).exists()
 assert inventory(base)==before,'base changed during staging'
 for k,v in before.items():
  if k not in expected and v[0]=='file':assert os.path.samefile(stage/k,base/k),k
 for n in skip:assert not (stage/n).exists() and not (stage/n).is_symlink()
 assert not out.exists();os.rename(stage,out);tmp.rmdir()
 print(json.dumps({'state':'EXACT_STAGE_NOT_TESTED','base':str(base),'stage':str(out),'baseBuildSha256':sha(base/'dist/index.html'),'patchSha256':sha(patch),'changedPaths':changed,'beforeAfter':expected,'unchangedInventoryEntries':len(before)-1,'unchangedExistingFilesHardlinked':True,'changedExistingFileDetached':True,'originalInventoryExact':True,'symlinksExact':True,'note':'Shared hardlinked files must remain read-only; detach before any further edits. No build/test/ref operations performed.'},indent=2))
except Exception:
 print('HOLD isolated stage retained',tmp);raise
