#!/usr/bin/env python3
"""Verify/materialize latest direct-search A0 + controlled triad + positive CAS.
Default is read-only verification. Stored objects dedup by exact stored SHA;
preserve each separate original manifest and every original raw path.
"""
import argparse,gzip,hashlib,json,sys,zlib
from pathlib import Path
PREFIX='evidence/direct-search-bl022-clearance-20261227'
SPECS={
 'A0-controlled-manifest.json':{'git':'65197e61713384add22ed360fe3a01cbafb6487a','sha256':'eae5d55bf7fea18dd1cfecc4160baecabf0edea9d28434393f4caed99c6ebeb2','raw':'catalog-direct-search-A0-bl022-clearance-controlled-repro-1440','paths':40,'objects':11},
 'controlled-triad-manifest.json':{'git':'f52f79b8e53c9c5b0271ef0a312978ef18447983','sha256':'ab1177ef3e618134097aa059d591f23d89872c90dcdb67550e24348ff0c16a59','raw':'catalog-direct-search-bl022-clearance-controlled-triad-1440','paths':40,'objects':12},
 'positive-ui-manifest.json':{'git':'16aa9fbb945717e3f3f96bc5f0092e16492be9a2','sha256':'88abb50c912536bc484f41ad6bc5ca63e134811903a18c9ea6544e9403e3ab32','raw':'catalog-direct-search-bl022-clearance-positive-ui-1440','paths':142,'objects':74}}
H=lambda b:hashlib.sha256(b).hexdigest()
def G(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def strict_rel(s):
 p=Path(s);assert not p.is_absolute()and '..'not in p.parts and p.parts;return p
def write_exact(p,b):
 if p.exists():
  assert p.is_file()and not p.is_symlink()and p.read_bytes()==b,('occupied-different-path',str(p));return False
 assert not p.is_symlink();p.parent.mkdir(parents=True,exist_ok=True)
 with p.open('xb')as f:f.write(b)
 assert p.read_bytes()==b;return True
def main():
 p=argparse.ArgumentParser();p.add_argument('--workspace',type=Path,required=True);p.add_argument('--manifest-dir',type=Path,required=True);p.add_argument('--materialize-root',type=Path);a=p.parse_args();w=a.workspace.resolve();md=a.manifest_dir.resolve()
 allstored={};objects={};entries={};receipts={}
 for name,spec in SPECS.items():
  manifest=(md/name).read_bytes();assert G(manifest)==spec['git']and H(manifest)==spec['sha256'];m=json.loads(manifest);assert len(m['paths'])==spec['paths']and len(m['objects'])==spec['objects']
  raw=w/spec['raw'];assert {str(x.relative_to(raw))for x in raw.rglob('*')if x.is_file()}==set(m['paths'])
  decoded={}
  for digest,o in m['objects'].items():
   b=(raw/strict_rel(o['path'])).read_bytes();assert H(b)==digest
   assert o['encoding']in('gzip','raw')
   # Python3.12.16/zlib1.4 original archive, explicit compression level9/mtime0.
   # Positive original .gz receipts are already stored raw by manifest; no double gzip.
   stored=gzip.compress(b,compresslevel=9,mtime=0)if o['encoding']=='gzip'else b
   assert len(stored)==o['storedBytes']and H(stored)==o['storedSha256']and G(stored)==o['git']==o['expectedGit']
   z=gzip.decompress(stored)if o['encoding']=='gzip'else stored;assert z==b;decoded[digest]=z
   dest='objects/'+o['storedSha256']+'.blob'
   if dest in allstored:assert allstored[dest]==stored and objects[dest]==o['git']
   allstored[dest]=stored;objects[dest]=o['git']
  for rel,v in m['paths'].items():
   b=(raw/strict_rel(rel)).read_bytes();assert b==decoded[v['sha256']]and len(b)==v['bytes']
  if name=='positive-ui-manifest.json':
   full=gzip.decompress((raw/'report-full.json.gz').read_bytes());assert H(full)==m['fullReportRawSHA']
  allstored[name]=manifest;objects[name]=spec['git'];receipts[name]={'paths':len(m['paths']),'objects':len(m['objects']),'logicalRawBytes':sum(v['bytes']for v in m['paths'].values()),'uniqueRawBytes':sum(len(v)for v in decoded.values())}
 for name,git in objects.items():entries[name]={'path':PREFIX+'/'+name,'mode':'100644','type':'blob','sha':git}
 written=0
 if a.materialize_root:
  root=a.materialize_root.resolve();assert root==w/'floorplan-recovered-repo'or root.parent==w and root.name.startswith('direct-search-evidence-')
  dest=root/PREFIX;assert not dest.is_symlink()
  for rel,b in allstored.items():written+=write_exact(dest/strict_rel(rel),b)
 print(json.dumps({'scope':'Three separate manifests and shared exact stored-byte CAS. Read-only verification unless authorized materialize-root. No raw/source/build modification.','receipts':receipts,'uniqueStoredObjects':len(objects)-len(SPECS),'storedObjectBytes':sum(len(v)for k,v in allstored.items()if k.startswith('objects/')),'materializedNewFiles':written,'python':sys.version.split()[0],'zlib':zlib.ZLIB_RUNTIME_VERSION,'entries':sorted(entries.values(),key=lambda x:x['path'])},ensure_ascii=False,indent=2))
if __name__=='__main__':main()
