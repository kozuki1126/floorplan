#!/usr/bin/env python3
"""Restore exact archived SEED albedo aliases after extracting both USTARs.
Usage: python restore-aliases.py manifest.json restore-root
Archive members are rooted at restore-root/tmp/..., never overwrite mismatches.
"""
import json,sys,pathlib,hashlib,struct,zlib,base64,os
M=json.loads(pathlib.Path(sys.argv[1]).read_text());R=pathlib.Path(sys.argv[2]).resolve()
def sha(b):return hashlib.sha256(b).hexdigest()
def safe(name):
 p=pathlib.PurePosixPath(name.lstrip('/'));assert p.parts and '..' not in p.parts and p.parts[0]=='tmp'
 q=R.joinpath(*p.parts);assert q.resolve().is_relative_to(R) and not q.is_symlink();return q
def chunks(b):
 assert b[:8]==b'\x89PNG\r\n\x1a\n';i=8;out=[]
 while i<len(b):
  n,t=struct.unpack_from('>I4s',b,i);x=b[i:i+12+n];assert len(x)==12+n and zlib.crc32(x[4:-4])==struct.unpack('>I',x[-4:])[0]
  out.append(x);i+=12+n
 assert i==len(b) and out[-1][4:8]==b'IEND';return out
for a in M['aliases']:
 base=safe(a['sourceArchiveMember']);b=base.read_bytes()
 if a['kind']=='PNG_EXACT_CHUNK_RECONSTRUCTION':
  assert sha(b)==a['sourceSha256'];q=chunks(b)
  for r in a['replaceChunks']:
   i=r['chunkIndexZeroBased'];assert sha(q[i])==r['oldChunkSha256'];q[i]=base64.b64decode(r['replacementBase64'],validate=True);assert sha(q[i])==r['newChunkSha256']
  b=b[:8]+b''.join(q);chunks(b)
 else:assert a['kind']=='SAME_ARCHIVE_EXACT_COPY'
 assert len(b)==a['bytes'] and sha(b)==a['sha256']
 target=safe(a['path']);target.parent.mkdir(parents=True,exist_ok=True)
 if target.exists():assert target.read_bytes()==b
 else:
  with target.open('xb') as f:f.write(b)
  target.chmod(int(a['modeOctal'],8));os.utime(target,ns=(a['originalMtimeNs'],a['originalMtimeNs']))
 assert target.read_bytes()==b
print('all exact alias restorations verified')
