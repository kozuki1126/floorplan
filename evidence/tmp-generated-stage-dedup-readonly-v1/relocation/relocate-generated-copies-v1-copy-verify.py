"""Root-only copy/verify two exact expired generated tmpfs stage duplicates.
No delete, move, hardlink, source/user edits, or symlink-target reads.
"""
import argparse,hashlib,json,os,pathlib,shutil,stat
P=pathlib.Path;W=P('/workspace/scratch/ccdb7c42ce26');DEST=W/'relocated-generated-copies-v1'
SPECS=[('bd81ba08d7b0d211af99037b6176f15981eb637f','/tmp/catalog-support-compact1319-native-raw-v2-stage-A1','/tmp/catalog-support-compact1319-native-raw-v2-stage-A0','c7a34fcfbde158449dd73a039c207abd74f5b136','ea0849372e0b66490639eb006a2dc92b216df449',1317),('d8bfb71031de8bb0efa2ad580bec41e3e7263a2f','/tmp/catalog-support-compact-chain-combined1329-native-raw-v2-stage-A1','/tmp/catalog-support-compact-chain-combined1329-native-raw-v2-stage-A0','bafadd8469a4e167af4b4cc5ebcbbc6548fcc0c5','a60d26e70cfdff10b436c35d4460e32cc391b04b',1327)]
H=lambda b:hashlib.sha256(b).hexdigest()
G=lambda b:hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def stable(x):return(x.st_mode,x.st_uid,x.st_gid,x.st_size,x.st_mtime_ns,x.st_ctime_ns,x.st_dev,x.st_ino,x.st_nlink)
def relpath(k):
 p=P(k);assert not p.is_absolute()and '..'not in p.parts
 return p
def scan(root):
 assert root.is_dir()and not root.is_symlink()
 d={};todo=[root]
 while todo:
  p=todo.pop();x=p.lstat();assert stat.S_ISDIR(x.st_mode);d[p.relative_to(root).as_posix()]=('dir',x,None)
  for q in p.iterdir():
   z=q.lstat();k=q.relative_to(root).as_posix()
   if stat.S_ISDIR(z.st_mode):todo.append(q)
   elif stat.S_ISREG(z.st_mode):d[k]=('file',z,None)
   elif stat.S_ISLNK(z.st_mode):d[k]=('symlink',z,os.readlink(q))
   else:raise ValueError('unexpected special file')
 return d
def saved_metadata(x,row,kind,original):
 mode,uid,gid,mtime,ctime,inode,dev,nlink,size,alloc=row
 assert oct(stat.S_IMODE(x.st_mode))==mode and x.st_uid==uid and x.st_gid==gid and str(x.st_mtime_ns)==mtime
 if kind=='file':assert x.st_size==size
 if original:
  assert str(x.st_ctime_ns)==ctime and str(x.st_ino)==inode and str(x.st_dev)==dev and x.st_nlink==nlink and x.st_size==size and x.st_blocks*512==alloc
 elif kind=='file':assert x.st_nlink==1
def compare(a,b,n,wantSHA,wantGit):
 h=hashlib.sha256();g=hashlib.sha1(b'blob '+str(n).encode()+b'\0');sz=0
 with a.open('rb')as x,b.open('rb')as y:
  xa=os.fstat(x.fileno());by=os.fstat(y.fileno());assert xa.st_size==by.st_size==n
  while True:
   c=x.read(1024*1024);d=y.read(1024*1024);assert c==d,(str(a),'content mismatch')
   if not c:break
   sz+=len(c);h.update(c);g.update(c)
  assert sz==n and stable(os.fstat(x.fileno()))==stable(xa)and stable(os.fstat(y.fileno()))==stable(by)
 assert h.hexdigest()==wantSHA and g.hexdigest()==wantGit
def unchanged(root,prior):
 after=scan(root);assert {k:(v[0],stable(v[1]),v[2])for k,v in after.items()}=={k:(v[0],stable(v[1]),v[2])for k,v in prior.items()}
def load_map(path,spec):
 oid,old,kept,indgit,sourcecommit,count=spec;raw=path.read_bytes();assert G(raw)==oid;m=json.loads(raw)
 assert m['terminal']=='ONE_HISTORICAL_RAW_STAGE_DUPLICATE_READONLY_EXACT' and m['metadataSchema']==['mode','uid','gid','mtimeNs','ctimeNs','inode','dev','nlink','bytes','allocatedBytes'] and m['rowSchema']==['path','kind','sha256','git','linkTarget','candidateMetadata','keptMetadata']
 s=m['summary'];assert s['candidate']==old and s['kept']==kept and s['actualRawIndependentGit']==indgit and s['sourceBase'][0]==count
 rr=P(s['actualRawIndependentPath']).read_bytes();assert H(rr)==s['actualRawIndependentSHA']and G(rr)==indgit
 r=json.loads(rr);assert r['terminal'].endswith('PASS_ONLY')and r['sourceBase']==s['sourceBase']and r['actualRawFilesPerArm']==14 and r['directExactA0BA1']
 # Root-generated stage path only; actual raw outputs and every external link target excluded.
 assert P(old).parent==P('/tmp')and P(kept).parent==P('/tmp')and P(old).name.endswith('-stage-A1')and P(kept).name.endswith('-stage-A0')
 return m
