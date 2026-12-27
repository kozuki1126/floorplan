#!/usr/bin/env python3
"""W4a V3 exact conditional stage/repin after independently verified VIEW V2 adoption only."""
import argparse,ast,hashlib,json,pathlib,re,shutil,subprocess
p=argparse.ArgumentParser();p.add_argument('--phase',choices=['stage','repin-runner'],required=True);p.add_argument('--root',type=pathlib.Path,required=True);p.add_argument('--adopted-commit',required=True);p.add_argument('--adopted-tree',required=True);p.add_argument('--patch',type=pathlib.Path);p.add_argument('--b-root',type=pathlib.Path);p.add_argument('--old-runner',type=pathlib.Path);p.add_argument('--out',type=pathlib.Path,required=True);a=p.parse_args()
r=a.root.resolve();out=a.out.resolve();assert out.is_relative_to(pathlib.Path('/tmp'))and not out.exists()and r not in out.parents
assert re.fullmatch('[a-f0-9]{40}',a.adopted_commit)and re.fullmatch('[a-f0-9]{40}',a.adopted_tree)and a.adopted_commit!='fbe2fa9fc10b80ee57ab6a9ea09c17b750074f30'
# Caller independently verifies remote adopted commit/tree before this local inventory gate.
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def git(p):
 b=p.read_bytes();return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def inv(r,groups):return {str(p.relative_to(r)):sha(p)for g in groups.split('/')for p in(r/g).rglob('*')if p.is_file()}
def dig(m):return hashlib.sha256(json.dumps(m,sort_keys=True,separators=(',',':')).encode()).hexdigest()
A=(1181,'d4b4a065390b1aae22ce3be5dfc3596a41d659b403037e2a44f75ce0898287a9');B=(1186,'0b95533eb0f879491de1af2197a00f4ff76b8e3ae6973a82f11756554c2217fc')
D=(318,'7f054abdbcabb0e3f5ac7cb02081b0e17832f07088fea8a8676c894384c2b168')
V=(7,'b1be7ba5348c97021289e675b03a214e0d227ceb3a4576b0ed3765f0dd1d6b83');I='2ba1df6a30739c7fa07c01f91fd1eeb9eec421d02e42b16d0643fdc2a55054b0'
delta=json.loads("[[\"src/components/WalkthroughShotInspector.tsx\",null,\"6bb5c383e8b4f3eff6796a7846aaa3b6b07235c74cd70356e0716abf4de501e0\"],[\"src/components/WalkthroughSidecarPanel.css\",\"4b79300d6ac0f3b68b0c28e087a77a986bec6982296c793645c6790768858288\",\"49ba5aa8f959e4aff3627d308d480323310c121dfee829fea9aab3d704a3c4e6\"],[\"src/components/WalkthroughSidecarPanel.test.tsx\",\"72f38a4b96296770733c0b1321c45dea23982aa8d7547a54effbc7b63b7341f4\",\"d125c142582ef5cef687c1b5eb857a5805fe0b9ccf5552842c6ce29c6c89779a\"],[\"src/components/WalkthroughSidecarPanel.tsx\",\"ed4fba897df25ca3fdbfafdd479559e790336b68ca0aef1af8993e9b265e91fd\",\"89b4b17583751b66ed403d0650897b0790a0cd143c4be3d911cab289f5bebbe5\"],[\"src/lib/useWalkthroughSidecarAppSession.test.ts\",\"9612a3d79ad508c26cf2bbedf32fe693da17bdf00accecf642bbc30d0a9f9a67\",\"e9ef313c461e304b557d9b509db4552455ff21d70ad43dba90403a7ceae7d612\"],[\"src/lib/useWalkthroughSidecarAppSession.ts\",\"cc5c641c609d9d6b1bbf5f3449d6b89ff82436b51511a3e59ed1b41f9cd4c2d2\",\"15868e55609e4bc17d50d93fe671992d5411a49b07d8ca31bf0d73e8808a3c33\"],[\"src/lib/walkthroughPlanEditV1.test.ts\",null,\"8a34dc2c083fed850527e94c0d24815c79867dcc2018c63a036d44542dfd44c8\"],[\"src/lib/walkthroughPlanEditV1.ts\",null,\"d7a3cba0fdcc988b4107c747eae407fe35eb021ab291477cd78b6d71340e2fa2\"],[\"src/lib/walkthroughShotInspectorV1.test.ts\",null,\"76d8d4bb10b883ffbe6e306f39b1128d1cc128c5c4a88657a9ecdfbf94e60c07\"],[\"src/lib/walkthroughShotInspectorV1.ts\",null,\"9c66c62a798da0c3807d17066df79f9b758e0341d2afec6dbfdcb322b0f8b3fb\"]]")
src=inv(r,'src');data=inv(r,'assets/public/scripts');dist=inv(r,'dist')
assert (len(src),dig(src))==A and (len(data),dig(data))==D and (len(dist),dig(dist))==V and sha(r/'dist/index.html')==I
assert all(src.get(k)==old for k,old,new in delta)
if a.phase=='stage':
 assert a.patch and git(a.patch)=='dfed147d35212aa882ffb8bf4162381268ffde5d' and sha(a.patch)=='c024c0c10682c8aa4b84a572f3e2a443645c9917082544e93b9cbd6cf6c74ffb'
 subprocess.run(['git','apply','--check',str(a.patch.resolve())],cwd=r,check=True)
 out.mkdir();shutil.copytree(r/'src',out/'src')
 for k in ('index.html','package.json','package-lock.json','tsconfig.json','tsconfig.app.json','tsconfig.node.json','vite.config.ts'):
  if (r/k).is_file():shutil.copy2(r/k,out/k)
 assert inv(out,'src')==src
 subprocess.run(['git','apply','--check',str(a.patch.resolve())],cwd=out,check=True);subprocess.run(['git','apply',str(a.patch.resolve())],cwd=out,check=True)
 b=inv(out,'src');assert (len(b),dig(b))==B and {k:(src.get(k),b.get(k))for k in src.keys()|b.keys()if src.get(k)!=b.get(k)}=={k:(old,new)for k,old,new in delta}
 print(json.dumps({'phase':'source-only','sourceA':A,'sourceB':B,'patchGit':git(a.patch),'rootUnchanged':inv(r,'src')==src,'tests':False,'build':False,'browser':False}));raise SystemExit(0)
