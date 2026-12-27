"""Restore deterministic fictional actual evidence into a new path, verify every byte/mode/hash."""
import sys,pathlib,tarfile,io,hashlib,json,os,stat
manifest=pathlib.Path(sys.argv[1]);chunks=pathlib.Path(sys.argv[2]);out=pathlib.Path(sys.argv[3]);assert not out.exists()
m=json.loads(manifest.read_bytes());h=lambda b:hashlib.sha256(b).hexdigest();git=lambda b:hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
parts=[]
for i,c in enumerate(m['chunks']):
 assert c['index']==i
 b=(chunks/c['git']).read_bytes();assert len(b)==c['bytes'] and h(b)==c['sha256'] and git(b)==c['git'];parts.append(b)
archive=b''.join(parts);assert len(archive)==m['archiveBytes']and h(archive)==m['archiveSha256']
with tarfile.open(fileobj=io.BytesIO(archive),mode='r:gz')as t:
 members=t.getmembers();assert len(members)==len(m['files']);verified=[]
 for x,f in zip(members,m['files']):
  rel=pathlib.PurePosixPath(x.name);assert x.name==f['path']and not rel.is_absolute()and '..'not in rel.parts and (x.isfile()or x.islnk())
  b=t.extractfile(x).read();assert len(b)==f['bytes']and h(b)==f['sha256']and x.mode==f['mode'];verified.append((rel,f,b))
 out.mkdir(parents=True)
 for rel,f,b in verified:
  p=out.joinpath(*rel.parts);p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(b);p.chmod(f['mode']);os.utime(p,ns=(f['mtimeNs'],f['mtimeNs']));assert h(p.read_bytes())==f['sha256']and stat.S_IMODE(p.stat().st_mode)==f['mode']
print(json.dumps({'restoredPaths':len(verified),'archiveSha256':m['archiveSha256'],'allVerified':True}))
