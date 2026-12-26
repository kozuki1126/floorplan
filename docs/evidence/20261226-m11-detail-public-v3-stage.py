"""Root: preserve v2 compile HOLD, clone v2 source by hardlink, detach only one test before type-only patch.
No build/test/ref. All other inventory exact."""
import argparse,hashlib,json,os,pathlib,shutil,subprocess,tempfile
p=argparse.ArgumentParser();p.add_argument('--base',type=pathlib.Path,required=True);p.add_argument('--patch',type=pathlib.Path,required=True);p.add_argument('--out',type=pathlib.Path,required=True);a=p.parse_args()
base=a.base.resolve(strict=True);patch=a.patch.resolve(strict=True);out=a.out.resolve();assert base.name=='m11-detail-public-v2-current' and out.name.startswith('m11-detail-public-v3-') and not out.exists()
assert out.parent.is_dir() and not out.is_relative_to(base) and not base.is_relative_to(out)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();path='src/components/TenantEntranceRevealDetailDownload.test.tsx';pre='fee02f2e2e0e0b32c02a29b68fddbec7ca50065da2e7fa2fd0bf79ac5ea780c0';post='77ea1213436cc944858fddf65e3ae4201dac7a8b03737774f3ba210700fa4790'
assert sha(base/path)==pre and sha(patch)=='ce51940e066591790c83504fd8bd26a7665e409f8a8b6a45a8790e627c21dd7c'
assert sha(base/'src/components/TenantEntranceRevealDetailDownload.tsx')=='7747836915c86acca2da394100acd2b295cd0b719f2ae55882d53b5f5c6d1a25'
skip={'.git','dist','dist-optin','dist-off'}
def inventory(root):
 r={}
 for d,dirs,files in os.walk(root,followlinks=False):
  d=pathlib.Path(d)
  if d==root:dirs[:]=[v for v in dirs if v not in skip];files=[v for v in files if v not in skip]
  for n in list(dirs)+files:
   f=d/n;k=f.relative_to(root).as_posix()
   if f.is_symlink():r[k]=('symlink',os.readlink(f))
   elif f.is_file():r[k]=('file',sha(f))
   elif f.is_dir():r[k]=('dir',)
   else:raise AssertionError(str(f))
 return r
original=inventory(base);assert not (base/path).is_symlink()
def ignore(d,names):return [n for n in names if pathlib.Path(d).resolve()==base and n in skip]
tmp=pathlib.Path(tempfile.mkdtemp(prefix=out.name+'-staging-',dir=out.parent));stage=tmp/'checkout'
try:
 shutil.copytree(base,stage,copy_function=os.link,symlinks=True,ignore=ignore);assert inventory(stage)==original
 f=stage/path;assert os.path.samefile(f,base/path);fd,temp=tempfile.mkstemp(prefix=f.name+'.detach-',dir=f.parent);os.close(fd);shutil.copy2(f,temp);os.replace(temp,f);assert not os.path.samefile(f,base/path)
 subprocess.run(['git','apply','--check',str(patch)],cwd=stage,check=True);subprocess.run(['git','apply',str(patch)],cwd=stage,check=True)
 after=inventory(stage);assert set(after)==set(original);changed=[k for k in after if after[k]!=original[k]];assert changed==[path] and sha(stage/path)==post and inventory(base)==original
 assert not out.exists();os.rename(stage,out);tmp.rmdir()
 print(json.dumps({'state':'EXACT_TEST_TYPE_ONLY_STAGE','previousV2':str(base),'out':str(out),'path':path,'before':pre,'after':post,'otherInventoryExact':len(after)-1,'runtimeSourceUnchanged':True},indent=2))
except Exception:
 print('HOLD preserved',tmp);raise
