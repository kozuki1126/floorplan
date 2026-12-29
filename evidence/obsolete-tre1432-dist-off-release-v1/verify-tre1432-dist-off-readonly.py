"""Read-only one additional obsolete TRE1432 dist-off cache; exact archived IME bytes, its own metadata separate."""
from pathlib import Path as P
import os,stat,hashlib,json,tarfile,re,shutil
W=P('/workspace/scratch/ccdb7c42ce26');ROOT=W/'artifact-audit-tre-decimal1432-work/dist-off';ARCH=W/'dist-prune-audit-ime-off-lossless-v1/one-generated-dist.tar.gz';OLDMAP=P('/tmp/floorplan-obsolete-dist-candidate-map.json');IMEMAP=P('/tmp/floorplan-obsolete-dist-lossless-one-map.json')
H=lambda b:hashlib.sha256(b).hexdigest();G=lambda b:hashlib.sha1(b'blob '+str(len(b)).encode()+bytes([0])+b).hexdigest()
def sha(p):
 with p.open('rb')as f:return hashlib.file_digest(f,'sha256').hexdigest()
def meta(st):return dict(mode=oct(stat.S_IMODE(st.st_mode)),uid=st.st_uid,gid=st.st_gid,mtimeNs=str(st.st_mtime_ns),ctimeNs=str(st.st_ctime_ns),dev=str(st.st_dev),ino=str(st.st_ino))
def inventory():
 assert ROOT.resolve(strict=True)==ROOT and ROOT.is_dir()and not ROOT.is_symlink()and ROOT.parent.stat().st_dev==ROOT.stat().st_dev
 old=json.loads(OLDMAP.read_bytes());assert G(OLDMAP.read_bytes())=='be7953a53d75186863c5eab9a19dec04fab64428';rr=[x for x in old['oldDirs']if x['realDir']==str(ROOT)];assert len(rr)==1;historical=rr[0];assert str(ROOT)not in old['protectedDirs']
 imeraw=IMEMAP.read_bytes();assert G(imeraw)=='03d0ee75ffaaa238989200850c11847c9be3985e';ime=json.loads(imeraw)['oldDirs'][0]
 assert sha(ARCH)=='f9bea1de7b01ed507b4413c3b4f56ba19b58a8f3d4b1fc0f8936384c843b0118'and ARCH.stat().st_size==9077045 and ARCH.resolve(strict=True)==ARCH and not ARCH.is_symlink()
 assert sha(P(historical['receipt']))==historical['receiptSHA']=='1577ea2a79016b693a709110d07fbb9e9840f84e20d18f38b73cb5d3d14e9194'
 q=json.loads(P(historical['receipt']).read_bytes());assert q['terminal']=='PASS_BUILD_BOUNDARY_ONLY'and q['mode']=='off'and q['allPriorByteExact']
 final=ROOT.parent/'independent-final.json';assert sha(final)=='9255728650fe94252ff7177a0cb25ff4a334ad019bef352e532ac955ef93f74c';q=json.loads(final.read_bytes());assert q['terminal']=='PASS_INDEPENDENT_TRE_DECIMAL_1432_STATIC_RAW54_AND_ACTUAL_SCOPE_ONLY'and q['buildModesAllArtifactByteExact']and q['all54RawDirectExact']
 fs={};ds={};todo=[ROOT];dev=ROOT.stat().st_dev
 while todo:
  p=todo.pop();s=p.lstat();assert stat.S_ISDIR(s.st_mode)and s.st_dev==dev and p.resolve()==p;ds[p.relative_to(ROOT).as_posix()]=s
  for f in p.iterdir():
   x=f.lstat();assert x.st_dev==dev
   if stat.S_ISDIR(x.st_mode):todo.append(f)
   elif stat.S_ISREG(x.st_mode):fs[f.relative_to(ROOT).as_posix()]=x
   else:raise ValueError('unexpected link/special')
 assert set(fs)=={x['rel']for x in historical['files']}=={x['rel']for x in ime['files']}and set(ds)=={x['rel']for x in historical['dirs']}=={x['rel']for x in ime['dirs']}and len(fs)==8 and len(ds)==6
 histRows={x['rel']:x for x in historical['files']};im={x['rel']:x for x in ime['files']};hdirs={x['rel']:x for x in historical['dirs']};rows=[]
 for rel,s in sorted(fs.items()):
  old=histRows[rel];ar=im[rel];now=meta(s);assert all(str(now[k])==str(old[k])for k in ['mode','uid','gid','dev','ino'])and s.st_size==old['bytes']==ar['bytes']and s.st_nlink==old['nlink']==1 and s.st_blocks*512==old['allocatedBytes'];assert old['sha256']==ar['sha256']and old['git']==ar['git']
  rows.append({'rel':rel,'bytes':s.st_size,'allocatedBytes':s.st_blocks*512,'sha256':ar['sha256'],'git':ar['git'],**now,'nlink':1,'protectedCandidate':ar['protectedCandidate'],'archiveMode':ar['mode'],'archiveUid':ar['uid'],'archiveGid':ar['gid'],'archiveMtimeNs':ar['mtimeNs']})
 drows=[]
 for rel,s in sorted(ds.items()):
  now=meta(s);old=hdirs[rel];assert all(str(now[k])==str(old[k])for k in ['mode','uid','gid','dev','ino']);drows.append({'rel':rel,**now})
 by={x['rel']:x for x in rows};seen=set()
 with tarfile.open(ARCH,'r|gz')as tar:
  for item in tar:
   assert item.isfile()and item.name not in seen;seen.add(item.name);f=tar.extractfile(item);assert f is not None
   if item.name=='metadata.json':assert f.read()==json.dumps(ime,sort_keys=True,separators=(',',':')).encode();continue
   assert item.name.startswith('files/');rel=item.name[6:];row=by[rel];ar=im[rel];mts=int(ar['mtimeNs']);assert item.size==row['bytes']and item.mode==int(ar['mode'],8)and item.uid==ar['uid']and item.gid==ar['gid']and item.pax_headers['mtime']==str(mts//1000000000)+'.'+str(mts%1000000000).zfill(9)
   x=ROOT/P(rel);c=row['protectedCandidate'];y=P(c['dir'])/P(c['rel']);assert y.resolve(strict=True)==y and not y.is_symlink()and y.is_file()
   h=hashlib.sha256();g=hashlib.sha1(b'blob '+str(row['bytes']).encode()+bytes([0]));n=0
   with x.open('rb')as a,y.open('rb')as b:
    ma=meta(os.fstat(a.fileno()));mb=meta(os.fstat(b.fileno()))
    while True:
     aa=a.read(1024*1024);bb=b.read(1024*1024);cc=f.read(1024*1024);assert aa==bb==cc
     if not aa:break
     n+=len(aa);h.update(aa);g.update(aa)
    assert meta(os.fstat(a.fileno()))==ma and meta(os.fstat(b.fileno()))==mb
   assert n==row['bytes']and h.hexdigest()==row['sha256']and g.hexdigest()==row['git'];row['directOldArchiveProtectedExact']=True
 assert seen=={'metadata.json',*('files/'+x for x in fs)}
 for row in rows:assert meta((ROOT/P(row['rel'])).lstat())=={k:row[k]for k in meta(fs[row['rel']])}
 for row in drows:assert meta((ROOT/P(row['rel'])).lstat())=={k:row[k]for k in meta(ds[row['rel']])}
 return {'terminal':'ADDITIONAL_OBSOLETE_TRE1432_DIST_OFF_LOSSLESS_METADATA_CURRENT_READONLY','archiveSourceMapGit':'03d0ee75ffaaa238989200850c11847c9be3985e','priorCandidateMapGit':'be7953a53d75186863c5eab9a19dec04fab64428','archiveSHA256':sha(ARCH),'oldDirs':[{'realDir':str(ROOT),'originalDir':str(ROOT),'receipt':historical['receipt'],'receiptSHA':historical['receiptSHA'],'independentFinalSHA':sha(final),'dirs':drows,'files':rows}],'fileCount':8,'dirCount':6,'allocatedBytes':sum(v.st_blocks*512 for v in list(fs.values())+list(ds.values())),'directOldArchiveProtectedExactAll8':True,'archiveMetadataIsIMEAndTargetMetadataSeparateExact':True,'noMutation':True}
def runner_refs():
 roots=[p for p in P('/tmp').iterdir()if p.is_dir()and not p.is_symlink()and re.search(r'(combined1504|combined1490|1490-safe|1490-full|1490-requal|1490-payload|1470|1481|compact-touch1454|floor-point-ime-boundary1450|artifact-audit-tre-decimal1432)',p.name)]
 hits=[];count=0
 for d in sorted(roots):
  for p in sorted(d.iterdir()):
   if not p.is_file()or p.is_symlink()or p.stat().st_size>4*1024**2 or p.suffix not in ('.json','.py','.md','.sh'):continue
   b=p.read_bytes();count+=1
   if b'artifact-audit-tre-decimal1432-work'in b:hits.append({'path':str(p),'directDistReference':b'artifact-audit-tre-decimal1432-work/dist-off'in b,'historicalOnly':d.name in ('artifact-audit-tre-decimal1432-requal','floor-point-ime-boundary1450-prereg','floor-point-compact-touch1454-prereg')})
 assert all(x['historicalOnly']for x in hits),'unexpected active runner reference'
 r=P('/tmp/combined1504-static131-safe-v2-prereg/run.py');p=P('/tmp/floorplan-combined1490-source-prereg/combined-test-plan.json');assert sha(r)=='2b197a229885a561929644f745c92e184de65c2c72cda21ac2079b40080d6ab0'and sha(p)=='eb89b8bc4bdbfdd9f3d02b8ad5a9742947d0cb34fc6440f949202224f8f44bd5'
 assert "OLD=P('/tmp/hibiki-h1-private-export-v1-1490-full-matrix-archive')"in r.read_text()
 return {'roots':len(roots),'files':count,'historicalHits':hits,'currentActiveDirectReferences':0,'scope':'Recorded candidate runners only; restore before any historical rerun, root must attest no active consumer.'}
if __name__=='__main__':
 q=inventory();q['runnerRefs']=runner_refs();q['workspaceFreeBytes']=shutil.disk_usage(W).free;print(json.dumps(q,sort_keys=True,indent=2))
