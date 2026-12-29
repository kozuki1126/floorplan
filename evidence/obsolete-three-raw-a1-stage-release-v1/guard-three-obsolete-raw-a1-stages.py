"""Root-only exact release of three obsolete generated A1 stage duplicates; all data backed by exact keeper and Git sources.
Use verify-only first. Never remove raw actual results, A0/B or source symlink targets.
"""
from pathlib import Path as P
import argparse,os,stat,hashlib,json,gzip,importlib.util,shutil,ctypes
S=P('/tmp/verify-current-three-stages-readonly.py');SG='3800649dd0dbe81722869c424bd11da35c0e7e26'
CONSTANTS=json.loads("{\"atelier1333\":{\"path\":\"/tmp/atelier1333-obsolete-stage-metadata.json.gz\",\"git\":\"12786dc0932528fab3579210afa841cba1a04395\",\"sha256\":\"45e65bd5ac456fa209327b97e8cff290b0817d1cdce4cef180d9a729488a95ac\",\"bytes\":175732,\"rawBytes\":1119965,\"rawSHA\":\"2db3753925b13354cffd7f28c3a516be3aefaa4f29969eda0513c4330a84d567\",\"candidate\":\"/tmp/atelier-drawing-ui-1333-raw-stage-A1\",\"keeper\":\"/tmp/atelier-drawing-ui-1333-raw-stage-A0\"},\"compact1337\":{\"path\":\"/tmp/compact1337-obsolete-stage-metadata.json.gz\",\"git\":\"e253b5b75e99a3fbd4e0e8053dc69bbd068c0510\",\"sha256\":\"1db4e4095b1f73d3d33108e206aba6c1beaecb5fa926fb1e64ab32c7a303ba9b\",\"bytes\":172207,\"rawBytes\":1129934,\"rawSHA\":\"a17787560f7e58989874d8ce4cc2f8e8c17580fb89f6440ef5d29109c98ef4a3\",\"candidate\":\"/tmp/catalog-support-compact-frozen1337-raw-stage-A1\",\"keeper\":\"/tmp/catalog-support-compact-frozen1337-raw-stage-A0\"},\"fixture1350\":{\"path\":\"/tmp/fixture1350-obsolete-stage-metadata.json.gz\",\"git\":\"ec0a09dbe6ca1d7463f2b863e658ede8819612b7\",\"sha256\":\"84d9c5ebe00e816336cb35566758038af07eb1d5e4cce75f5377d08c7276e2e3\",\"bytes\":178331,\"rawBytes\":1137739,\"rawSHA\":\"a63de8cb1e3c3ae6d1d1aa0abfa2a23e1726b1126f526ac54851660543a7dd93\",\"candidate\":\"/tmp/fixture-spec-compact-delta1350-raw-stage-A1\",\"keeper\":\"/tmp/fixture-spec-compact-delta1350-raw-stage-A0\"}}")
H=lambda b:hashlib.sha256(b).hexdigest();G=lambda b:hashlib.sha1(b'blob '+str(len(b)).encode()+bytes([0])+b).hexdigest()
def exact(p,g):
 b=p.read_bytes();assert G(b)==g,(str(p),g);return b
def loadmaps(keys):
 got=[]
 for k in keys:
  c=CONSTANTS[k];p=P(c['path']);assert p.is_file()and not p.is_symlink();z=exact(p,c['git']);assert len(z)==c['bytes']and H(z)==c['sha256'];b=gzip.decompress(z);assert len(b)==c['rawBytes']and H(b)==c['rawSHA'];q=json.loads(b);assert q['candidate']==c['candidate']and q['keeper']==c['keeper']and q['key']==k and q['allRegularCommitTreeOrWorkerGitExact']and q['allRegularDirectPairByteExact']and q['allMetadataSeparateExact']
  got.append(q)
 return got
