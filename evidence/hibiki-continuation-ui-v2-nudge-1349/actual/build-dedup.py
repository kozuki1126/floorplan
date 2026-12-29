import hashlib,json,tarfile,gzip,io
from pathlib import Path as P
D=P('/tmp/hibiki-continuation-ui-v2-nudge-1349-archive');T=P('/tmp');B='hibiki-continuation-ui-v2-nudge-1349-';H=lambda b:hashlib.sha256(b).hexdigest();G=lambda b:hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
archive=D/'exact-original-dedup.tar.gz';records={}
for arm in ('A0','B','A1'):
 A=T/(B+'raw-'+arm)
 for f in sorted(A.rglob('*')):
  if f.is_file():assert not f.is_symlink();records['raw/'+arm+'/'+f.relative_to(A).as_posix()]=f
 for f in [T/(B+'raw-'+arm+'.log')]:records['validation/'+f.name]=f
for k in ('stage','target','app-tsc','node-tsc','transformed-tsc','build-off','build-floor','build-atelier','build-hibiki',*[f'build-conflict-{i}' for i in range(7)]):
 for suffix in ('.json',) if k=='stage' else('.json','.log'):
  f=T/(B+k+suffix);assert f.is_file() and not f.is_symlink();records['validation/'+f.name]=f
for subgroup in ('payload','runners'):
 for f in sorted((T/(B+subgroup)).iterdir()):
  if f.is_file():records['source-proof/'+subgroup+'/'+f.name]=f
for sub in ('private','transformed-typecheck'):
 for k in ('src/App.tsx','src/components/ExportPanel.tsx','vite.config.ts'):
  records['source-proof/'+sub+'/'+k]=T/(B+sub)/k
records['prior-exact/source-native.json']=T/(B+'private')/'assets/samples/fictional-projects/hibiki-original.floorplan.json'
for k in ('source.canonical.json','continuation-full-width-v2.zip','manifest.json','receipt.json','independent-zip.json','README.txt','sheets/A-01-Z01.svg','sheets/A-01-O01.svg'):
 records['prior-exact/'+k]=T/'hibiki-zip-v2-compact-1341-actual'/k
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
