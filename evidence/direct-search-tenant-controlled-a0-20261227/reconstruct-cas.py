#!/usr/bin/env python3
"""Verify and materialize exact stored bytes of the tenant-controlled A0 CAS.
Default verify-only. 40 raw paths -> 11 exact objects. Source/build untouched.
Use the archived manifest bytes (Git e706c7f40b960c8a64deff98798f3d69926ad8cd).
"""
import argparse,gzip,hashlib,json,os,sys,zlib
from pathlib import Path
MANIFEST_GIT='e706c7f40b960c8a64deff98798f3d69926ad8cd'
MANIFEST_SHA='d300d043cbfc9b09448a82cccb55a0617c1b22476523a466dcb5d328313004fe'
PREFIX='evidence/direct-search-tenant-controlled-a0-20261227'
H=lambda b:hashlib.sha256(b).hexdigest()
def G(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def strict_rel(s):
 p=Path(s);assert not p.is_absolute()and not '..' in p.parts and p.parts;return p
def write_exact(path,b):
 if path.exists():
  assert path.is_file()and not path.is_symlink()and path.read_bytes()==b,('occupied-different-path',str(path));return False
 assert not path.is_symlink();path.parent.mkdir(parents=True,exist_ok=True)
 with path.open('xb')as f:f.write(b)
 assert path.read_bytes()==b;return True
def main():
 p=argparse.ArgumentParser();p.add_argument('--workspace',type=Path,required=True);p.add_argument('--manifest',type=Path,required=True);p.add_argument('--raw',type=Path,required=True);p.add_argument('--materialize-root',type=Path);a=p.parse_args()
 w=a.workspace.resolve();raw=a.raw.resolve();assert raw.parent==w and raw.name=='catalog-direct-search-A0-tenant-controlled-repro-1440';manifest=a.manifest.read_bytes();assert H(manifest)==MANIFEST_SHA and G(manifest)==MANIFEST_GIT
 m=json.loads(manifest);assert len(m['paths'])==40 and len(m['objects'])==11
 actual={str(x.relative_to(raw))for x in raw.rglob('*')if x.is_file()};assert actual==set(m['paths'])
 objects={};decoded={};entries=[]
 for digest,o in m['objects'].items():
  b=(raw/strict_rel(o['path'])).read_bytes();assert H(b)==digest
  # Explicit gzip level used by Python gzip.compress default at archival time.
  # CPython 3.12.16 / zlib 1.4 in original executor; exact expected SHA guards
  # any codec/platform difference, not an approximate compressor substitution.
  stored=gzip.compress(b,compresslevel=9,mtime=0)if o['encoding']=='gzip'else b
  assert o['encoding']in('gzip','raw')and len(stored)==o['storedBytes']and H(stored)==o['storedSha256']and G(stored)==o['git']==o['expectedGit'],('stored-object-mismatch',o['path'])
  z=gzip.decompress(stored)if o['encoding']=='gzip'else stored;assert z==b;decoded[digest]=z
  name='objects/'+digest+('.gz'if o['encoding']=='gzip'else '.png');objects[name]=stored;entries.append({'path':PREFIX+'/'+name,'mode':'100644','type':'blob','sha':o['git']})
 for rel,info in m['paths'].items():
  b=(raw/strict_rel(rel)).read_bytes();assert b==decoded[info['sha256']]and len(b)==info['bytes']
 entries.append({'path':PREFIX+'/manifest.json','mode':'100644','type':'blob','sha':MANIFEST_GIT})
 objects['manifest.json']=manifest
 written=0
 if a.materialize_root:
  root=a.materialize_root.resolve()
  # Root writes only our normalized evidence prefix. Never alter QA raw,
  # sources, dist or existing differing evidence files.
  assert root==w/'floorplan-recovered-repo' or root.parent==w and root.name.startswith('direct-search-evidence-')
  dest=root/PREFIX;assert not dest.is_symlink()
  for rel,b in objects.items():written+=write_exact(dest/strict_rel(rel),b)
 result={'scope':'Exact CAS local restoration verification; no remote binary readback assertion. Source/build/QA raw unchanged.','manifestGit':MANIFEST_GIT,'rawPaths':40,'objects':11,'logicalRawBytes':sum(v['bytes']for v in m['paths'].values()),'uniqueRawBytes':sum(len(b)for b in decoded.values()),'storedObjectBytes':sum(len(b)for n,b in objects.items()if n!='manifest.json'),'verifiedAllRawAndStoredBytes':True,'python':sys.version.split()[0],'zlib':zlib.ZLIB_RUNTIME_VERSION,'materializedNewFiles':written,'entries':sorted(entries,key=lambda x:x['path'])}
 print(json.dumps(result,ensure_ascii=False,indent=2))
if __name__=='__main__':main()
