"""Source/asset/script/public/dist exact pins. Invoke only after latest root rebase and Vite build."""
import argparse,hashlib,json
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--base',type=Path,required=True);p.add_argument('--candidate',type=Path,required=True);p.add_argument('--base-build',required=True);p.add_argument('--candidate-build',required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args()
A,B=a.base.resolve(),a.candidate.resolve()
h=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def inv(root,dirs):return {str(f.relative_to(root)):h(f)for d in dirs for f in(root/d).rglob('*')if f.is_file()}
def git(f):
 x=f.read_bytes();return hashlib.sha1(b'blob '+str(len(x)).encode()+b'\0'+x).hexdigest()
expected={
'src/lib/bl008ChilledReservationComparison.ts':('5f69642815123f10315809479f0840f7a2db1243','f5bfa9371b400c1e218171a1a891291e5413c483'),
'src/lib/bl008ChilledReservationComparison.test.ts':('048a43b5ed4d9aff0352885ae6bbd4508212e91e','8377dec07e699a44e641ebd01cc07ff31b4b0641'),
'src/components/Bl008ChilledReservationComparisonPanel.tsx':('f018ca337378dce5f0c711aa863755d0752b3485','4d993c93b24fb31e55fcab28f4b39e724e8025ca'),
'src/components/Bl008ChilledReservationComparisonPanel.test.tsx':('2167fdc8624c16f08d7387f3aebe2bca055084e7','f098bb5216a9b3222c34a5303a9e62db0d448b06')}
aa,bb=inv(A,['src','assets','scripts','public']),inv(B,['src','assets','scripts','public'])
diff={k for k in aa.keys()|bb.keys()if aa.get(k)!=bb.get(k)}
assert diff==set(expected),(sorted(diff),sorted(set(expected)))
assert all((git(A/k),git(B/k))==v for k,v in expected.items())
ad,bd=inv(A,['dist']),inv(B,['dist']);assert ad['dist/index.html']==a.base_build and bd['dist/index.html']==a.candidate_build and ad!=bd
chrome=A.parent/'restore-browser/chromium/chromium';assert h(chrome)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
receipt={'base':str(A),'candidate':str(B),'baseBuild':a.base_build,'candidateBuild':a.candidate_build,'baselineFiles':aa,'candidateFiles':bb,'baselineDist':ad,'candidateDist':bd,'sourceDiff':sorted(diff),'browserSHA':h(chrome),'browserVersion':'158.0.8127.0'}
assert not a.out.exists();a.out.write_text(json.dumps(receipt,indent=2,sort_keys=True)+'\n');print(h(a.out))
