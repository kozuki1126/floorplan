"""Root-only reversible relocation of ten old generated source/test stage copies; no raw/user/source targets removed."""
from pathlib import Path as P
import argparse,os,stat,hashlib,json,gzip,shutil,ctypes,importlib.util
W=P('/workspace/scratch/ccdb7c42ce26');DEST=W/'relocated-obsolete-source-stages-v1';S=P('/tmp/verify-obsolete-source-relocation10.py');SG='f1401aa9d77c1e933f88181eec30098ce6a40051'
MAPS=[('/tmp/obsolete-source-relocation10-group0.json.gz',718370,'2c79d323df70498c55c42d8d931183e0903f1f5f064e424edba2537e80bd4698','0f3d25b970b80afa483ea085c6426aeb016dabfc',3105406,'799efa19f2238f8bcf9a1bb03226b8aff583c7a11b8580528c828e27171bec34'),('/tmp/obsolete-source-relocation10-group1.json.gz',711720,'c3273da9055d1d9f23921bd67ca130ffc5187f191d101122f33634cfc16a4b2c','02d896f2d4d7c87f20e2fd1388092062e56ae59e',3104201,'315bbac8c27465e702c22de5ee6232de5376cb48c730a4fc60e2a63bb8954130')]
H=lambda b:hashlib.sha256(b).hexdigest();G=lambda b:hashlib.sha1(b'blob '+str(len(b)).encode()+bytes([0])+b).hexdigest()
def exact(p,g):
 raw=p.read_bytes();assert G(raw)==g,(str(p),g);return raw
def load():
 rows=[]
 for i,(path,n,sha,git,rn,rsha)in enumerate(MAPS):
  p=P(path);assert p.is_file()and not p.is_symlink();z=exact(p,git);assert len(z)==n and H(z)==sha;b=gzip.decompress(z);assert len(b)==rn and H(b)==rsha
  q=json.loads(b);assert q['terminal']=='OLD_GENERATED_SOURCE_STAGE_RELOCATION_READONLY_MAP_ONLY'and q['group']==i and len(q['stages'])==5;rows+=q['stages']
 assert len(rows)==len({x['name']for x in rows})==10 and sum(x['allocatedBytes']for x in rows)==376209408
 for q in rows:
  assert q['old']=='/tmp/'+q['name'] and q['destination']==str(DEST/q['name'])and q['canonicalSourceExact']and q['allLinksAbsoluteExternalExistingSourceTextOnly']and q['allRegularNlink1']
 return rows
def mod():
 exact(S,SG);p=importlib.util.spec_from_file_location('old_stage_relocation_verify',S);m=importlib.util.module_from_spec(p);p.loader.exec_module(m);return m
def fsmeta(s):return {'mode':oct(stat.S_IMODE(s.st_mode)),'uid':s.st_uid,'gid':s.st_gid,'mtimeNs':str(s.st_mtime_ns),'ctimeNs':str(s.st_ctime_ns),'dev':str(s.st_dev),'ino':str(s.st_ino),'nlink':s.st_nlink,'allocatedBytes':s.st_blocks*512}
def walk(root):
 assert root.is_dir()and not root.is_symlink()and root.resolve(strict=True)==root
 out={};todo=[root];dev=root.stat().st_dev
 while todo:
  p=todo.pop();s=p.lstat();assert s.st_dev==dev;rel=p.relative_to(root).as_posix()
  if stat.S_ISDIR(s.st_mode):out[rel]={'type':'dir',**fsmeta(s)};todo+=list(p.iterdir())
  elif stat.S_ISREG(s.st_mode):assert s.st_nlink==1;out[rel]={'type':'file','bytes':s.st_size,**fsmeta(s)}
  elif stat.S_ISLNK(s.st_mode):
   t=os.readlink(p);assert os.path.isabs(t)and t.startswith(str(W/'floorplan-restored')+'/');out[rel]={'type':'link','target':t,**fsmeta(s)}
  else:raise ValueError('unexpected special')
 return out
def verify_tree(root,q,full_original=False,root_ctime_may_change=False):
 found=walk(root);rows={x['rel']:x for x in q['rows']};assert set(found)==set(rows)
 for rel,r in rows.items():
  x=found[rel];assert r['type']==x['type']and all(r[k]==x[k]for k in ('mode','uid','gid','mtimeNs'))
  if full_original:assert all(r[k]==x[k]for k in ('dev','ino','nlink','allocatedBytes')+(('ctimeNs',)if rel!='.'or not root_ctime_may_change else ()))
  if r['type']=='file':assert r['bytes']==x['bytes']
  elif r['type']=='link':assert r['target']==x['target']
 return found
