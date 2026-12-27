#!/usr/bin/env python3
"""Conditional W900 adoption only. Verify exact live root; no browser/build/tests.
For VIEW repin the original actual runner with only the declared pin changes, then
run current A0 outside this script. Stage only after its actual access deficit."""
import argparse,ast,hashlib,json,pathlib,re,shutil,subprocess
p=argparse.ArgumentParser()
p.add_argument('--root',required=True,type=pathlib.Path);p.add_argument('--adopted-commit',required=True);p.add_argument('--adopted-tree',required=True)
p.add_argument('--lane',required=True,choices=['W4a','VIEW']);p.add_argument('--phase',required=True,choices=['repin-view-runner','stage'])
p.add_argument('--patch',type=pathlib.Path);p.add_argument('--original-view-runner',type=pathlib.Path);p.add_argument('--baseline-proof',type=pathlib.Path);p.add_argument('--out',required=True,type=pathlib.Path)
a=p.parse_args();r=a.root.resolve();out=a.out.resolve();assert out.is_relative_to(pathlib.Path('/tmp')) and not out.exists() and r not in out.parents
assert re.fullmatch('[a-f0-9]{40}',a.adopted_commit) and re.fullmatch('[a-f0-9]{40}',a.adopted_tree)
assert a.adopted_commit!='65c1791826e0bbd1c36a5bad84b8d028783979af'
# Caller is responsible for independently verifying the remote adoption; local
# checkout may be a sync mirror rather than a git HEAD at that remote commit.
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def git(p):
 b=p.read_bytes();return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def inv(root,groups):return {str(p.relative_to(root)):sha(p) for g in groups.split('/') for p in (root/g).rglob('*') if p.is_file()}
def dig(m):return hashlib.sha256(json.dumps(m,sort_keys=True,separators=(',',':')).encode()).hexdigest()
src=inv(r,'src');data=inv(r,'assets/public/scripts');dist=inv(r,'dist')
A=(1180,'ce6b989d29fe5e48a1903cbb75e81fa2c8e91fb574ef78505ede1209429bd7f3')
B={'W4a':(1185,'29a82507f92fc5c00f881146572661903bea36179e115ec26d937289646a60a8'),'VIEW':(1181,'ddb7cbeeb4d6581f3cf5011c33d945b7bb8cb5041f37f56308078d3108be655a')}
D=(318,'7f054abdbcabb0e3f5ac7cb02081b0e17832f07088fea8a8676c894384c2b168')
V=(7,'dcc95878df96c63375c3c0f2ecfd9cd6152f5ca784e6060f08e6d5c45ed7e4c6');I='0f68318f1513eeea4dc3a7f393f3a33255b0e23a4f877801912f2364bbc1edcf'
assert (len(src),dig(src))==A and (len(data),dig(data))==D and (len(dist),dig(dist))==V and sha(r/'dist/index.html')==I
if a.phase=='repin-view-runner':
 assert a.lane=='VIEW' and a.original_view_runner and git(a.original_view_runner)=='0670eaafc0c54aa0bff9e00a6dc2ab1acfc2ceb9'
 old=a.original_view_runner.read_text();new=old
 pairs=[
 ("BASE='65c1791826e0bbd1c36a5bad84b8d028783979af'",f"BASE='{a.adopted_commit}'"),
 ("SRC=(1177,'41688f55d3245c960517f5b46cd753b46a6fc089e132ac5a0e0a2006c1ff6fc3')",f"SRC={A!r}"),
 ("BSRC=(1178,'44fe4491d7e22867cf3130518b8594d4464ac77006119812a04e72db72081e30')",f"BSRC={B['VIEW']!r}"),
 ("DIST=(7,'7a3599df11c1645856946fde191becd7b23f4b699f3c8dd4faece3512388e927')",f"DIST={V!r}"),
 ("INDEX='624101f35eb7fc3af338e946c8cdb924fda202433b4140ac287ef2c24789c7b3'",f"INDEX='{I}'"),
 ("CG-viewing-template-priority-public-v1","W900V4-viewing-template-priority-public-v1")]
 for before,after in pairs:
  # match an entire assignment line to avoid SRC/BSRC substring collisions
  if '=' in before:
   assert new.splitlines().count(before)==1,before
   new='\n'.join(after if line==before else line for line in new.split('\n'))
  else:assert new.count(before)==1;new=new.replace(before,after)
 ast.parse(new);out.write_text(new);assert inv(r,'src')==src and inv(r,'dist')==dist and inv(r,'assets/public/scripts')==data
 print(json.dumps({'phase':a.phase,'verifiedSource':A,'verifiedDist':V,'adoptedCommit':a.adopted_commit,'runnerGit':git(out),'runnerSha256':sha(out),'pinOnly':True,'browser':False}));raise SystemExit(0)
