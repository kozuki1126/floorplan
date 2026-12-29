"""Explicit read-only historical W5 slot48 fixture oracle. No fixture discovery, writes or network."""
import argparse,json
from pathlib import Path
import walkthrough_private_v4_frame_observation_v1 as o
PIN={'job':'10d9403100f5402ad7d67d2954a054551df6577edd8ab4e3993087dd680e0554','capture':'72e86372816e80fda0882cf3e9200c2c60cecce44a695939d7e19109f1b12986','independent':'02d6bad69e510e3d9420ac5a3154f4bf582956cb8ec8ae488cdc1a124b8dfecb','memory':'222e94bd7df3f6f5d4e0c66ffd28a546cf83e591093c1005a23c6de267472128','permit':'f9042df2f0c1db2985e5476e501b54f17cb4327eb09acfda693c4d257f2bb08b','png':'e0c52265c04f6e263d6e890ec9ca62f83bcfd17c29ac67076f73a1ab0c29d6f7'}
EXPECTED_OBSERVATION='ee5ce8168acc0be0751272319c5b011bb5e5dd23e7bbefafba4a87f0bcb37097'
BASE=Path('evidence/w5-slot48-720p96-actual-20261229/originals')
NATIVE={'job':Path('evidence/w5-v4-private-job-bridge-20261229/actual/preflight-result.json'),'capture':BASE/'receipt.json','independent':BASE/'w5-slot48-720p-actual-independent-audit.json','memory':BASE/'summary.json','permit':BASE/'w5-v4-slot48-private-permit.json'}
def safe_member(root,rel,cap):
 o.need(not rel.is_absolute()and '..'not in rel.parts,'fixture-relative-name')
 root=root.resolve(strict=True);p=root
 for part in rel.parts:
  p=p/part;o.need(not p.is_symlink(),'fixture-symlink')
 o.need(p.resolve(strict=True).is_relative_to(root),'fixture-escape')
 return o.l.safe_read(p,cap)
def load(root,repo=False):
 o.need(root.is_dir()and not root.is_symlink(),'fixture-root')
 if repo:
  b={k:safe_member(root,v,o.CAPS[k])for k,v in NATIVE.items()}
  b['png']=b''.join(safe_member(root,BASE/('candidate-slot-000048.png.part%03d'%i),480000)for i in range(5))
 else:
  b={k:safe_member(root,Path(k+('.png'if k=='png'else'.json')),o.CAPS[k])for k in PIN}
 o.need(all(o.l.hashed(v)==PIN[k]for k,v in b.items()),'fixture-exact-known-sha')
 return b
def compare(root,repo=False):
 value=o.validate(load(root,repo),dict(PIN));o.need(value['observationIntegritySha256']==EXPECTED_OBSERVATION,'historical-observation-integrity')
 return value
def main():
 ap=argparse.ArgumentParser(description=__doc__);g=ap.add_mutually_exclusive_group(required=True);g.add_argument('--repo-root',type=Path);g.add_argument('--fixture-dir',type=Path);a=ap.parse_args()
 try:print(json.dumps(compare(a.repo_root or a.fixture_dir,a.repo_root is not None),indent=2,sort_keys=True,allow_nan=False));return 0
 except (o.l.Hold,OSError,ValueError,TypeError,KeyError,IndexError)as e:print(json.dumps({'terminal':'HOLD_W5_ACTUAL_FIXTURE_ORACLE','issue':str(e)if isinstance(e,o.l.Hold)else'missing-or-malformed-explicit-fixture',**o.FLAGS}));return 2
if __name__=='__main__':raise SystemExit(main())
