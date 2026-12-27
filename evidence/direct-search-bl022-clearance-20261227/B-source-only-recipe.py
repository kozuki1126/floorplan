#!/usr/bin/env python3
"""Private exact source-only direct-search B stage on verified BL022-clearance root.
New independent controlled-context A0 evidence permits planning only.
Original V3 whole-screen HOLD remains. No git/build/test/browser/adoption.
"""
import argparse,difflib,hashlib,json,os,shutil
from pathlib import Path
COMMIT='f8670119f6a3668be695e69186d0dd5fc892ed2f'
TREE='2fcf57084b06a937f6091515d51ab3c0b7821d75'
BASE='b2e0c386c0e58869438dec10c1e69314abec7b4dc452214a27aa7ab7d1a7b545'
INDEX='5453847ca9eaddec4d1bf05d3a5700bae6b7049048a3308acb192d7b66795bdc'
DIST='2274a17b86bd84995ec20aa0a709fc6b3aac04bc196dc0f271d2a2bd3fa2ca55'
DATA='7f054abdbcabb0e3f5ac7cb02081b0e17832f07088fea8a8676c894384c2b168'
B='3dac10c6b4797300e36cb8ad9d62314ee886946bab94452af455b6ed5011d3ec'
PATCH='29b5de7b80263ebf71ca886bf4b62dd37f2caf010846b3fa6e6e2c859d4c5348'
DELTA={'src/components/Inspector.tsx':{'before':'ea54122493f8dcb6441cd8ba29ab2bb23f3e356e6a4813ed1cbda139515e5fff','after':'8205537545184f68995bd4306e37282db4bcc048eb31d5367f5e011e44ac3ebc'},'src/components/Inspector.test.tsx':{'before':'7b9675c0a2b8450d499ec8952c30902ecba1c4a8e8b8b39e79bad0289c146a7a','after':'959b7c7862be85fb9fa5cb74f55e37083014cc642d82a885eeeb0846663bf70a'},'src/components/CatalogDirectSearch.css':{'before':None,'after':'b8447cb5831e59826a329b5772eb8b598f2d3209c8e66b3e352e73460180b6f5'}}
POST_GIT={'Inspector.tsx':'e203e2aebfaf355219f56e2ccb35c7dcc94c4077','Inspector.test.tsx':'94fdefaad49c6b3307cd0441c21c151e48f8786e','CatalogDirectSearch.css':'8c09913e6380a066bec6f302daafbfbde741ed5f'}
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
D=lambda d:hashlib.sha256(json.dumps(d,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def inv(q,ds):return {str(p.relative_to(q)):H(p)for d in ds for p in(q/d).rglob('*')if p.is_file()}
def git(p):
 b=p.read_bytes();return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def delta(a,b):return {k:{'before':a.get(k),'after':b.get(k)}for k in a.keys()|b.keys()if a.get(k)!=b.get(k)}
def main():
 p=argparse.ArgumentParser();p.add_argument('--workspace',type=Path,required=True);p.add_argument('--verified-current-commit',required=True);p.add_argument('--verified-current-tree',required=True);p.add_argument('--root-authorized-private-source-stage',action='store_true',required=True);a=p.parse_args()
 assert a.root_authorized_private_source_stage and a.verified_current_commit==COMMIT and a.verified_current_tree==TREE
 w=a.workspace.resolve();r=w/'floorplan-recovered-repo';o=w/'catalog-direct-search-bl022-adopted1139';c=w/'catalog-direct-search-static-baseline-first-0236';t=w/'bl022-clearance-tenant-f239db7-stage1163';s=w/'catalog-direct-search-bl022-clearance-adopted1164'
 assert not s.exists()and not s.is_symlink();a0=inv(r,['src']);assert len(a0)==1163 and D(a0)==BASE and a0==inv(t,['src'])
 tenant=inv(w/'tenant-landlord-fixed-ui-07cf258',['src']);assert len(tenant)==1160 and D(tenant)=='4f4804fdc1dd4de4a9d6b8df7cc98d7219f4d8f67f3a1157dbba89a8dba45526'
 old_delta={'src/components/NoodleCombustibleReferencePanel.test.tsx':{'before':None,'after':'3c390376d0214f6d8efa975413e9e5b9fe25bb808224f9cf69e3f5f8b9800b1e'},'src/components/NoodleCombustibleReferencePanel.tsx':{'before':None,'after':'94c003d2256e89a258bbcd71ea86b56e00733ea9644698dccc150a6cb1915f7d'},'src/components/NoodlePlanningComparisonPanel.tsx':{'before':'efa0d603c370264f18b2021d1ccc4e06c9ddbb54c3b1d6806bf11096adf3f7db','after':'d92581f0f33c1ba6d9a13f5f4912a4b12923131f185964755a47988265989195'},'src/lib/noodleCombustibleReference.ts':{'before':None,'after':'321e2ed1db89e28e0f29cada3fb25ae3e56f472e9e65b0ad4c9e7b358a756115'}};assert delta(tenant,a0)==old_delta and set(old_delta).isdisjoint(DELTA)
 data=inv(r,['assets','public','scripts']);assert len(data)==318 and D(data)==DATA
 dist=inv(r,['dist']);assert len(dist)==7 and D(dist)==DIST and H(r/'dist/index.html')==INDEX
 assert H(c/'source.patch')==PATCH and git(c/'source.patch')=='5d45174c6c7fd440b05d9a5da85cb111b235a3ff'
 expected=a0.copy();patch=''
 for k,d in DELTA.items():
  pre=r/k;post=o/k;ref=c/Path(k).name;assert (H(pre)if pre.exists()else None)==d['before']and H(post)==H(ref)==d['after']and git(post)==POST_GIT[Path(k).name]
  x=pre.read_bytes()if pre.exists()else b'';y=post.read_bytes();patch+=''.join(difflib.unified_diff(x.decode().splitlines(keepends=True),y.decode().splitlines(keepends=True),fromfile='a/'+k if x else '/dev/null',tofile='b/'+k));expected[k]=d['after']
 assert patch.encode()==(c/'source.patch').read_bytes()and len(expected)==1164 and D(expected)==B and delta(a0,expected)==DELTA
 # Current A0-only controlled archive must be present locally and terminal
 # scope must be exact; no source stage created under an unsuitable baseline.
 a0report=w/'catalog-direct-search-A0-bl022-clearance-controlled-repro-1440/report.json';q=json.loads(a0report.read_text());assert q['contextSuitable']and q['result']=='THREE_FRESH_A0_FULL_VIEWPORT_EXACT_CONTROLLED_CONTEXT_ONLY'and q['baseCommit']==COMMIT and q['index']==INDEX and q['sourceDataDistUnchanged']
 assert all(v['rawOrdinarySixExact']and v['domExact']and v['platformFontsExact']and v['pixels']['same']for v in q['cross'].values())and len(q['cross'])==2
 # Guards complete. Private B source-only, hardlinks for unchanged files,
 # atomic copy replacement of exactly the original 3 candidate files.
 s.mkdir()
 for d in ['src','assets','public','scripts','artifacts','benchmarks','evidence','docs']:shutil.copytree(r/d,s/d,symlinks=True,copy_function=os.link)
 for f in ['.gitignore','README.md','index.html','package.json','package-lock.json','tsconfig.app.json','tsconfig.json','tsconfig.node.json','vite.config.ts','起動.bat']:os.link(r/f,s/f)
 (s/'node_modules').symlink_to((t/'node_modules').resolve(),target_is_directory=True)
 for k in DELTA:
  target=s/k;tmp=target.with_name(target.name+'.direct-search-tenant-tmp');assert not tmp.exists();shutil.copy2(o/k,tmp);os.replace(tmp,target)
 bi=inv(s,['src']);assert bi==expected and delta(a0,bi)==DELTA and not(s/'dist').exists()and inv(s,['assets','public','scripts'])==data
 assert inv(r,['src'])==a0 and inv(r,['dist'])==dist and inv(r,['assets','public','scripts'])==data
 refs={}
 for d in ['docs','evidence','assets','public','scripts','artifacts','benchmarks']:
  a1={p.relative_to(r/d):p for p in(r/d).rglob('*')if p.is_file()};b1={p.relative_to(s/d):p for p in(s/d).rglob('*')if p.is_file()};assert a1.keys()==b1.keys()and all((a1[k].stat().st_dev,a1[k].stat().st_ino)==(b1[k].stat().st_dev,b1[k].stat().st_ino)for k in a1);refs[d]=len(a1)
 proof={'scope':'Current BL022 clearance exact private B source-only stage, no build/actual. Prior V3 original HOLD remains; controlled baseline3 exact permits independent scoped testing only.','baseCommit':COMMIT,'baseTree':TREE,'baseSourceCount':1163,'baseSourceDigest':BASE,'baseIndex':INDEX,'baseDistDigest':DIST,'dataDigest':DATA,'candidateStage':str(s),'candidateSourceCount':1164,'candidateSourceDigest':B,'exactDelta':DELTA,'postGit':POST_GIT,'noDist':True,'rootUnchanged':True,'latestBL022DeltaPreserved':old_delta,'referenceInodeParity':refs,'priorTenantControlledA0Archive':'e706c7f40b960c8a64deff98798f3d69926ad8cd','currentControlledA0ReportSHA256':H(a0report),'originalV3HoldArchive':'d9125e634acc996aa825079a884dc14a2ddcaa3e','freshBBuild':'PENDING separate root grant'}
 (s/'direct-search-bl022-clearance-source-only-proof.json').write_text(json.dumps(proof,ensure_ascii=False,indent=2)+'\n');print(json.dumps(proof,ensure_ascii=False,indent=2))
if __name__=='__main__':main()
