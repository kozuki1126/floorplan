import pathlib,hashlib,json,io,tarfile,subprocess,stat,base64,sys
p=pathlib.Path('/tmp'); files=[]
for m in ['historical','p0','active','passive']:
 d=p/('offline-cg-result-pack-combined-dirty-idb-1315-'+m)
 files.extend(x for x in d.rglob('*') if x.is_file() and x.name not in ['offline-diagnostic.glb','receipt.json'])
 for suffix in ['.manifest.json','.log','.verify.json']:files.append(p/('offline-cg-pack-combined-dirty-idb-1315-'+m+suffix))
 files.append(p/('combined-dirty-idb-1315-native-'+m+'-driver.log'))
for k in ['native-prepare-driver.log','native-pure-driver.log','native-pure-resume-driver.log']:files.append(p/('combined-dirty-idb-1315-'+k))
files.append(p/'offline-cg-combined-dirty-idb-1315-pure.log')
files=sorted(set(files));assert all(f.is_file()and not f.is_symlink()for f in files)
members={};b=io.BytesIO()
H=lambda b:hashlib.sha256(b).hexdigest()
with tarfile.open(fileobj=b,mode='w',format=tarfile.USTAR_FORMAT) as t:
 for f in files:
  x=f.read_bytes();k=f.relative_to(p).as_posix();m=stat.S_IMODE(f.stat().st_mode);i=tarfile.TarInfo(k);i.size=len(x);i.mode=m;i.mtime=0;t.addfile(i,io.BytesIO(x));members[k]={'bytes':len(x),'sha256':H(x),'mode':oct(m)}
raw=b.getvalue();arc=subprocess.check_output(['zstd','-q','-3','-T1','-c'],input=raw)
replay=subprocess.check_output(['zstd','-q','-d','-c'],input=arc);assert replay==raw
with tarfile.open(fileobj=io.BytesIO(replay),mode='r:') as t:
 for i in t:
  x=t.extractfile(i).read();assert members[i.name]=={'bytes':len(x),'sha256':H(x),'mode':oct(i.mode)}
 assert len(t.getmembers())==len(members)
parts=[arc[i:i+480000]for i in range(0,len(arc),480000)]
rows=[{'index':j,'bytes':len(x),'sha256':H(x),'git':hashlib.sha1(b'blob '+str(len(x)).encode()+b'\0'+x).hexdigest()}for j,x in enumerate(parts)]
print('MANIFEST_JSON:'+json.dumps({'archiveBytes':len(arc),'archiveSHA':H(arc),'members':members,'parts':rows,'format':'USTAR mtime0; zstd -3 -T1; exact member replay'}),flush=True)
for line in sys.stdin:
 a=line.strip().split()
 if a[0]=='quit':break
 n,offset=int(a[0]),int(a[1]);x=parts[n][offset:offset+36000]
 print('PART_CHUNK:'+base64.b64encode(x).decode(),flush=True)
