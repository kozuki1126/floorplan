#!/usr/bin/env python3
"""Restore exactly W1 source and probe evidence, no re-export or render."""
import hashlib,io,json,pathlib,subprocess,sys,zipfile
repo=pathlib.Path(sys.argv[1]).resolve();ref='3a9b0ad9ef07f85c6a00b7bccea070c4a157323f'
def show(p):return subprocess.check_output(['git','-C',str(repo),'show',ref+':'+p])
def sha(b):return hashlib.sha256(b).hexdigest()
def verify(b,h,n=None):
 assert sha(b)==h,(sha(b),h)
 if n is not None:assert len(b)==n
 return b
def archive(prefix,subfolder,expected_sha,expected_bytes):
 m=json.loads(show(prefix+'CAS-manifest.json'));assert m['sha256']==expected_sha and m['bytes']==expected_bytes
 return zipfile.ZipFile(io.BytesIO(verify(b''.join(verify(show(prefix+subfolder+p['filename']),p['sha256'],p['bytes'])for p in m['parts']),expected_sha,expected_bytes)))
entry=archive('evidence/fictional-entry-authority-20261227/','parts/','6a7a9a97afbbf52431fa08ff7836207b1ec8483afa49d2d5eb07b79f426225a7',3334947)
w1=archive('evidence/fictional-cafe-W1-actual-20261227/','parts/','60b4c63a0a8e2ffae28169eeb525525bedaf490a63e166540fd56b1b302c24b4',2558099)
corrected=verify(entry.read('B/exported.glb'),'b24f5a736fa99691cc914ab06ec4eec784a7ad4e293b0f47da8daf4ab42e260a',10995044)
def find_sha(z,h):
 rows=[i for i in z.infolist()if not i.is_dir()and i.filename.endswith('.json')and i.file_size<=2*1024*1024]
 for i in rows:
  b=z.read(i)
  if sha(b)==h:return b
 return None
raw_sha='ee4bc13ae9d6b50a60a7fb0672c6869b7431007a33883d04d02ada3246f6d975'
raw=next((v for z in (entry,w1)if (v:=find_sha(z,raw_sha))is not None),None);assert raw is not None,('raw receipt absent',entry.namelist(),w1.namelist())
matches=[]
for i in w1.infolist():
 if not i.is_dir()and i.filename.endswith('.json')and i.file_size<=2*1024*1024:
  b=w1.read(i)
  try:m=json.loads(b);h=m.get('header',{});probe=h.get('cameraBvh',{})
  except Exception:continue
  if h.get('glbSHA')==sha(corrected)and probe.get('segments')==520 and probe.get('nearFrustumProbes')==2610 and probe.get('meshTriangles')==186976:matches.append((i.filename,b,h))
assert len(matches)==1,('old W1 receipt',[(x[0],sha(x[1]))for x in matches],w1.namelist())
name,receipt,header=matches[0];assert header['rawReceiptSHA']==sha(raw)
native=verify(show('evidence/fictional-store-audit-20261227/cafe.floorplan.json'),'e95789f17a4b1c99762decba0dc460683cb89130fa88758569343e4a370fd2b7')
assert header['projectSHA']==sha(native),header['projectSHA']
out=pathlib.Path('/tmp/W5-camera-static-lineage');out.mkdir(exist_ok=True)
files={'W1-corrected.glb':corrected,'W1-raw-receipt.json':raw,'W1-walkthrough-receipt.json':receipt,'cafe-native.floorplan.json':native}
for name,b in files.items():
 path=out/name
 if path.exists():assert path.read_bytes()==b
 else:
  with path.open('xb')as f:f.write(b)
print(json.dumps({'scope':'exact archived originals; no re-export','files':{k:{'sha256':sha(v),'bytes':len(v)}for k,v in files.items()},'historicalCameraBvh':header['cameraBvh'],'historicalSourceFingerprint':header.get('sourceFingerprint'),'historicalPathRecipeSHA':header.get('pathRecipeSHA')},indent=2))
