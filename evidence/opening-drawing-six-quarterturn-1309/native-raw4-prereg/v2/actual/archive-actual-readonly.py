import pathlib,hashlib,json,io,tarfile,subprocess,sys,base64,stat
P=pathlib.Path;tmp=P('/tmp');H=lambda b:hashlib.sha256(b).hexdigest()
PIN=json.loads((tmp/'opening-drawing-six-1309-native-v2-prereg/qualification-pins.json').read_bytes())
PRIOR=json.loads("{\"offline-cg-result-pack-quarterturn-1303-active/worker/offline-diagnostic.glb\":{\"bytes\":10389808,\"directActualByteComparison\":true,\"mode\":\"0o644\",\"priorManifestGit\":\"fe7d6b5098eb0b5bfcaca8d964c9f21acdf81c58\",\"priorMember\":\"offline-cg-result-pack-w5-default-off-1303-active/worker/offline-diagnostic.glb\",\"sha256\":\"65e92ec78742f2a5f63f0040d0298c97b43681cc6b2342fec11a0b332807ecf5\"},\"offline-cg-result-pack-quarterturn-1303-active/worker/receipt.json\":{\"bytes\":8299491,\"directActualByteComparison\":true,\"mode\":\"0o644\",\"priorManifestGit\":\"fe7d6b5098eb0b5bfcaca8d964c9f21acdf81c58\",\"priorMember\":\"offline-cg-result-pack-w5-default-off-1303-active/worker/receipt.json\",\"sha256\":\"aa2ee5d82f8ff8a29f03f49cf8c583a9348a15610a23514babb0f59195fc26f7\"},\"offline-cg-result-pack-quarterturn-1303-historical/worker/offline-diagnostic.glb\":{\"bytes\":10356780,\"directActualByteComparison\":true,\"mode\":\"0o644\",\"priorManifestGit\":\"fe7d6b5098eb0b5bfcaca8d964c9f21acdf81c58\",\"priorMember\":\"offline-cg-result-pack-w5-default-off-1303-historical/worker/offline-diagnostic.glb\",\"sha256\":\"12d92d61afc1c8c19f6066fe8c53d0962a2b109d64d6090bed11275f19313701\"},\"offline-cg-result-pack-quarterturn-1303-historical/worker/receipt.json\":{\"bytes\":8211142,\"directActualByteComparison\":true,\"mode\":\"0o644\",\"priorManifestGit\":\"fe7d6b5098eb0b5bfcaca8d964c9f21acdf81c58\",\"priorMember\":\"offline-cg-result-pack-w5-default-off-1303-historical/worker/receipt.json\",\"sha256\":\"5707d31ae230b1bc467e0e95b049a1d0e89389f157c470337fb85fdbb30b2a24\"},\"offline-cg-result-pack-quarterturn-1303-p0/worker/offline-diagnostic.glb\":{\"bytes\":10284932,\"directActualByteComparison\":true,\"mode\":\"0o644\",\"priorManifestGit\":\"fe7d6b5098eb0b5bfcaca8d964c9f21acdf81c58\",\"priorMember\":\"offline-cg-result-pack-w5-default-off-1303-p0/worker/offline-diagnostic.glb\",\"sha256\":\"e77fedb4f4006d9e1fbc4d0bef5c45f73d8b9591c65eb5cfd9bb57f6ebc2aa9d\"},\"offline-cg-result-pack-quarterturn-1303-p0/worker/receipt.json\":{\"bytes\":8234675,\"directActualByteComparison\":true,\"mode\":\"0o644\",\"priorManifestGit\":\"fe7d6b5098eb0b5bfcaca8d964c9f21acdf81c58\",\"priorMember\":\"offline-cg-result-pack-w5-default-off-1303-p0/worker/receipt.json\",\"sha256\":\"a235aa2e0bc03a09d3ccca54add23cbc9086c6d930a9e118d1a4514a1185b3d2\"},\"offline-cg-result-pack-quarterturn-1303-passive/worker/offline-diagnostic.glb\":{\"bytes\":10389884,\"directActualByteComparison\":true,\"mode\":\"0o644\",\"priorManifestGit\":\"fe7d6b5098eb0b5bfcaca8d964c9f21acdf81c58\",\"priorMember\":\"offline-cg-result-pack-w5-default-off-1303-passive/worker/offline-diagnostic.glb\",\"sha256\":\"76cb140ec8ceaf07954661fa43b5c408d2477b980d47e377877f8ff90d3038ce\"},\"offline-cg-result-pack-quarterturn-1303-passive/worker/receipt.json\":{\"bytes\":8300872,\"directActualByteComparison\":true,\"mode\":\"0o644\",\"priorManifestGit\":\"fe7d6b5098eb0b5bfcaca8d964c9f21acdf81c58\",\"priorMember\":\"offline-cg-result-pack-w5-default-off-1303-passive/worker/receipt.json\",\"sha256\":\"65b8484599bdd4dea5f9d4d2e554700efa7d2109e0a42ae05a4687038fcc3fd6\"}}")
ultimate=tmp/'w5-default-off-1303-native-actual-archive.json'
assert hashlib.sha1(f'blob {ultimate.stat().st_size}\0'.encode()+ultimate.read_bytes()).hexdigest()=='fe7d6b5098eb0b5bfcaca8d964c9f21acdf81c58'
oldArc=json.loads(ultimate.read_bytes())
src='dfc3eb0e8bf34c01368612b0151bc740aebc6a08525eecf9ef2930e1c4e7e430'
files=[];aliases={};raws={}
for m in ('historical','p0','active','passive'):
 o=tmp/('offline-cg-result-pack-opening-drawing-six-1309-v2-'+m);a=tmp/('offline-cg-result-pack-quarterturn-1303-'+m);v=tmp/('offline-cg-pack-opening-drawing-six-1309-v2-'+m+'.verify.json')
 r=json.loads(v.read_bytes());u=json.loads((o/'supervisor.json').read_bytes());assert r['terminal']=='OPENING_1309_RAW4_V2_BYTE_EXACT_ONLY' and r['sourceInventory']['sha256']==src and u['terminal']=='OFFLINE_CG_DIAGNOSTIC_PASS_ONLY' and u['sourceAfter']['sha256']==src and u['workerExit']=={'code':0,'signal':None,'interrupted':None}
 expected={'manifest.json','supervisor.json','worker.log','worker/receipt.json','worker/offline-diagnostic.glb','worker/trace.jsonl'}
 assert {f.relative_to(o).as_posix()for f in o.rglob('*')if f.is_file()}==expected
 for n in ('worker/receipt.json','worker/offline-diagnostic.glb'):
  x,y=(a/n).read_bytes(),(o/n).read_bytes();assert x==y
  sh=H(y);q=(a/n).relative_to(tmp).as_posix();k=(o/n).relative_to(tmp).as_posix();z=PRIOR[q]
  assert z['sha256']==sh and z['bytes']==len(y) and sh==PIN['prior1303Raw4'][m][n]
  w=oldArc['files'][z['priorMember']];assert w['bytes']==len(y) and w['sha256']==sh
  aliases[k]={'immediatePriorManifestGit':'bff477b76dc3638057f63e0751606f060457d045','immediatePriorMember':q,'priorManifestGit':z['priorManifestGit'],'priorMember':z['priorMember'],'bytes':len(y),'sha256':sh,'mode':oct(stat.S_IMODE((o/n).stat().st_mode)),'directActualByteComparison':True}
 raws[m]={'raw':r['rawSHA'],'receipt':r['workerReceiptSHA']}
 files.extend(f for f in o.rglob('*')if f.is_file() and f.relative_to(tmp).as_posix()not in aliases)
 files.extend(tmp/('offline-cg-pack-opening-drawing-six-1309-v2-'+m+s)for s in ('.log','.manifest.json','.verify.json'))
