#!/usr/bin/env python3
"""W4a exact source-only stage. No build, browser, dependency install or root edit."""
import argparse,hashlib,json,pathlib,shutil,subprocess
p=argparse.ArgumentParser();p.add_argument('--root',required=True,type=pathlib.Path);p.add_argument('--patch',required=True,type=pathlib.Path);p.add_argument('--out',required=True,type=pathlib.Path);a=p.parse_args()
r=a.root.resolve();out=a.out.resolve()
assert r!=out and r not in out.parents and not out.exists()
sha=lambda b:hashlib.sha256(b).hexdigest()
def inv(root):return {str(p.relative_to(root)):sha(p.read_bytes()) for p in (root/'src').rglob('*') if p.is_file()}
def digest(m):return sha(json.dumps(m,sort_keys=True,separators=(',',':')).encode())
expected=["src/components/WalkthroughShotInspector.tsx","src/components/WalkthroughSidecarPanel.css","src/components/WalkthroughSidecarPanel.test.tsx","src/components/WalkthroughSidecarPanel.tsx","src/lib/useWalkthroughSidecarAppSession.test.ts","src/lib/useWalkthroughSidecarAppSession.ts","src/lib/walkthroughPlanEditV1.test.ts","src/lib/walkthroughPlanEditV1.ts","src/lib/walkthroughShotInspectorV1.test.ts","src/lib/walkthroughShotInspectorV1.ts"]
before=inv(r);assert len(before)==1177 and digest(before)=='41688f55d3245c960517f5b46cd753b46a6fc089e132ac5a0e0a2006c1ff6fc3'
assert sha(a.patch.read_bytes())=='d67b4f62d27ac400a368c45845da1f221ed768c2eec78f31c6c883be74f9a1da'
subprocess.run(['git','apply','--check',str(a.patch.resolve())],cwd=r,check=True)
out.mkdir(parents=True)
shutil.copytree(r/'src',out/'src')
for name in ('package.json','package-lock.json','index.html','vite.config.ts','tsconfig.json','tsconfig.app.json','tsconfig.node.json'):
 if (r/name).is_file():shutil.copy2(r/name,out/name)
subprocess.run(['git','apply','--check',str(a.patch.resolve())],cwd=out,check=True)
subprocess.run(['git','apply',str(a.patch.resolve())],cwd=out,check=True)
after=inv(out);changed=sorted(k for k in before.keys()|after.keys() if before.get(k)!=after.get(k))
assert changed==sorted(expected)
assert len(after)==1182 and digest(after)=='a5f782bac670c9d389e88c250d0d4fdd064d7db384eb9a118a45100d79c4275b'
assert inv(r)==before
print(json.dumps({'scope':'W4a source-only','root':str(r),'stage':str(out),'A':{'files':len(before),'sha':digest(before)},'B':{'files':len(after),'sha':digest(after)},'changed':changed,'patchSha':'d67b4f62d27ac400a368c45845da1f221ed768c2eec78f31c6c883be74f9a1da','rootUnchanged':True,'build':False,'browser':False,'testsRun':False},indent=2))
