"""Root-only, single obsolete generated dist-off cache, exact reversible archive retained.
No action without explicit root mode and no-active-consumer attestation.
"""
import argparse,pathlib as pl,os,stat,hashlib,json,shutil,tarfile,importlib.util
P=pl.Path;W=P('/workspace/scratch/ccdb7c42ce26');ROOT=W/'artifact-audit-tre-decimal1432-work/dist-off';ARCH=W/'dist-prune-audit-ime-off-lossless-v1/one-generated-dist.tar.gz';MAP=P('/tmp/tre1432-dist-off-exact-metadata.json');IMEMAP=P('/tmp/floorplan-obsolete-dist-lossless-one-map.json')
H=lambda b:hashlib.sha256(b).hexdigest();G=lambda b:hashlib.sha1(b'blob '+str(len(b)).encode()+bytes([0])+b).hexdigest()
SOURCE=P('/tmp/verify-tre1432-dist-off-readonly.py');REMOTE=P('/tmp/obsolete-ime-dist-off-remote-readback.json');MANIFEST=P('/tmp/obsolete-ime-dist-off-remote-manifest.json')
def exact(p,git):
 b=p.read_bytes();assert G(b)==git,(p,git);return b
def sha_file(p):
 h=hashlib.sha256()
 with p.open('rb')as f:
  while b:=f.read(1024*1024):h.update(b)
 return h.hexdigest()
def remote_proof():
 r=json.loads(exact(REMOTE,'491f2d5f5680c42e25682a76aef9846956a49e46'));m=json.loads(exact(MANIFEST,'7645bd83178541eef1c96394efe9de1c9ee7e900'))
 assert r['terminal']=='REMOTE_19_PARTS_RECONSTRUCTED_ARCHIVE_SHA256_EXACT'and r['commit']=='99342c9966d3645f5664d37e307d3614f0ba7eeb'and r['wholeSHA256']==m['archive']['sha256']=='f9bea1de7b01ed507b4413c3b4f56ba19b58a8f3d4b1fc0f8936384c843b0118'and r['wholeBytes']==m['archive']['bytes']==9077045 and len(r['parts'])==len(m['archive']['parts'])==19 and r['localArchiveIndependentMembersSameByWholeExact']
 for x,y in zip(r['parts'],m['archive']['parts']):
  assert x['git']==y['git']and x['bytes']==y['bytes']and x['sha256']==y['sha256']and x['offset']==y['offset']
 assert ARCH.is_file()and not ARCH.is_symlink()and ARCH.resolve(strict=True)==ARCH and ARCH.stat().st_size==9077045 and sha_file(ARCH)==r['wholeSHA256']
 return r
def scan_process():
 hits=[];denied=0
 for p in P('/proc').iterdir():
  if not p.name.isdecimal():continue
  try:
   paths=[p/'cwd']
   try:paths+=list((p/'fd').iterdir())
   except (PermissionError,FileNotFoundError):denied+=1
   for q in paths:
    try:x=os.readlink(q)
    except (PermissionError,FileNotFoundError,ProcessLookupError,OSError):continue
    if x==str(ROOT)or x.startswith(str(ROOT)+'/'):hits.append({'pid':p.name,'kind':q.name,'path':x})
  except (PermissionError,FileNotFoundError,ProcessLookupError):denied+=1
 return {'visibleProcessReferenceHits':hits,'uninspectableProcessCount':denied,'scope':'Visible current process namespace only; explicit root no-active-consumer attestation required independently.'}
def fs_meta(st):return dict(mode=oct(stat.S_IMODE(st.st_mode)),uid=st.st_uid,gid=st.st_gid,mtimeNs=str(st.st_mtime_ns),ctimeNs=str(st.st_ctime_ns),dev=str(st.st_dev),ino=str(st.st_ino))
def same_immutable(st,row):return all(fs_meta(st)[k]==row[k]for k in ('mode','uid','gid','dev','ino'))
def dirfd(parent,name):
 assert '/'not in name and name not in ('.','..')
 return os.open(name,os.O_RDONLY|os.O_DIRECTORY|os.O_NOFOLLOW,dir_fd=parent)
