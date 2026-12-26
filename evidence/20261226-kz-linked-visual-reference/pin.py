"""Static exact source+dist A/B pin for KZ linked H1200/H1650 local reference UI candidate. No build/browser."""
import argparse,hashlib,json
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--base',type=Path,required=True);p.add_argument('--candidate',type=Path,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args()
A,B=a.base.resolve(),a.candidate.resolve()
h=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def inv(root,dirs):return {str(f.relative_to(root)):h(f)for d in dirs for f in(root/d).rglob('*')if f.is_file()}
aa,bb=inv(A,['src','assets','scripts','public']),inv(B,['src','assets','scripts','public'])
expected={'src/components/KzLinkedReservationComparisonPanel.tsx':'b1879409702aff4750def5ac756acf1b859c664c2049bf645ef15ffef420eebf','src/components/KzLinkedReservationComparisonPanel.test.tsx':'1096e377f9dbf131119de09a6cf750ff57a6ca29661fbb258e283f1bafb305ef'}
pre={'src/components/KzLinkedReservationComparisonPanel.tsx':'071c1a726e08622b500fc761291c0799200278bab1ae58ac0f5dffe0ca128aab','src/components/KzLinkedReservationComparisonPanel.test.tsx':'2a3cd7ab1685747c273b5e7839161a5a29064537da4c209004b4627d837b8075'}
diff={k for k in aa.keys()|bb.keys()if aa.get(k)!=bb.get(k)}
assert diff==set(expected),(sorted(diff),sorted(set(expected)))
assert all(bb[k]==v for k,v in expected.items()) and all(aa[k]==v for k,v in pre.items())
for f in ('index.html','package.json','package-lock.json','tsconfig.app.json','tsconfig.json','tsconfig.node.json','vite.config.ts'):
 assert h(A/f)==h(B/f),f
ad,bd=inv(A,['dist']),inv(B,['dist']);assert ad['dist/index.html']=='91b13401324d640ddadb494021f396eb0154f43fd69126e4353ab3225de9fb45' and 'dist/index.html'in bd and ad!=bd
chrome=A.parent/'restore-browser/chromium/chromium';assert h(chrome)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
receipt={'base':str(A),'candidate':str(B),'baseBuild':ad['dist/index.html'],'candidateBuild':bd['dist/index.html'],'baselineFiles':aa,'candidateFiles':bb,'baselineDist':ad,'candidateDist':bd,'sourceDiff':sorted(diff),'browserSHA':h(chrome),'browserVersion':'158.0.8127.0'}
assert not a.out.exists();a.out.write_text(json.dumps(receipt,indent=2,sort_keys=True)+'\n');print(h(a.out))
