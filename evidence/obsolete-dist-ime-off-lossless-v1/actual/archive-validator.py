"""Optional one-directory archive/restore validation. No prune/delete/link operation.
Root-only, after active matrix finishes; exact historical metadata map required.
"""
import argparse,pathlib,hashlib,json,os,stat,shutil,tarfile,gzip,io
P=pathlib.Path;W=P('/workspace/scratch/ccdb7c42ce26').resolve()
MAP_GIT='03d0ee75ffaaa238989200850c11847c9be3985e'
CURRENT_PLAN=P('/tmp/generated-equipment-reference-v3-integration-1470/plan.json')
CURRENT_SHA='272163d0917b87da6dab781201b6f971fecdd3f89148254c04b9f4e18c9c6c24'
H=lambda b:hashlib.sha256(b).hexdigest()
def git(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+bytes([0])+b).hexdigest()
def safe_rel(s):
 p=P(s);assert not p.is_absolute()and '..'not in p.parts and s!='.'
 return p
def verify_old(root,rec):
 assert root.resolve(strict=True)==root and root.is_relative_to(W)and root==P(rec['realDir'])
 fs={};ds={};todo=[root]
 while todo:
  p=todo.pop();st=p.lstat();assert stat.S_ISDIR(st.st_mode)
  ds[p.relative_to(root).as_posix()]=st
  for q in p.iterdir():
   x=q.lstat()
   if stat.S_ISDIR(x.st_mode):todo.append(q)
   elif stat.S_ISREG(x.st_mode):fs[q.relative_to(root).as_posix()]=x
   else:raise ValueError('unexpected link/special')
 assert set(fs)=={x['rel']for x in rec['files']}and set(ds)=={x['rel']for x in rec['dirs']}
 for row in rec['files']:
  x=fs[row['rel']];assert x.st_size==row['bytes']and oct(stat.S_IMODE(x.st_mode))==row['mode']and x.st_uid==row['uid']and x.st_gid==row['gid']and str(x.st_mtime_ns)==row['mtimeNs']and str(x.st_ctime_ns)==row['ctimeNs']and str(x.st_dev)==row['dev']and str(x.st_ino)==row['ino']and x.st_nlink==row['nlink']==1
 for row in rec['dirs']:
  x=ds[row['rel']];assert oct(stat.S_IMODE(x.st_mode))==row['mode']and x.st_uid==row['uid']and x.st_gid==row['gid']and str(x.st_mtime_ns)==row['mtimeNs']and str(x.st_ctime_ns)==row['ctimeNs']and str(x.st_dev)==row['dev']and str(x.st_ino)==row['ino']
def file_sig(st):return (st.st_dev,st.st_ino,st.st_size,st.st_mode,st.st_uid,st.st_gid,st.st_mtime_ns,st.st_ctime_ns,st.st_nlink)
def pair(a,b,row):
 n=row['bytes'];ha=hashlib.sha256();hb=hashlib.sha256();ga=hashlib.sha1(b'blob '+str(n).encode()+b'\0');gb=ga.copy()
 assert a.is_file()and b.is_file()and not a.is_symlink()and not b.is_symlink()
 with a.open('rb')as x,b.open('rb')as y:
  xa=os.fstat(x.fileno());ya=os.fstat(y.fileno());assert xa.st_size==ya.st_size==n
  total=0
  while True:
   xx=x.read(1024*1024);yy=y.read(1024*1024);assert xx==yy
   if not xx:break
   total+=len(xx);ha.update(xx);hb.update(yy);ga.update(xx);gb.update(yy)
  assert total==n and file_sig(os.fstat(x.fileno()))==file_sig(xa) and file_sig(os.fstat(y.fileno()))==file_sig(ya)
 assert ha.hexdigest()==hb.hexdigest()==row['sha256']and ga.hexdigest()==gb.hexdigest()==row['git']
def file_digest(p):
 h=hashlib.sha256()
 with p.open('rb')as f:
  while b:=f.read(1024*1024):h.update(b)
 return h.hexdigest()
