"""Run only after all actual native terminal; archive exact original raw/receipt/log files no rerun."""
from pathlib import Path
import hashlib,json,subprocess,tarfile,stat
P=Path;tmp=P('/tmp');H=lambda p:hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
modes=('historical','p0','active','passive');dirs=[tmp/('offline-cg-result-pack-w5-default-off-1303-'+m)for m in modes]
cad=tmp/'mugi-current1255-cad-w5-1303-native';ordinary=tmp/'offline-cg-result-mugi-current1255-w5-ordinary-1303-native';ind=tmp/'w5-default-off-1303-native-mugi-verify.json'
r=json.loads(ind.read_text());assert r['terminal']=='PASS_W5_DEFAULT_OFF_1303_MUGI_CAD6_ORDINARY_RAW_ONLY' and r['cad6ByteExact']and r['ordinaryRawByteExact']
src='05bbf436c4bd5dc25f6b8826ad19ab718eb9848661ca02f0e85e7fa1cc8696f1';assert r['source']==[1303,src]
pr=tmp/'w5-default-off-1303-native-prereg/qualification-pins.json';pins=json.loads(pr.read_text())
files=[]
for m,d in zip(modes,dirs):
 v=tmp/f'offline-cg-pack-w5-default-off-1303-{m}.verify.json';x=json.loads(v.read_text());assert x['terminal']=='1303_RAW4_BYTE_EXACT_ONLY'and x['sourceInventory']['sha256']==src
 assert H(d/'worker/offline-diagnostic.glb')==x['rawSHA']==pins['prior1301Raw4'][m]['worker/offline-diagnostic.glb']
 assert H(d/'worker/receipt.json')==x['workerReceiptSHA']==pins['prior1301Raw4'][m]['worker/receipt.json']
 files.extend(p for p in d.rglob('*')if p.is_file())
 files.extend(tmp/f'offline-cg-pack-w5-default-off-1303-{m}{s}'for s in ('.verify.json','.manifest.json','.log'))
for d in (cad,ordinary):
 files.extend(p for p in d.rglob('*')if p.is_file());files.append(P(str(d)+'.log'))
files.extend([ind,tmp/'w5-default-off-1303-native-all-driver.log',tmp/'w5-default-off-1303-native-resume-driver.log',tmp/'w5-default-off-1303-native-passive-resume.log',tmp/'w5-default-off-1303-native-cad-ordinary-driver.log',tmp/'retained-old-raw-1955.json',tmp/'retained-native1303-1956.json'])
# MUGI ordinary raw exact prior durable archive is included as actual raw again, avoiding remote alias ambiguity.
files=sorted(set(files),key=str);assert all(p.is_file()for p in files)
arc=tmp/'w5-default-off-1303-native-actual.tar.zst';manifest=tmp/'w5-default-off-1303-native-actual-archive.json';assert not arc.exists()and not manifest.exists()
rows={}
with arc.open('xb')as out:
 z=subprocess.Popen(['zstd','-q','-3','-T1','-c'],stdin=subprocess.PIPE,stdout=out)
 assert z.stdin is not None
 with tarfile.open(fileobj=z.stdin,mode='w|',format=tarfile.USTAR_FORMAT)as t:
  for p in files:
   k=p.relative_to(tmp).as_posix();s=p.stat();rows[k]={'bytes':s.st_size,'sha256':H(p),'mode':oct(stat.S_IMODE(s.st_mode))}
   a=tarfile.TarInfo(k);a.size=s.st_size;a.mode=0o644;a.mtime=0
   with p.open('rb')as f:t.addfile(a,f)
 z.stdin.close();assert z.wait()==0
z=subprocess.Popen(['zstd','-q','-d','-c',str(arc)],stdout=subprocess.PIPE);assert z.stdout is not None
seen=set()
with tarfile.open(fileobj=z.stdout,mode='r|')as t:
 for x in t:
  assert x.isfile()and x.name in rows and x.name not in seen
  f=t.extractfile(x);h=hashlib.sha256();n=0
  while b:=f.read(1024*1024):h.update(b);n+=len(b)
  assert n==rows[x.name]['bytes']and h.hexdigest()==rows[x.name]['sha256'];seen.add(x.name)
while z.stdout.read(1024*1024):pass
z.stdout.close();assert z.wait()==0 and seen==set(rows)
parts=[];h=hashlib.sha256();off=0
with arc.open('rb')as f:
 while b:=f.read(480000):
  parts.append({'index':len(parts),'offset':off,'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest(),'gitBlob':hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()});off+=len(b);h.update(b)
assert off==arc.stat().st_size and h.hexdigest()==H(arc)
j={'terminal':'PASS_1303_NATIVE_RAW4_CAD6_ORDINARY_RAW_ACTUAL_ARCHIVE_EXACT','source':[1303,src],'archive':arc.name,'bytes':off,'sha256':h.hexdigest(),'format':'USTAR sorted original logical paths relative /tmp, metadata mode0644 uid/gid0 mtime0, zstd level3 T1; original file modes separately preserved in manifest','files':rows,'parts':parts,'nativeRaw4Exact':True,'cad6ByteExact':True,'ordinaryRawByteExact':True,'normalZipAdmission':False,'publicBrowserAdmission':False,'runtimeAdoption':False,'sourcePreregGit':'a77b6d35b7c5d500b195cc1ef354c66e80035f4f'}
manifest.write_text(json.dumps(j,indent=2,sort_keys=True)+'\n');print(json.dumps({'archive':str(arc),'bytes':off,'sha256':j['sha256'],'files':len(rows),'parts':len(parts),'manifest':str(manifest)},indent=2))