def release(rec):
 parent=ROOT.parent;assert parent.resolve(strict=True)==parent and ROOT.name=='dist-off'
 pfd=os.open(parent,os.O_RDONLY|os.O_DIRECTORY|os.O_NOFOLLOW);fdmap={}
 try:
  dirs={x['rel']:x for x in rec['dirs']};files={x['rel']:x for x in rec['files']}
  fdmap['.']=dirfd(pfd,ROOT.name)
  for k in sorted(dirs,key=lambda x:len(P(x).parts)):
   if k=='.':continue
   rel=P(k);assert not rel.is_absolute()and '..'not in rel.parts
   par=rel.parent.as_posix();fdmap[k]=dirfd(fdmap[par],rel.name)
  for k,fd in fdmap.items():
   st=os.fstat(fd);assert stat.S_ISDIR(st.st_mode)and all(fs_meta(st)[x]==dirs[k][x]for x in fs_meta(st))
   expect={P(x).name for x in list(files)+[x for x in dirs if x!='.']if P(x).parent.as_posix()==k}
   assert set(os.listdir(fd))==expect
  # All directories and all file descriptors re-verified before any unlink.
  for k,row in files.items():
   rel=P(k);fd=fdmap[rel.parent.as_posix()];st=os.stat(rel.name,dir_fd=fd,follow_symlinks=False)
   assert stat.S_ISREG(st.st_mode)and all(fs_meta(st)[x]==row[x]for x in fs_meta(st))and st.st_nlink==1 and st.st_size==row['bytes']
  # Scope is this exact manifest's eight generated files only.
  for k,row in files.items():
   rel=P(k);fd=fdmap[rel.parent.as_posix()];st=os.stat(rel.name,dir_fd=fd,follow_symlinks=False);assert all(fs_meta(st)[x]==row[x]for x in fs_meta(st))and st.st_nlink==1 and st.st_size==row['bytes'];os.unlink(rel.name,dir_fd=fd)
  for k in sorted(dirs,key=lambda x:len(P(x).parts),reverse=True):
   fd=fdmap[k];assert not os.listdir(fd)and same_immutable(os.fstat(fd),dirs[k])
   if k=='.':
    st=os.stat(ROOT.name,dir_fd=pfd,follow_symlinks=False);assert same_immutable(st,dirs[k]);os.rmdir(ROOT.name,dir_fd=pfd)
   else:
    rel=P(k);par=fdmap[rel.parent.as_posix()];st=os.stat(rel.name,dir_fd=par,follow_symlinks=False);assert same_immutable(st,dirs[k]);os.rmdir(rel.name,dir_fd=par)
 finally:
  for fd in fdmap.values():os.close(fd)
  os.close(pfd)
