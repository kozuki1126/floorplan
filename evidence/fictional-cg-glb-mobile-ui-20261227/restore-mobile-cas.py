"""Restore mobile UI evidence after fetching exact parts and desktop CAS restored directory. No browser/export."""
import argparse,hashlib,json,io,zipfile
from pathlib import Path
def sha(b):return hashlib.sha256(b).hexdigest()
def git(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
p=argparse.ArgumentParser()
for name in ['manifest','parts-dir','desktop-restore-root','out']:p.add_argument('--'+name,type=Path,required=True)
a=p.parse_args();m=json.loads(a.manifest.read_text());assert not a.out.exists()
parts=[]
for row in m['parts']:
 b=(a.parts_dir/('part-%03d.bin'%row['index'])).read_bytes();assert len(b)==row['bytes']and sha(b)==row['sha256']and git(b)==row['git'];parts.append(b)
raw=b''.join(parts);assert len(raw)==m['archiveBytes']and sha(raw)==m['archiveSHA256']and git(raw)==m['archiveGit']
with zipfile.ZipFile(io.BytesIO(raw))as z:
 decisions=json.loads(z.read('restore-map.json'));assert decisions['paths']==m['paths']and decisions['objects']==m['objects']and decisions['desktopCAS']==m['desktopCAS']
 data={}
 for name,row in m['paths'].items():
  if row['kind']=='object':b=z.read(row['object'])
  else:
   assert row['kind']=='desktop-cas-ref';d=(a.desktop_restore_root/row['desktopPath']).resolve();assert d.is_relative_to(a.desktop_restore_root.resolve());b=d.read_bytes()
  assert len(b)==row['bytes']and sha(b)==row['sha256']and git(b)==row['git'],name;data[name]=b
 for name,b in data.items():
  dest=(a.out/name).resolve();assert dest.is_relative_to(a.out.resolve());dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(b)
print('all mobile original paths restored byte exact',len(data))