assert a.b_root and a.old_runner and git(a.old_runner)=='8aabbb5de7888581c4d69816bfe2cd5f14611a60'
b=inv(a.b_root,'src');bd=inv(a.b_root,'dist');bi=sha(a.b_root/'dist/index.html')
assert (len(b),dig(b))==B and len(bd)==7 and inv(a.b_root,'assets/public/scripts')==data and {k:(src.get(k),b.get(k))for k in src.keys()|b.keys()if src.get(k)!=b.get(k)}=={k:(old,new)for k,old,new in delta}
s=a.old_runner.read_text();pairs=[
 ("ROOTSRC='ce6b989d29fe5e48a1903cbb75e81fa2c8e91fb574ef78505ede1209429bd7f3'",f"ROOTSRC='{A[1]}'"),
 ("BSRC='35133ac28602448730de05533913be3c349bca50738c5bd07d82bb3ce0c2c479'",f"BSRC='{B[1]}'"),
 ("BASE='fbe2fa9fc10b80ee57ab6a9ea09c17b750074f30'",f"BASE='{a.adopted_commit}'"),
 ("(1180,ROOTSRC,1185,BSRC)","(1181,ROOTSRC,1186,BSRC)"),
 ("dcc95878df96c63375c3c0f2ecfd9cd6152f5ca784e6060f08e6d5c45ed7e4c6",V[1]),
 ("0f68318f1513eeea4dc3a7f393f3a33255b0e23a4f877801912f2364bbc1edcf",I),
 ("58ab2aef74e2ee4e9104a03482762083c66d989755a314de16e0a38ba3ae791a",dig(bd)),
 ("f9e56a200d8628964cf60d2294c9c2b2b52556034f50811ac9ea309ad9337b78",bi),
 ("W4a-W900V4-v3-existing-shot-key-public-ui-only","W4a-VIEWV2-v3-existing-shot-key-public-ui-only")]
for x,y in pairs:assert s.count(x)==1,x;s=s.replace(x,y)
ast.parse(s);out.write_text(s);assert inv(r,'src')==src and inv(r,'dist')==dist and inv(r,'assets/public/scripts')==data
print(json.dumps({'phase':'repin-only','sourceA':A,'sourceB':B,'aDist':V[1],'aIndex':I,'bDist':dig(bd),'bIndex':bi,'runnerGit':git(out),'runnerSHA':sha(out),'actualGatesUnchanged':True,'browser':False}))
