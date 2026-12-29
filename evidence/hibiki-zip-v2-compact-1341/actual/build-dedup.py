import hashlib,json,tarfile,gzip,io
from pathlib import Path as P
D=P('/tmp/hibiki-zip-v2-compact-1341-archive');T=P('/tmp');B='hibiki-zip-v2-compact-1341-';A=T/(B+'actual');V=T/'hibiki-continuation-table-v2-actual';O=T/'hibiki-continuation-zip-1319-actual';H=lambda b:hashlib.sha256(b).hexdigest();G=lambda b:hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
archive=D/'exact-original-dedup.tar.gz';records={}
for f in sorted(A.rglob('*')):
 if f.is_file():assert not f.is_symlink();records['actual/'+f.relative_to(A).as_posix()]=f
for k in ('sheets/A-01-Z01.svg','sheets/A-01-O01.svg','manifest.json','receipt.json','source.canonical.json','independent-render.json','A0-ordinary.dxf'):
 records['prior-full-width/'+k]=V/k
for k in ('continuation-reference.zip','manifest.json','receipt.json','source.canonical.json','independent-render.json'):
 records['prior-v1/'+k]=O/k
for k in ('stage','target','app-tsc','node-tsc','build-off','build-floor','build-atelier'):
 for ext in ('.json',) if k=='stage'else('.json','.log'):
  f=T/(B+k+ext);assert f.is_file();records['validation/'+f.name]=f
for k in ('stage','target','app-tsc'):
 for ext in ('.json',) if k=='stage'else('.json','.log'):
  f=T/('hibiki-continuation-zip-v2-1339-'+k+ext);assert f.is_file();records['original-hold/'+f.name]=f
records['prior-typed/continuation-full-width-v2.zip']=T/'hibiki-continuation-zip-v2-1339-typed-actual/continuation-full-width-v2.zip'
records['prior-typed/independent-zip.json']=T/'hibiki-continuation-zip-v2-1339-typed-actual/independent-zip.json'
for subgroup in ('payload','runners'):
 for f in sorted((T/('hibiki-zip-v2-compact-1341-'+subgroup)).iterdir()):
  if f.is_file():records['source-proof/'+subgroup+'/'+f.name]=f
for f in (D/'independent.py',D/'independent.json',D/'build-dedup.py'):records['independent/'+f.name]=f
items=[];seen={}
with archive.open('xb')as raw:
 with gzip.GzipFile(fileobj=raw,mode='wb',filename='',mtime=0,compresslevel=9)as gz:
  with tarfile.open(fileobj=gz,mode='w',format=tarfile.PAX_FORMAT)as t:
   for n,p in sorted(records.items()):
    b=p.read_bytes();h=H(b);mode=p.stat().st_mode&0o777;item={'name':n,'bytes':len(b),'sha256':h,'mode':oct(mode)};i=tarfile.TarInfo(n);i.mode=mode;i.mtime=0;i.uid=i.gid=0
    if h in seen:
     x,y=seen[h];assert b==y.read_bytes();i.type=tarfile.LNKTYPE;i.linkname=x;i.size=0;t.addfile(i);item['dedupHardlinkTo']=x
    else:seen[h]=(n,p);i.size=len(b);t.addfile(i,io.BytesIO(b));item['dedupHardlinkTo']=None
    items.append(item)
with tarfile.open(archive)as t:
 assert set(t.getnames())==set(records)
 for m in t.getmembers():assert t.extractfile(m).read()==records[m.name].read_bytes()
b=archive.read_bytes();parts=[]
for i,offset in enumerate(range(0,len(b),90000)):
 p=D/f'part-{i:03}.bin';bb=b[offset:offset+90000]
 with p.open('xb')as f:f.write(bb)
 parts.append({'name':p.name,'offset':offset,'bytes':len(bb),'sha256':H(bb),'git':G(bb)})
assert b==b''.join((D/p['name']).read_bytes()for p in parts)
o={'terminal':'EXACT_ORIGINAL_DEDUP_ARCHIVE_LOCAL_VERIFIED','archiveBytes':len(b),'archiveSHA256':H(b),'logicalFiles':len(items),'uniqueFiles':len(seen),'dedupHardlinks':len(items)-len(seen),'logicalOriginalBytes':sum(p['bytes']for p in items),'originalEveryMemberByteExact':True,'files':items,'parts':parts}
(D/'archive-map.json').write_text(json.dumps(o,indent=2)+'\n');print({k:v for k,v in o.items()if k not in ('files','parts')});print(parts)
