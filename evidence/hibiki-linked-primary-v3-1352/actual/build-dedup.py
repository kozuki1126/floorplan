import hashlib,json,tarfile,gzip,io
from pathlib import Path as P
D=P('/tmp/hibiki-linked-primary-v3-1352-archive');T=P('/tmp');B='hibiki-linked-primary-v3-1352-';A=T/(B+'actual');R=T/(B+'report');O=T/'dense-primary-observer-v1-1350-actual';M=T/'hibiki-zone6-boundary-mark-v1-direct-1352-actual';H=lambda b:hashlib.sha256(b).hexdigest();G=lambda b:hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
archive=D/'exact-original-dedup.tar.gz';records={}
for folder,base in [('actual',A),('report',R)]:
 for f in sorted(base.rglob('*')):
  if f.is_file()and '__pycache__'not in f.parts:assert not f.is_symlink();records[folder+'/'+f.relative_to(base).as_posix()]=f
for k in ('source.canonical.json','primary-common-prefix.fragment.txt','observation.json','receipt.json','A0-ordinary.dxf'):
 records['prior-hold/'+k]=O/k
for k in ('b.fragment.txt','b.crop.png','independent-crop.json'):
 records['prior-narrow/'+k]=M/k
records['prior-hold/independent-hold-diagnosis.json']=T/'dense-primary-observer-v1-1350-archive/independent-hold-diagnosis.json'
for k in ('stage','target','app-tsc','node-tsc'):
 for ext in ('.json',) if k=='stage'else('.json','.log'):
  f=T/(B+k+ext);assert f.is_file();records['validation/'+f.name]=f
for subgroup in ('payload','runners'):
 for f in sorted((T/('hibiki-linked-primary-v3-'+subgroup)).iterdir()):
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