def verify_pair(a,b,q,oldfull=True,root_ctime_may_change=False):
 aa=verify_tree(a,q,oldfull,root_ctime_may_change);bb=verify_tree(b,q,False)
 for r in q['rows']:
  if r['type']!='file':continue
  rel=r['rel'];h=hashlib.sha256();g=hashlib.sha1(b'blob '+str(r['bytes']).encode()+bytes([0]));n=0
  with (a/P(rel)).open('rb')as x,(b/P(rel)).open('rb')as y:
   sx=os.fstat(x.fileno());sy=os.fstat(y.fileno())
   while True:
    xx=x.read(1024*1024);yy=y.read(1024*1024);assert xx==yy
    if not xx:break
    h.update(xx);g.update(xx);n+=len(xx)
   assert fsmeta(os.fstat(x.fileno()))==fsmeta(sx)and fsmeta(os.fstat(y.fileno()))==fsmeta(sy)
  assert n==r['bytes'] and h.hexdigest()==r['sha256']and g.hexdigest()==r['git']
 assert verify_tree(a,q,oldfull,root_ctime_may_change)==aa and verify_tree(b,q,False)==bb
def process_check(rows):
 names=[q['old']for q in rows];hits=[];denied=0
 for p in P('/proc').iterdir():
  if not p.name.isdecimal():continue
  try:
   qs=[p/'cwd']
   try:qs+=list((p/'fd').iterdir())
   except(PermissionError,FileNotFoundError):denied+=1
   for f in qs:
    try:x=os.readlink(f)
    except(PermissionError,FileNotFoundError,ProcessLookupError,OSError):continue
    if any(x==n or x.startswith(n+'/')for n in names):hits.append({'pid':p.name,'kind':f.name,'path':x})
  except(PermissionError,FileNotFoundError,ProcessLookupError):denied+=1
 return {'hits':hits,'uninspectableProcessCount':denied,'scope':'Visible process namespace only; root no active consumer attestation mandatory.'}
def exchange(a,b):
 assert a.parent==b.parent==P('/tmp')
 libc=ctypes.CDLL(None,use_errno=True);fn=libc.renameat2;fn.argtypes=[ctypes.c_int,ctypes.c_char_p,ctypes.c_int,ctypes.c_char_p,ctypes.c_uint];fn.restype=ctypes.c_int
 if fn(-100,os.fsencode(a),-100,os.fsencode(b),2)!=0:raise OSError(ctypes.get_errno(),'atomic exchange unsupported/failed; no overwrite fallback')
def remove_verified_backup(backup,q):
 assert backup.parent==P('/tmp')and backup.name==q['name']+'.relocation-backup-v1'and backup.resolve(strict=True)==backup
 verify_tree(backup,q,True,True)
 # All regular and symlink leaves only in the exact allowlist, then directories.
 for r in q['rows']:
  if r['type']=='dir':continue
  p=backup/P(r['rel']);s=p.lstat();assert fsmeta(s)=={k:r[k]for k in fsmeta(s)}
  if r['type']=='link':assert stat.S_ISLNK(s.st_mode)and os.readlink(p)==r['target']
  else:assert stat.S_ISREG(s.st_mode)and s.st_nlink==1 and s.st_size==r['bytes']
  p.unlink()
 for r in sorted((x for x in q['rows']if x['type']=='dir'),key=lambda x:len(P(x['rel']).parts),reverse=True):
  p=backup/P(r['rel']);s=p.lstat();assert stat.S_ISDIR(s.st_mode)and str(s.st_ino)==r['ino']and str(s.st_dev)==r['dev']and not list(p.iterdir());p.rmdir()
def copy_verified(src,dest,q,srcfull):
 assert not dest.exists()and not dest.is_symlink()
 shutil.copytree(src,dest,symlinks=True,copy_function=shutil.copy2)
 verify_pair(src,dest,q,srcfull)
def relocate(q):
 old=P(q['old']);dest=P(q['destination']);backup=old.with_name(old.name+'.relocation-backup-v1');assert dest.parent==DEST and old.parent==P('/tmp')and not backup.exists()and not backup.is_symlink()
 assert shutil.disk_usage(W).free>=q['allocatedBytes']+400*1024**2+2*1024**2,'per-stage workspace reserve'
 copy_verified(old,dest,q,True)
 assert shutil.disk_usage(W).free>=400*1024**2,'post-copy workspace reserve before any exchange'
 # Both physical data copies exist. Exchange symlink and original directory atomically on tmpfs.
 os.symlink(str(dest),backup);exchanged=False
 try:
  exchange(old,backup);exchanged=True
  assert old.is_symlink()and os.readlink(old)==str(dest)and old.resolve(strict=True)==dest
  verify_pair(backup,dest,q,True,True)
 except BaseException:
  if exchanged:
   exchange(old,backup);assert old.is_dir()and not old.is_symlink()and backup.is_symlink()and os.readlink(backup)==str(dest)
  if backup.is_symlink():backup.unlink()
  raise
 # At this point destination and old alias are exact; discard only the verified old physical duplicate.
 # Any failure here leaves backup partial but destination + old alias already verified; no rollback to partial.
 remove_verified_backup(backup,q)
 assert old.is_symlink()and old.resolve(strict=True)==dest and not backup.exists()
 verify_tree(dest,q,False);return {'name':q['name'],'oldAbsoluteSymlink':os.readlink(old),'destinationVerified':True,'originalSourceHashesExact':True,'oldPhysicalDuplicateReleased':True,'oldRawReceiptStillExact':H(P(q['historicalReceipt']['path']).read_bytes())==q['historicalReceipt']['sha256'],'restorableMetadataExact':True}