def proc_refs(paths):
 hits=[];denied=0
 for p in P('/proc').iterdir():
  if not p.name.isdecimal():continue
  try:
   qs=[p/'cwd']
   try:qs+=list((p/'fd').iterdir())
   except (PermissionError,FileNotFoundError):denied+=1
   for q in qs:
    try:x=os.readlink(q)
    except (PermissionError,FileNotFoundError,ProcessLookupError,OSError):continue
    if any(x==z or x.startswith(z+'/')for z in paths):hits.append({'pid':p.name,'kind':q.name,'path':x})
  except (PermissionError,FileNotFoundError,ProcessLookupError):denied+=1
 return {'hits':hits,'uninspectableProcessCount':denied,'scope':'Visible current process namespace only; external root no-active-consumer attestation required.'}
def active_refs(paths):
 # Current explicit future source runners could change after initial source proof.
 import re
 base=P('/tmp');active=re.compile(r'(combined1504|combined1490|1490-safe|1490-full|studio|east34|studio-east|east31|east-34|combined1504-raw|bl031.*1490)',re.I);files=[]
 for p in base.iterdir():
  if p.is_file()and not p.is_symlink()and p.suffix in ('.py','.json','.md','.sh','.ts')and p.stat().st_size<=4*1024**2:files.append(p)
  if p.is_dir()and not p.is_symlink()and active.search(p.name):
   for q in p.iterdir():
    if q.is_file()and not q.is_symlink()and q.suffix in ('.py','.json','.md','.sh','.ts')and q.stat().st_size<=4*1024**2:files.append(q)
 hits=[]
 own={str(S),str(P(__file__))}
 for p in sorted(set(files)):
  if str(p)in own:continue
  b=p.read_bytes()
  if any(x.encode()in b for x in paths):hits.append(str(p))
 return {'scanned':len(set(files)),'exactStageReferences':hits,'scope':'Explicit current recorded runner references; dynamic references and future uses require root attestation; historical restore before any reuse.'}
def fsmeta(st):return {'mode':oct(stat.S_IMODE(st.st_mode)),'uid':st.st_uid,'gid':st.st_gid,'mtimeNs':str(st.st_mtime_ns),'ctimeNs':str(st.st_ctime_ns),'dev':str(st.st_dev),'ino':str(st.st_ino),'nlink':st.st_nlink,'allocatedBytes':st.st_blocks*512}
def same(st,row,full=True):return all(fsmeta(st)[k]==row[k]for k in (fsmeta(st)if full else ['mode','uid','gid','dev','ino']))
def dopen(parent,name):
 assert '/'not in name and name not in ('.','..')
 return os.open(name,os.O_RDONLY|os.O_DIRECTORY|os.O_NOFOLLOW,dir_fd=parent)
def release(q):
 root=P(q['candidate']);assert root.parent==P('/tmp')and root.name.endswith('-stage-A1')and root.resolve(strict=True)==root
 items={x['rel']:x for x in q['rows']};dirs={k:x for k,x in items.items()if x['candidate']['type']=='dir'};leaves={k:x for k,x in items.items()if x['candidate']['type']!='dir'}
 parent=os.open('/tmp',os.O_RDONLY|os.O_DIRECTORY|os.O_NOFOLLOW);fds={}
 try:
  fds['.']=dopen(parent,root.name)
  for k in sorted(dirs,key=lambda x:len(P(x).parts)):
   if k=='.':continue
   rel=P(k);assert not rel.is_absolute()and '..'not in rel.parts;fds[k]=dopen(fds[rel.parent.as_posix()],rel.name)
  for k,fd in fds.items():
   assert same(os.fstat(fd),dirs[k]['candidate'])and set(os.listdir(fd))=={P(x).name for x in items if x!='.'and P(x).parent.as_posix()==k}
  def check(k,row):
   x=row['candidate'];rel=P(k);fd=fds[rel.parent.as_posix()];st=os.stat(rel.name,dir_fd=fd,follow_symlinks=False);assert same(st,x)
   if x['type']=='file':assert stat.S_ISREG(st.st_mode)and st.st_size==x['bytes']and st.st_nlink==1
   elif x['type']=='link':assert stat.S_ISLNK(st.st_mode)and os.readlink(rel.name,dir_fd=fd)==x['target']
   else:raise ValueError('unexpected leaf')
  for k,row in leaves.items():check(k,row)
  for k,row in leaves.items():
   check(k,row);rel=P(k);os.unlink(rel.name,dir_fd=fds[rel.parent.as_posix()]) # symlink itself only, never its target
  for k in sorted(dirs,key=lambda x:len(P(x).parts),reverse=True):
   fd=fds[k];assert not os.listdir(fd)and same(os.fstat(fd),dirs[k]['candidate'],False)
   if k=='.':
    assert same(os.stat(root.name,dir_fd=parent,follow_symlinks=False),dirs[k]['candidate'],False);os.rmdir(root.name,dir_fd=parent)
   else:
    rel=P(k);par=fds[rel.parent.as_posix()];assert same(os.stat(rel.name,dir_fd=par,follow_symlinks=False),dirs[k]['candidate'],False);os.rmdir(rel.name,dir_fd=par)
 finally:
  for fd in fds.values():os.close(fd)
  os.close(parent)
 assert not root.exists()and not root.is_symlink()
