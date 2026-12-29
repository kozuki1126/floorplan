#!/usr/bin/env python3
"""Restore only immutable Git archives and exact runtime inputs; no render."""
import hashlib,json,subprocess,tarfile,io,sys
from pathlib import Path as P
repo=P(sys.argv[1]).resolve();commit='a38b6210cc023e87990c640d1ae7da37d8535aa8';tmp=P('/tmp');E='evidence/'
def git(path):return subprocess.check_output(['git','-C',str(repo),'show',commit+':'+path])
def sha(b):return hashlib.sha256(b).hexdigest()
def save(path,b):
 p=tmp/path;p.parent.mkdir(parents=True,exist_ok=True)
 if p.exists():assert p.read_bytes()==b,str(p)
 else:p.write_bytes(b)
def copy(src,dst):save(dst,git(E+src))
def archive(d,manifest,parts,expected,name,rows):
 blob=b''.join(git(E+d+'/'+f)for f in parts);assert sha(blob)==expected,'archive SHA';save(name,blob)
 with tarfile.open(fileobj=io.BytesIO(blob),mode='r:gz') as t:
  m={x.name.removeprefix('./'):x for x in t.getmembers() if x.isfile()}
  for x in rows:
   path=x.get('path',x.get('name'));key=path.removeprefix('./')
   if key not in m:continue
   raw=t.extractfile(m[key]).read();assert len(raw)==x['bytes'] and sha(raw)==x['sha256'],key
   assert not P(key).is_absolute() and '..' not in P(key).parts
   save(key,raw)
  print('restored archive',d,len(m),flush=True)
d='atelier-facility-xfx6-cg-actual-v1';m=json.loads(git(E+d+'/manifest.json'))
archive(d,m,[f'archive.part{i:03}.bin' for i in range(6)],'06f7f0bc14be15338d43e28404bfdaeabf0aee20e712fefece52f9f994675ee4',d+'-exact-original.tar.gz',m['actual'])
d='atelier-facility-xfx6-native-and-cg-prereg-v2';m=json.loads(git(E+d+'/native-b-a1-archive-local.json'));archive(d,m,[f'native-b-a1-archive-part{i}.bin' for i in range(5)],m['sha256'],P(m['archive']).name,m['files'])
for f in ['render.py','audit.py','run.sh','PREREG.md','pins.txt','native-b-a1-archive-local.json']:copy(d+'/'+f,'atelier-facility-xfx6-cg-source-v1/'+f)
d='atelier-xfx6-sampling96-source-v1'
for f in ['derive.py','render.py','audit.py','run.py','roi-freeze.json','pins.txt','PREREG.md','README.md']:copy(d+'/'+f,d+'/'+f)
d='atelier-facility-xfx6-source-v1'
for f in ['RENDER-PREREG.json','candidate-private-native-v2.floorplan.json','actual-v2.json']:copy(d+'/'+f,d+'/'+f)
d='atelier-garment-cg1-source'
for f in ['mesh-data.json','mesh-audit.json','actual.json']:copy(d+'/'+f,d+'/'+f)
copy('atelier-facility-reference-v1-20261228/same-camera/render-facility-same-camera.py','atelier-facility-raw-source/render-facility-same-camera.py')
copy('atelier-facility-reference-v1-20261228/visual-actual/receipt.json','atelier-facility-same-camera-actual/receipt.json')
copy('w5-camera-static-lineage-prereg/static-bvh-probe.py','W5-camera-static-lineage/static-bvh-probe.py')
copy('atelier-tenant-facility-garment-cross-source/atelier-facility-garment-reuse-source/actual-v2.json','atelier-facility-garment-reuse-source/actual-v2.json')
p=tmp/'atelier-xfx6-sampling96-source-v1/pins.txt';fail=[]
for line in p.read_text().splitlines():
 h,path=line.split('  ',1);p2=P(path)
 if not p2.is_file() or sha(p2.read_bytes())!=h:fail.append({'path':path,'sha256':h,'exists':p2.is_file()})
print(json.dumps({'terminal':'PASS_EXACT_RESTORED_SOURCE_RUNTIME_PINS_NO_RENDER' if not fail else 'HOLD_RESTORE_PINS','count':len(p.read_text().splitlines()),'failures':fail},indent=2));sys.exit(bool(fail))
