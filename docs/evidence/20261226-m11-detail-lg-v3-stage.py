"""Root-only source stage of M11 registered entrance wall detail plus 2D public SVG action.
Exactly one App insertion and 4 NEW files; no existing output/renderer source changes. No build/test, no Git refs.
Preimage source dependency hashes and all existing inventory preserved; hardlink original files.
"""
import argparse,hashlib,json,os,pathlib,shutil,tempfile,subprocess
p=argparse.ArgumentParser();p.add_argument('--base',type=pathlib.Path,required=True);p.add_argument('--patch',type=pathlib.Path,required=True);p.add_argument('--out',type=pathlib.Path,required=True);a=p.parse_args()
base=a.base.resolve(strict=True);out=a.out.resolve();patch=a.patch.resolve(strict=True)
assert out.name.startswith('m11-detail-lg90-v3-') and not out.exists() and out.parent.is_dir() and not out.is_relative_to(base) and not base.is_relative_to(out)
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
assert base.name=='apparel-lg90-comparison-disposable-m11-v1' and sha(base/'dist/index.html')=='4f7c6730f6cf620c42feea121178b27b3b541a00349b07c42eb9824c235224ac'
deps={'src/lib/tenantDepthEntranceRevealAdmission.ts':'38f122ddaa1319c840ceda1a71fa12471012f9f6c277d6d5d7b5f05bca3c8baf','src/lib/tenantDepthConceptAdmission.ts':'2e7e80857e18e91689ad9b5a8e630ab6ea457d78ed9ed42feb508b7a270c7334','src/lib/tenantDepthAuthoredCeilingAdmission.ts':'670efefd3391f9e5ebbf5125e45c6bf4a92f709f3cfc6622d97fe8d580248f15','src/lib/tenantFrontageGeometry.ts':'0762037428f146323529a573e5675cc0c237efdaa6b6bce3107986afc38b9e0b','src/lib/tenantFrontageFrame.ts':'e7f05629f8ff848c77f159cc438df7d856dfb1072d70dee7e87c7e134d8da2c9','src/types.ts':'81b69ce49447b4eff271b165d3803d729aff373d2e4959cdf98f8b8466725551'}
expected={'src/lib/tenantEntranceRevealDetailSvg.ts':'da9c14b7f801dc0444583cacdc58c7d8e70732c3bbfdf15a0b67c37765908f9e','src/lib/tenantEntranceRevealDetailSvg.test.ts':'7de381eaa40c291a6cf48f5e44bfd750390392fd92cd7216f0ff065047499ef4','src/components/TenantEntranceRevealDetailDownload.tsx':'7747836915c86acca2da394100acd2b295cd0b719f2ae55882d53b5f5c6d1a25','src/components/TenantEntranceRevealDetailDownload.test.tsx':'77ea1213436cc944858fddf65e3ae4201dac7a8b03737774f3ba210700fa4790'}
app='src/App.tsx';appBefore='25f535b9d02c351a20779f620fc304e534cdd9404d592ac81609154a461ff923';appAfter='de302073ae66617edbd54a9ffeaf4a032d1bd1bca339d59cccd3bb5d6407e33d'
assert sha(base/app)==appBefore and not (base/app).is_symlink()
assert sha(patch)=='c7174c74b2f6e07a0e5e7ac67abc6990712ecbf7bd89f74d8fa9f20e54b9f46a'
for k,h in deps.items():assert sha(base/k)==h,k
for k in expected:assert not (base/k).exists() and not (base/k).is_symlink(),k
skip={'.git','dist','dist-optin','dist-off'}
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
 shutil.copytree(base,stage,copy_function=os.link,symlinks=True,ignore=ignore);assert inventory(stage)==original
 f=stage/app;assert os.path.samefile(f,base/app)
 fd,temp=tempfile.mkstemp(prefix=f.name+'.detach-',dir=f.parent);os.close(fd);shutil.copy2(f,temp);os.replace(temp,f);assert not os.path.samefile(f,base/app) and sha(f)==appBefore
 subprocess.run(['git','apply','--check',str(patch)],cwd=stage,check=True)
 subprocess.run(['git','apply',str(patch)],cwd=stage,check=True)
 actual=inventory(stage);assert set(actual)-set(original)==set(expected) and all(actual[k]==v for k,v in original.items()if k!=app)
 assert sha(stage/app)==appAfter and sha(base/app)==appBefore and not os.path.samefile(stage/app,base/app)
 for k,h in expected.items():assert (stage/k).is_file() and sha(stage/k)==h and not (base/k).exists(),k
 assert inventory(base)==original
 for k,v in original.items():
  if v[0]=='file' and k!=app:assert os.path.samefile(stage/k,base/k),k
 assert not out.exists();os.rename(stage,out);tmp.rmdir()
 print(json.dumps({'state':'EXACT_STAGE_NOT_TESTED','base':str(base),'out':str(out),'patchSha256':sha(patch),'newPaths':expected,'appBeforeAfter':[appBefore,appAfter],'dependenciesUnchanged':deps,'allOtherExistingInventoryExact':len(original)-1,'allUnchangedExistingFilesHardlinked':True,'appDetached':True},indent=2))
except Exception:
 print('HOLD isolated stage retained',tmp);raise
