"""Read-only old IME dist-off release precheck. No mutation or output file creation."""
import pathlib as pl,os,stat,hashlib,json,tarfile,re,shutil
P=pl.Path;W=P('/workspace/scratch/ccdb7c42ce26');ROOT=W/'floor-point-ime-boundary1450-work/dist-off';ARCH=W/'dist-prune-audit-ime-off-lossless-v1/one-generated-dist.tar.gz';MAP=P('/tmp/floorplan-obsolete-dist-lossless-one-map.json')
H=lambda b:hashlib.sha256(b).hexdigest()
G=lambda b:hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def digest(p):
 h=hashlib.sha256()
 with p.open('rb')as f:
  while b:=f.read(1024*1024):h.update(b)
 return h.hexdigest()
def meta(st):return dict(mode=oct(stat.S_IMODE(st.st_mode)),uid=st.st_uid,gid=st.st_gid,mtimeNs=str(st.st_mtime_ns),ctimeNs=str(st.st_ctime_ns),dev=str(st.st_dev),ino=str(st.st_ino))
def verify_tree(rec):
 assert ROOT.resolve(strict=True)==ROOT and ROOT.is_dir() and not ROOT.is_symlink() and ROOT==P(rec['realDir']) and ROOT.parent.stat().st_dev==ROOT.stat().st_dev
 fs={};ds={};todo=[ROOT];dev=ROOT.stat().st_dev
 while todo:
  p=todo.pop();s=p.lstat();assert stat.S_ISDIR(s.st_mode)and s.st_dev==dev and p.resolve()==p
  ds[p.relative_to(ROOT).as_posix()]=s
  for q in p.iterdir():
   v=q.lstat();assert v.st_dev==dev
   if stat.S_ISDIR(v.st_mode):todo.append(q)
   elif stat.S_ISREG(v.st_mode):fs[q.relative_to(ROOT).as_posix()]=v
   else:raise ValueError('unexpected link/special '+str(q))
 assert set(fs)=={x['rel']for x in rec['files']} and set(ds)=={x['rel']for x in rec['dirs']}
 for row in rec['files']:
  s=fs[row['rel']];assert all(meta(s)[k]==row[k]for k in meta(s))and s.st_size==row['bytes']and s.st_nlink==row['nlink']==1 and s.st_blocks*512==row['allocatedBytes']
 for row in rec['dirs']:
  s=ds[row['rel']];assert all(meta(s)[k]==row[k]for k in meta(s))
 return fs,ds
