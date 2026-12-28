import pathlib,hashlib,json,io,tarfile,subprocess,sys,base64,stat
P=pathlib.Path;tmp=P('/tmp');H=lambda b:hashlib.sha256(b).hexdigest()
PIN=json.loads((tmp/'opening-pair-private-1314-v3-native-prereg/qualification-pins.json').read_bytes())
PRIOR=json.loads("{\"offline-cg-result-pack-opening-drawing-six-1309-v2-active/worker/offline-diagnostic.glb\":{\"bytes\":10389808,\"directActualByteComparison\":true,\"immediatePriorManifestGit\":\"bff477b76dc3638057f63e0751606f060457d045\",\"immediatePriorMember\":\"offline-cg-result-pack-quarterturn-1303-active/worker/offline-diagnostic.glb\",\"mode\":\"0o644\",\"priorManifestGit\":\"fe7d6b5098eb0b5bfcaca8d964c9f21acdf81c58\",\"priorMember\":\"offline-cg-result-pack-w5-default-off-1303-active/worker/offline-diagnostic.glb\",\"sha256\":\"65e92ec78742f2a5f63f0040d0298c97b43681cc6b2342fec11a0b332807ecf5\"},\"offline-cg-result-pack-opening-drawing-six-1309-v2-active/worker/receipt.json\":{\"bytes\":8299491,\"directActualByteComparison\":true,\"immediatePriorManifestGit\":\"bff477b76dc3638057f63e0751606f060457d045\",\"immediatePriorMember\":\"offline-cg-result-pack-quarterturn-1303-active/worker/receipt.json\",\"mode\":\"0o644\",\"priorManifestGit\":\"fe7d6b5098eb0b5bfcaca8d964c9f21acdf81c58\",\"priorMember\":\"offline-cg-result-pack-w5-default-off-1303-active/worker/receipt.json\",\"sha256\":\"aa2ee5d82f8ff8a29f03f49cf8c583a9348a15610a23514babb0f59195fc26f7\"},\"offline-cg-result-pack-opening-drawing-six-1309-v2-historical/worker/offline-diagnostic.glb\":{\"bytes\":10356780,\"directActualByteComparison\":true,\"immediatePriorManifestGit\":\"bff477b76dc3638057f63e0751606f060457d045\",\"immediatePriorMember\":\"offline-cg-result-pack-quarterturn-1303-historical/worker/offline-diagnostic.glb\",\"mode\":\"0o644\",\"priorManifestGit\":\"fe7d6b5098eb0b5bfcaca8d964c9f21acdf81c58\",\"priorMember\":\"offline-cg-result-pack-w5-default-off-1303-historical/worker/offline-diagnostic.glb\",\"sha256\":\"12d92d61afc1c8c19f6066fe8c53d0962a2b109d64d6090bed11275f19313701\"},\"offline-cg-result-pack-opening-drawing-six-1309-v2-historical/worker/receipt.json\":{\"bytes\":8211142,\"directActualByteComparison\":true,\"immediatePriorManifestGit\":\"bff477b76dc3638057f63e0751606f060457d045\",\"immediatePriorMember\":\"offline-cg-result-pack-quarterturn-1303-historical/worker/receipt.json\",\"mode\":\"0o644\",\"priorManifestGit\":\"fe7d6b5098eb0b5bfcaca8d964c9f21acdf81c58\",\"priorMember\":\"offline-cg-result-pack-w5-default-off-1303-historical/worker/receipt.json\",\"sha256\":\"5707d31ae230b1bc467e0e95b049a1d0e89389f157c470337fb85fdbb30b2a24\"},\"offline-cg-result-pack-opening-drawing-six-1309-v2-p0/worker/offline-diagnostic.glb\":{\"bytes\":10284932,\"directActualByteComparison\":true,\"immediatePriorManifestGit\":\"bff477b76dc3638057f63e0751606f060457d045\",\"immediatePriorMember\":\"offline-cg-result-pack-quarterturn-1303-p0/worker/offline-diagnostic.glb\",\"mode\":\"0o644\",\"priorManifestGit\":\"fe7d6b5098eb0b5bfcaca8d964c9f21acdf81c58\",\"priorMember\":\"offline-cg-result-pack-w5-default-off-1303-p0/worker/offline-diagnostic.glb\",\"sha256\":\"e77fedb4f4006d9e1fbc4d0bef5c45f73d8b9591c65eb5cfd9bb57f6ebc2aa9d\"},\"offline-cg-result-pack-opening-drawing-six-1309-v2-p0/worker/receipt.json\":{\"bytes\":8234675,\"directActualByteComparison\":true,\"immediatePriorManifestGit\":\"bff477b76dc3638057f63e0751606f060457d045\",\"immediatePriorMember\":\"offline-cg-result-pack-quarterturn-1303-p0/worker/receipt.json\",\"mode\":\"0o644\",\"priorManifestGit\":\"fe7d6b5098eb0b5bfcaca8d964c9f21acdf81c58\",\"priorMember\":\"offline-cg-result-pack-w5-default-off-1303-p0/worker/receipt.json\",\"sha256\":\"a235aa2e0bc03a09d3ccca54add23cbc9086c6d930a9e118d1a4514a1185b3d2\"},\"offline-cg-result-pack-opening-drawing-six-1309-v2-passive/worker/offline-diagnostic.glb\":{\"bytes\":10389884,\"directActualByteComparison\":true,\"immediatePriorManifestGit\":\"bff477b76dc3638057f63e0751606f060457d045\",\"immediatePriorMember\":\"offline-cg-result-pack-quarterturn-1303-passive/worker/offline-diagnostic.glb\",\"mode\":\"0o644\",\"priorManifestGit\":\"fe7d6b5098eb0b5bfcaca8d964c9f21acdf81c58\",\"priorMember\":\"offline-cg-result-pack-w5-default-off-1303-passive/worker/offline-diagnostic.glb\",\"sha256\":\"76cb140ec8ceaf07954661fa43b5c408d2477b980d47e377877f8ff90d3038ce\"},\"offline-cg-result-pack-opening-drawing-six-1309-v2-passive/worker/receipt.json\":{\"bytes\":8300872,\"directActualByteComparison\":true,\"immediatePriorManifestGit\":\"bff477b76dc3638057f63e0751606f060457d045\",\"immediatePriorMember\":\"offline-cg-result-pack-quarterturn-1303-passive/worker/receipt.json\",\"mode\":\"0o644\",\"priorManifestGit\":\"fe7d6b5098eb0b5bfcaca8d964c9f21acdf81c58\",\"priorMember\":\"offline-cg-result-pack-w5-default-off-1303-passive/worker/receipt.json\",\"sha256\":\"65b8484599bdd4dea5f9d4d2e554700efa7d2109e0a42ae05a4687038fcc3fd6\"}}")
ultimate=tmp/'w5-default-off-1303-native-actual-archive.json'
assert hashlib.sha1(f'blob {ultimate.stat().st_size}\0'.encode()+ultimate.read_bytes()).hexdigest()=='fe7d6b5098eb0b5bfcaca8d964c9f21acdf81c58'
oldArc=json.loads(ultimate.read_bytes())
src='7fbb0ac2030a53a36052f594c5d1fcc62d0485fe9f94f49fdd611e9d93632795'
files=[];aliases={};raws={}
for m in ('historical','p0','active','passive'):
 o=tmp/('offline-cg-result-pack-opening-pair-private-1314-v3-'+m);a=tmp/('offline-cg-result-pack-opening-drawing-six-1309-v2-'+m);v=tmp/('offline-cg-pack-opening-pair-private-1314-v3-'+m+'.verify.json')
 r=json.loads(v.read_bytes());u=json.loads((o/'supervisor.json').read_bytes());assert r['terminal']=='OPENING_PAIR_1314_V3_RAW4_BYTE_EXACT_ONLY' and r['sourceInventory']['sha256']==src and u['terminal']=='OFFLINE_CG_DIAGNOSTIC_PASS_ONLY' and u['sourceAfter']['sha256']==src and u['workerExit']=={'code':0,'signal':None,'interrupted':None}
 expected={'manifest.json','supervisor.json','worker.log','worker/receipt.json','worker/offline-diagnostic.glb','worker/trace.jsonl'}
 assert {f.relative_to(o).as_posix()for f in o.rglob('*')if f.is_file()}==expected
 for n in ('worker/receipt.json','worker/offline-diagnostic.glb'):
  # Exact direct chunk comparison without duplicate multi-MB allocations.
  priorFile=a/n;newFile=o/n
  assert priorFile.stat().st_size==newFile.stat().st_size
  hh=hashlib.sha256();count=0
  with priorFile.open('rb')as fa,newFile.open('rb')as fb:
   while x:=fa.read(1048576):
    y=fb.read(1048576);assert x==y;hh.update(y);count+=len(y)
   assert not fb.read(1)
  assert count==newFile.stat().st_size
  if n.endswith('.glb'):
   alias=PIN['prior1309RawAliases'][m];target=P(alias['literalTarget'])
   assert priorFile.is_symlink() and priorFile.resolve(strict=True)==target and target.is_file() and not target.is_symlink() and target.stat().st_size==count
  else:assert not priorFile.is_symlink()
  sh=hh.hexdigest();q=priorFile.relative_to(tmp).as_posix();k=newFile.relative_to(tmp).as_posix();z=PRIOR[q]
  assert z['sha256']==sh and z['bytes']==count and sh==PIN['prior1309Raw4'][m][n]
  w=oldArc['files'][z['priorMember']];assert w['bytes']==count and w['sha256']==sh
  aliases[k]={'immediatePriorManifestGit':'fe683140acdd42e8dc7430c53cb43d15288082b6','immediatePriorMember':q,'priorManifestGit':z['priorManifestGit'],'priorMember':z['priorMember'],'bytes':count,'sha256':sh,'mode':oct(stat.S_IMODE((o/n).stat().st_mode)),'directActualByteComparison':True}
 raws[m]={'raw':r['rawSHA'],'receipt':r['workerReceiptSHA']}
 files.extend(f for f in o.rglob('*')if f.is_file() and f.relative_to(tmp).as_posix()not in aliases)
 files.extend(tmp/('offline-cg-pack-opening-pair-private-1314-v3-'+m+s)for s in ('.log','.manifest.json','.verify.json'))
