import sys,pathlib,tarfile,gzip,io,hashlib,json,base64,stat
d=pathlib.Path(sys.argv[1]); mode=sys.argv[2]; size=327680
h=lambda b:hashlib.sha256(b).hexdigest()
buf=io.BytesIO(); files=[]; seen={}
with tarfile.open(fileobj=buf,mode='w',format=tarfile.PAX_FORMAT) as t:
 for p in sorted(d.rglob('*')):
  if not p.is_file():continue
  name=p.relative_to(d).as_posix();raw=p.read_bytes();digest=h(raw)
  ent=tarfile.TarInfo(name);ent.mode=stat.S_IMODE(p.stat().st_mode);ent.mtime=0;ent.uid=0;ent.gid=0;ent.uname='';ent.gname=''
  if digest in seen:ent.type=tarfile.LNKTYPE;ent.linkname=seen[digest];t.addfile(ent)
  else:ent.size=len(raw);t.addfile(ent,io.BytesIO(raw));seen[digest]=name
  files.append({'path':name,'bytes':len(raw),'sha256':digest,'mode':ent.mode,'mtimeNs':p.stat().st_mtime_ns})
archive=gzip.compress(buf.getvalue(),compresslevel=9,mtime=0)
with tarfile.open(fileobj=io.BytesIO(archive),mode='r:gz') as t:
 assert [(m.name,h(t.extractfile(m).read()),m.mode)for m in t.getmembers()]==[(f['path'],f['sha256'],f['mode'])for f in files]
chunks=[archive[i:i+size]for i in range(0,len(archive),size)]
if mode=='manifest':
 print(json.dumps({'format':'tar-pax-gzip9-mtime0-hardlink-content-dedup','root':str(d),'files':files,'archiveBytes':len(archive),'archiveSha256':h(archive),'chunks':[{'index':i,'bytes':len(b),'sha256':h(b)}for i,b in enumerate(chunks)]},ensure_ascii=False))
elif mode=='chunk':print(base64.b64encode(chunks[int(sys.argv[3])]).decode())
else:raise ValueError(mode)
