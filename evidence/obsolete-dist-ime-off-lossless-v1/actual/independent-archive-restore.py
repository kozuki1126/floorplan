import pathlib,json,hashlib,tarfile,stat,os
P=pathlib.Path;R=P('/workspace/scratch/ccdb7c42ce26/dist-prune-audit-ime-off-lossless-v1');mp=P('/tmp/floorplan-obsolete-dist-lossless-one-map.json');b=mp.read_bytes();assert hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()=='03d0ee75ffaaa238989200850c11847c9be3985e';m=json.loads(b);q=m['oldDirs'][0];old=P(q['realDir']);rest=R/'restored-test';arc=R/'one-generated-dist.tar.gz';rec=json.loads((R/'receipt.json').read_bytes());assert rec['terminal']=='ONE_OBSOLETE_GENERATED_DIST_LOSSLESS_MAP_ARCHIVE_RESTORE_TEST_PASS_ONLY'and not rec['deleteOrLinkPerformed']and rec['oldSourceUntouched']and rec['actualFilesDirectSHAAndGitExact']==8
def hfile(p):
 h=hashlib.sha256()
 with p.open('rb')as f:
  while b:=f.read(1024*1024):h.update(b)
 return h.hexdigest()
assert hfile(arc)==rec['archiveSHA256']=='f9bea1de7b01ed507b4413c3b4f56ba19b58a8f3d4b1fc0f8936384c843b0118'and arc.stat().st_size==rec['archiveBytes']==9077045
meta=json.dumps(q,sort_keys=True,separators=(',',':')).encode();rows={'files/'+x['rel']:x for x in q['files']};seen=set();verified={}
with tarfile.open(arc,mode='r|gz')as tar:
 for member in tar:
  assert member.isfile()and member.name not in seen;seen.add(member.name);f=tar.extractfile(member);assert f is not None
  if member.name=='metadata.json':assert f.read()==meta;continue
  x=rows[member.name];a=old/x['rel'];c=rest/x['rel'];assert a.is_file()and c.is_file()and not a.is_symlink()and not c.is_symlink()
  h=hashlib.sha256();g=hashlib.sha1(b'blob '+str(x['bytes']).encode()+b'\0');n=0
  with a.open('rb')as aa,c.open('rb')as cc:
   while chunk:=f.read(1024*1024):
    assert chunk==aa.read(len(chunk))==cc.read(len(chunk));h.update(chunk);g.update(chunk);n+=len(chunk)
   assert not aa.read(1)and not cc.read(1)
  assert n==x['bytes']==member.size and h.hexdigest()==x['sha256']and g.hexdigest()==x['git']
  assert member.mode==int(x['mode'],8)and member.uid==x['uid']and member.gid==x['gid']
  ns=int(x['mtimeNs']);assert member.pax_headers['mtime']==str(ns//1000000000)+'.'+str(ns%1000000000).zfill(9)
  for p in (a,c):
   st=p.lstat();assert stat.S_ISREG(st.st_mode)and str(st.st_mtime_ns)==x['mtimeNs']and oct(stat.S_IMODE(st.st_mode))==x['mode']and st.st_uid==x['uid']and st.st_gid==x['gid']
  verified[x['rel']]={'bytes':n,'sha256':h.hexdigest(),'git':g.hexdigest(),'directOriginalArchiveRestored':True,'mode':x['mode'],'uid':x['uid'],'gid':x['gid'],'mtimeNs':x['mtimeNs'],'paxMtimeExact':True}
assert seen=={'metadata.json',*rows}
for x in q['dirs']:
 for base in (old,rest):
  p=base/x['rel'];s=p.lstat();assert stat.S_ISDIR(s.st_mode)and str(s.st_mtime_ns)==x['mtimeNs']and oct(stat.S_IMODE(s.st_mode))==x['mode']and s.st_uid==x['uid']and s.st_gid==x['gid']
assert {p.relative_to(rest).as_posix()for p in rest.rglob('*')if p.is_file()}==set(verified)
print(json.dumps({'terminal':'ONE_GENERATED_DIST_ARCHIVE_INDEPENDENT_READONLY_PARITY_PASS_ONLY','archiveSHA256':rec['archiveSHA256'],'archiveBytes':rec['archiveBytes'],'originalArchiveRestoredAll8DirectShaGitExact':True,'fileAndDirectoryMtimeNsModeUidGidExact':True,'directoryCount':len(q['dirs']),'files':verified,'noWritesNoDelete':True,'oldMetadataHOLDPreserved':True,'ctimeAtimeInodeNotRestorable':True},separators=(',',':')))
