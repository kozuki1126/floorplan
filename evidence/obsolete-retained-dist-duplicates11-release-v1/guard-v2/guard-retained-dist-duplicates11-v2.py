"""Root-only scoped release of eleven byte-identical historical retained dist copies, no keeper or original alias deletion."""
from pathlib import Path as P
import argparse,json,hashlib,os,stat,shutil,importlib.util,re,ctypes
W=P('/workspace/scratch/ccdb7c42ce26');R=W/'floorplan-derived-dist-retention-20261229'
SOURCE=P('/tmp/verify-retained-dist-duplicates11.py');MAP=P('/tmp/retained-dist-duplicates11-exact-map.json');RP=P('/tmp/build-receipt-remote-readback-v2.json')
H=lambda b:hashlib.sha256(b).hexdigest();G=lambda b:hashlib.sha1(b'blob '+str(len(b)).encode()+bytes([0])+b).hexdigest()
def exact(p,g):
 b=p.read_bytes();assert G(b)==g,(str(p),g);return b
def load():
 q=json.loads(exact(MAP,'a7eb9670e6f6a6de84e9ef2b0faa946355f0e143'));r=json.loads(exact(RP,'5994de14881cacea167ed36fb9ab40bfa28a2248'))
 assert q['terminal']=='ELEVEN_OBSOLETE_RETAINED_DIST_DUPLICATES_READONLY_EXACT_VERIFIED'and q['candidateCount']==len(q['pairs'])==11 and q['totalAllocatedBytes']==423559168
 assert r['terminal']=='ALL21_HISTORICAL_BUILD_RECEIPT_TEXT_EXACT_GIT_READBACK'and len(r['records'])==r['distinctReceiptCount']==21 and all(x['remoteExact']for x in r['records'])
 rr={x['git'] for x in r['records']};need={p[k]['git']for p in q['pairs']for k in ('candidateBuildReceipt','keeperBuildReceipt')};assert len(rr)==len(need)==21 and rr==need
 return q
def fsmeta(st):return {'mode':oct(stat.S_IMODE(st.st_mode)),'uid':st.st_uid,'gid':st.st_gid,'mtimeNs':str(st.st_mtime_ns),'ctimeNs':str(st.st_ctime_ns),'dev':str(st.st_dev),'ino':str(st.st_ino),'nlink':st.st_nlink,'allocatedBytes':st.st_blocks*512}
def same(st,row,full=True):return all(fsmeta(st)[k]==row[k]for k in(fsmeta(st)if full else ('mode','uid','gid','dev','ino')))
def alias_exact(a,require_target=True):
 p=P(a['path']);assert p.parent==P('/tmp')and p.is_symlink()and os.readlink(p)==a['target']and fsmeta(p.lstat())==a['meta']
 if require_target:assert p.resolve(strict=True)==P(a['target'])
def references(q):
 names=[P(p['candidate']).name for p in q['pairs']];active=re.compile(r'(1504|1490|1494|1495|east34|studio|east-34|raw76)',re.I);base=P('/tmp');paths=[]
 for p in base.iterdir():
  if p.is_file()and not p.is_symlink()and p.suffix in('.py','.json','.md','.sh','.ts')and p.stat().st_size<=4*1024**2:paths.append(p)
  if p.is_dir()and not p.is_symlink()and active.search(p.name):
   for f in p.iterdir():
    if f.is_file()and not f.is_symlink()and f.suffix in('.py','.json','.md','.sh','.ts')and f.stat().st_size<=4*1024**2:paths.append(f)
 # Own exact source, map and guard are not consumers. All actual future runner hits fail.
 own={str(SOURCE),str(MAP),str(P(__file__))}
 hits=[]
 for p in sorted(set(paths)):
  if str(p)in own:continue
  b=p.read_bytes();h=[n for n in names if n.encode()in b]
  if h:
   assert not active.search(str(p))and len(h)==1 and p.name==h[0].replace('-dist-','-build-',1)+'.json','unexpected current/non-receipt path reference '+str(p)
   hits.append({'path':str(p),'candidate':h[0],'historicalReceiptOnly':True})
 return {'filesScanned':len(set(paths)),'historicalReceiptHits':hits,'activeNamedExactReferences':0,'scope':'Recorded explicit current/later refs only; dynamic/future use needs root attestation; restore before historical reruns.'}
def processes(q):
 paths=[p[k]if k=='candidate'else p[k]['path']for p in q['pairs']for k in('candidate','candidateAlias')];hits=[];denied=0
 for p in P('/proc').iterdir():
  if not p.name.isdecimal():continue
  try:
   qs=[p/'cwd']
   try:qs+=list((p/'fd').iterdir())
   except(PermissionError,FileNotFoundError):denied+=1
   for f in qs:
    try:x=os.readlink(f)
    except(PermissionError,FileNotFoundError,ProcessLookupError,OSError):continue
    if any(x==v or x.startswith(v+'/')for v in paths):hits.append({'pid':p.name,'kind':f.name,'path':x})
  except(PermissionError,FileNotFoundError,ProcessLookupError):denied+=1
 return {'hits':hits,'uninspectableProcessCount':denied,'scope':'Visible process namespace only; root explicit no-active-consumer attestation required.'}
