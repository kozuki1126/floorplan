import pathlib,hashlib,json,io,tarfile,subprocess,sys,base64,stat
P=pathlib.Path;tmp=P('/tmp');H=lambda b:hashlib.sha256(b).hexdigest()
pin=json.loads((tmp/'floorpoint-quarterturn-1303-native-prereg/qualification-pins.json').read_bytes())
prior=json.loads((tmp/'w5-default-off-1303-native-actual-archive.json').read_bytes())
assert prior['terminal']=='PASS_1303_NATIVE_RAW4_CAD6_ORDINARY_RAW_ACTUAL_ARCHIVE_EXACT'
src='fcb6685f6591fca3d95ab2ce484141ede8c6428ed85138764e427ed650f99641';old='05bbf436c4bd5dc25f6b8826ad19ab718eb9848661ca02f0e85e7fa1cc8696f1'; assert prior['source']==[1303,old]
files=[];alias={};raws={}
for m in ('historical','p0','active','passive'):
 o=tmp/('offline-cg-result-pack-quarterturn-1303-'+m);a=tmp/('offline-cg-result-pack-w5-default-off-1303-'+m);v=tmp/('offline-cg-pack-quarterturn-1303-'+m+'.verify.json')
 r=json.loads(v.read_bytes());u=json.loads((o/'supervisor.json').read_bytes());assert r['terminal']=='QUARTERTURN_1303_RAW4_BYTE_EXACT_ONLY' and r['sourceInventory']['sha256']==src and u['terminal']=='OFFLINE_CG_DIAGNOSTIC_PASS_ONLY' and u['sourceAfter']['sha256']==src and u['workerExit']=={'code':0,'signal':None,'interrupted':None}
 for n in ('worker/receipt.json','worker/offline-diagnostic.glb'):
  x,y=(a/n).read_bytes(),(o/n).read_bytes();assert x==y
  sh=H(y);q=(a/n).relative_to(tmp).as_posix();k=(o/n).relative_to(tmp).as_posix();z=prior['files'][q]
  assert z['sha256']==sh and z['bytes']==len(y) and sh==pin['prior1303Raw4'][m][n]
  alias[k]={'priorManifestGit':'fe7d6b5098eb0b5bfcaca8d964c9f21acdf81c58','priorMember':q,'bytes':len(y),'sha256':sh,'mode':oct(stat.S_IMODE((o/n).stat().st_mode)),'directActualByteComparison':True}
 raws[m]={'raw':r['rawSHA'],'receipt':r['workerReceiptSHA']}
 files.extend(f for f in o.rglob('*')if f.is_file() and f.relative_to(tmp).as_posix()not in alias)
 files.extend(tmp/('offline-cg-pack-quarterturn-1303-'+m+s)for s in ('.log','.manifest.json','.verify.json'))
files.extend(tmp/n for n in ('floorpoint-quarterturn-1303-native-driver.log','floorpoint-quarterturn-1303-native-resume.log','floorpoint-quarterturn-1303-native-raw-only-driver.log','floorpoint-quarterturn-1303-native-historical-resume.log','floorpoint-quarterturn-1303-native-historical-resume2.log','floorpoint-quarterturn-1303-native-remaining-driver.log','offline-cg-quarterturn-1303-pure.log','retained-old-rotation-2026.json','retained-inactive-stages-2029.json','retained-quarterturn-native-2032.json'))
# Exact completed extra continuation logs if present; caller pins roster at actual archive creation.
for k in sys.argv[2:]:
 p=tmp/k;assert p.is_file() and p.parent==tmp and k.startswith('floorpoint-quarterturn-1303-native-');files.append(p)
files=sorted(set(files),key=str);rows={};tar=io.BytesIO()
with tarfile.open(fileobj=tar,mode='w',format=tarfile.USTAR_FORMAT)as t:
 for p in files:
  b=p.read_bytes();n=p.relative_to(tmp).as_posix();mode=stat.S_IMODE(p.stat().st_mode);rows[n]={'bytes':len(b),'sha256':H(b),'mode':oct(mode)}
  ti=tarfile.TarInfo(n);ti.size=len(b);ti.mode=mode;ti.mtime=0;t.addfile(ti,io.BytesIO(b))
tb=tar.getvalue();arc=subprocess.check_output(['zstd','-q','-3','-T1','-c'],input=tb)
assert subprocess.check_output(['zstd','-q','-d','-c'],input=arc)==tb
with tarfile.open(fileobj=io.BytesIO(tb),mode='r:')as t:
 seen=set()
 for ti in t:
  b=t.extractfile(ti).read();z=rows[ti.name];assert ti.isfile() and len(b)==z['bytes']and H(b)==z['sha256'] and oct(ti.mode)==z['mode'];seen.add(ti.name)
 assert seen==set(rows)
parts=[]
for i in range(0,len(arc),480000):
 b=arc[i:i+480000];parts.append({'index':len(parts),'offset':i,'bytes':len(b),'sha256':H(b),'git':hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()})
r={'terminal':'QUARTERTURN_1303_RAW4_EXACT_ACTUAL_ARCHIVE_ONLY','source':[1303,src],'members':rows,'aliases':alias,'raws':raws,'archiveBytes':len(arc),'archiveSHA':H(arc),'format':'USTAR sorted logical /tmp paths, original mode, mtime0 uid/gid0; zstd-3-T1; all restored member SHA/mode exact','parts':parts,'rendererAdmission':False,'videoAdmission':False,'packageAdmission':False,'browserAdmission':False,'activation':False,'priorHistoricalHoldsPreserved':True}
print('MANIFEST_JSON:'+json.dumps(r,sort_keys=True),flush=True)
for line in sys.stdin:
 line=line.strip()
 if line=='quit':break
 start=int(line);print('PART_CHUNK:'+base64.b64encode(arc[start:start+36000]).decode(),flush=True)