def main():
 a=argparse.ArgumentParser();a.add_argument('--map',type=P,required=True);a.add_argument('--old-dir',type=P,required=True);a.add_argument('--audit-dir',type=P,required=True);a.add_argument('--root-authorized-archive-validate',action='store_true');v=a.parse_args()
 assert v.root_authorized_archive_validate and not v.audit_dir.exists()
 assert v.audit_dir.parent.resolve(strict=True)==W and v.audit_dir.name.startswith('dist-prune-audit-')
 raw=v.map.read_bytes();assert git(raw)==MAP_GIT;mp=json.loads(raw);assert mp['terminal']=='ONE_DIST_METADATA_LOSSLESS_REINVENTORY_CONTENT_CONFIRMED_ONLY' and mp['priorArchiveValidationHOLDUnchanged'] and mp['currentAll8DirectSHAAndGitExact'] and mp['noMetadataToleranceForFutureActual'] and len(mp['oldDirs'])==1
 cp=CURRENT_PLAN.read_bytes();assert H(cp)==CURRENT_SHA;cur=json.loads(cp)
 protected={P(x).resolve(strict=True)for x in mp['protectedDirs']}
 assert set(P(x).resolve(strict=True)for x in cur['priorBuildDirs'].values())<=protected
 root=v.old_dir.resolve(strict=True);assert root not in protected and root.is_relative_to(W)
 rr=[x for x in mp['oldDirs']if P(x['realDir'])==root];assert len(rr)==1;rec=rr[0]
 assert H(P(rec['receipt']).read_bytes())==rec['receiptSHA']
 verify_old(root,rec)
 total=sum(x['bytes']for x in rec['files']);assert shutil.disk_usage(W).free>=2*total+400*1024**2,'resource HOLD before package/restore'
 # Every file independently read from both old and protected current replicas;
 # historical SHA alone is not sufficient.
 for row in rec['files']:
  c=row['protectedCandidate'];q=P(c['dir']).resolve(strict=True);assert q in protected and q!=root
  assert c['sha256']==row['sha256']and c['git']==row['git']and c['bytes']==row['bytes']
  pair(root/safe_rel(row['rel']),q/safe_rel(c['rel']),row)
 verify_old(root,rec)
 v.audit_dir.mkdir();archive=v.audit_dir/'one-generated-dist.tar.gz';metadata=json.dumps(rec,sort_keys=True,separators=(',',':')).encode()
 # Only archive approved generated directory contents, no symlinks or other paths.
 with archive.open('xb')as rawout:
  with gzip.GzipFile(filename='',mode='wb',fileobj=rawout,mtime=0,compresslevel=6)as gz:
   with tarfile.open(fileobj=gz,mode='w|',format=tarfile.PAX_FORMAT)as tar:
    m=tarfile.TarInfo('metadata.json');m.size=len(metadata);m.mode=0o644;tar.addfile(m,io.BytesIO(metadata))
    for row in rec['files']:
     rel=safe_rel(row['rel']);m=tarfile.TarInfo('files/'+rel.as_posix());m.size=row['bytes'];m.mode=int(row['mode'],8);m.uid=row['uid'];m.gid=row['gid'];m.mtime=int(row['mtimeNs'])//1000000000
     m.pax_headers={'mtime':str(int(row['mtimeNs'])//1000000000)+'.'+str(int(row['mtimeNs'])%1000000000).zfill(9)}
     with (root/rel).open('rb')as f:tar.addfile(m,f)
 verify_old(root,rec)
 restore=v.audit_dir/'restored-test';restore.mkdir()
 for row in sorted(rec['dirs'],key=lambda x:len(P(x['rel']).parts)):
  rel=P(row['rel']);assert not rel.is_absolute()and '..'not in rel.parts
  (restore/rel).mkdir(parents=True,exist_ok=True)
 seen=set();rows={'files/'+x['rel']:x for x in rec['files']}
 # Manual allowlist extraction: no extractall; reject links/special or extra members.
 with tarfile.open(archive,mode='r|gz')as tar:
  for member in tar:
   assert member.isfile()and member.name not in seen;seen.add(member.name)
   f=tar.extractfile(member);assert f is not None
   if member.name=='metadata.json':assert f.read()==metadata;continue
   row=rows[member.name];assert member.size==row['bytes']and member.mode==int(row['mode'],8)and member.uid==row['uid']and member.gid==row['gid']
   p=restore/safe_rel(row['rel'])
   with p.open('xb')as out:
    while buf:=f.read(1024*1024):out.write(buf)
   os.chmod(p,int(row['mode'],8));os.utime(p,ns=(int(row['mtimeNs']),int(row['mtimeNs'])))
   x=p.stat();assert x.st_uid==row['uid']and x.st_gid==row['gid']and str(x.st_mtime_ns)==row['mtimeNs']and oct(stat.S_IMODE(x.st_mode))==row['mode']
   pair(root/safe_rel(row['rel']),p,row)
 assert seen=={'metadata.json',*rows}
 for row in sorted(rec['dirs'],key=lambda x:len(P(x['rel']).parts),reverse=True):
  p=restore/P(row['rel']);os.chmod(p,int(row['mode'],8));os.utime(p,ns=(int(row['mtimeNs']),int(row['mtimeNs'])))
  x=p.stat();assert x.st_uid==row['uid']and x.st_gid==row['gid']and str(x.st_mtime_ns)==row['mtimeNs']and oct(stat.S_IMODE(x.st_mode))==row['mode']
 verify_old(root,rec)
 report={'terminal':'ONE_OBSOLETE_GENERATED_DIST_LOSSLESS_MAP_ARCHIVE_RESTORE_TEST_PASS_ONLY','priorValidationHOLDUnchanged':True,'losslessMapGit':MAP_GIT,'oldDir':str(root),'protectedCurrentV3PlanSHA':CURRENT_SHA,'archive':str(archive),'archiveBytes':archive.stat().st_size,'archiveSHA256':file_digest(archive),'restoredTest':str(restore),'actualFilesDirectSHAAndGitExact':len(rec['files']),'explicitFileDirectoryModeUidGidMtimeNsExact':True,'ctimeAtimeInodeNotRestored':True,'oldSourceUntouched':True,'deleteOrLinkPerformed':False,'rootPruneAuthorizationRequiredSeparately':True,'archiveGitUploadNotPerformed':True}
 with (v.audit_dir/'receipt.json').open('x')as f:json.dump(report,f,indent=2);f.write('\n')
 print(json.dumps(report,indent=2))
if __name__=='__main__':main()
