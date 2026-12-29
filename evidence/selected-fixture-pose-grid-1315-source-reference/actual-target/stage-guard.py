from pathlib import Path as P
import hashlib,json,os,stat,sys
A=P('/tmp/combined-dirty-idb-1315-private')
B=P(sys.argv[1]) if len(sys.argv)>1 else P('/tmp/inspector-pose-grid-1315-private')
assert A.resolve()!=B.resolve() and B.is_dir() and not B.is_symlink()
DELTA=json.loads("{\"src/components/Inspector.tsx\":{\"old\":{\"bytes\":211667,\"sha256\":\"ed93c86b6a139ab9aad7d835876ad92a81d415b33ff128d75744de54cec51077\",\"git\":\"7d73c2edab64d9df453d1325128d90f6a0143c1d\",\"mode\":\"100644\"},\"new\":{\"bytes\":211777,\"sha256\":\"f64fcbdbe47875bf95cb7fe494457d53e565db4699acd7b2a64426fca62ef0bd\",\"git\":\"d2dcf3dd603b93fa7390eb1a516fc55cb922b555\",\"mode\":\"100644\"}},\"src/components/SelectedFixturePlacement.css\":{\"old\":{\"bytes\":577,\"sha256\":\"ba20c6d4124d8e62c7582e7029729a0e6f69dea6a59a9ad2964ae584a78cc4f7\",\"git\":\"140e3aa3160f2559ddfd753a1094b5a5d51c24c2\",\"mode\":\"100644\"},\"new\":{\"bytes\":1343,\"sha256\":\"cdfaccc4fe5d12f3c8caaac3049d2425f2543251b96929b5c594aa1708f3ed39\",\"git\":\"49f2341a40caf9ebb8d0d83c24cbf966241ae4ac\",\"mode\":\"100644\"}},\"src/components/InspectorBasicPlacementOrder.test.tsx\":{\"old\":{\"bytes\":3252,\"sha256\":\"bb13aacb6c6c42286ecaeb6fb88a3f787f18902babf201a63c37f4dc20047663\",\"git\":\"9566ee9871b3368ea3df7f5c643d86429f94d494\",\"mode\":\"100644\"},\"new\":{\"bytes\":4779,\"sha256\":\"f51c352558c654c494641a38012e087f6369a85452650a4f9b90b56f8aca5fdd\",\"git\":\"a6ea2386d9d29f865f782ab44fe6611125f1367d\",\"mode\":\"100644\"}}}")
def sha(p):
 h=hashlib.sha256()
 with p.open('rb')as f:
  while z:=f.read(1048576):h.update(z)
 return h.hexdigest()
def inv(root,sub):
 rows={}
 for f in (root/sub).rglob('*'):
  assert not f.is_symlink()
  if f.is_file():
   k=f.relative_to(root).as_posix();rows[k]=[f.stat().st_size,sha(f)]
 return rows
def fp(rows):return hashlib.sha256(''.join(f'{k}\0{n}\0{h}\n'for k,(n,h)in sorted(rows.items())).encode()).hexdigest()
a,b=inv(A,'src'),inv(B,'src');assert [len(a),fp(a)]==[1315,'c01b962b22f2072d2ec10016ba40e9bd8f771bd1fa6e41a350565e9b92a3c1ad'];assert [len(b),fp(b)]==[1315,'e8dab5b6cfbcb8f575c19ef332c74090b10ee5040134e2ee706b46f5425e8c85']
assert set(a)==set(b)and {k for k in a if a[k]!=b[k]}==set(DELTA)
for k,v in DELTA.items():
 for r,s,key in [(A,a,'old'),(B,b,'new')]:
  row=v[key];f=r/k;assert s[k]==[row['bytes'],row['sha256']] and stat.S_IMODE(f.stat().st_mode)==0o644
  raw=f.read_bytes();assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()==row['git']
 assert not os.path.samefile(A/k,B/k)
assert inv(A,'scripts')==inv(B,'scripts') and len(inv(B,'scripts'))==57
assert not any(k.endswith('.actual.test.ts')for k in inv(B,'scripts'))
def assets(root):
 rows={}
 for f in (root/'assets').rglob('*'):
  k=f.relative_to(root).as_posix()
  if f.is_symlink():
   assert f.is_file();rows[k]=['link',os.readlink(f),f.stat().st_size,sha(f)]
  elif f.is_file():rows[k]=['file',f.stat().st_size,sha(f)]
  elif f.is_dir():rows[k]=['dir']
  else:raise AssertionError(k)
 return rows
x,y=assets(A),assets(B);assert x==y and len([v for v in x.values()if v[0]!='dir'])==301
for k in ['vite.config.ts','package.json','package-lock.json','tsconfig.json','tsconfig.app.json','tsconfig.node.json','index.html','README.md']:
 assert (A/k).is_file()and not (A/k).is_symlink()and not (B/k).is_symlink() and sha(A/k)==sha(B/k)
assert sha(B/'vite.config.ts')=='57f67251a0bba70e11c72aeb8eef7a4d31059155478185754b6b1614f87f1354'
for k in ['public','node_modules','docs','evidence','artifacts']:
 assert (A/k).is_symlink()and (B/k).is_symlink()and os.readlink(A/k)==os.readlink(B/k)
assert not (B/'dist').exists()
print(json.dumps({'terminal':'NORMAL_INSPECTOR_POSE_GRID_PRIVATE_STAGE_EXACT_ONLY','base':[len(a),fp(a)],'source':[len(b),fp(b)],'delta':DELTA,'normalScripts57AndAssets301Exact':True,'defaultFlagsUnchanged':True,'testsExecuted':False,'browserActual':False,'adoption':False},indent=2))
