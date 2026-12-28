"""Floorpoint projected-axis raw4 requalification; exact default-off private stage, root only."""
import pathlib as pl,hashlib,json,sys,os,re,shutil,subprocess,argparse
P=pl.Path;H=lambda b:hashlib.sha256(b).hexdigest();sha=lambda p:H(p.read_bytes());G=lambda b:hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
M={'1310':([1309,'dfc3eb0e8bf34c01368612b0151bc740aebc6a08525eecf9ef2930e1c4e7e430'],[1310,'c01a823dd2ce919b4d9952d873a33317d2dc8468f0d672698ce79c2801d83e84'],'0b8fc4ca9b052d16e043e15c717bfd8df955b142a812923ab1ffb59ad897d880','836d45a31e411805776480d39ab15fc2f8f00fd64ef10d9fff9e9828babf39b3','8ec117a38067099facded6778aeaf33e4b5e33c0'),
 '1315':([1314,'7ae3bca1eca9e040b35afdf223d2a33308995a6cd8805d91506fefa160df7eeb'],[1315,'8191ee5c3dbd2f05846cbd9a9e0af42874b2af98838a1435cf01f6ffbe35cd74'],'31d7906a13c69e2d25786fd27664b3b2bd9b7e16a1c0d8aca8e76795d87331f8','4fade1d00a477d0c3c9725b6df9d02734fe3f2585a6fb6d47fc8c0b7bbec8de7','5b88af55a7f5f19e24c8dfd21dadb41a220c43bf')}
ARMS={'historical':['0eedc1187d900a5035043783f6df473d349dfb0cce9a8d3e1869866206bcba3c','7df7a8ab80a0dfa98457594b404d552f716c2937bc5fb4e0c1883faad7700b3b','5707d31ae230b1bc467e0e95b049a1d0e89389f157c470337fb85fdbb30b2a24','12d92d61afc1c8c19f6066fe8c53d0962a2b109d64d6090bed11275f19313701'],
'p0':['3e65704b6b04b98ec3b35febe6a9c4b372143286b898b4fb81423ce7a46617e4','4a625deeedfabb42ccafe134977f60f934c8eeccff26b3f6e6dc32ed0cc0ccec','a235aa2e0bc03a09d3ccca54add23cbc9086c6d930a9e118d1a4514a1185b3d2','e77fedb4f4006d9e1fbc4d0bef5c45f73d8b9591c65eb5cfd9bb57f6ebc2aa9d'],
'active':['79d7fdbf71e8a6d7bbb5af143c18273dad80a3b2ceda195e64f3946356cad734','c1bd35a2ddaede3f040812c350476e78b1d08d34dd19c2e3648a06ceef3755cb','aa2ee5d82f8ff8a29f03f49cf8c583a9348a15610a23514babb0f59195fc26f7','65e92ec78742f2a5f63f0040d0298c97b43681cc6b2342fec11a0b332807ecf5'],
'passive':['9fcc66c1ce5088fdaf8d371a4efde929f9f043f346f52debea8a040a1ddad082','73e6b4adb50d8d6507d35d363002c3d024f07ab8151bf7ae27ed2db4e1ecff6f','65b8484599bdd4dea5f9d4d2e554700efa7d2109e0a42ae05a4687038fcc3fd6','76cb140ec8ceaf07954661fa43b5c408d2477b980d47e377877f8ff90d3038ce']}
FS=['manifest.json','supervisor.json','worker/receipt.json','worker/offline-diagnostic.glb'];ALG='sorted-src-path-NUL-size-NUL-sha256-LF-v1'
parser=argparse.ArgumentParser();parser.add_argument('candidate',choices=M);parser.add_argument('step',choices=['verify','stage',*ARMS]);parser.add_argument('--adoption-proof');a=parser.parse_args();old,new,config,contractSha,contractGit=M[a.candidate];prefix='/tmp/floorpoint-projected-'+a.candidate
S=P(prefix+'-normal');ST=P(prefix+'-raw4-private');R0=P('/tmp/offline-cg-source-opening-drawing-six-1309-native-raw4-v2')
def fresh(p):assert not os.path.lexists(p),str(p)
def inv(r,k):return {f.relative_to(r).as_posix():[f.stat().st_size,sha(f)]for f in(r/k).rglob('*')if f.is_file()}
def fp(d):return [len(d),H(''.join(f'{k}\0{n}\0{h}\n'for k,(n,h)in sorted(d.items())).encode())]
def src(v):return dict(files=v[0],sha256=v[1],algorithm=ALG)
def prior0(m):return P('/tmp/offline-cg-result-pack-opening-drawing-six-1309-v2-'+m)
def out(m):return P(prefix+'-raw4-'+m)
def proof():
 if a.candidate=='1315':
  assert a.adoption_proof
  q=P(a.adoption_proof);j=json.loads(q.read_text());assert j['terminal']=='ROOT_VERIFIED_ADOPTED_BASE'and j['source']==old and j['raw4Verified']and j['defaultOff8Exact']and set(j['raw4Paths'])==set(ARMS)
  return j
 return None