def verify(m,a,b,akind,bkind):
 # Each root is a distinct real directory; no symlink at root.
 x=scan(a);y=scan(b);rows=m['rows'];assert set(x)==set(y)=={z[0]for z in rows};src=[]
 for k,kind,sha,g,link,cm,km in rows:
  rel=relpath(k);ka,ma,la=x[k];kb,mb,lb=y[k];assert ka==kb==kind and la==lb==link
  saved_metadata(ma,cm if akind in ('candidate','destination')else km,kind,akind!='destination')
  saved_metadata(mb,cm if bkind in ('candidate','destination')else km,kind,bkind!='destination')
  if kind=='file':
   assert not (ma.st_dev==mb.st_dev and ma.st_ino==mb.st_ino)
   compare(a/rel,b/rel,cm[8],sha,g)
   if k.startswith('src/'):src.append((k,cm[8],sha))
  elif kind=='symlink':assert link.startswith('/'),'absolute symlink target text only'
  elif kind!='dir':raise AssertionError('unknown kind')
 f=[len(src),H(''.join(k+'\0'+str(n)+'\0'+h+'\n'for k,n,h in sorted(src)).encode())];assert f==m['summary']['sourceBase']
 unchanged(a,x);unchanged(b,y)
 return {'sourceBase':f,'regularDirectShaGit':sum(z[1]=='file'for z in rows),'symlinkTextExact':sum(z[1]=='symlink'for z in rows),'directoryMetadataExact':sum(z[1]=='dir'for z in rows)}
def set_candidate_metadata(dst,m):
 # Files and symlinks first, directory timestamps last. Never follow symlinks.
 rows=m['rows']
 for k,kind,_,_,_,cm,_ in rows:
  if kind=='dir':continue
  p=dst/relpath(k);mode,uid,gid,mtime,*_=cm
  if kind=='file':os.chmod(p,int(mode,8))
  else:assert p.is_symlink()
  # Do not chown; abort if same caller cannot reproduce owner.
  st=p.lstat();assert st.st_uid==uid and st.st_gid==gid
  os.utime(p,ns=(int(mtime),int(mtime)),follow_symlinks=False)
 for k,kind,_,_,_,cm,_ in sorted(rows,key=lambda z:-len(P(z[0]).parts)):
  if kind!='dir':continue
  p=dst/relpath(k);mode,uid,gid,mtime,*_=cm;assert p.is_dir()and not p.is_symlink()
  st=p.lstat();assert st.st_uid==uid and st.st_gid==gid
  os.chmod(p,int(mode,8));os.utime(p,ns=(int(mtime),int(mtime)),follow_symlinks=False)
def main():
 q=argparse.ArgumentParser();q.add_argument('--metadata-1319',type=P,required=True);q.add_argument('--metadata-1329',type=P,required=True);q.add_argument('--root-authorized-copy-only',action='store_true');q.add_argument('--verify-existing-only',action='store_true');a=q.parse_args()
 assert a.root_authorized_copy_only != a.verify_existing_only
 maps=[load_map(p,s)for p,s in zip([a.metadata_1319,a.metadata_1329],SPECS)]
 # Before any write, all prior old/keeper source rows verified, no active raw output touched.
 before=[]
 for m,(_,old,kept,_,commit,_)in zip(maps,SPECS):
  x=verify(m,P(old),P(kept),'candidate','kept');before.append({**x,'old':old,'kept':kept,'sourceGitCommit':commit})
 regular=sum(m['summary']['candidateAllocatedRegularBytes']for m in maps)
 if not a.verify_existing_only:
  assert W.resolve(strict=True)==W and DEST.parent==W and not DEST.exists()
  # Preserve 400MiB next build gate, maximum ~41MiB mode allowance plus 8MiB ext4 overhead reserve.
  need=regular+449*1024**2
  assert shutil.disk_usage(W).free>=need,'RESOURCE_PRECOPY_HOLD'
  DEST.mkdir()
  for m,(_,old,kept,_,_,_)in zip(maps,SPECS):
   dst=DEST/P(old).name;assert not dst.exists()
   shutil.copytree(P(old),dst,symlinks=True,copy_function=shutil.copy2)
   set_candidate_metadata(dst,m)
 else:assert DEST.is_dir()and not DEST.is_symlink()
 after=[]
 for m,(_,old,kept,_,commit,_)in zip(maps,SPECS):
  dst=DEST/P(old).name
  x=verify(m,P(old),dst,'candidate','destination')
  y=verify(m,P(kept),dst,'kept','destination');assert x==y
  after.append({**x,'old':old,'kept':kept,'destination':str(dst),'sourceGitCommit':commit,'sameCurrentFileAndLinkMtimeNsModeUidGid':True})
 free=shutil.disk_usage(W).free
 report={'terminal':'TWO_GENERATED_STAGE_RELOCATION_COPY_VERIFIED_ONLY'if not a.verify_existing_only else'TWO_GENERATED_STAGE_RELOCATION_SEPARATE_READBACK_PASS_ONLY','preflight':before,'destination':after,'protectedRawOutput1319':'/tmp/catalog-support-compact1319-native-raw-v2-A0','originalsUnchanged':True,'existingA0Unchanged':True,'destinationRoot':str(DEST),'sourceAndWorkerGitProofManifest':'902757c321bac73f00d22fca427127c96d4f1265','noLinksMovesDeletes':True,'ctimeAtimeInodeNotPreservedByFilesystemCopy':True,'postWorkspaceFreeBytes':free,'remainingAtLeast441MiB':free>=441*1024**2,'estimatedTmpfsReleaseBytesOnlyAfterSeparateRootDecision':regular,'rootSeparateDecisionRequiredBeforeAnyOriginalRemoval':True}
 # Separate new receipt only inside approved relocation destination, never prior source path.
 if not a.verify_existing_only:
  with (DEST/'copy-receipt.json').open('x')as f:json.dump(report,f,indent=2);f.write('\n')
 print(json.dumps(report,indent=2))
if __name__=='__main__':main()
