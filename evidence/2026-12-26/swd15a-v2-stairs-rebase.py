
# SWD v2 conditional source-only rebase, no test/build/browser or ref mutations
# Run after stair candidate adopted. Destination must be a new isolated clone of exact base.
import pathlib,hashlib,json,sys,os,tempfile
W=pathlib.Path('/workspace/scratch/ccdb7c42ce26')
base=W/'wall-adopted-single-floor-vertical-current1028'
source=W/'swd15a-ui-current1031-v2'
dest=pathlib.Path(sys.argv[1]).resolve()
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
assert len(pre)==1027 and dg(pre)=='1ea50b8b61044dde72d177eac99127e9e1e4569703a9e0841b34cfeafda89037' and dst==pre
assert sha(base/'dist/index.html')=='0d2385188c645a1ae79ed46b7a48acd86ce1bf95793cf1326039705fb0a2e05b'
s=inv(source);assert len(s)==1031 and dg(s)=='7ea868bb610698a45d661ded2fc97182980e2e465bbcaa6bdc269dd34b7f417a'
for k,(before,after) in changes.items():
 assert pre.get(k)==before and s.get(k)==after
for k,(before,after) in changes.items():
 p=dest/k; assert not p.is_symlink()
 data=(source/k).read_bytes()
 # Detach hardlinks; never overwrite base inode.
 fd,tmp=tempfile.mkstemp(dir=p.parent,prefix='.swd-stage-')
 with os.fdopen(fd,'wb') as f:f.write(data)
 os.replace(tmp,p)
 assert sha(p)==after
post=inv(dest)
assert len(post)==1032 and dg(post)=='27df606790b21a2f30355529e5f87bd700f933816b4a3b56f381a6eec5e4e41d'
assert inv(base)==pre and {k for k in pre.keys()|post.keys()if pre.get(k)!=post.get(k)}==set(changes)
print(json.dumps({'base':str(base),'candidate':str(dest),'sourceCount':len(post),'baseInventorySHA256':dg(pre),'candidateInventorySHA256':dg(post),'changes':changes},indent=2))