def predecessor(m):
 p=prior0(m);assert [sha(p/k)for k in FS]==ARMS[m]
 if a.candidate=='1315':
  j=proof();p=P(j['raw4Paths'][m])
  assert [sha(p/k)for k in FS[2:]]==ARMS[m][2:]
 m0=json.loads((p/FS[0]).read_text());w=json.loads((p/FS[1]).read_text())
 assert m0['sourceInventory']==src(old)and m0['toolPins']['baseViteConfigSha256']==config and w['sourceAfter']==src(old)and w['preflight']['sourceInventory']==src(old)and w['terminal']=='OFFLINE_CG_DIAGNOSTIC_PASS_ONLY'and w['workerReceiptSha']==ARMS[m][2]and w['manifestSha']==sha(p/FS[0])
 return p
def repin():
 b=(R0/'scripts/offline-cg/contract.mjs').read_bytes()
 assert H(b)=='765e2af8b6d1d37c7bfc6b964308141002b694d0241110160ffbeb1347a3c0eb'
 x=b"files:1309,sha256:'dfc3eb0e8bf34c01368612b0151bc740aebc6a08525eecf9ef2930e1c4e7e430'";assert b.count(x)==1;b=b.replace(x,f"files:{new[0]},sha256:'{new[1]}'".encode(),1)
 x=b"baseViteConfigSha256:'0b8fc4ca9b052d16e043e15c717bfd8df955b142a812923ab1ffb59ad897d880'";assert b.count(x)==1;b=b.replace(x,f"baseViteConfigSha256:'{config}'".encode(),1)
 assert len(b)==17072 and H(b)==contractSha and G(b)==contractGit;return b
def basecheck():
 assert fp(inv(S,'src'))==new and sha(S/'vite.config.ts')==config and fp(inv(S,'assets'))==[301,'34ba6ef4ebdd1de247957e28ee116e575017f351dfac2ed9cb36fc0d51df1e28']
 assert fp(inv(S,'scripts'))==[57,'958542429e0a79d4a3d9bc5582075e2b1dadfc88e023967466082ca4e57ab1fe']
 for k in ('full','off','floor-on','native'):
  p=P(prefix+'-'+k+'.json');v=json.loads(p.read_text());assert v['terminal']==k.upper()+'_PASS_ONLY' and v['source']==new and v['returncode']==0 and v['sourceExact'] and sha(P(prefix+'-'+k+'.log'))==v['logSHA']
  if k=='off':assert v['normalEightExact'] is True
  if k=='floor-on':assert v['privateFloorOnly'] is True
  if k=='native':assert v['actualWorkerSeparate'] is True and v['actualBrowser'] is False
 proof()
 for m in ARMS:predecessor(m)
def stagecheck():
 basecheck();assert inv(ST,'src')==inv(S,'src') and inv(ST,'assets')==inv(S,'assets') and sha(ST/'vite.config.ts')==config
 r=inv(R0,'scripts');q=inv(ST,'scripts');assert len(r)==len(q)==54 and set(r)==set(q)and {k for k in r if r[k]!=q[k]}=={'scripts/offline-cg/contract.mjs'} and (ST/'scripts/offline-cg/contract.mjs').read_bytes()==repin()
 assert not any(x.endswith('.actual.test.ts')for x in q)
def env():
 e=os.environ.copy()
 for k in ('VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE','NODE_OPTIONS'):e.pop(k,None)
 return e
b=repin()
if a.step=='verify':
 for m in ARMS:assert [sha(prior0(m)/k)for k in FS]==ARMS[m]
 print(json.dumps(dict(terminal='RAW4_SOURCE_REPIN_VIRTUAL_ONLY',source=new,old=old,contractSHA=contractSha,contractGit=contractGit,prior1309Exact=True,conditional1314RequiresAdoption=a.candidate=='1315'),indent=2));sys.exit(0)
