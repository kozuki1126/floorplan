#!/usr/bin/env python3
"""Execute only after quiet release. Exact source and build pin for custom plate actual."""
import argparse,hashlib,json
from pathlib import Path
BASE='2b1022adb2990a9bd338fec7e1f4bc43a29667671a6f44860aa87338011321d8'
CAND='b1231e117a4759123d52912a73bea64f535754476b7e6d97a1dc1fc6dcbfe245'
POST={
'src/lib/checkoutCustomPlateReferenceV1.ts':'c87d2fd199a56efa101a5d6ebcd9c4ec2873d822aec75733d57b0ede9d140d00',
'src/lib/checkoutCustomPlateReferenceSvg.ts':'7e5572903443f8a7f63b23bb116be0659de374731a568298eefdc80df79942db',
'src/lib/checkoutCustomPlateReferenceV1.test.ts':'613ffc390b751cc970d8b4be43f3a6ffde12c85c89b2eccf3aae58c43e01b4ca',
'src/components/CheckoutCustomPlateReferenceDialog.tsx':'b8b81e5d1b3126393ab6b4caebd473fb5e0647ce99bfb422e3478bd7f55b8352',
'src/components/CheckoutCustomPlateReferenceDialog.css':'8d620a61e93cca1f75211bca333ae5bb6045af92d4b0da47acf254e364b62350',
'src/components/CheckoutCustomPlateReferenceDialog.test.tsx':'86390f98eb9760b373ab8cdb89bfdd13a89faf3008741e26b4d50fd133dfc78b',
'src/components/CheckoutLongRunComparisonPanel.tsx':'40b9bebd5d0a7f60c8679295a354b6459ca423f4ec15957f1cefbb2025542c89',
'src/components/PlanningReservationReference.tsx':'50495e2a16cadea3afa7dc864818182f71155ce56b890d4f342a718333a02701',
'src/App.tsx':'2d53e627a975fc4369125484346c26fa41128c059ee14eb6e7870cb9e88f7425'}
PRE={
'src/components/CheckoutLongRunComparisonPanel.tsx':'abeadd6399d51a6437920c956a1fe08adcb661d13b05ed601849d5a2624fcbd4',
'src/components/PlanningReservationReference.tsx':'ef21f20de0bb2d04fde17b5c4d2757424d1e356135be98e4569e23e41b8de32c',
'src/App.tsx':'fd803b1c3759b91e71d604a3c146d609640cbdc182d5757a22cf7c39706b49ce'}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def inv(root,dirs):
 out={}
 for d in dirs:
  q=root/d;assert q.is_dir() and not q.is_symlink()
  for p in q.rglob('*'):
   if p.is_file():out[str(p.relative_to(root))]=sha(p)
 return out
def main():
 p=argparse.ArgumentParser();p.add_argument('--base',type=Path,required=True);p.add_argument('--candidate',type=Path,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args()
 B=a.base.resolve(strict=True);C=a.candidate.resolve(strict=True);assert B!=C and not a.out.exists()
 assert sha(B/'dist/index.html')==BASE and sha(C/'dist/index.html')==CAND
 before=inv(B,['src','assets','scripts','public']);after=inv(C,['src','assets','scripts','public'])
 assert sum(k.startswith('src/')for k in before)==1101 and sum(k.startswith('src/')for k in after)==1107
 changed={k for k in before.keys()|after.keys()if before.get(k)!=after.get(k)}
 assert changed==set(POST),(changed^set(POST))
 assert all(before.get(k)==PRE.get(k) and after.get(k)==v for k,v in POST.items())
 assert before['assets/samples/business-samples-linked.json']==after['assets/samples/business-samples-linked.json']=='f02cc25d04545c9cd7658cc85e218a54cafd0b057c008221e79a7c17e6c3ce15'
 out={'scope':'exact current tenant-adopted TRE vs custom plate UI V2; ordinary reference only','base':str(B),'candidate':str(C),'baseBuild':BASE,'candidateBuild':CAND,'baselineFiles':before,'candidateFiles':after,'baselineDist':inv(B,['dist']),'candidateDist':inv(C,['dist']),'browserSHA':'78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121','changed':sorted(changed)}
 a.out.write_text(json.dumps(out,sort_keys=True,indent=2)+'\n')
 print('PIN',sha(a.out),len(before),len(after),len(changed))
if __name__=='__main__':main()