assert a.patch and git(a.patch)=={'W4a':'e0922bf99052454927e98af73921408eee498c80','VIEW':'3337e7b3a167f7b0480533e94405d29fe9085faa'}[a.lane]
delta=json.loads("{\"W4a\":[[\"src/components/WalkthroughShotInspector.tsx\",null,\"3d24491e0d38f30f7c2507f91e6656930304926fa6236541cbafdd0e86e46cfc\"],[\"src/components/WalkthroughSidecarPanel.css\",\"4b79300d6ac0f3b68b0c28e087a77a986bec6982296c793645c6790768858288\",\"49ba5aa8f959e4aff3627d308d480323310c121dfee829fea9aab3d704a3c4e6\"],[\"src/components/WalkthroughSidecarPanel.test.tsx\",\"72f38a4b96296770733c0b1321c45dea23982aa8d7547a54effbc7b63b7341f4\",\"de9024552020315bb8307a44992d18bcea562bff0c8be6c5a9cb33e5c9291064\"],[\"src/components/WalkthroughSidecarPanel.tsx\",\"ed4fba897df25ca3fdbfafdd479559e790336b68ca0aef1af8993e9b265e91fd\",\"89b4b17583751b66ed403d0650897b0790a0cd143c4be3d911cab289f5bebbe5\"],[\"src/lib/useWalkthroughSidecarAppSession.test.ts\",\"9612a3d79ad508c26cf2bbedf32fe693da17bdf00accecf642bbc30d0a9f9a67\",\"e9ef313c461e304b557d9b509db4552455ff21d70ad43dba90403a7ceae7d612\"],[\"src/lib/useWalkthroughSidecarAppSession.ts\",\"cc5c641c609d9d6b1bbf5f3449d6b89ff82436b51511a3e59ed1b41f9cd4c2d2\",\"15868e55609e4bc17d50d93fe671992d5411a49b07d8ca31bf0d73e8808a3c33\"],[\"src/lib/walkthroughPlanEditV1.test.ts\",null,\"8a34dc2c083fed850527e94c0d24815c79867dcc2018c63a036d44542dfd44c8\"],[\"src/lib/walkthroughPlanEditV1.ts\",null,\"3d9b99590a9b561cb619886decaf949ab82012898c563df6a9aead192d7e40b6\"],[\"src/lib/walkthroughShotInspectorV1.test.ts\",null,\"76d8d4bb10b883ffbe6e306f39b1128d1cc128c5c4a88657a9ecdfbf94e60c07\"],[\"src/lib/walkthroughShotInspectorV1.ts\",null,\"9c66c62a798da0c3807d17066df79f9b758e0341d2afec6dbfdcb322b0f8b3fb\"]],\"VIEW\":[[\"src/components/ViewPanel.tsx\",\"93c8392e4b50b37fefc6e19253372ff7f9e6ea581d13d95ce81459fed631d681\",\"d13f37cca6bf6c3adb9f08d54e9c72e07ff7145ff67ef8be90e59978b3206309\"],[\"src/components/ViewPanelViewingTemplatePriority.test.tsx\",null,\"cba7e2ddc8bd48efa27234a16c49bea1ab30393553ffc8f7ffeed09e6b0a3aec\"]]}")[a.lane]
assert all(src.get(k)==old for k,old,new in delta)
if a.lane=='VIEW':
 assert a.baseline_proof
 b=json.loads(a.baseline_proof.read_bytes())
 assert b['schema']=='W900V4-viewing-template-priority-public-v1' and b['base']==a.adopted_commit and b['sourceA']==list(A) and b['phase']=='a0' and b['terminal']=='A0_ACCESS_DEFICIT_ADMIT' and b['width']==390 and b['view']=='plan'
 assert b['projectSHA']=='e95789f17a4b1c99762decba0dc460683cb89130fa88758569343e4a370fd2b7' and b['arms']['A0']['first']['visibleCount']<4 and b['arms']['A0']['wheelCount']>0
subprocess.run(['git','apply','--check',str(a.patch.resolve())],cwd=r,check=True)
out.mkdir();shutil.copytree(r/'src',out/'src')
for k in ('index.html','package.json','package-lock.json','tsconfig.json','tsconfig.app.json','tsconfig.node.json','vite.config.ts'):
 if (r/k).is_file():shutil.copy2(r/k,out/k)
assert inv(out,'src')==src
subprocess.run(['git','apply','--check',str(a.patch.resolve())],cwd=out,check=True)
subprocess.run(['git','apply',str(a.patch.resolve())],cwd=out,check=True)
next=inv(out,'src');assert (len(next),dig(next))==B[a.lane]
assert {k:(src.get(k),next.get(k)) for k in src.keys()|next.keys() if src.get(k)!=next.get(k)}=={k:(old,new)for k,old,new in delta}
assert inv(r,'src')==src and inv(r,'assets/public/scripts')==data and inv(r,'dist')==dist
print(json.dumps({'phase':'source-only-stage','lane':a.lane,'adoptedCommit':a.adopted_commit,'adoptedTree':a.adopted_tree,'sourceA':A,'sourceB':B[a.lane],'patchGit':git(a.patch),'rootUnchanged':True,'baselineProofSHA':sha(a.baseline_proof) if a.baseline_proof else None,'build':False,'browser':False,'tests':False},indent=2))
