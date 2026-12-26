"""Root-only exact selected-wall SVG public integration stage.
Seven new pure/UI paths plus three detached source paths; no build. No build/test, no Git refs.
Preimage and full inventory preserved with independent file copies across filesystems.
"""
import argparse,hashlib,json,os,pathlib,shutil,tempfile,subprocess
p=argparse.ArgumentParser();p.add_argument('--base',type=pathlib.Path,required=True);p.add_argument('--patch',type=pathlib.Path,required=True);p.add_argument('--out',type=pathlib.Path,required=True);a=p.parse_args()
base=a.base.resolve(strict=True);out=a.out.resolve();patch=a.patch.resolve(strict=True)
assert out.name.startswith('tenant-wall-work-public-') and not out.exists() and out.parent.is_dir() and not out.is_relative_to(base) and not base.is_relative_to(out)
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
deps={"src/types.ts":"81b69ce49447b4eff271b165d3803d729aff373d2e4959cdf98f8b8466725551","src/lib/tenantConstraintAuditV1.test.ts":"b9759f1661685c3594a6a79d02d52b81e43ba639b24d1f9d03345da124dbe918","src/lib/tenantLeaseReferenceSvg.ts":"6dc5af936f99defab9e14abee28770d4ef2d41301ad3f7b01a710df166a3d31f","src/components/TenantServiceReferencePanel.tsx":"a20ce9047f34d6b3f89886fd7d5d45c36739603ce46d77b9a7b9d3f3512c5b1e","src/lib/tenantServiceReferenceAuditCsv.ts":"2cfb85f28c21cf77c88f7f485126068b1247877269ee13de4c8e187e30e310eb","src/components/Editor2D.tsx":"40f6b0dbc2574f95a3bd36555ca6e73f59d2a4d028e9d141e2a3bdf09866bf40","src/lib/tenantContextV1.ts":"cd43ac1ae727a9eaab76003d813ec5a235d5516c47fde2611adb37fc74550814","src/lib/exporters.ts":"978c877e9091dafc04a691d700b2c08560d843d931fc8cb676a21aba7a15d40f","src/components/TenantEntranceRevealDetailDownload.tsx":"b2f4e571bc2c2ff7af31541b878d53fb21489f00c406297c5ea2558c5ac2f0fc"}
expected={"src/lib/tenantWallWorkAuditV1.test.ts":"c56815e8a704a89bb55e23526c87023d58bd2978462f470f2d74df37dd8c1e87","src/lib/tenantWallWorkFixedReferenceSvg.ts":"fb921a1ca9f49c5ecf6a4d9c991f1615e0a9c859dc126f1715f0194f1cc0df13","src/lib/tenantWallWorkFixedReferenceSvg.test.ts":"83e5f8ef670e766de65174ada3c6fa1a6296f023bca5f8827b87b6c2fc63faae","src/lib/tenantWallWorkReferenceDimensions.ts":"a3ede77d58646e7237a0de1eaa317dee2fbe183df37177f9c19958a216697daf","src/lib/tenantWallWorkReferenceDimensions.test.ts":"5c6f8fb4485b6dd01d45f0d4eac35ee24692903004dc3f99bbc55ea16ae4d408","src/components/TenantWallWorkReferenceDownload.tsx":"62a85dfdd53174d5727840e4656f34fc20a85ab7d81b67dbc4a007f3d6ca867e","src/components/TenantWallWorkReferenceDownload.test.tsx":"d580a81a53f1a59b7661d36d0f118be49a9ae49113d74c538f106d7cc502427e"}
changed={"src/lib/tenantConstraintAuditV1.ts":["d85b3947a2d3f954a367cbfcf8099ae385575ad66df2dfba443ef1e5c0ccf2a8","2176810c0a901373a201c7438592a52d139a98fe8f661f2a665e2908217b83c1"],"src/App.tsx":["de302073ae66617edbd54a9ffeaf4a032d1bd1bca339d59cccd3bb5d6407e33d","460c34575a373a48b4982e914e61fccdcfb086c6c2bf445b50adf58dd2470876"],"src/components/Inspector.tsx":["c08808c971e7cde40cd103931bfe067c3f79a9cd2c79376b179182479d44c833","c26961e99d26bf714906670bb668788bccc1ca34dbfe030999e5e6ec3b76b3f6"]}
assert base==pathlib.Path('/tmp/floorplan-20261223/repo').resolve() and sum(f.is_file()for f in (base/'src').rglob('*'))==949
assert sha(base/'src/App.tsx')=='de302073ae66617edbd54a9ffeaf4a032d1bd1bca339d59cccd3bb5d6407e33d'
for k,(pre,post) in changed.items():assert sha(base/k)==pre,k
assert sha(patch)=='4050a50cb6d03fbffc3b433645cc613550dcf5563eeb9286c7866f08083648a9'
for k,h in deps.items():assert sha(base/k)==h,k
for k in expected:assert not (base/k).exists() and not (base/k).is_symlink(),k
skip={'.git','dist','dist-optin','dist-off','node_modules'}
def inventory(root):
 result={}
 for directory,dirs,files in os.walk(root,followlinks=False):
  d=pathlib.Path(directory)
  if d==root:
   dirs[:]=[n for n in dirs if n not in skip]
   files=[n for n in files if n not in skip]
  for n in list(dirs)+files:
   f=d/n;k=f.relative_to(root).as_posix()
   if f.is_symlink():result[k]=['symlink',os.readlink(f)]
   elif f.is_file():result[k]=['file',sha(f)]
   elif f.is_dir():result[k]=['directory']
   else:raise AssertionError(str(f))
 return result
original=inventory(base)
def ignore(directory,names):return [n for n in names if pathlib.Path(directory).resolve()==base and n in skip]
subprocess.run(['git','apply','--check',str(patch)],cwd=base,check=True)
tmp=pathlib.Path(tempfile.mkdtemp(prefix=out.name+'-staging-',dir=out.parent));stage=tmp/'checkout'
try:
 shutil.copytree(base,stage,copy_function=shutil.copy2,symlinks=True,ignore=ignore);assert inventory(stage)==original
 for k in changed:
  f=stage/k;assert not os.path.samefile(f,base/k)
 subprocess.run(['git','apply','--check',str(patch)],cwd=stage,check=True)
 subprocess.run(['git','apply',str(patch)],cwd=stage,check=True)
 actual=inventory(stage);assert set(actual)-set(original)==set(expected) and all(actual[k]==v for k,v in original.items() if k not in changed)
 for k,(pre,post) in changed.items():assert sha(base/k)==pre and sha(stage/k)==post and (k!='src/lib/tenantConstraintAuditV1.ts' or (stage/k).read_bytes().startswith((base/k).read_bytes())),k
 for k,h in expected.items():assert (stage/k).is_file() and sha(stage/k)==h and not (base/k).exists(),k
 assert inventory(base)==original
 for k,v in original.items():
  if v[0]=='file':assert not os.path.samefile(stage/k,base/k),k
 assert not (stage/'node_modules').exists();os.symlink('/workspace/scratch/ccdb7c42ce26/restore-deps/node_modules',stage/'node_modules');assert (stage/'node_modules').is_dir()
 assert not out.exists();os.rename(stage,out);tmp.rmdir()
 print(json.dumps({'state':'EXACT_STAGE_NOT_TESTED','base':str(base),'out':str(out),'patchSha256':sha(patch),'newPaths':expected,'changedPaths':changed,'dependencyPreimages':deps,'allOtherInventoryExact':len(original)-len(changed),'allExistingFilesIndependentCopies':True},indent=2))
except Exception:
 print('HOLD isolated stage retained',tmp);raise
