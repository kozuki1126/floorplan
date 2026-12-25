#!/usr/bin/env python3
"""P3h CSS-only focus-visibility candidate. No application/data/ref change.
Usage: python p3h-stage.py FOCUS_PATCH NEW_ABSOLUTE_CLONE
"""
import pathlib,os,sys,hashlib,subprocess,shutil,tempfile,json
P=pathlib.Path
BASE=P('/workspace/scratch/ccdb7c42ce26/vtb20-p3g-m4-integration-current').resolve()
REL='src/components/TenantServiceReferencePanel.css'
PRE='3ff23d83b5bcc21d211672f9e778934c7fe099fef985df1525a5b5d272d2e33b';POST='77b9093e9b00ecfd2979510d76366d0a96175ae0dd742a9351a766d7dc3b55a6';PATCH='da34bdc323e93ebb1d55eab4dccf079ed7d2e59b211b37a75cb2a24cc34e9fa0';BLOB='71b0718ab0f9bfef2d1f0724c06659fb21bdb142'
def sha(b):return hashlib.sha256(b).hexdigest()
def gb(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def inv(r):return {str(p.relative_to(r)):sha(p.read_bytes()) for d in ('src','assets/samples','public') for p in (r/d).rglob('*') if p.is_file()}
def ensure(a,b,n):
 if a!=b:raise RuntimeError(n+' mismatch')
if len(sys.argv)!=3:raise SystemExit(__doc__)
patch=P(sys.argv[1]).read_bytes();out=P(sys.argv[2]).resolve()
if out.exists() or out==BASE or BASE in out.parents or out in BASE.parents:raise RuntimeError('fresh independent candidate required')
ensure(sha(patch),PATCH,'patch SHA256');ensure(gb(patch),BLOB,'patch blob');ensure(sha((BASE/REL).read_bytes()),PRE,'CSS preimage')
subprocess.run(['git','apply','--check','--whitespace=nowarn','-'],cwd=BASE,input=patch,check=True)
before=inv(BASE);shutil.copytree(BASE,out,copy_function=os.link,symlinks=True,ignore=shutil.ignore_patterns('.git','dist'));ensure(inv(out),before,'initial inventory')
dst=out/REL;assert not dst.is_symlink()
fd,tmp=tempfile.mkstemp(prefix='.focus-css-',dir=dst.parent)
try:
 with os.fdopen(fd,'wb') as f:f.write(dst.read_bytes());f.flush();os.fsync(f.fileno())
 os.chmod(tmp,0o644);os.replace(tmp,dst)
finally:
 if os.path.exists(tmp):os.unlink(tmp)
subprocess.run(['git','apply','--check','--whitespace=nowarn','-'],cwd=out,input=patch,check=True)
subprocess.run(['git','apply','--whitespace=nowarn','-'],cwd=out,input=patch,check=True)
ensure(sha(dst.read_bytes()),POST,'CSS result');expected={**before,REL:POST};ensure(inv(out),expected,'entire src/sample/public inventory');ensure(inv(BASE),before,'base unchanged')
print(json.dumps({'status':'PASS-source-only','candidate':str(out),'path':REL,'pre':PRE,'post':POST,'preserved':len(before)-1,'appDataSaveLogicChanged':False,'testPending':True},ensure_ascii=False,indent=2))