def restore(rec):
 assert not ROOT.exists()and not ROOT.is_symlink() and ROOT.parent.resolve(strict=True)==ROOT.parent
 stage=ROOT.parent/'dist-off-rehydrate-tre1432-exact-v1';assert not stage.exists()and not stage.is_symlink()
 assert shutil.disk_usage(W).free>=sum(x['bytes']for x in rec['files'])+8*1024**2
 stage.mkdir();rows={'files/'+x['rel']:x for x in rec['files']};seen=set()
 for row in sorted(rec['dirs'],key=lambda x:len(P(x['rel']).parts)):
  rel=P(row['rel']);assert not rel.is_absolute()and '..'not in rel.parts
  (stage/rel).mkdir(parents=True,exist_ok=True)
 with tarfile.open(ARCH,mode='r|gz')as tar:
  for item in tar:
   assert item.isfile()and item.name not in seen;seen.add(item.name);f=tar.extractfile(item);assert f is not None
   if item.name=='metadata.json':assert f.read()==json.dumps(json.loads(exact(IMEMAP,'03d0ee75ffaaa238989200850c11847c9be3985e'))['oldDirs'][0],sort_keys=True,separators=(',',':')).encode();continue
   row=rows[item.name];rel=P(row['rel']);assert not rel.is_absolute()and '..'not in rel.parts
   amts=int(row['archiveMtimeNs']);mts=int(row['mtimeNs']);assert item.size==row['bytes']and item.mode==int(row['archiveMode'],8)and item.uid==row['archiveUid']and item.gid==row['archiveGid']and item.pax_headers['mtime']==str(amts//1000000000)+'.'+str(amts%1000000000).zfill(9)
   p=stage/rel;h=hashlib.sha256();g=hashlib.sha1(b'blob '+str(row['bytes']).encode()+bytes([0]));n=0
   with p.open('xb')as out:
    while chunk:=f.read(1024*1024):out.write(chunk);h.update(chunk);g.update(chunk);n+=len(chunk)
    out.flush();os.fsync(out.fileno())
   assert n==row['bytes']and h.hexdigest()==row['sha256']and g.hexdigest()==row['git']
   os.chmod(p,int(row['mode'],8));os.utime(p,ns=(mts,mts));s=p.stat();assert s.st_uid==row['uid']and s.st_gid==row['gid']and oct(stat.S_IMODE(s.st_mode))==row['mode']and str(s.st_mtime_ns)==row['mtimeNs']
 assert seen=={'metadata.json',*rows}
 for row in sorted(rec['dirs'],key=lambda x:len(P(x['rel']).parts),reverse=True):
  p=stage/P(row['rel']);mts=int(row['mtimeNs']);os.chmod(p,int(row['mode'],8));os.utime(p,ns=(mts,mts));s=p.stat();assert s.st_uid==row['uid']and s.st_gid==row['gid']and oct(stat.S_IMODE(s.st_mode))==row['mode']and str(s.st_mtime_ns)==row['mtimeNs']
 assert not ROOT.exists()and not ROOT.is_symlink()
 # Linux atomic no-clobber rename; on unsupported/failure retain verified stage, never replace existing target.
 import ctypes
 libc=ctypes.CDLL(None,use_errno=True);fn=libc.renameat2;fn.argtypes=[ctypes.c_int,ctypes.c_char_p,ctypes.c_int,ctypes.c_char_p,ctypes.c_uint];fn.restype=ctypes.c_int
 if fn(-100,os.fsencode(stage),-100,os.fsencode(ROOT),1)!=0:raise OSError(ctypes.get_errno(),'verified restore stage retained; no-clobber rename failed')
 for row in rec['files']:
  p=ROOT/P(row['rel']);st=p.lstat();assert stat.S_ISREG(st.st_mode)and st.st_size==row['bytes']and st.st_uid==row['uid']and st.st_gid==row['gid']and oct(stat.S_IMODE(st.st_mode))==row['mode']and str(st.st_mtime_ns)==row['mtimeNs'];h=hashlib.sha256();g=hashlib.sha1(b'blob '+str(row['bytes']).encode()+bytes([0]))
  with p.open('rb')as f:
   while chunk:=f.read(1024*1024):h.update(chunk);g.update(chunk)
  assert h.hexdigest()==row['sha256']and g.hexdigest()==row['git']
 for row in rec['dirs']:
  p=ROOT/P(row['rel']);st=p.lstat();assert stat.S_ISDIR(st.st_mode)and st.st_uid==row['uid']and st.st_gid==row['gid']and oct(stat.S_IMODE(st.st_mode))==row['mode']and str(st.st_mtime_ns)==row['mtimeNs']
 return {'terminal':'RESTORED_EXACT_TRE1432_GENERATED_DIST_OFF_BYTES_AND_MODE_UID_GID_MTIME_NS_ONLY','originalPath':str(ROOT),'files':8,'dirs':6,'archiveRetained':True,'ctimeAtimeInodeNotRestorable':True}
def main():
 a=argparse.ArgumentParser();m=a.add_mutually_exclusive_group(required=True);m.add_argument('--verify-only',action='store_true');m.add_argument('--root-authorized-release-exact-old-generated-cache',action='store_true');m.add_argument('--root-authorized-restore-exact-old-generated-cache',action='store_true');a.add_argument('--no-active-consumer-attested',action='store_true');v=a.parse_args()
 remote=remote_proof();m0=json.loads(exact(MAP,'5e65f7d4340a82aa08d10c72bb1d647bd07c7fe1'));rec=m0['oldDirs'][0];assert P(rec['originalDir'])==ROOT and rec['receiptSHA']=='1577ea2a79016b693a709110d07fbb9e9840f84e20d18f38b73cb5d3d14e9194'
 if v.root_authorized_restore_exact_old_generated_cache:
  assert v.no_active_consumer_attested
  print(json.dumps(restore(rec),indent=2));return
 exact(SOURCE,'7fc3dcbb55c22f40d2e6db9c368e99e1f5f97d31');sp=importlib.util.spec_from_file_location('old_dist_check',SOURCE);mod=importlib.util.module_from_spec(sp);sp.loader.exec_module(mod);q=mod.inventory();assert q=={k:v for k,v in m0.items()if k not in ('runnerRefs','workspaceFreeBytes')},'all exact candidate metadata and archive bytes must match frozen proof';q['runnerRefs']=mod.runner_refs();proc=scan_process();assert not proc['visibleProcessReferenceHits']
 q.update(remoteArchiveCommit=remote['commit'],remote19PartsPriorExact=True,processNamespaceCheck=proc,rootNoActiveConsumerAttested=v.no_active_consumer_attested)
 if v.verify_only:
  print(json.dumps(q,indent=2));return
 assert v.root_authorized_release_exact_old_generated_cache and v.no_active_consumer_attested
 receipt=ARCH.parent/'tre1432-generated-cache-only-release-receipt.json';assert not receipt.exists()and receipt.parent==ARCH.parent
 siblingsBefore={p.name:fs_meta(p.lstat())for p in ROOT.parent.iterdir()if p!=ROOT}
 free0=shutil.disk_usage(W).free
 # Final archive, map, source and eight original regular-file identities were freshly verified.
 release(rec)
 assert not ROOT.exists()and not ROOT.is_symlink()
 siblingsAfter={p.name:fs_meta(p.lstat())for p in ROOT.parent.iterdir()if p!=ROOT}
 assert siblingsAfter==siblingsBefore
 assert sha_file(ARCH)==remote['wholeSHA256'];assert sha_file(P(rec['receipt']))==rec['receiptSHA']
 q.update(terminal='RELEASED_ONLY_EXACT_OBSOLETE_GENERATED_TRE1432_DIST_OFF_CACHE',originalPathAbsent=True,archiveStillExact=True,sourceSiblingsMetadataExact=True,protectedCurrentReplicaUntouched=True,parentMtimeCtimeCanChange=True,actualFreeBeforeBytes=free0,actualFreeAfterBytes=shutil.disk_usage(W).free,restoreCommand='python -B /tmp/guard-tre1432-dist-off-release-v1.py --root-authorized-restore-exact-old-generated-cache --no-active-consumer-attested')
 q['actualFreeDeltaBytes']=q['actualFreeAfterBytes']-q['actualFreeBeforeBytes']
 with receipt.open('x')as f:json.dump(q,f,indent=2);f.write('\n');f.flush();os.fsync(f.fileno())
 print(json.dumps(q,indent=2))
if __name__=='__main__':main()
