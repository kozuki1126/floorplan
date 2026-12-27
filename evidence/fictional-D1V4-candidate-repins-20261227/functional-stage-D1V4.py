"""Source-only functional requirement diagnostic wording. Default dry-run; explicit apply by parent only."""
import argparse,hashlib,json,os,shutil,tempfile
from pathlib import Path
P=argparse.ArgumentParser();P.add_argument('--root',type=Path,required=True);P.add_argument('--stage',type=Path,required=True);P.add_argument('--candidate-dir',type=Path,required=True);P.add_argument('--apply',action='store_true');a=P.parse_args()
R=a.root.resolve();S=a.stage.resolve();C=a.candidate_dir.resolve();D=R.parent/'restore-deps/node_modules'
assert R.name=='floorplan-recovered-repo' and S.name=='functional-reference-wording-private-D1V4' and R.parent==S.parent and R!=S and R.is_dir() and not S.exists() and C.is_dir() and D.is_dir()
BASE_COMMIT='PENDING_D1_V4_ADOPTION';BASE_TREE='PENDING_D1_V4_ADOPTION';BASE_BUILD='8e6ad1fba6faf4a40398db9dd73942a3ff4498145afdefe8f242bdcf1013e7d1';DIST='c606ae86bc52101e1d3b838ece6716e4aad09f71b8461060d1a714c70b5db67e'
BASE_SRC='5dddb026ec330dde4c3b7b758d4fe950dc8f33bbef748186ea04c9a293c0ff81';COMBINED_SRC='d6a1eea2bc3e9bfaa50317b0ad8672a009fd9d9e08b43c5016abc074ed9017c5';DATA='7f054abdbcabb0e3f5ac7cb02081b0e17832f07088fea8a8676c894384c2b168'
ENTRY_DIFF={'src/components/ThreePreview.tsx':'38a903d02c00028b0cb42da0fba139d68743442feabc26b23c6f2e0d1f5b23da','src/components/ThreePreview.test.ts':'186a9a91fc1fd389be85b67eb43f457fdb51bfbcc2e7ce011d5408842f511eb7'}
F=json.loads("{\"src/lib/functionalRequirementReference.ts\":{\"bytes\":16137,\"sha256\":\"3a90ff0ebcc42cdfb8f156212375bf21f7ccfb89623693c6b8dcbb15c4541b2d\",\"git\":\"1ff624dadd3f408266c2033f89482529d95ac787\",\"preSHA256\":null},\"src/lib/functionalRequirementReference.test.ts\":{\"bytes\":5988,\"sha256\":\"de6a71e09ed0bb64bab4876e680221d04ab6de80e3a605f18cc71b0963af9030\",\"git\":\"9ec8849db4436323f1d4c68f1c64b3389b246a16\",\"preSHA256\":null},\"src/lib/validate.ts\":{\"bytes\":65385,\"sha256\":\"7fc1f2e76783cc206fd73c05d8a99f238f81e47860ab0248376fa293caf06e76\",\"git\":\"2c5ceaf60bd78d88890ac2704a22bf1151c53803\",\"preSHA256\":\"2e387ce514da8cb947a840275cb7b91b29a7b6198db640fa8a5478901c91bfc7\"}}");GUARDS=json.loads("{\"src/lib/geometry.ts\":\"2b0874297ad6ae5859498393ee31dfb15fd45afb3d1862bc37dc3468e8123653\",\"src/lib/fixturePlacement.ts\":\"f49d5f33246f4af408f326fbbd72537c035a0e14b40132ade4b604610466cc47\",\"src/data/fixtureAssets.ts\":\"8c6ce3e62fe12ce231ef5bb84ad553532c541b854649c65977f4b78ab294fca7\",\"src/data/fixtures.ts\":\"be77ee72241d3aaba22ccc40d2261f4df561efdf5c9c9e1a8d22a534e8779364\",\"assets/catalog/asset-ledger.csv\":\"000e405b6db84dd77c8b966c7c4c92d5ad164e8ff5a6692c9dd9e90df83ec369\",\"assets/catalog/business-asset-backlog.csv\":\"06bf447fdd420629d9db9b0798da4c5fe2843cedb20a3cb805d6a9ba39fd0da0\"}")
DIRS=('artifacts','assets','benchmarks','docs','evidence','public','scripts','src')
TOP=('.gitignore','README.md','index.html','package-lock.json','package.json','tsconfig.app.json','tsconfig.json','tsconfig.node.json','vite.config.ts','起動.bat')
COUNTS={'src':1164,'assets':289,'public':6,'scripts':23}
def sha(b):return hashlib.sha256(b).hexdigest()
def git(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def digest(mapping):return sha(json.dumps(mapping,sort_keys=True,separators=(',',':')).encode())
def invhash(root,groups):return {str(p.relative_to(root)):sha(p.read_bytes()) for g in groups for p in (root/g).rglob('*') if p.is_file()}
def inv(root):
 out={}
 for d in DIRS:
  assert (root/d).is_dir()
  for p in (root/d).rglob('*'):
   assert not p.is_symlink(),p
   if p.is_file():
    st=p.stat();out[str(p.relative_to(root))]=(st.st_dev,st.st_ino,st.st_size,st.st_mtime_ns)
 for d in TOP:
  p=root/d;assert p.is_file() and not p.is_symlink();st=p.stat();out[d]=(st.st_dev,st.st_ino,st.st_size,st.st_mtime_ns)
 return out
before=inv(R)
for d,n in COUNTS.items():assert sum(k.startswith(d+'/') for k in before)==n,(d,n)
assert sha((R/'dist/index.html').read_bytes())==BASE_BUILD
assert len(invhash(R,['dist']))==7 and digest(invhash(R,['dist']))==DIST
assert digest(invhash(R,['src']))==BASE_SRC and digest(invhash(R,['assets','public','scripts']))==DATA
for k,h in ENTRY_DIFF.items():assert sha((R/k).read_bytes())==h,k
srcExpected=invhash(R,['src']);srcExpected.update({k:f['sha256'] for k,f in F.items()});assert len(srcExpected)==1166 and digest(srcExpected)==COMBINED_SRC
for k,h in GUARDS.items():assert sha((R/k).read_bytes())==h,k
for k,f in F.items():
 p=R/k;old=p.read_bytes()if p.is_file()else None
 assert (sha(old)if old is not None else None)==f['preSHA256'],k
 new=(C/Path(k).name).read_bytes();assert len(new)==f['bytes'] and sha(new)==f['sha256'] and git(new)==f['git'],k
r={'dryRun':not a.apply,'baseCommit':BASE_COMMIT,'baseTree':BASE_TREE,'baseBuild':BASE_BUILD,'rootRegularFileCount':len(before),'sourceCountBefore':1164,'sourceCountAfterExpected':1166,'baseSrcDigest':BASE_SRC,'combinedSrcDigest':COMBINED_SRC,'dataDigest':DATA,'d1v4PendingAdoption':True,'baseDist':[7,DIST],'currentDocs':sum(k.startswith('docs/')for k in before),'currentEvidence':sum(k.startswith('evidence/')for k in before),'delta':sorted(F),'scope':'only existing required-zone error wording changes after exact source classifier; no score/severity/geometry/price/qty/fulfillment change'}
if not a.apply:print(json.dumps(r,indent=2));raise SystemExit(0)
S.mkdir()
for d in DIRS:shutil.copytree(R/d,S/d,copy_function=os.link,symlinks=True)
for k in TOP:os.link(R/k,S/k)
for k,f in F.items():
 dest=S/k;new=(C/Path(k).name).read_bytes()
 with tempfile.NamedTemporaryFile(prefix='.functional-wording-',dir=dest.parent,delete=False)as tmp:
  tmp.write(new);name=Path(tmp.name)
 try:
  assert git(name.read_bytes())==f['git'] and name.stat().st_nlink==1
  os.chmod(name,(R/k).stat().st_mode&0o777 if (R/k).is_file()else 0o644)
  os.replace(name,dest)
 finally:
  if name.exists():name.unlink()
 assert dest.stat().st_nlink==1 and git(dest.read_bytes())==f['git']
os.symlink(D,S/'node_modules',target_is_directory=True)
after=inv(R);stage=inv(S)
assert before==after and {k for k in set(before)|set(stage)if before.get(k)!=stage.get(k)}==set(F)
assert digest(invhash(S,['src']))==COMBINED_SRC and digest(invhash(S,['assets','public','scripts']))==DATA
assert sum(k.startswith('src/')for k in stage)==1166 and not (S/'dist').exists() and not (S/'.git').exists()
r.update({'rootMetadataIdentityExact':True,'changedPrivateNlink1':True,'stageRegularFileCount':len(stage)})
print(json.dumps(r,indent=2))
