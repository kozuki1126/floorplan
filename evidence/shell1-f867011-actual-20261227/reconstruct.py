"""SHELL1 df78 exact raw archive reconstruction, read-only.
Usage: python -B reconstruct.py MANIFEST_JSON WORKSPACE_ROOT [part index]
Without index prints verification receipt; with index prints base64 part.
No local archive or split files written. Python 3.12.16 / zlib1.4 used originally.
"""
from pathlib import Path
import sys,io,tarfile,gzip,hashlib,json,base64,stat,zlib
m=json.loads(Path(sys.argv[1]).read_text());W=Path(sys.argv[2])
H=lambda b:hashlib.sha256(b).hexdigest()
ns=sorted(m['files']);assert len(ns)==33
assert m['sha256']=='3c6c1a2771afde15f25bb38e5e253d0606afb15d2184f2589db90c94361ffcb8'
assert m['bytes']==1509617
b=io.BytesIO()
with tarfile.open(fileobj=b,mode='w',format=tarfile.PAX_FORMAT) as t:
 for n in ns:
  p=W/n;raw=p.read_bytes();s=p.stat();meta=m['files'][n]
  assert len(raw)==meta['bytes'] and H(raw)==meta['sha256'] and stat.S_IMODE(s.st_mode)==meta['mode'],n
  z=tarfile.TarInfo(n);z.size=len(raw);z.mode=meta['mode'];z.mtime=0;z.uid=z.gid=0
  t.addfile(z,io.BytesIO(raw))
raw=gzip.compress(b.getvalue(),compresslevel=9,mtime=0)
assert len(raw)==m['bytes'] and H(raw)==m['sha256'],'runtime or input drift; use remote exact parts instead'
with tarfile.open(fileobj=io.BytesIO(raw),mode='r:gz') as t:
 assert t.getnames()==ns
 for n in ns:
  assert H(t.extractfile(n).read())==m['files'][n]['sha256'] and t.getmember(n).mode==m['files'][n]['mode'],n
for part in m['parts']:
 i=part['offset'];z=raw[i:i+part['bytes']]
 assert H(z)==part['sha256'] and hashlib.sha1(b'blob '+str(len(z)).encode()+b'\0'+z).hexdigest()==part['gitBlob']
if len(sys.argv)==4:
 part=m['parts'][int(sys.argv[3])];i=part['offset'];print(base64.b64encode(raw[i:i+part['bytes']]).decode())
else:
 print(json.dumps({'verified':True,'archiveSha256':H(raw),'bytes':len(raw),'members':len(ns),'parts':len(m['parts']),'python':sys.version,'zlib':zlib.ZLIB_RUNTIME_VERSION}))
