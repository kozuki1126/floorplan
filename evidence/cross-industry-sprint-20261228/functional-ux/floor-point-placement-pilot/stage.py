#!/usr/bin/env python3
"""Exact isolated fictional catalog stage. No runtime/tests/build. Root explicit grant only."""
import argparse,hashlib,json,os,pathlib,shutil
from pathlib import Path
BASE=Path('/tmp/offline-cg-source-package-combined-dormant-1264')
DEST=Path('/tmp/offline-cg-source-package-floor-placement-1266')
SOURCE_OLD=(1264,'4b94dfe83d46832f75f29e3f2df0d400a288dfcecd29155d75ffa8c82d03029f')
SOURCE_NEW=(1266,'b2779978b471ac37dd8b09245021610aa64da6edda7401833089469307325eaa')
ASSETS_OLD=(289,'fd023bbedf03b35838c2cb157f1afb958f53f4a5b2b55bc79ffffab86657ab5d')
ASSETS_NEW=ASSETS_OLD
PUBLIC=(7,'9dd498328f5ea0157149cd8b4a7de7255a5fd092ebca9bea891ddbca86dd35fe')
SCRIPTS=(54,'40be8febb5dc0b7506741bbb06f79494b0bcf7561a5dc141c0512af1d11b1791')
PATCH=json.loads(r'''{"src/lib/floorPointPlacementIntentV1.ts":{"pre":null,"post":[12337,"bf640184f2db11a7d3c92a2ea8af1ad6123453b8a9872f70ce170bea2a7c62df"],"gitSHA":"fbd4bbe97bf28d538c56da2905ffdf857ff84f6b"},"src/lib/floorPointPlacementIntentV1.test.ts":{"pre":null,"post":[8546,"1fdcb2974b7264ef36dc793cfdef87191e766ba40cfc87f218013540a645d402"],"gitSHA":"257517fbddeb89032375b0b74cc754f858fc9063"}}''')
def rec(b):return (len(b),hashlib.sha256(b).hexdigest())
def gid(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def inv(root,group,strict=False):
 out={}
 for p in (root/group).rglob('*'):
  if strict:assert not p.is_symlink(),str(p)
  if p.is_file():out[p.relative_to(root).as_posix()]=rec(p.read_bytes())
 return out
def pin(rows):return len(rows),hashlib.sha256(''.join(f'{p}\0{n}\0{h}\n'for p,(n,h)in sorted(rows.items())).encode()).hexdigest()
def allbase():
 assert BASE.resolve()==BASE and BASE.is_dir() and not BASE.is_symlink()
 src=inv(BASE,'src',True);assets=inv(BASE,'assets');public=inv(BASE,'public');scripts=inv(BASE,'scripts',True)
 assert pin(src)==SOURCE_OLD and pin(assets)==ASSETS_OLD and pin(public)==PUBLIC and pin(scripts)==SCRIPTS
 return src,assets,public,scripts
def expected(base):
 ss,aa,pp,tt=base
 src=dict(ss);assets=dict(aa)
 for key,row in PATCH.items():
  if key=='vite.config.ts':
   assert rec((BASE/key).read_bytes())==tuple(row['pre']);continue
  m=src if key.startswith('src/')else assets
  prior=tuple(row['pre'])if row['pre']is not None else None
  assert m.get(key)==prior,key
  m[key]=tuple(row['post'])
 assert pin(src)==SOURCE_NEW and pin(assets)==ASSETS_NEW
 return src,assets,pp,tt
def payload(path):
 assert path.is_dir() and path.resolve()==path and not path.is_symlink()
 out={}
 for p in path.rglob('*'):
  assert not p.is_symlink(),str(p)
  if p.is_file():out[p.relative_to(path).as_posix()]=p.read_bytes()
 assert set(out)==set(PATCH),(set(out)-set(PATCH),set(PATCH)-set(out))
 for key,b in out.items():assert rec(b)==tuple(PATCH[key]['post']) and gid(b)==PATCH[key]['gitSHA'],key
 return out
def clonefile(src,dst):
 # Shared files are read-only inputs; new/changed candidate paths are separately written.
 try:os.link(src,dst)
 except OSError:shutil.copy2(src,dst)
 return dst
def stage_apply(raw,base):
 assert not os.path.lexists(DEST)
 DEST.mkdir()
 # Candidate source/script directory entries are private. Unchanged source bytes linked,
 # changed bytes are always detached (unlink candidate link, create fresh regular file).
 for k in ['src','scripts']:shutil.copytree(BASE/k,DEST/k,copy_function=clonefile)
 for k in ['README.md','index.html','package.json','package-lock.json','tsconfig.app.json','tsconfig.node.json','tsconfig.json','vite.config.ts']:
  shutil.copy2(BASE/k,DEST/k)
 for k in ['artifacts','docs','evidence','node_modules','public']:
  os.symlink((BASE/k).resolve(),DEST/k,target_is_directory=True)
 # Do not copy 209MB base assets and do not add files through a shared symlink.
 # Real private directory tree with read-only source file symlinks and new raw JSON copies.
 (DEST/'assets').mkdir()
 for key in sorted(base[1]):
  source=(BASE/key).resolve();assert source.is_file()
  target=DEST/key;target.parent.mkdir(parents=True,exist_ok=True);os.symlink(source,target)
 for key,b in raw.items():
  target=DEST/key;target.parent.mkdir(parents=True,exist_ok=True)
  if target.exists():
   assert (key.startswith('src/') or key=='vite.config.ts') and PATCH[key]['pre']is not None and target.is_file() and not target.is_symlink()
   assert rec(target.read_bytes())==tuple(PATCH[key]['pre']);target.unlink()
  with target.open('xb')as f:f.write(b)
 assert not (DEST/'dist').exists()
def verify(base):
 want=expected(base);assert DEST.resolve()==DEST and DEST.is_dir()and not DEST.is_symlink()
 actual=(inv(DEST,'src',True),inv(DEST,'assets'),inv(DEST,'public'),inv(DEST,'scripts',True))
 assert actual==want
 for key,row in PATCH.items():
  p=DEST/key;assert p.is_file()and not p.is_symlink()and p.stat().st_nlink==1
  assert rec(p.read_bytes())==tuple(row['post'])and gid(p.read_bytes())==row['gitSHA']
 for key in base[1]:
  p=DEST/key;assert p.is_symlink()and p.resolve()==(BASE/key).resolve()
 for k in ['README.md','index.html','package.json','package-lock.json','tsconfig.app.json','tsconfig.node.json','tsconfig.json','vite.config.ts']:
  if k not in PATCH:assert (BASE/k).read_bytes()==(DEST/k).read_bytes()
  else:assert rec((BASE/k).read_bytes())==tuple(PATCH[k]['pre'])
 assert allbase()==base
 return {'terminal':'FLOOR_POINT_PLACEMENT_PRIVATE_SOURCE_EXACT_ONLY','baseSource':SOURCE_OLD,'candidateSource':SOURCE_NEW,'baseAssets':ASSETS_OLD,'candidateAssets':ASSETS_NEW,'public':PUBLIC,'scripts':SCRIPTS,'sourceAndAssetsExact':True,'sourcePayloadCount':2,'nativePayloadCount':0,'candidatePath':str(DEST),'ordinaryImportRouteUnchanged':True,'runtimeAdmission':False}
def main():
 p=argparse.ArgumentParser();p.add_argument('mode',choices=['dry','apply','verify']);p.add_argument('--payload',type=Path);a=p.parse_args()
 base=allbase();want=expected(base)
 if a.mode=='verify':print(json.dumps(verify(base),indent=2));return
 assert a.payload is not None and not os.path.lexists(DEST)
 raw=payload(a.payload)
 if a.mode=='dry':
  assert allbase()==base
  print(json.dumps({'terminal':'FICTIONAL_CATALOG_SOURCE_STAGE_DRY_ONLY','baseSource':SOURCE_OLD,'virtualSource':SOURCE_NEW,'virtualAssets':ASSETS_NEW,'payloadExact':len(raw),'noWrites':True},indent=2));return
 stage_apply(raw,base);print(json.dumps(verify(base),indent=2))
if __name__=='__main__':main()
