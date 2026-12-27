"""BL022 independent drawing-clearance post-build pin. No build/browser/ref; JSON stdout."""
import argparse,hashlib,json,re
from pathlib import Path
P=argparse.ArgumentParser();P.add_argument('--base',type=Path,required=True);P.add_argument('--candidate',type=Path,required=True);P.add_argument('--runner',type=Path,required=True);P.add_argument('--candidate-build',required=True);a=P.parse_args()
R=a.base.resolve();S=a.candidate.resolve()
BASE_COMMIT='f239db7aa7719abb3003f90fabcb6907bbc15394';BASE_TREE='4d75794b10586f1b48e6e4fa83ceb7f643787158';BASE_BUILD='2725c7b20bdc58d6d76605c6ca2acd100c8229aea575c22a3924313aeda30f70'
assert R.name=='floorplan-recovered-repo' and S.name=='bl022-clearance-tenant-f239db7-stage1163' and R.parent==S.parent and R!=S
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def git(p):
 if not p.is_file():return None
 b=p.read_bytes();return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
assert git(a.runner)=='41d7a62e313e3b3d5e6d57305addfbf4097d483c'
assert R.is_dir() and S.is_dir() and (R/'dist/index.html').is_file() and (S/'dist/index.html').is_file(),'candidate build absent: no actual'
assert re.fullmatch('[0-9a-f]{64}',a.candidate_build) and a.candidate_build!=BASE_BUILD
assert sha(R/'dist/index.html')==BASE_BUILD and sha(S/'dist/index.html')==a.candidate_build
paths=json.loads("{\"src/lib/noodleCombustibleReference.ts\":[null,\"e3737cd557c25406d4bba2fa1f4c1e88c322b75d\"],\"src/components/NoodleCombustibleReferencePanel.tsx\":[null,\"749888504143ea0e9105e50bea318b3096f21370\"],\"src/components/NoodlePlanningComparisonPanel.tsx\":[\"440319c5e50586086e2309a1aee73483d9013b8a\",\"093ec3c5fe21d8c4f9357d2c9ef7ed4b1d2d5015\"],\"src/components/NoodleCombustibleReferencePanel.test.tsx\":[null,\"3c5f92051404cc9df8f6a2d5951107b2a6964efe\"]}")
for k,(pre,post)in paths.items():assert git(R/k)==pre and git(S/k)==post
assert git(R/'src/lib/noodlePlanningComparison.ts')==git(S/'src/lib/noodlePlanningComparison.ts')=='a7c66587a79bb970590a34afd610f3bf857a11e9'
def inv(root,dirs):
 return {str(f.relative_to(root)):sha(f)for d in dirs for f in (root/d).rglob('*')if f.is_file()}
def files(root):
 v=inv(root,('src','assets','public','scripts','docs'))
 v.update({k:sha(root/k)for k in ('package.json','package-lock.json','index.html','vite.config.ts','tsconfig.app.json','tsconfig.json','tsconfig.node.json')})
 return v
A=files(R);B=files(S);delta=sorted(k for k in set(A)|set(B)if A.get(k)!=B.get(k))
assert delta==sorted(paths) and sum(k.startswith('src/')for k in A)==1160 and sum(k.startswith('src/')for k in B)==1163
for d,n in {'assets':289,'public':6,'scripts':23,'docs':221}.items():assert sum(k.startswith(d+'/')for k in A)==sum(k.startswith(d+'/')for k in B)==n
assert A['assets/catalog/asset-ledger.csv']==B['assets/catalog/asset-ledger.csv']=='000e405b6db84dd77c8b966c7c4c92d5ad164e8ff5a6692c9dd9e90df83ec369'
assert A['assets/catalog/business-asset-backlog.csv']==B['assets/catalog/business-asset-backlog.csv']=='06bf447fdd420629d9db9b0798da4c5fe2843cedb20a3cb805d6a9ba39fd0da0'
Ad=inv(R,('dist',));Bd=inv(S,('dist',));assert Ad and Bd and Ad['dist/index.html']==BASE_BUILD and Bd['dist/index.html']==a.candidate_build
print(json.dumps({'scope':'BL022 independent conditional drawing arithmetic exact post-build pin; actual wall/heat/facility unknown, no application data mutation','baseCommit':BASE_COMMIT,'baseTree':BASE_TREE,'base':str(R),'candidate':str(S),'baseBuild':BASE_BUILD,'candidateBuild':a.candidate_build,'runnerSHA':sha(a.runner),'expectedChangedPaths':delta,'sourceFileGit':paths,'baselineFiles':A,'candidateFiles':B,'baselineDist':Ad,'candidateDist':Bd,'baseSourceCount':1160,'candidateSourceCount':1163,'staticCandidateGit':'272dc888294f6fd48bb621d2358cac9b4c2ab448','sourceProofGit':'699e9f5982847317f9cbcc64f35da983715c8ed5','sourcePlanGit':'b91b0a93ab97c43e9ad0c3d80ee736c852c3eaa5'},sort_keys=True,ensure_ascii=False,indent=2))