# Preserve original resource holds and exact mixed runner actual drivers.
required=['opening-pair-private-1314-v3-native-prepare-actual.log','opening-pair-private-1314-v3-native-pure-driver.log','opening-pair-private-1314-v3-native-pure-driver-resume.log','opening-pair-private-1314-v3-native-pure-driver-resume2.log','opening-pair-private-1314-v3-native-historical-driver.log','opening-pair-private-1314-v3-native-historical-driver-resume.log','opening-pair-private-1314-v3-native-p0-driver.log','opening-pair-private-1314-v3-native-mem-v2-p0-driver.log','opening-pair-private-1314-v3-native-mem-v2-active-driver.log','opening-pair-private-1314-v3-native-mem-v3-active-driver.log','opening-pair-private-1314-v3-native-mem-v3-passive-driver.log','offline-cg-opening-pair-private-1314-v3-pure.log']
files.extend(tmp/n for n in required)
files.extend(sorted(tmp.glob('opening-pair-private-1314-v3-native-*.log')))
prefix='opening-pair-private-ui-1314-v3'
files.extend(tmp/(prefix+s) for s in ('-stage.json','-target.json','-target.log','-target-resource-first-hold.json','-app-tsc.json','-app-tsc.log','-node-tsc.json','-node-tsc.log','-full.json','-full.log','-build-off.json','-build-off.log','-build-off-resource-first-hold.json','-build-on.json','-build-on.log','-build-conflict.json','-build-conflict.log'))
files.extend(tmp/n for n in ('opening-pair-private-ui-1314-full.json','opening-pair-private-ui-1314-full.log','opening-pair-private-zip-actual-1314-v3-actual.json','opening-pair-private-zip-actual-1314-v3-actual.log','opening-pair-private-zip-actual-1314-v3-actual-resource-first-hold.json','opening-pair-private-zip-actual-1314-v3-stage.json','opening-pair-private-zip-actual-1314-v3-compare.json','opening-pair-private-zip-actual-1314-v3-compare.log','opening-1314-v3-off-build-exact-alias-retention.json'))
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
r={'terminal':'OPENING_PAIR_PRIVATE_1314_V3_RAW4_EXACT_ACTUAL_ARCHIVE_ONLY','source':[1314,src],'members':rows,'aliases':aliases,'raws':raws,'archiveBytes':len(arc),'archiveSHA':H(arc),'format':'USTAR sorted logical /tmp paths, original mode, mtime0 uid/gid0; zstd-3-T1; roundtrip exact all member SHA/mode','parts':parts,'priorV2FullHoldPreregGit':'c8146c68b1b1a0223682d67869c599cecfb15f3c','memoryV2PreregGit':'a75126fbeaf43d500cbec1f9cdc6406d7655943a','memoryV3PreregGit':'c49bffba615d780b97cd17d419f33b8f636e6141','rendererAdmission':False,'videoAdmission':False,'packageAdmission':False,'browserAdmission':False,'activation':False}
print('MANIFEST_JSON:'+json.dumps(r,sort_keys=True),flush=True)
for line in sys.stdin:
 line=line.strip()
 if line=='quit':break
 start=int(line);print('PART_CHUNK:'+base64.b64encode(arc[start:start+36000]).decode(),flush=True)