def digest(p):
 h=hashlib.sha256();n=p.stat().st_size;g=hashlib.sha1(b'blob '+str(n).encode()+bytes([0]));count=0
 with p.open('rb')as f:
  while b:=f.read(1024*1024):h.update(b);g.update(b);count+=len(b)
 assert count==n;return count,h.hexdigest(),g.hexdigest()
def keeper(q):
 root=P(q['keeper']);assert root.parent==R and root.resolve(strict=True)==root;alias_exact(q['keeperAlias']);expected={x['rel']for x in q['rows']};actual={'.'};todo=[root]
 while todo:
  p=todo.pop()
  for f in p.iterdir():
   assert not f.is_symlink();actual.add(f.relative_to(root).as_posix())
   if f.is_dir():todo.append(f)
 assert actual==expected
 for row in q['rows']:
  p=root/P(row['rel']);x=row['keeper'];s=p.lstat();assert same(s,x)
  if x['type']=='file':assert stat.S_ISREG(s.st_mode)and digest(p)==(x['bytes'],row['sha256'],row['git'])
  else:assert stat.S_ISDIR(s.st_mode)
 for x in(q['candidateBuildReceipt'],q['keeperBuildReceipt']):
  assert H(P(x['path']).read_bytes())==x['sha256'] and H(P(x['log']).read_bytes())==x['logSHA256']
def dopen(parent,name):
 assert '/'not in name and name not in('.','..');return os.open(name,os.O_RDONLY|os.O_DIRECTORY|os.O_NOFOLLOW,dir_fd=parent)
def release(q):
 root=P(q['candidate']);assert root.parent==R and root.resolve(strict=True)==root;alias_exact(q['candidateAlias'])
 rows={x['rel']:x for x in q['rows']};dirs={k:x for k,x in rows.items()if x['candidate']['type']=='dir'};files={k:x for k,x in rows.items()if x['candidate']['type']=='file'};assert len(dirs)==6 and len(files)==8 and len(rows)==14
 par=os.open(R,os.O_RDONLY|os.O_DIRECTORY|os.O_NOFOLLOW);fds={}
 try:
  fds['.']=dopen(par,root.name)
  for k in sorted(dirs,key=lambda x:len(P(x).parts)):
   if k=='.':continue
   rel=P(k);assert not rel.is_absolute()and '..'not in rel.parts;fds[k]=dopen(fds[rel.parent.as_posix()],rel.name)
  for k,fd in fds.items():
   assert same(os.fstat(fd),dirs[k]['candidate'])and set(os.listdir(fd))=={P(x).name for x in rows if x!='.'and P(x).parent.as_posix()==k}
  def check(k):
   x=files[k]['candidate'];rel=P(k);fd=fds[rel.parent.as_posix()];st=os.stat(rel.name,dir_fd=fd,follow_symlinks=False);assert stat.S_ISREG(st.st_mode)and same(st,x)and st.st_nlink==1 and st.st_size==x['bytes']
  for k in files:check(k)
  for k in files:
   check(k);rel=P(k);os.unlink(rel.name,dir_fd=fds[rel.parent.as_posix()])
  for k in sorted(dirs,key=lambda x:len(P(x).parts),reverse=True):
   fd=fds[k];assert not os.listdir(fd)and same(os.fstat(fd),dirs[k]['candidate'],False)
   if k=='.':assert same(os.stat(root.name,dir_fd=par,follow_symlinks=False),dirs[k]['candidate'],False);os.rmdir(root.name,dir_fd=par)
   else:
    rel=P(k);fdp=fds[rel.parent.as_posix()];assert same(os.stat(rel.name,dir_fd=fdp,follow_symlinks=False),dirs[k]['candidate'],False);os.rmdir(rel.name,dir_fd=fdp)
 finally:
  for fd in fds.values():os.close(fd)
  os.close(par)
 assert not root.exists()and not root.is_symlink();alias_exact(q['candidateAlias'],False);keeper(q)
