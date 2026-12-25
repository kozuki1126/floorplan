"""Isolate output trial-density pilot from final BL007 drawing+price source.
No npm/browser/build. Run only on writable root with exact bundle/runner."""
from pathlib import Path
import argparse,hashlib,json,shutil,subprocess,sys,zipfile
a=argparse.ArgumentParser();a.add_argument('--bundle',type=Path,required=True);a.add_argument('--runner-v2',type=Path,required=True)
a.add_argument('--base',type=Path,default=Path('/workspace/scratch/ccdb7c42ce26/bl007-cutaway-drawing-price-current'))
a.add_argument('--candidate',type=Path,default=Path('/workspace/scratch/ccdb7c42ce26/ui-export-prototype-next-current'))
a.add_argument('--tools',type=Path,default=Path('/workspace/scratch/ccdb7c42ce26/export-prototype-pilot-tools'))
args=a.parse_args();base=args.base.resolve();cand=args.candidate.resolve();tools=args.tools.resolve()
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
git=lambda b:hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
assert base.is_dir()and not cand.exists()and not tools.exists()and base!=cand
assert sha(base/'dist/index.html')=='7fa0259afcf6a274599e29173d973a1e5d04e739d380b50234d2567d527e32a4'
bundle=args.bundle.read_bytes();assert hashlib.sha256(bundle).hexdigest()=='fee410f5fdd160e5dc523c4017eabc52e56f9cde2b46bb658a482a6c7adf8bd6'
assert git(bundle)=='85ffe7c57eab76c1ff69b2912fd5ec29b07b8bc1'
runner=args.runner_v2.read_bytes();assert git(runner)=='bd938bdaceb779c779e41466076d997b0b73b122'
expected={'src/components/ExportPanel.tsx':('9855bf88bdf4b05bf8bb4a69e2ec6a1d558b30d5','26482e19ad3bfd7c62158b082eea45321b17839f'),'src/components/ExportPanel.test.ts':('c6b6536a190f9c49c2f7fb59592d9ad389757284','683f7c74fb51c46190f9e7e1588caf7bf67925af')}
price_preserve={'src/components/MetricsPanel.tsx':'182416b27b56f50871c71c226878806e615034cc','src/components/MetricsPanel.test.tsx':'1527fb310f4b46dc401d9474345ad66dc8fda6e6','src/styles.css':'f295573b1d2f286ed8e3d4d096476756bd39ae50'}
def inventory(root):
 paths=[p for part in ['src','assets']for p in (root/part).rglob('*')if p.is_file()]
 paths+=[p for p in root.iterdir()if p.is_file()]
 return {str(p.relative_to(root)):sha(p)for p in sorted(set(paths))}
before=inventory(base)
for name,(pre,post)in expected.items():assert git((base/name).read_bytes())==pre
for name,g in price_preserve.items():assert git((base/name).read_bytes())==g
tools.mkdir()
with zipfile.ZipFile(args.bundle)as z:
 assert z.testzip()is None
 data=z.read('stage.py');assert git(data)=='3722936647cd82d306f7c8e64942f1dee08c6b66';(tools/'stage.py').write_bytes(data)
 for name in ['actual-ab.py','plan.md','bundle-receipt.json']:(tools/name).write_bytes(z.read(name))
(tools/'actual-ab-v2.py').write_bytes(runner)
shutil.copytree(base,cand,symlinks=True,copy_function=shutil.copy2)
assert inventory(cand)==before
subprocess.run([sys.executable,str(tools/'stage.py'),str(cand),'--apply'],check=True)
after=inventory(cand);assert before.keys()==after.keys()
changed={k for k in before if before[k]!=after[k]};assert changed==set(expected),(changed,set(expected))
for name,(pre,post)in expected.items():
 assert git((base/name).read_bytes())==pre and git((cand/name).read_bytes())==post and (base/name).stat().st_ino!=(cand/name).stat().st_ino
for name,g in price_preserve.items():assert git((cand/name).read_bytes())==g
assert inventory(base)==before
receipt={'base':str(base),'candidate':str(cand),'tools':str(tools),'baseIndexSha256':sha(base/'dist/index.html'),'candidateIndexCopiedBaselineNotBuild':sha(cand/'dist/index.html'),'sourceFiles':len(before),'changedPaths':sorted(changed),'preservedPaths':len(before)-len(changed),'pricePathsPreserved':price_preserve,'prePost':{p:{'beforeSha256':before[p],'afterSha256':after[p],'beforeGit':expected[p][0],'afterGit':expected[p][1]}for p in changed},'sourceOnly':True,'buildOrBrowserStarted':False}
(tools/'stage-receipt.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2));print(json.dumps(receipt,ensure_ascii=False))
