#!/usr/bin/env python3
"""Exact isolated fictional catalog stage. No runtime/tests/build. Root explicit grant only."""
import argparse,hashlib,json,os,pathlib,shutil
from pathlib import Path
BASE=Path('/tmp/offline-cg-source-package-floor-placement-1266')
DEST=Path('/tmp/offline-cg-source-package-floor-point-ui-v2-1271')
SOURCE_OLD=(1266,'b2779978b471ac37dd8b09245021610aa64da6edda7401833089469307325eaa')
SOURCE_NEW=(1271,'5d1c415c754247b6aae0c0fbecabd90b09c1816696526cbbf7e0d95ea1ea0c8f')
ASSETS_OLD=(289,'fd023bbedf03b35838c2cb157f1afb958f53f4a5b2b55bc79ffffab86657ab5d')
ASSETS_NEW=ASSETS_OLD
PUBLIC=(7,'9dd498328f5ea0157149cd8b4a7de7255a5fd092ebca9bea891ddbca86dd35fe')
SCRIPTS=(54,'40be8febb5dc0b7506741bbb06f79494b0bcf7561a5dc141c0512af1d11b1791')
PATCH=json.loads(r'''{"src/AppFloorPointPilot.test.tsx":{"pre":null,"post":[4545,"9f07b447b72077430e43bf7d6d07c118632f0717a4da1b10b3ba52fcc4d50715"],"gitSHA":"e8ad22411ed5164984e3c175f182b9cf756a3564"},"src/AppFloorPointPilot.tsx":{"pre":null,"post":[275399,"12a22518dea35ec44b0d7940ca8decdd2e1be2d0887b91441747b0082585dfae"],"gitSHA":"b3790f377fd6f67ee9eee742c03f1d03e450749b"},"src/components/Editor2DFloorPointPilot.tsx":{"pre":null,"post":[321989,"64f0fe5a3256456fc1107263a3ff32dd9597eac3210a93143fbc6e8d101df013"],"gitSHA":"7808f27166da73214d02a573d426bec12062feee"},"src/components/FloorPointPlacementPilotControls.tsx":{"pre":null,"post":[5253,"ddc194497582b3734f6be1c3330bb2386aeafe72e2de462aaee03242a8475a62"],"gitSHA":"08c7c06605cf1b9fca09b968472e8a5ec54bc777"},"src/components/InspectorFloorPointPilot.tsx":{"pre":null,"post":[214844,"7cb74f9533874b078287e7105ea9b98b126bdb344d40d7c22b86495563fb8ee1"],"gitSHA":"91576757726d1b5b4bf2a6a925066463165f82be"},"vite.config.ts":{"pre":[291,"d2d1dd00bb77530bd35d9ed685e8b1c46a10ba1f7ebe575f79dc64124eac4e98"],"post":[556,"8124c29d72112a015d1d02c6db8221bfba841a877058f9667f978155b0bfc9a5"],"gitSHA":"003f1e2316d8a5e7d36e4be3ecb5e0d2a3b8727a"}}''')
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
 return {'terminal':'FLOOR_POINT_UI_PRIVATE_SOURCE_EXACT_ONLY','baseSource':SOURCE_OLD,'candidateSource':SOURCE_NEW,'baseAssets':ASSETS_OLD,'candidateAssets':ASSETS_NEW,'public':PUBLIC,'scripts':SCRIPTS,'sourceAndAssetsExact':True,'sourcePayloadCount':5,'nativePayloadCount':0,'configPayloadCount':1,'candidatePath':str(DEST),'ordinaryImportRouteUnchanged':True,'runtimeAdmission':False}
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
