#!/usr/bin/env python3
"""Exact isolated fictional catalog stage. No runtime/tests/build. Root explicit grant only."""
import argparse,hashlib,json,os,pathlib,shutil
from pathlib import Path
BASE=Path('/tmp/offline-cg-source-package-combined-dormant-1264')
DEST=Path('/tmp/offline-cg-source-package-fictional-catalog-1268')
SOURCE_OLD=(1264,'4b94dfe83d46832f75f29e3f2df0d400a288dfcecd29155d75ffa8c82d03029f')
SOURCE_NEW=(1268,'b4f5076e6382496b145c31363fbd9c2ae8c4924eb8931d375778f405cb021619')
ASSETS_OLD=(289,'fd023bbedf03b35838c2cb157f1afb958f53f4a5b2b55bc79ffffab86657ab5d')
ASSETS_NEW=(301,'34ba6ef4ebdd1de247957e28ee116e575017f351dfac2ed9cb36fc0d51df1e28')
PUBLIC=(7,'9dd498328f5ea0157149cd8b4a7de7255a5fd092ebca9bea891ddbca86dd35fe')
SCRIPTS=(54,'40be8febb5dc0b7506741bbb06f79494b0bcf7561a5dc141c0512af1d11b1791')
PATCH=json.loads(r'''{"src/lib/fictionalProjectCatalog.ts":{"pre":null,"post":[18732,"ee134174d6615425b604f4f3e6d2704730f3e51e3e97e1d39f68147c1bcf7096"],"gitSHA":"4d4b925d9050e36a93958dd555982828f93d1ddd"},"src/lib/fictionalProjectCatalog.test.ts":{"pre":null,"post":[5130,"19ea48f7aad24c8fb4853e789fccd26e581fa1eb083d745c91fab30d3c407815"],"gitSHA":"1c49459d0e26138df21ca70a5ab4c224d7a106b6"},"src/components/FictionalProjectCatalogDetails.tsx":{"pre":null,"post":[2007,"e29f16782f707a043623917b53bf1af55255f466c14ab0885dea85300da1c79e"],"gitSHA":"17e8e89ab447dafe76a682ca11f46e89e88ef54e"},"src/components/FictionalProjectCatalogDetails.test.tsx":{"pre":null,"post":[4028,"71bed5888c5162908f8294432f01cef07c9be949d4e82b505f349b2be947566d"],"gitSHA":"1e35ffe4982a26585ea6c370263aa18138493677"},"src/components/ExportPanel.tsx":{"pre":[35916,"9e0666955065b6abe9a0cc7b79e31369b2a6e08ae3b6e3037bb3d411c8dac1c7"],"post":[37837,"71b9ef35644ca77fa8bc3c15ebbcbc51da862a4cc471a125b3277c00fbfb17b6"],"gitSHA":"c6c4d6ea727ad13939126da69f24c98f929fd35a"},"src/components/ExportPanelBusinessSamplesDisclosure.css":{"pre":[956,"d7501584d6046a270dcb2a04ae87e629078537687780951f06f18640ecca4d1d"],"post":[1861,"a2ca9bea6a5566e300eda854f2607e9a8d52d9c392f23f9b48438455f897d4f7"],"gitSHA":"2c71f6527cc8cd8c11751cda23e9f86188e94eee"},"assets/samples/fictional-projects/cafe-original.floorplan.json":{"pre":null,"post":[44379,"e95789f17a4b1c99762decba0dc460683cb89130fa88758569343e4a370fd2b7"],"gitSHA":"08720fcc24e9f986c2f97dfe085a07c21daee7e1"},"assets/samples/fictional-projects/yoru-original.floorplan.json":{"pre":null,"post":[38226,"c40c6c344e23c54cff0207fbbe0b6d6fed4999a246d0d909848c86a699f62ad8"],"gitSHA":"304435bc1926646317f9b20b6770f8506897cd1d"},"assets/samples/fictional-projects/mugi-original.floorplan.json":{"pre":null,"post":[38314,"4817aac8ebdeb3add9cfdbe627c9c5989e481426449cdad2589774adf5c223b6"],"gitSHA":"7c6fdc731664a0bf766531d49285487512473183"},"assets/samples/fictional-projects/hibiki-original.floorplan.json":{"pre":null,"post":[55795,"1b7fec7027a4beaf35c559b470f0f95e8a6090404cdaffeedb02930ed58a7ddd"],"gitSHA":"17b61029a56ad74f28dd3b4ba02adfa8dd1997da"},"assets/samples/fictional-projects/atelier-original.floorplan.json":{"pre":null,"post":[34530,"c7090c33818523224691d958ac35ee2972c59787b3f989f8af724aca05d6eb17"],"gitSHA":"f1fc6a8950142d2610d3a70b67ead901777a2b1a"},"assets/samples/fictional-projects/localmart-original.floorplan.json":{"pre":null,"post":[40326,"c386f9cf7ae453360be704bf6ed663dd489e4d9380c2030c9fa6ed41715988c0"],"gitSHA":"7b1c8d3293eaeb7df165bfa02e536e48fd083772"},"assets/samples/fictional-projects/east-court.floorplan.json":{"pre":null,"post":[66223,"a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c"],"gitSHA":"3f96da480f7845b4ccd401604dddbf480bbf7ee2"},"assets/samples/fictional-projects/yoru-b1.floorplan.json":{"pre":null,"post":[38949,"c8e4ed06dac2d9359ba38334a6ed7566be57b48a7025e56abf874b447a6d6bd7"],"gitSHA":"311e9557544acbb8a3d4a173b89bbc5abd245544"},"assets/samples/fictional-projects/mugi-ceil1.floorplan.json":{"pre":null,"post":[38932,"d0ab4139c1405b169b755c4457bf2d7c17ce1be62725198e59efc61f34a0ede9"],"gitSHA":"2cd1205750eb140f8b4c3dffa4144ac4d54a0e03"},"assets/samples/fictional-projects/localmart-ceil1.floorplan.json":{"pre":null,"post":[40674,"65ac124202139d34ff6a516cdc28ddf3b2662f7e0be87c667bfb72d0a923cc6a"],"gitSHA":"7f140b31aad89bd1974b0f441d58d496f62258e9"},"assets/samples/fictional-projects/atelier-facility.floorplan.json":{"pre":null,"post":[36720,"464a7b04ab0bf52c01ceee51754f0df447aa7769435de5c328759fb6e8ab4dc0"],"gitSHA":"7bb3719140880fe0f99b0ddc0133794e8e639757"},"assets/samples/fictional-projects/mugi-xfx-off.floorplan.json":{"pre":null,"post":[39314,"1d57f37ae36c3cf6a0f8a26932e0cef24deb93e8782f796ce6f1c6e45050f858"],"gitSHA":"8794e4bfd7d1e49bae83b127488f37985ea8b5d7"}}''')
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
   assert key.startswith('src/') and PATCH[key]['pre']is not None and target.is_file() and not target.is_symlink()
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
  assert (BASE/k).read_bytes()==(DEST/k).read_bytes()
 assert allbase()==base
 return {'terminal':'FICTIONAL_CATALOG_PRIVATE_SOURCE_EXACT_ONLY','baseSource':SOURCE_OLD,'candidateSource':SOURCE_NEW,'baseAssets':ASSETS_OLD,'candidateAssets':ASSETS_NEW,'public':PUBLIC,'scripts':SCRIPTS,'sourceAndAssetsExact':True,'sourcePayloadCount':6,'nativePayloadCount':12,'candidatePath':str(DEST),'ordinaryImportRouteUnchanged':True,'runtimeAdmission':False}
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