# Include all actual V2 terminal/first-hold driver logs with explicit confirmed names.
required=['opening-drawing-six-1309-native-v2-prepare-actual.log','opening-drawing-six-1309-native-v2-pure-driver.log','opening-drawing-six-1309-native-v2-pure-driver-resume.log','opening-drawing-six-1309-native-v2-historical-driver.log','opening-drawing-six-1309-native-v2-historical-driver-resume.log','opening-drawing-six-1309-native-v2-p0-driver.log','opening-drawing-six-1309-native-v2-active-driver.log','offline-cg-opening-drawing-six-1309-v2-pure.log']
files.extend(tmp/n for n in required)
driverFiles=sorted(tmp.glob('opening-drawing-six-1309-native-v2-*.log'))
assert any('passive' in p.name for p in driverFiles)
files.extend(driverFiles)
# Prior ordinary first full/clean V2 build and genuine resource stop receipts are small and kept intact.
prefix='opening-drawing-six-quarterturn-1309'
files.extend(tmp/(prefix+s)for s in ('-full.json','-full.log','-full-v2-stage.json','-full-v2.json','-full-v2.log','-build-off.json','-build-off.log','-build-floor-on.json','-build-floor-on.log','-build-floor-on-full-v2-resource-first-hold.json'))
# Extra parent-specified completed literal receipt/logs only, never a guessed or fabricated path.
for k in sys.argv[1:]:
 p=tmp/k;assert p.is_file() and p.parent==tmp;files.append(p)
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
 b=arc[i:i+480000];parts.append({'index':len(parts),'offset':i,'bytes':len(b),'sha256':H(b),'git':hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest(),'name':'actual.tar.zst.part'+str(len(parts)).zfill(3)})
r={'terminal':'OPENING_DRAWING_SIX_1309_V2_RAW4_EXACT_ACTUAL_ARCHIVE_ONLY','source':[1309,src],'members':rows,'aliases':aliases,'raws':raws,'archiveBytes':len(arc),'archiveSHA':H(arc),'format':'USTAR sorted logical /tmp paths, original mode, mtime0 uid/gid0; zstd-3-T1; roundtrip exact all member SHA/mode','parts':parts,'firstV1LinkHoldPreregGit':'ac0439e1e0876cb2eef190936b6f62bb94527159','rendererAdmission':False,'videoAdmission':False,'packageAdmission':False,'browserAdmission':False,'activation':False}
print('MANIFEST_JSON:'+json.dumps(r,sort_keys=True),flush=True)
for line in sys.stdin:
 line=line.strip()
 if line=='quit':break
 start=int(line);print('PART_CHUNK:'+base64.b64encode(arc[start:start+36000]).decode(),flush=True)
