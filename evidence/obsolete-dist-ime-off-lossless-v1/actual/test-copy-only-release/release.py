"""Release only the assistant-created disposable restore-test, after independent exact verification.
The original generated directory, local lossless archive, and remote exact archive stay untouched.
"""
import pathlib,hashlib,json,tarfile,stat,shutil,os,sys
P=pathlib.Path;W=P('/workspace/scratch/ccdb7c42ce26');D=W/'dist-prune-audit-ime-off-lossless-v1';T=D/'restored-test';O=W/'floor-point-ime-boundary1450-work'/'dist-off';A=D/'one-generated-dist.tar.gz';R=json.loads((D/'receipt.json').read_text())
assert sys.argv[1:]==['--release-own-restored-test-only'] and R['restoredTest']==str(T) and R['oldDir']==str(O) and R['actualFilesDirectSHAAndGitExact']==8 and R['oldSourceUntouched']
assert D.resolve()==D and T.resolve()==T and O.resolve()==O and T.is_dir() and not T.is_symlink() and O.is_dir() and not O.is_symlink() and shutil.rmtree.avoids_symlink_attacks
H=lambda b:hashlib.sha256(b).hexdigest();G=lambda b:hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
assert A.stat().st_size==9077045 and H(A.read_bytes())=='f9bea1de7b01ed507b4413c3b4f56ba19b58a8f3d4b1fc0f8936384c843b0118'
def scan(root):
 out={'.':root.lstat()}
 for p in root.rglob('*'):
  s=p.lstat(); assert stat.S_ISREG(s.st_mode) or stat.S_ISDIR(s.st_mode);out[p.relative_to(root).as_posix()]=s
 return out
x,y=scan(O),scan(T);assert set(x)==set(y);rows=[]
for k,z in x.items():
 q=y[k];assert (z.st_mode,z.st_uid,z.st_gid,z.st_mtime_ns)==(q.st_mode,q.st_uid,q.st_gid,q.st_mtime_ns)
 if stat.S_ISREG(z.st_mode):
  a,b=(O/k).read_bytes(),(T/k).read_bytes();assert a==b and z.st_ino!=q.st_ino;rows.append({'path':k,'size':len(a),'sha256':H(a),'git':G(a)})
assert len(rows)==8
with tarfile.open(A,'r:gz') as t:
 assert set(t.getnames())=={'metadata.json',*('files/'+r['path'] for r in rows)}
 for r in rows:
  f=t.extractfile('files/'+r['path']);assert f and H(f.read())==r['sha256']
# Release the exact disposable restored copy only; archive and original retained.
before=shutil.disk_usage(W).free;shutil.rmtree(T);assert not T.exists() and O.is_dir() and A.is_file()
for r in rows:assert H((O/r['path']).read_bytes())==r['sha256']
after=shutil.disk_usage(W).free
out={'terminal':'DISPOSABLE_RESTORE_TEST_COPY_ONLY_RELEASED','remoteArchiveCommit':'99342c9966d3645f5664d37e307d3614f0ba7eeb','remoteReadbackProofCommit':'db1fe9117464eb573fb314373679dcc90f50f4c9','originalDirectoryRetained':str(O),'localArchiveRetained':str(A),'removedOwnTestCopyOnly':str(T),'exactFiles':rows,'oldMetadataExactBefore':True,'originalBytesExactAfter':True,'freeBeforeBytes':before,'freeAfterBytes':after,'freeDeltaBytes':after-before}
with (D/'test-copy-only-release-receipt.json').open('x')as f:json.dump(out,f,indent=2);f.write('\n');f.flush();os.fsync(f.fileno())
print(json.dumps(out,indent=2))
