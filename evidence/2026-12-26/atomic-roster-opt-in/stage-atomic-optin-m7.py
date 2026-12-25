"""Static root-operated disposable stage recipe. Do not execute without the allocated slot.
Inputs are immutable GitHub blobs decoded to normal files in BLOB_DIR. No branch/ref operations.
python stage-atomic-optin-m7.py M7_ADOPTED_SNAPSHOT NEW_DISPOSABLE_DIR BLOB_DIR
"""
import argparse,hashlib,json,os,pathlib,shutil,subprocess,tempfile
p=argparse.ArgumentParser()
for name in ('base','out','blobs'):p.add_argument(name,type=pathlib.Path)
a=p.parse_args();base=a.base.resolve(strict=True);out=a.out.resolve();blobs=a.blobs.resolve(strict=True)
assert base.is_dir() and blobs.is_dir()
assert out.is_absolute() and out.parent.is_dir() and not out.exists() and out.name.startswith('atomic-roster-optin-disposable-')
assert out!=base and not out.is_relative_to(base) and not base.is_relative_to(out)
PRE='c9af874c32b81ff4e9bb079a71cee2d8744aa936'
PRE256='88a362e662289527a80935c7906f414196bbe87fbb748233b6fce637d625efed'
POST='4ac3e996e744c0b3f4403c6fba8045bdc736c302'
POST256='1727f9646d3b5510bcc7a25cb07a293b8edce23e85471ee87b38d6b93ac9c5e3'
PATCH=('ThreePreview-atomic-optin-m7.patch','e4a8a52f4109389925928a0269777e7ef0ec73f9','df3a1dd5f81cd2e68697af28745c3e9df4774c018f54109b18c707cb5adc388d')
NEW=[
 ('src/lib/exactAtomicRosterPilot.ts','exactAtomicRosterPilot.ts','49fee6f72a261974a577c094424673c7d288e26d','17b1a06e020f735ed02673fa9564bcfd7291518f83b9a219b365c26fa9647aa7'),
 ('src/lib/exactAtomicRosterPilot.test.ts','exactAtomicRosterPilot.test.ts','0c789fa70093ecfd80bc046a5af71b311b06c707','04064e1c9d80e912160515471fc9f10e8c29fc45cc8c2505c448d45ffa107661'),
 ('src/lib/atomicRosterExperiment.ts','atomicRosterExperiment.ts','ba2d69db9b6e37ba485cf4b473d14c98f7f3c9e1','83d6522fd6133bce14443cd38fbc065a78cff2f2b79be80728821c5cb68d9279'),
 ('src/lib/atomicRosterExperiment.test.ts','atomicRosterExperiment.test.ts','b1e709539db0b07676423d59acd74bf5b8e57338','265db6e5c5276144ecb2714502d659b6c70299d6a92a2f090b38c6179b1647a8')]
PINS={'src/lib/atomicNativePreview.ts':'9325aa14b054c4df33c4ca508d72d4ccf8534877','src/lib/verifiedImportRegistry.ts':'6abf5e4edfbac837f8071ae4c49a299c526ac9db','src/lib/businessSampleLibrary.ts':'aa9cf362d69f446cf0f9b5a87d9c60202956a536','src/data/fixtureAssets.ts':'c80f640e6c1a31a0520ed865fa29aa57f4716fd6'}
MANIFESTS={'assets/samples/business-samples-linked.json':'f02cc25d04545c9cd7658cc85e218a54cafd0b057c008221e79a7c17e6c3ce15','assets/samples/bakery-workline-width-variants.json':'8339055906a3c5d183a9b6918c76276e314613d0b9685c64c87cdf13b46c16c2','assets/samples/bakery-nkb120-display-trial.json':'a563d11608beab1014868fd20e0e4426bb3851146f29c9ce3f4569289d44ec2b','assets/samples/convenience-open-chilled-trial.json':'e8f5be90476483cce44b9d3be847641edbed3abda8cd0fa307fa11f478308b3a'}
def hashes(file):
 b=file.read_bytes();return hashlib.sha1(b'blob '+str(len(b)).encode()+bytes([0])+b).hexdigest(),hashlib.sha256(b).hexdigest()
def assert_plain_in(root,file):
 assert file.is_file() and not file.is_symlink() and file.resolve().is_relative_to(root),str(file)
def checked(root,relative,git=None,sha=None):
 f=root/relative;assert_plain_in(root,f)
 g,s=hashes(f);assert git is None or g==git,(relative,g,git)
 assert sha is None or s==sha,(relative,s,sha)
 return f
selected=checked(base,'src/components/ThreePreview.tsx',PRE,PRE256)
for name,g in PINS.items():checked(base,name,g)
for name,s in MANIFESTS.items():checked(base,name,sha=s)
patch=checked(blobs,PATCH[0],PATCH[1],PATCH[2])
for name,blob,g,s in NEW:
 assert not (base/name).exists() and not (base/name).is_symlink(),name
 checked(blobs,blob,g,s)
assert (base/'node_modules').is_dir(),'existing dependencies required, no fetch'
inspector=hashes(base/'src/components/Inspector.tsx')[0];assert inspector=='897d6fc02ec69c6a6187478d762d9a2a4da99394'
# Every input checked before copy. No source writes to base.
tmp=pathlib.Path(tempfile.mkdtemp(prefix=out.name+'-stage-',dir=str(out.parent)))
stage=tmp/'app'
try:
 def ignore(directory,names):
  return [n for n in names if pathlib.Path(directory).resolve()==base and n in ('.git','dist','node_modules')]
 shutil.copytree(base,stage,symlinks=True,ignore=ignore)
 (stage/'node_modules').symlink_to((base/'node_modules').resolve(strict=True),target_is_directory=True)
 assert not (stage/'.git').exists()
 checked(stage,'src/components/ThreePreview.tsx',PRE,PRE256)
 subprocess.run(['git','apply','--check',str(patch)],cwd=stage,check=True)
 subprocess.run(['git','apply',str(patch)],cwd=stage,check=True)
 checked(stage,'src/components/ThreePreview.tsx',POST,POST256)
 for name,blob,g,s in NEW:
  dst=stage/name
  assert dst.parent.resolve().is_relative_to(stage.resolve()) and not dst.exists() and not dst.is_symlink()
  dst.write_bytes((blobs/blob).read_bytes());checked(stage,name,g,s)
 for name,g in PINS.items():checked(stage,name,g)
 for name,s in MANIFESTS.items():checked(stage,name,sha=s)
 assert hashes(stage/'src/components/Inspector.tsx')[0]==inspector
 # Recheck source original. Only independent directory is renamed.
 checked(base,'src/components/ThreePreview.tsx',PRE,PRE256)
 assert not out.exists()
 os.rename(stage,out);tmp.rmdir()
 print(json.dumps({'state':'DISPOSABLE_STAGED_NOT_TESTED','base':str(base),'output':str(out),'sourcePre':PRE,'sourcePost':POST,'sourcePostSha256':POST256,'inspectorPreservedGit':inspector,'paths':['src/components/ThreePreview.tsx']+[x[0] for x in NEW],'existingPins':PINS,'manifestSHA256':MANIFESTS},indent=2))
except Exception:
 print('FAILED; partial independent stage retained:',tmp)
 raise