def restore(q):
 old=P(q['old']);dest=P(q['destination']);tmp=old.with_name(old.name+'.restore-physical-v1');assert old.is_symlink()and old.resolve(strict=True)==dest and not tmp.exists()and not tmp.is_symlink()
 assert shutil.disk_usage('/tmp').free>=q['allocatedBytes']+8*1024**2
 copy_verified(dest,tmp,q,False)
 exchange(old,tmp)
 try:
  assert old.is_dir()and not old.is_symlink()and tmp.is_symlink()and os.readlink(tmp)==str(dest)
  verify_pair(old,dest,q,False)
 except BaseException:
  exchange(old,tmp);raise
 tmp.unlink()
 return {'name':q['name'],'originalPhysicalPathRestored':True,'destinationRetained':True,'restorableMetadataExact':True}
def main():
 a=argparse.ArgumentParser();m=a.add_mutually_exclusive_group(required=True);m.add_argument('--verify-only',action='store_true');m.add_argument('--root-authorized-relocate-old-generated-stages',action='store_true');m.add_argument('--root-authorized-restore-physical-stage',action='store_true');a.add_argument('--name',action='append');a.add_argument('--no-active-consumer-attested',action='store_true');a.add_argument('--remote-map-readback-attested',action='store_true');v=a.parse_args();rows=load()
 if v.name:rows=[q for q in rows if q['name']in v.name];assert len(rows)==len(set(v.name))
 proc=process_check(rows);assert not proc['hits']
 if v.root_authorized_restore_physical_stage:
  assert v.name and v.no_active_consumer_attested and v.remote_map_readback_attested
  print(json.dumps({'terminal':'RESTORED_ORIGINAL_PHYSICAL_SOURCE_STAGE_PATHS','rows':[restore(q)for q in rows],'ctimeAtimeInodeNotRestorable':True},indent=2));return
 assert not v.name,'use the planned ten together, or separate preapproved plan for fewer'
 m0=mod();ref=m0.references();assert ref['currentActiveDirectReferences']==0
 for q in rows:assert m0.inventory(q['name'])==q,'fresh source/metadata exact'
 result={'terminal':'TEN_OLD_GENERATED_SOURCE_STAGE_RELOCATION_ROOT_VERIFY_ONLY','candidates':[q['old']for q in rows],'expectedTmpAllocatedBytes':sum(q['allocatedBytes']for q in rows),'currentReferences':ref,'processCheck':proc,'allSourceInventoryExact':True,'allAbsoluteLinks':True,'workspaceFreeBeforeBytes':shutil.disk_usage(W).free,'tmpFreeBeforeBytes':shutil.disk_usage('/tmp').free,'noMutation':True}
 if v.verify_only:print(json.dumps(result,indent=2));return
 assert v.no_active_consumer_attested and v.remote_map_readback_attested
 assert not DEST.exists()and not DEST.is_symlink() and shutil.disk_usage(W).free>=sum(q['allocatedBytes']for q in rows)+416*1024**2
 DEST.mkdir();results=[]
 for q in rows:results.append(relocate(q))
 result.update(terminal='RELOCATED_ONLY_TEN_VERIFIED_OLD_GENERATED_SOURCE_STAGE_COPIES',noMutation=False,rows=results,actualWorkspaceFreeAfterBytes=shutil.disk_usage(W).free,actualTmpFreeAfterBytes=shutil.disk_usage('/tmp').free,ctimeAtimeInodeNotRestorable=True,rawActualUntouched=True,originalAbsolutePathsRemainUsableSymlinks=True,restoreBeforeHistoricalPhysicalGuard=True,remoteSourceBytesNotNewlyArchived=True)
 result['actualTmpFreeDeltaBytes']=result['actualTmpFreeAfterBytes']-result['tmpFreeBeforeBytes']
 receipt=DEST/'relocation-receipt.json';assert not receipt.exists()
 with receipt.open('x')as f:json.dump(result,f,indent=2);f.write('\n');f.flush();os.fsync(f.fileno())
 print(json.dumps(result,indent=2))
if __name__=='__main__':main()