if a.step=='stage':
 basecheck();fresh(ST);assert shutil.disk_usage('/tmp').free>=120*1024*1024;ST.mkdir()
 shutil.copytree(S/'src',ST/'src',symlinks=True,copy_function=shutil.copy2);shutil.copytree(R0/'scripts',ST/'scripts',symlinks=True,copy_function=shutil.copy2)
 for n in ('assets','node_modules','public','docs','evidence','artifacts'):(ST/n).symlink_to((S/n).resolve(strict=True),target_is_directory=True)
 for n in ('vite.config.ts','package.json','package-lock.json','tsconfig.json','tsconfig.app.json','tsconfig.node.json','index.html','README.md'):shutil.copyfile(S/n,ST/n)
 p=ST/'scripts/offline-cg/contract.mjs';assert sha(p)=='765e2af8b6d1d37c7bfc6b964308141002b694d0241110160ffbeb1347a3c0eb';p.write_bytes(b);stagecheck()
 print(json.dumps(dict(terminal='RAW4_PRIVATE_STAGE_EXACT_ONLY',source=new,sourceSeparateFromNormal=True,contractSha=contractSha,scriptFiles54=True),indent=2));sys.exit(0)
stagecheck();m=a.step;before=predecessor(m);v=json.loads((before/FS[0]).read_text());o=out(m);fresh(o);assert shutil.disk_usage('/tmp').free>=90*1024*1024;assert int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M).group(1))>=4194304
v['sourceRoot']=str(ST);v['sourceInventory']=src(new);v['outputDir']=str(o);v['toolPins']['baseViteConfigSha256']=config
if m!='historical':
 h=out('historical')/FS[2];assert h.read_bytes()==(predecessor('historical')/FS[2]).read_bytes()and v['controls']['serialHistoricalReceipt']['sha256']==ARMS['historical'][2];v['controls']['serialHistoricalReceipt']['path']=str(h)
p=P(prefix+'-raw4-'+m);mp=P(str(p)+'.manifest.json');lp=P(str(p)+'.log');vp=P(str(p)+'.verify.json')
for q in (mp,lp,vp):fresh(q)
cmd=['node','scripts/offline-cg/make-manifest.mjs',v['admissionId'],v['sourceRoot'],v['native']['path'],v['outputDir'],*[k+'='+z['path']for k,z in v['controls'].items()]]
raw=subprocess.check_output(cmd,cwd=ST,env=env());assert json.loads(raw)==v and raw==(json.dumps(v,ensure_ascii=False,indent=2)+'\n').encode();mp.write_bytes(raw)
with lp.open('xb')as f:rc=subprocess.run(['node','scripts/offline-cg/supervisor.mjs','--manifest',str(mp),'--sha256',H(raw)],cwd=ST,env=env(),stdout=f,stderr=subprocess.STDOUT).returncode
assert rc==0
assert (o/FS[0]).read_bytes()==raw and (o/FS[2]).read_bytes()==(before/FS[2]).read_bytes() and (o/FS[3]).read_bytes()==(before/FS[3]).read_bytes()
x=json.loads((before/FS[1]).read_text());y=json.loads((o/FS[1]).read_text())
assert y['preflight']=={**x['preflight'],'sourceInventory':src(new)}and y['sourceAfter']==src(new)and y['verified']==x['verified']and y['workerExit']==x['workerExit']and y['workerReceiptSha']==ARMS[m][2]and y['manifestSha']==H(raw)
trace=[json.loads(x)for x in(o/'worker/trace.jsonl').read_bytes().splitlines()];assert [x['seq']for x in trace]==list(range(1,len(trace)+1))and sum(x['stage']=='terminal'for x in trace)==1
stagecheck();r=dict(terminal='FLOORPOINT_PROJECTED_RAW4_DEFAULT_OFF_BYTE_EXACT_ONLY',mode=m,sourceInventory=src(new),rawSHA=ARMS[m][3],workerReceiptSHA=ARMS[m][2],manifestSHA=H(raw),logSHA=sha(lp),sourceExact=True,rendererAdmission=False,videoAdmission=False,packageAdmission=False)
vp.write_text(json.dumps(r,indent=2,sort_keys=True)+'\n');print(json.dumps(r,indent=2))