def verify():
 raw=MAP.read_bytes();assert G(raw)=='03d0ee75ffaaa238989200850c11847c9be3985e' and H(raw)=='6f95cc66495e295a8fcc7729edaf4c1063e336ec673566ce387d84875ca953d8';m=json.loads(raw);assert m['fileCount']==8 and m['dirCount']==6 and len(m['oldDirs'])==1
 rec=m['oldDirs'][0];assert ROOT not in [P(x)for x in m['protectedDirs']]
 oldReceipt=P(rec['receipt']);assert digest(oldReceipt)==rec['receiptSHA']=='6d1040279e1d755592362c18770bb00e1b97407d69b5539917de0f01f5e47e71'
 assert ARCH.resolve(strict=True)==ARCH and ARCH.is_file()and not ARCH.is_symlink()and ARCH.stat().st_size==9077045 and digest(ARCH)=='f9bea1de7b01ed507b4413c3b4f56ba19b58a8f3d4b1fc0f8936384c843b0118'
 originalReceipt=ARCH.parent/'receipt.json';testReceipt=ARCH.parent/'test-copy-only-release-receipt.json'
 assert digest(originalReceipt)=='4bf5bf2138cad60ea5d049749692611f46afb3615993134d369c7e04c8fcb169' and digest(testReceipt)=='0ce9d4885a824e7114c1b9304dbc903b1328e1a9fae39639bdee5fd841dfacc2'
 q=json.loads(originalReceipt.read_bytes());t=json.loads(testReceipt.read_bytes());assert q['terminal']=='ONE_OBSOLETE_GENERATED_DIST_LOSSLESS_MAP_ARCHIVE_RESTORE_TEST_PASS_ONLY'and q['oldSourceUntouched']and q['actualFilesDirectSHAAndGitExact']==8 and q['explicitFileDirectoryModeUidGidMtimeNsExact'];assert t['terminal']=='DISPOSABLE_RESTORE_TEST_COPY_ONLY_RELEASED'and t['originalDirectoryRetained']==str(ROOT)and t['localArchiveRetained']==str(ARCH) and t['remoteArchiveCommit']=='99342c9966d3645f5664d37e307d3614f0ba7eeb' and t['remoteReadbackProofCommit']=='db1fe9117464eb573fb314373679dcc90f50f4c9'
 fs,ds=verify_tree(rec);rows={'files/'+x['rel']:x for x in rec['files']};seen=set();verified=[]
 with tarfile.open(ARCH,mode='r|gz')as tar:
  for item in tar:
   assert item.isfile()and item.name not in seen;seen.add(item.name);f=tar.extractfile(item);assert f is not None
   if item.name=='metadata.json':assert f.read()==json.dumps(rec,sort_keys=True,separators=(',',':')).encode();continue
   row=rows[item.name];rel=P(row['rel']);assert not rel.is_absolute()and '..'not in rel.parts and rel.as_posix()!='.'
   mts=int(row['mtimeNs']);pax=str(mts//1000000000)+'.'+str(mts%1000000000).zfill(9)
   assert item.size==row['bytes']and item.mode==int(row['mode'],8)and item.uid==row['uid']and item.gid==row['gid']and item.pax_headers['mtime']==pax
   a=ROOT/rel;c=row['protectedCandidate'];b=P(c['dir'])/P(c['rel']);assert b.resolve(strict=True)==b and b.is_file()and not b.is_symlink()and b.parent.is_relative_to(P(c['dir'])) and P(c['dir'])in {P(x)for x in m['protectedDirs']}
   assert c['bytes']==row['bytes']and c['git']==row['git']and c['sha256']==row['sha256']
   h=hashlib.sha256();g=hashlib.sha1(b'blob '+str(row['bytes']).encode()+bytes([0]));n=0
   with a.open('rb')as x,b.open('rb')as y:
    beforeA=os.fstat(x.fileno());beforeB=os.fstat(y.fileno())
    while True:
     x0=x.read(1024*1024);y0=y.read(1024*1024);z0=f.read(1024*1024);assert x0==y0==z0
     if not x0:break
     n+=len(x0);h.update(x0);g.update(x0)
    assert meta(os.fstat(x.fileno()))==meta(beforeA) and meta(os.fstat(y.fileno()))==meta(beforeB)
   assert n==row['bytes']and h.hexdigest()==row['sha256']and g.hexdigest()==row['git'];verified.append({'rel':row['rel'],'directOldArchiveProtectedExact':True,'sha256':h.hexdigest(),'git':g.hexdigest(),'bytes':n,'paxMtimeNsExact':True})
 assert seen=={'metadata.json',*rows};fs2,ds2=verify_tree(rec);assert set(fs)==set(fs2)and set(ds)==set(ds2)
 active_roots=[p for p in P('/tmp').iterdir()if p.is_dir()and not p.is_symlink()and re.search(r'(combined1504|combined1490|1490-safe|1490-full|1490-requal|1490-payload|1470|compact-touch1454|floor-point-ime-boundary1450)',p.name)]
 search=[];hits=[];oldname='floor-point-ime-boundary1450-work';oldfull=oldname+'/dist-off'
 for d in sorted(active_roots):
  for p in sorted(d.iterdir()):
   if not p.is_file()or p.is_symlink()or p.stat().st_size>4*1024**2 or p.suffix not in ('.json','.py','.md','.sh'):continue
   raw0=p.read_bytes();row={'path':str(p),'bytes':len(raw0),'sha256':H(raw0)};search.append(row)
   if oldname.encode()in raw0:hits.append({'path':str(p),'exactOldDistReference':oldfull.encode()in raw0,'historicalOnly':d.name=='floor-point-compact-touch1454-prereg'})
 assert all(x['historicalOnly']for x in hits),'unexpected active or unclassified runner reference'
 run=P('/tmp/combined1504-static131-safe-v2-prereg/run.py');index=run.with_name('index.json');plan=P('/tmp/floorplan-combined1490-source-prereg/combined-test-plan.json');assert digest(run)=='2b197a229885a561929644f745c92e184de65c2c72cda21ac2079b40080d6ab0'and digest(index)=='b236451dff0bd388411b5ff2eb155b08564d1a371355486a724b00afbdaec759'and digest(plan)=='eb89b8bc4bdbfdd9f3d02b8ad5a9742947d0cb34fc6440f949202224f8f44bd5'
 text=run.read_text();assert "OLD=P('/tmp/hibiki-h1-private-export-v1-1490-full-matrix-archive')"in text and "remote3ChunksByteExact" in text and oldname not in text
 seal=P('/tmp/hibiki-h1-private-export-v1-1490-full-matrix-archive/remote-readback.json');assert digest(seal)=='4338f043fbda59ebe0e254e32d467c10169c3b8d2b0479a2f4f8ae9d937c8bf8';s=json.loads(seal.read_bytes());assert s['commit']=='b6b83f95d5811ddaaabab3b8b7460b0b5ab03a74'and s['remote3ChunksByteExact']and s['all421ArchiveMembersVerified']
 blocks=sum(x.st_blocks*512 for x in list(fs.values())+list(ds.values()))
 return {'terminal':'OBSOLETE_IME_DIST_OFF_CURRENT_READONLY_RELEASE_CANDIDATE_VERIFIED_ONLY','originalDir':str(ROOT),'localArchive':str(ARCH),'archiveSHA256':digest(ARCH),'mapGit':G(raw),'currentExactMetadata8Files6Dirs':True,'archiveMetaAndPAXExact':True,'verifiedFiles':verified,'protectedReplicaDirectExact':True,'estimatedAllocatedBytes':blocks,'workspaceFreeBytes':shutil.disk_usage(W).free,'runnerScan':{'rootCount':len(active_roots),'files':search,'historicalHits':hits,'activeExactReferences':0,'scopeLimit':'Recorded current candidate runners only, cannot prove future unspecified uses. Historical compact-touch1454 plan names old cache; restore exact original before any reuse. Root must separately confirm no concurrent active consumer.'},'currentCombinedV2RunnerSHA':digest(run),'currentCombinedV2PlanSHA':digest(plan),'currentCombinedV2Sealed1490RemoteReadbackSHA':digest(seal),'ctimeAtimeInodeRestorationNotPromised':True,'noMutation':True}
if __name__=='__main__':print(json.dumps(verify(),indent=2,sort_keys=True))