def verify_keeper(q):
 root=P(q['keeper']);assert root.parent==P('/tmp')and root.resolve(strict=True)==root
 expected={x['rel'] for x in q['rows']};actual={'.'};todo=[root]
 while todo:
  p=todo.pop()
  for f in p.iterdir():
   k=f.relative_to(root).as_posix();actual.add(k)
   if not f.is_symlink()and f.is_dir():todo.append(f)
 assert actual==expected
 for row in q['rows']:
  p=root/P(row['rel']);x=row['keeper'];st=p.lstat()
  if x['type']=='dir':assert stat.S_ISDIR(st.st_mode)
  elif x['type']=='link':assert stat.S_ISLNK(st.st_mode)and os.readlink(p)==x['target']
  else:
   assert stat.S_ISREG(st.st_mode)and st.st_size==x['bytes'];h=hashlib.sha256();g=hashlib.sha1(b'blob '+str(x['bytes']).encode()+bytes([0]))
   with p.open('rb')as f:
    while b:=f.read(1024*1024):h.update(b);g.update(b)
   assert h.hexdigest()==row['sha256']and g.hexdigest()==row['git']
 for z in q['rawActualA0A1Untouched'].values():
  p=P(z['outputDir']);assert p.is_dir()and H((p/'receipt.json').read_bytes())==z['receiptSHA256']and H(P(str(p)+'.log').read_bytes())==z['logSHA256']
def restore(q):
 root=P(q['candidate']);keep=P(q['keeper']);assert not root.exists()and not root.is_symlink();verify_keeper(q)
 stage=root.with_name(root.name+'.rehydrate-exact-v1');assert not stage.exists()and not stage.is_symlink()
 assert shutil.disk_usage('/tmp').free>=q['candidateAllocatedBytes']+8*1024**2
 for row in sorted(q['rows'],key=lambda x:len(P(x['rel']).parts)):
  x=row['candidate'];p=stage/P(row['rel']);src=keep/P(row['rel']);mts=int(x['mtimeNs'])
  if x['type']=='dir':p.mkdir()
  elif x['type']=='link':os.symlink(x['target'],p);os.utime(p,ns=(mts,mts),follow_symlinks=False)
  else:
   with src.open('rb')as f,p.open('xb')as o:shutil.copyfileobj(f,o,1024*1024);o.flush();os.fsync(o.fileno())
   os.chmod(p,int(x['mode'],8));os.utime(p,ns=(mts,mts))
 for row in sorted(q['rows'],key=lambda x:len(P(x['rel']).parts),reverse=True):
  x=row['candidate'];p=stage/P(row['rel']);mts=int(x['mtimeNs'])
  if x['type']=='dir':os.chmod(p,int(x['mode'],8));os.utime(p,ns=(mts,mts))
  st=p.lstat();assert all(fsmeta(st)[k]==x[k]for k in ('mode','uid','gid','mtimeNs'))
  if x['type']=='file':
   b=p.read_bytes();assert len(b)==x['bytes']and H(b)==row['sha256']and G(b)==row['git']
  elif x['type']=='link':assert os.readlink(p)==x['target']
 libc=ctypes.CDLL(None,use_errno=True);fn=libc.renameat2;fn.argtypes=[ctypes.c_int,ctypes.c_char_p,ctypes.c_int,ctypes.c_char_p,ctypes.c_uint];fn.restype=ctypes.c_int
 if fn(-100,os.fsencode(stage),-100,os.fsencode(root),1)!=0:raise OSError(ctypes.get_errno(),'verified stage retained; no overwrite')
 # Recheck final path metadata and bytes; ctime, atime, inode not restorable.
 for row in q['rows']:
  x=row['candidate'];p=root/P(row['rel']);st=p.lstat();assert all(fsmeta(st)[k]==x[k]for k in ('mode','uid','gid','mtimeNs'))
  if x['type']=='file':b=p.read_bytes();assert H(b)==row['sha256']and G(b)==row['git']
  elif x['type']=='link':assert os.readlink(p)==x['target']
