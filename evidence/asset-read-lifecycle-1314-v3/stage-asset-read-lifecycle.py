"""Exact source-only staging for custom IDB read lifecycle candidate. Root grant for write mode."""
from pathlib import Path as P
import argparse,hashlib,json,os,shutil
p=argparse.ArgumentParser();p.add_argument('base',choices=['1309','1314-v3']);p.add_argument('mode',choices=['verify','stage-a0','stage-b']);p.add_argument('--adoption-proof');a=p.parse_args()
H=lambda b:hashlib.sha256(b).hexdigest();G=lambda b:hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
DATA={
'1309':('/tmp/opening-drawing-six-quarterturn-1309-full-v2-private',[1309,'dfc3eb0e8bf34c01368612b0151bc740aebc6a08525eecf9ef2930e1c4e7e430'],[1310,'f8289d019c5e33d2f8521d378c5cbec1629786480bd70758b7e180a2d439da72'],[1310,'204dadbe14c9dab63f9c065cc1dcf1bd31472fc37fba303a6fdf8eaf24972805'],'0b8fc4ca9b052d16e043e15c717bfd8df955b142a812923ab1ffb59ad897d880'),
'1314-v3':('/tmp/opening-pair-private-ui-1314-v3-private',[1314,'7fbb0ac2030a53a36052f594c5d1fcc62d0485fe9f94f49fdd611e9d93632795'],[1315,'560cc27de036646e57f1956cc0eba6605532968a998206e3c13135c180be200b'],[1315,'817c776373d90379e48516882e9dc2412f5e53dbc9ab292b724d9d1cd23ff64e'],'57f67251a0bba70e11c72aeb8eef7a4d31059155478185754b6b1614f87f1354')}
base,old,a0,b,config=DATA[a.base];B=P(base);D=P('/tmp/asset-read-lifecycle-payload')
f='src/lib/assetStore.ts';t='src/lib/assetStoreReadLifecycle.test.ts';paths={f:([2433,'361ae5c36aaf245aba70b9d8df5758989c671d7659746f508fb1aac371deaca9','a63be8167dc304396a3e555d01b5bde123775e5a'],[2542,'fcf8743d02ecc1ddb889acdbf227f705d287f559ba8650dc1412decdd0f639e4','6760630babfea2f10229ead78f3330934e209719']),t:(None,[4116,'1b52a562a41ceb1b6aada54e6a60b777a6a26151c416f297b2f04dd92a0b93cc','e1131231d7b97f0e9357cc3e497208f60785a553'])}
def info(p):
 b=p.read_bytes();return [len(b),H(b),G(b)]
def rows(p,k):return {f.relative_to(p).as_posix():[f.stat().st_size,H(f.read_bytes())]for f in(p/k).rglob('*')if f.is_file()}
def fp(d):return [len(d),H(''.join(f'{k}\0{v[0]}\0{v[1]}\n'for k,v in sorted(d.items())).encode())]
def check():
 s=rows(B,'src');assert fp(s)==old and H((B/'vite.config.ts').read_bytes())==config
 assert fp(rows(B,'scripts'))==[57,'958542429e0a79d4a3d9bc5582075e2b1dadfc88e023967466082ca4e57ab1fe']and not any(x.endswith('.actual.test.ts')for x in rows(B,'scripts'))
 assert fp(rows(B,'assets'))==[301,'34ba6ef4ebdd1de247957e28ee116e575017f351dfac2ed9cb36fc0d51df1e28']
 assert info(B/f)==paths[f][0] and not(B/t).exists()
 for n,(_,post)in paths.items():assert info(D/P(n).name)==post and not(D/P(n).name).is_symlink()
 x={**s,t:paths[t][1][:2]};y={**x,f:paths[f][1][:2]};assert fp(x)==a0 and fp(y)==b
 return s,x,y
baseRows,a0Rows,bRows=check()
if a.mode=='verify':
 print(json.dumps(dict(terminal='ASSET_READ_VIRTUAL_SOURCE_ONLY',base=old,A0=a0,B=b,paths=paths,config=config),indent=2));raise SystemExit(0)
if a.base=='1314-v3':
 assert a.adoption_proof
 q=json.loads(P(a.adoption_proof).read_text());assert q['terminal']=='ROOT_VERIFIED_ADOPTED_BASE'and q['source']==old and q['branch']=='work/aaa-foundation-20261223'and q['raw4Verified']and q['defaultOff8Exact']
 h=P(q['fullProofPath']);assert H(h.read_bytes())==q['fullProofSHA'];v=json.loads(h.read_text());assert v['terminal']=='FULL_PASS_ONLY'and v['source']==old and v['actualCounts']==[499,5028]and v['returncode']==0
arm='a0'if a.mode=='stage-a0'else'b';S=P('/tmp/asset-read-lifecycle-'+a.base+'-'+arm);r=P(str(S)+'-stage.json')
assert not os.path.lexists(S)and not os.path.lexists(r)and shutil.disk_usage('/tmp').free>=100*1024*1024
S.mkdir()
for k in ('src','assets','scripts'):shutil.copytree(B/k,S/k,symlinks=True,copy_function=shutil.copy2)
for k in ('vite.config.ts','package.json','package-lock.json','tsconfig.json','tsconfig.app.json','tsconfig.node.json','index.html','README.md'):shutil.copy2(B/k,S/k)
for k in ('node_modules','docs','evidence','artifacts','public'):(S/k).symlink_to((B/k).resolve(strict=True),target_is_directory=True)
for n in ([t]if arm=='a0'else[f,t]):
 q=S/n;assert q.parent.resolve().is_relative_to(S.resolve());shutil.copyfile(D/P(n).name,q)
assert rows(S,'src')==(a0Rows if arm=='a0'else bRows)and rows(S,'assets')==rows(B,'assets')and rows(S,'scripts')==rows(B,'scripts') and H((S/'vite.config.ts').read_bytes())==config and check()==(baseRows,a0Rows,bRows)
o=dict(terminal='SOURCE_STAGE_EXACT_ONLY',arm=arm,source=a0 if arm=='a0'else b,base=old,stage=str(S),sourceExact=True,normalScripts57Exact=True,actualTestExecuted=False,adoption=False);r.write_text(json.dumps(o,indent=2)+'\n');print(json.dumps(o,indent=2))