def restore(q):
 root=P(q['candidate']);source=P(q['keeper']);assert not root.exists()and not root.is_symlink()and root.parent==R;alias_exact(q['candidateAlias'],False);keeper(q)
 stage=root.with_name(root.name+'.rehydrate-exact-v1');assert not stage.exists()and not stage.is_symlink()and shutil.disk_usage(W).free>=q['candidateAllocatedBytes']+8*1024**2
 for row in sorted(q['rows'],key=lambda x:len(P(x['rel']).parts)):
  x=row['candidate'];p=stage/P(row['rel']);src=source/P(row['rel']);mts=int(x['mtimeNs'])
  if x['type']=='dir':p.mkdir()
  else:
   with src.open('rb')as f,p.open('xb')as o:shutil.copyfileobj(f,o,1024*1024);o.flush();os.fsync(o.fileno())
   os.chmod(p,int(x['mode'],8));os.utime(p,ns=(mts,mts))
 for row in sorted(q['rows'],key=lambda x:len(P(x['rel']).parts),reverse=True):
  x=row['candidate'];p=stage/P(row['rel']);mts=int(x['mtimeNs'])
  if x['type']=='dir':os.chmod(p,int(x['mode'],8));os.utime(p,ns=(mts,mts))
  assert all(fsmeta(p.lstat())[k]==x[k]for k in ('mode','uid','gid','mtimeNs'))
  if x['type']=='file':assert digest(p)==(x['bytes'],row['sha256'],row['git'])
 libc=ctypes.CDLL(None,use_errno=True);fn=libc.renameat2;fn.argtypes=[ctypes.c_int,ctypes.c_char_p,ctypes.c_int,ctypes.c_char_p,ctypes.c_uint];fn.restype=ctypes.c_int
 if fn(-100,os.fsencode(stage),-100,os.fsencode(root),1)!=0:raise OSError(ctypes.get_errno(),'verified stage retained; no overwrite')
 for row in q['rows']:
  p=root/P(row['rel']);x=row['candidate'];assert all(fsmeta(p.lstat())[k]==x[k]for k in ('mode','uid','gid','mtimeNs'))
  if x['type']=='file':assert digest(p)==(x['bytes'],row['sha256'],row['git'])
 alias_exact(q['candidateAlias']);keeper(q)
def main():
 a=argparse.ArgumentParser();m=a.add_mutually_exclusive_group(required=True);m.add_argument('--verify-only',action='store_true');m.add_argument('--root-authorized-release-eleven-obsolete-retained-dist-copies',action='store_true');m.add_argument('--root-authorized-restore-retained-dist-copy',action='store_true');a.add_argument('--name',action='append');a.add_argument('--no-active-consumer-attested',action='store_true');a.add_argument('--map-and-receipt-proof-remote-readback-attested',action='store_true');v=a.parse_args();q=load()
 if v.root_authorized_restore_retained_dist_copy:
  assert v.no_active_consumer_attested and v.map_and_receipt_proof_remote_readback_attested and v.name
  chosen=[x for x in q['pairs']if P(x['candidate']).name in v.name];assert len(chosen)==len(set(v.name))
  for x in chosen:restore(x)
  print(json.dumps({'terminal':'RESTORED_EXACT_PHYSICAL_DIST_COPY_BYTES_AND_RESTORABLE_METADATA','restored':[x['candidate']for x in chosen],'originalTmpAliasStillExact':True,'ctimeAtimeInodeNotRestorable':True},indent=2));return
 assert not v.name
 exact(SOURCE,'b51420b49add9c0756cdbbe4fd90098b2cce8185');sp=importlib.util.spec_from_file_location('retained_dist_readonly',SOURCE);mod=importlib.util.module_from_spec(sp);sp.loader.exec_module(mod)
 raw=mod.RECEIPT.read_bytes();assert H(raw)==q['historicalMoveReceiptSHA256']and G(raw)==q['historicalMoveReceiptGit'];records={x['name']:x for x in json.loads(raw)['records']}
 for x in q['pairs']:assert mod.pair(P(x['candidate']).name,P(x['keeper']).name,records)==x
 ref=references(q);proc=processes(q);assert not proc['hits']
 result={'terminal':'ELEVEN_OBSOLETE_RETAINED_DIST_ROOT_VERIFY_ONLY','totalAllocatedBytes':q['totalAllocatedBytes'],'candidates':[x['candidate']for x in q['pairs']],'keepers':[x['keeper']for x in q['pairs']],'allDirectPairBytesAndMetadataExact':True,'oldTmpAliasMetadataExact':True,'buildReceiptRemoteReadbackPriorExact':True,'referenceCheck':ref,'processCheck':proc,'noMutation':True}
 if v.verify_only:print(json.dumps(result,indent=2));return
 assert v.no_active_consumer_attested and v.map_and_receipt_proof_remote_readback_attested
 receipt=R/'eleven-obsolete-retained-dist-release-receipt-v1.json';assert not receipt.exists()
 before=shutil.disk_usage(W).free
 for x in q['pairs']:release(x)
 assert H(mod.RECEIPT.read_bytes())==q['historicalMoveReceiptSHA256']
 result.update(terminal='RELEASED_ONLY_ELEVEN_EXACT_OBSOLETE_RETAINED_PHYSICAL_DIST_COPIES',noMutation=False,actualWorkspaceFreeBeforeBytes=before,actualWorkspaceFreeAfterBytes=shutil.disk_usage(W).free,allKeepersAndBuildReceiptsRetainedExact=True,allOriginalTmpAliasTextsMetadataKept=True,aliasesTemporarilyUnresolvedUntilRestore=True,remoteGeneratedDistBytesNotClaimed=True,restoreBeforeHistoricalRerun=True,ctimeAtimeInodeNotRestorable=True)
 result['actualWorkspaceFreeDeltaBytes']=result['actualWorkspaceFreeAfterBytes']-before
 with receipt.open('x')as f:json.dump(result,f,indent=2);f.write('\n');f.flush();os.fsync(f.fileno())
 print(json.dumps(result,indent=2))
if __name__=='__main__':main()
