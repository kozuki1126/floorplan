#!/usr/bin/env python3
"""Stage P3f compact density candidate in a new independent P3e/P4 clone.
Usage: python p3f-stage.py /tmp/p3f.patch /workspace/scratch/ccdb7c42ce26/p3f-density-current
No shared source, Git refs or test writes. Run actual only after renderer quiet.
"""
import os,sys,pathlib,hashlib,shutil,subprocess,tempfile,json
P=pathlib.Path
BASE=P('/workspace/scratch/ccdb7c42ce26/p3e-p4-native-current').resolve()
PATCH_BLOB='547c2d3399b98f3bf463212e79a46fb9b8697d77'
PATCH_SHA='1718efea0a9fb7e8192648edface6096e841b30a4377fb7e82ebaeb859cb9c48'
ROWS=[{"path":"src/components/TenantServiceReferencePanel.tsx","pre":"7f48442a6be3b497989b1165ef9de045752aede66f438a29663eeb21a1ce9d35","post":"cee3d263eaec7da26b16ea4a54be58670594dfffde013dd5e5ef1a874fa3ee99"},{"path":"src/components/TenantServiceReferencePanel.css","pre":"c316fd1ecb42cc2111c328d875c08d3cf1c559906b25e529434090465510e078","post":"6b5ae5b79d358f5644cef3b314d48f025b3fe0e9be60116600615fa7e4f2499e"},{"path":"src/components/TenantServiceReferencePanel.test.tsx","pre":"1943f67ec148dfc7f85cb31a9681ec12234988b31b9dec2f773132db7c272b0e","post":"f746912781f2046d0469e8bd4650138f723f229ef1e2a84716f52dc8832aacc9"}]
def sha(data):return hashlib.sha256(data).hexdigest()
def gitblob(data):return hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()
def inventory(root):
 return {str(x.relative_to(root)):sha(x.read_bytes()) for prefix in ('src','assets/samples','public') for x in (root/prefix).rglob('*') if x.is_file()}
def check(a,b,key):
 if a!=b:raise RuntimeError(key+' mismatch')
def atomic(dst,data):
 if not dst.parent.is_dir() or dst.is_symlink():raise RuntimeError('unsafe '+str(dst))
 fd,tmp=tempfile.mkstemp(prefix='.p3f-',dir=dst.parent)
 try:
  with os.fdopen(fd,'wb') as f:f.write(data);f.flush();os.fsync(f.fileno())
  os.chmod(tmp,0o644);os.replace(tmp,dst)
 finally:
  if os.path.exists(tmp):os.unlink(tmp)
if len(sys.argv)!=3:raise SystemExit(__doc__)
patch=P(sys.argv[1]).read_bytes();out=P(sys.argv[2]).resolve()
if out.exists() or out==BASE or BASE in out.parents or out in BASE.parents:raise RuntimeError('new independent directory required')
check(gitblob(patch),PATCH_BLOB,'patch Git blob');check(sha(patch),PATCH_SHA,'patch SHA256')
for row in ROWS:check(sha((BASE/row['path']).read_bytes()),row['pre'],row['path']+' base')
before=inventory(BASE)
subprocess.run(['git','apply','--check','--whitespace=nowarn','-'],cwd=BASE,input=patch,check=True)
shutil.copytree(BASE,out,symlinks=True,copy_function=os.link,ignore=shutil.ignore_patterns('dist','.git'))
check(inventory(out),before,'initial clone')
for row in ROWS:
 dst=out/row['path'];atomic(dst,dst.read_bytes())
subprocess.run(['git','apply','--check','--whitespace=nowarn','-'],cwd=out,input=patch,check=True)
subprocess.run(['git','apply','--whitespace=nowarn','-'],cwd=out,input=patch,check=True)
expected=before.copy()
for row in ROWS:
 h=sha((out/row['path']).read_bytes());check(h,row['post'],row['path']+' result');expected[row['path']]=h
check(inventory(out),expected,'full final src/sample/public inventory')
check(inventory(BASE),before,'base unchanged')
print(json.dumps({'status':'PASS-source-only','candidate':str(out),'patched':ROWS,'preserved':len(before)-len(ROWS),'noAppStorageDataOrSaveChange':True,'testPending':True},ensure_ascii=False,indent=2))