def main():
 a=argparse.ArgumentParser();m=a.add_mutually_exclusive_group(required=True);m.add_argument('--verify-only',action='store_true');m.add_argument('--root-authorized-release-exact-obsolete-generated-stages',action='store_true');m.add_argument('--root-authorized-restore-exact-obsolete-generated-stages',action='store_true');a.add_argument('--key',action='append',choices=list(CONSTANTS));a.add_argument('--no-active-consumer-attested',action='store_true');a.add_argument('--remote-map-readback-attested',action='store_true');v=a.parse_args();keys=v.key or list(CONSTANTS);assert len(set(keys))==len(keys)
 maps=loadmaps(keys);paths=[q['candidate']for q in maps];proc=proc_refs(paths);assert not proc['hits']
 if v.root_authorized_restore_exact_obsolete_generated_stages:
  assert v.no_active_consumer_attested and v.remote_map_readback_attested
  for q in maps:restore(q)
  print(json.dumps({'terminal':'EXACT_GENERATED_STAGE_RESTORE_BYTES_AND_MTIME_MODE_UID_GID_ONLY','restored':paths,'ctimeAtimeInodeNotRestorable':True},indent=2));return
 exact(S,SG);sp=importlib.util.spec_from_file_location('three_stage_verify',S);mod=importlib.util.module_from_spec(sp);sp.loader.exec_module(mod)
 for q in maps:assert mod.pair(q['key'])==q,'fresh exact paired tree/metadata/source/raw receipts must match'
 refs=active_refs(paths);assert not refs['exactStageReferences'],refs
 result={'terminal':'THREE_OBSOLETE_A1_STAGES_EXACT_ROOT_VERIFY_ONLY','candidates':paths,'keeperA0':[q['keeper']for q in maps],'allocatedBytes':sum(q['candidateAllocatedBytes']for q in maps),'allPairMetadataAndGitExact':True,'rawOutputsUntouched':True,'visibleProcessCheck':proc,'currentRunnerReferenceCheck':refs,'noActiveConsumerAttested':v.no_active_consumer_attested,'remoteMapReadbackAttested':v.remote_map_readback_attested,'noMutation':True}
 if v.verify_only:print(json.dumps(result,indent=2));return
 assert v.root_authorized_release_exact_obsolete_generated_stages and v.no_active_consumer_attested and v.remote_map_readback_attested
 receipt=P('/tmp/obsolete-three-raw-a1-stage-release-v1-actual.json');assert not receipt.exists()
 free0=shutil.disk_usage('/tmp').free
 for q in maps:release(q);verify_keeper(q)
 result.update(terminal='RELEASED_ONLY_EXACT_OBSOLETE_GENERATED_A1_DUPLICATES',noMutation=False,actualTmpFreeBeforeBytes=free0,actualTmpFreeAfterBytes=shutil.disk_usage('/tmp').free,allKeeperBytesAndRawActualReceiptsExactAfter=True,restore='use exact keeper A0 and remote metadata map; if VM reset, recreate keeper regular paths from pinned commit tree and remote worker Git, symlink texts from map, then restore with --key and explicit attestation. Historical runners need restoration before reuse.',ctimeAtimeInodeNotRestorable=True)
 result['actualTmpFreeDeltaBytes']=result['actualTmpFreeAfterBytes']-free0
 with receipt.open('x')as f:json.dump(result,f,indent=2);f.write('\n');f.flush();os.fsync(f.fileno())
 print(json.dumps(result,indent=2))
if __name__=='__main__':main()
