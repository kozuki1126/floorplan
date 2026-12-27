#!/usr/bin/env python3
"""Restore exact first L HOLD originals from verified binary parts, no re-run."""
import pathlib,hashlib,json,zipfile,io,sys
root=pathlib.Path(sys.argv[1]);out=pathlib.Path(sys.argv[2]);assert not out.exists()
m=json.loads((root/'CAS-manifest.json').read_text());sha=lambda b:hashlib.sha256(b).hexdigest()
parts=[]
for row in m['parts']:
 b=(root/row['name']).read_bytes();assert len(b)==row['bytes'] and sha(b)==row['sha256']
 assert hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()==row['gitBlob'];parts.append(b)
blob=b''.join(parts);assert len(blob)==m['archiveBytes'] and sha(blob)==m['archiveSha256']
out.mkdir()
with zipfile.ZipFile(io.BytesIO(blob))as z:
 for path,d in m['paths'].items():
  p=out/path;assert p.resolve().is_relative_to(out.resolve());p.parent.mkdir(exist_ok=True,parents=True)
  b=z.read(d['object']);assert len(b)==d['bytes'] and sha(b)==d['sha256'];p.write_bytes(b)
print('restored',len(m['paths']),'paths exact')
