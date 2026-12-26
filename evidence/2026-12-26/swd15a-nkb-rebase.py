# Prospective NKB adopted base -> SWD v2 exact6, after root approval only.
import pathlib,hashlib,json,sys,os,tempfile
W=pathlib.Path('/workspace/scratch/ccdb7c42ce26')
base=W/'nkb120-placement-ui-current1033';source=W/'swd15a-ui-current1032-v2';dest=pathlib.Path(sys.argv[1]).resolve()
assert dest not in (base,source) and dest.is_dir() and dest.parent==W
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def inv(p):return {str(f.relative_to(p)):sha(f) for f in (p/'src').rglob('*')if f.is_file()}
def dg(i):return hashlib.sha256(json.dumps(i,sort_keys=True,separators=(',',':')).encode()).hexdigest()
changes={
 "src/components/SwdTabletopReference.css":(None,"deab8f7e0a2dd9af2496b10e402de760a472e0f5d768b2af7091b32c5686fcac"),
 "src/components/DimensionReferenceWorkspace.tsx":("1ddd014adacd7fe3521406b439c4437a990bef5c0b9df92b391b5c73be4bb393","062c39290a9a600dac00d8832583d305747cc17747be2af3e86c91ca239fae3d"),
 "src/components/SwdTabletopReference.test.tsx":(None,"bef863c3edaef21ef6fdd579d33e32579369037eda74d6c51f5be60b7925f588"),
 "src/lib/swd15aTabletopReference.test.ts":(None,"b50cdf1d504d976df1cba5ddd84d924cadb911e8b921a1a98a1d2c647bae09b8"),
 "src/lib/swd15aTabletopReference.ts":(None,"f44eeb2fbb6a3d792a7a68ffaf723edf955108b98a988f2001e7c16d514c2293"),
 "src/components/SwdTabletopReference.tsx":(None,"e3da8846597dc55e4e1ed810476fed7d4c83d14e383a69c7e1360e1ba90ac133"),
}
pre=inv(base);dst=inv(dest)
assert len(pre)==1033 and dg(pre)=='f9d82273f0276c42af84f79006ec9a41b6cdcff727a167bde324588ba324f882' and dst==pre
assert sha(base/'dist/index.html')=='4fe8c41ec9823e8f642831c4db4883765b447900e599637f2245a1a407d67c49'
s=inv(source);assert len(s)==1032 and dg(s)=='27df606790b21a2f30355529e5f87bd700f933816b4a3b56f381a6eec5e4e41d'
for k,(before,after) in changes.items():assert pre.get(k)==before and s.get(k)==after
for k,(before,after) in changes.items():
 p=dest/k;assert not p.is_symlink();fd,tmp=tempfile.mkstemp(dir=p.parent,prefix='.swd-stage-')
 with os.fdopen(fd,'wb')as f:f.write((source/k).read_bytes())
 os.replace(tmp,p);assert sha(p)==after
post=inv(dest)
assert len(post)==1038 and dg(post)=='dc75a343f60bf35b057ef909237fae0cd3a535f91ab6a76e0774866b331f1575'
assert inv(base)==pre and {k for k in pre.keys()|post.keys()if pre.get(k)!=post.get(k)}==set(changes)
print(json.dumps({'scope':'conditional exact stage, no execution or ref update','base':str(base),'candidate':str(dest),'sourceCount':len(post),'baseInventorySHA256':dg(pre),'candidateInventorySHA256':dg(post),'changes':changes},indent=2))
