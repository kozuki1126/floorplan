"""Root-only source/raster diagnostic in an isolated stage. No normal test discovery mutation."""
from pathlib import Path as P
import argparse,hashlib,json,os,re,shutil,subprocess,sys
BASE=P('/tmp/opening-pair-private-ui-1314-v3-private')
B=P('/tmp/mugi-six-opening-reference-1315-v2-actual-private')
PAY=P('/tmp/mugiSixOpeningReferenceV2.ts')
WORKER=P('/tmp/mugi-six-opening-reference-1315-v2.worker.ts')
RASTER=P('/tmp/mugi-six-opening-reference-1315-v2-raster.py')
PREFIX=P('/tmp/mugi-six-opening-reference-1315-v2')
OUT=P('/tmp/mugi-six-opening-reference-1315-v2-source-actual')
REL='scripts/mugi-six-opening-reference-1315-v2.actual.test.ts'
NEW='src/lib/mugiSixOpeningReferenceV1.ts'
OLD=(1314,'7fbb0ac2030a53a36052f594c5d1fcc62d0485fe9f94f49fdd611e9d93632795')
EXPECTED=(1315,'4db4fc170a257549aae7d72bcd4e991b00876510010f1fd5fe8c70450b758e83')
PINS={PAY:'6c953e1b473a6fdaac720a50272a5b5485fc87c8',WORKER:'36736190696c5f85fe0fc64fe8d519b7c3d0cd0e',RASTER:'a79ea2c9ef125c04c04ebbe80ea5339c94ef6e8b'}
H=lambda b:hashlib.sha256(b).hexdigest()
G=lambda b:hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
CFG=['vite.config.ts','package.json','package-lock.json','tsconfig.app.json','tsconfig.node.json','tsconfig.json','index.html','README.md']
LINKS=['node_modules','public','docs','artifacts','evidence']
def pin(p,g):b=p.read_bytes();assert G(b)==g,str(p);return b
def sig(b):return [len(b),H(b)]
def fresh(p):assert not os.path.lexists(p),str(p)
def source(root,private=False):
 d={};inodes={}
 for p in(root/'src').rglob('*'):
  assert not p.is_symlink()
  if p.is_file():
   b=p.read_bytes();k=str(p.relative_to(root));s=p.stat();d[k]=sig(b);inodes[k]=(s.st_dev,s.st_ino,s.st_nlink)
   if private:assert s.st_nlink==1,str(p)
 return d,inodes
def inv(d):return len(d),H(''.join(f'{k}\0{n}\0{h}\n'for k,(n,h)in sorted(d.items())).encode())
def scripts(r):return {f.relative_to(r/'scripts').as_posix():sig(f.read_bytes())for f in(r/'scripts').rglob('*')if f.is_file()}
def pre():
 for p,g in PINS.items():pin(p,g)
 priorhold=P('/tmp/mugi-six-opening-reference-1315-actual.json');priorlog=P('/tmp/mugi-six-opening-reference-1315-actual.log')
 assert H(priorhold.read_bytes())=='bd6e0ec2eaf71f40eaaf96f657c1c0d8b0d68741113d35fc22b5196a51c8e09d'and H(priorlog.read_bytes())=='c882530b7f54fb6ff3b4c42b11701bef478bd6d5be76ab183909cb48d2081320'
 h=json.loads(priorhold.read_bytes());assert h['terminal']=='HOLD'and h['sourceExact']and h['returncode']==1 and b'canonical-source-hold'in priorlog.read_bytes()and not P('/tmp/mugi-six-opening-reference-1315-source-actual').exists()
 a,i=source(BASE);assert inv(a)==OLD and NEW not in a
 assert sig(PAY.read_bytes())==[23608,'4fb829c57bb5e78a4f9aa1ed11457a6cd5d21336ebabf567dbb8d04988b88fad']
 d={**a,NEW:sig(PAY.read_bytes())};assert inv(d)==EXPECTED
 assert H((BASE/'vite.config.ts').read_bytes())=='57f67251a0bba70e11c72aeb8eef7a4d31059155478185754b6b1614f87f1354'
 assert len(scripts(BASE))==57 and not any((BASE/'scripts').rglob('*.actual.test.ts'))
 f=P('/tmp/opening-pair-private-ui-1314-v3-full.json');raw=f.read_bytes();assert H(raw)=='d327f25bec07ede8b4f0c76258e858dfcb0035baccc188255309d4608c398b9f'
 q=json.loads(raw);assert q['terminal']=='FULL_PASS_ONLY'and q['source']==list(OLD)and q['sourceExact']and q['actualCounts']==[499,5028]and H(P('/tmp/opening-pair-private-ui-1314-v3-full.log').read_bytes())==q['logSha256']
 return a,i,d
def verify():
 a,i,d=pre();b,j=source(B,True);assert b==d and inv(b)==EXPECTED and all(i[k][:2]!=j[k][:2]for k in a)
 assert all((B/n).read_bytes()==(BASE/n).read_bytes()for n in CFG)
 assert all((B/n).is_symlink()and (B/n).resolve(strict=True)==(BASE/n).resolve(strict=True)for n in LINKS)
 assert scripts(B)=={**scripts(BASE),REL.removeprefix('scripts/'):sig(WORKER.read_bytes())}
 assert not (B/REL).is_symlink()and (B/REL).stat().st_nlink==1 and G((B/REL).read_bytes())==PINS[WORKER]
 return True
def rec(t):return P(str(PREFIX)+'-'+t+'.json')
def log(t):return P(str(PREFIX)+'-'+t+'.log')
def write(p,d):fresh(p);p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n');print(p.read_text(),flush=True)
def stage():
 a,i,_=pre();fresh(B);fresh(rec('stage'));assert shutil.disk_usage(B.parent).free>=100*1024*1024
 B.mkdir()
 for n in ('src','assets','scripts'):shutil.copytree(BASE/n,B/n,symlinks=True,copy_function=shutil.copy2)
 for n in CFG:shutil.copy2(BASE/n,B/n)
 for n in LINKS:assert(BASE/n).is_symlink();(B/n).symlink_to((BASE/n).resolve(strict=True),target_is_directory=True)
 for n,p in [(NEW,PAY),(REL,WORKER)]:fresh(B/n);(B/n).write_bytes(pin(p,PINS[p]))
 verify();assert source(BASE)==(a,i)
 write(rec('stage'),{'terminal':'MUGI_SIX_OPENING_REFERENCE_ISOLATED_STAGE_EXACT','source':EXPECTED,'ordinarySourceUnchanged':True,'normalScripts57Unchanged':True,'privateWorkerOnlyInActualStage':True,'priorFull499_5028':True,'publicActivation':False})
def mem(t):
 m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M)[1])
 if m<4194304:
  p=rec(t+'-resource-first-hold')
  if not p.exists():write(p,{'terminal':'HOLD_BEFORE_EXECUTION','task':t,'MemAvailableKiB':m,'minimumKiB':4194304})
  raise SystemExit(f'resource HOLD {t} {m}KiB')
 return m
def cpu():return re.search(r'^Cpus_allowed_list:\s+(\S+)',P('/proc/self/status').read_text(),re.M)[1].split(',')[0].split('-')[0]
def env():
 e=os.environ.copy()
 for k in ['VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE','NODE_OPTIONS']:e.pop(k,None)
 e['FP_MUGI_SIX_OPENING_OUT']=str(OUT);return e
def prior(t):
 q=json.loads(rec(t).read_bytes());assert q['terminal']==t.upper()+'_PASS_ONLY'and q['source']==list(EXPECTED)and q['sourceExact']and H(log(t).read_bytes())==q['logSha256'];return q
def run(t):
 verify();assert json.loads(rec('stage').read_bytes())['terminal']=='MUGI_SIX_OPENING_REFERENCE_ISOLATED_STAGE_EXACT'
 if t=='tsc':cmd=['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json']
 elif t=='actual':
  prior('tsc');fresh(OUT);fresh(P('/tmp/mugi-six-opening-reference-1315-v2-identity-readback'));cmd=['./node_modules/.bin/vitest','run',REL,'--maxWorkers=1','--exclude','evidence/**']
 elif t=='raster':
  prior('actual');cmd=[sys.executable,'-B',str(RASTER),'render']
 else:
  prior('raster');cmd=[sys.executable,'-B',str(RASTER),'compare']
 m=mem(t);fresh(log(t));fresh(rec(t));cmd=['taskset','-c',cpu(),*cmd]
 with log(t).open('xb')as f:r=subprocess.run(cmd,cwd=B,env=env(),stdout=f,stderr=subprocess.STDOUT)
 raw=log(t).read_bytes();ok=r.returncode==0;checks={}
 try:
  verify();checks['sourceExact']=True
  if t=='actual':
   clean=re.sub(rb'\x1b\[[0-?]*[ -/]*[@-~]',b'',raw)
   assert re.search(rb'Test Files\s+1 passed \(1\)',clean)and re.search(rb'Tests\s+1 passed \(1\)',clean)
   q=json.loads((OUT/'receipt.json').read_bytes());assert q['terminal']=='MUGI_SIX_OPENING_REFERENCE_ACTUAL_SOURCE_PAIR_PASS_ONLY'and q['source']==list(EXPECTED)and q['negativeNoArtifact']==7 and q['legacyFiveZipUnchanged']and q['ordinaryFosAndMugiExact']and q['referencePairComplete']
   identity=P('/tmp/mugi-six-opening-reference-1315-v2-identity-readback/receipt.json');ir=json.loads(identity.read_bytes());assert ir['terminal']=='FULL_AND_HISTORICAL_SCENE_CANONICAL_EXACT_READBACK'and ir['fullExactRawCanonical']and ir['sceneExactHistoricalBytes']and H(identity.read_bytes())==q['identityReadbackReceiptSHA256'];checks.update(identityReadbackReceiptSHA256=H(identity.read_bytes()),actualCounts=[1,1],negativeNoArtifact=7,workerReceiptSHA256=H((OUT/'receipt.json').read_bytes()))
  if t=='raster':
   p=P('/tmp/mugi-six-opening-reference-1315-v2-raster-actual/render-receipt.json');q=json.loads(p.read_bytes());assert q['terminal']=='ACTUAL_RASTER_FIVE_AND_GLYPH_TWO_WRITTEN_ONLY'and len(q['records'])==5 and len(q['glyphQueries'])==2
   checks['rasterReceiptSHA256']=H(p.read_bytes())
  if t=='compare':
   p=P('/tmp/mugi-six-opening-reference-1315-v2-raster-actual/independent-compare.json');q=json.loads(p.read_bytes());checks['compareTerminal']=q['terminal'];checks['compareSHA256']=H(p.read_bytes());assert q['terminal']=='MUGI_SIX_OPENING_REFERENCE_LOCAL_RASTER_AND_GLYPH_PASS_ONLY'
 except Exception as e:ok=False;checks['gateError']=str(e)
 write(rec(t),{'terminal':t.upper()+'_PASS_ONLY'if ok else'HOLD','source':EXPECTED,'returncode':r.returncode,'argv':cmd,'MemAvailableKiB':m,'logSha256':H(raw),'logBytes':len(raw),**checks,'humanReviewPending':True,'publicActivation':False,'adoption':False})
 if not ok:raise SystemExit(r.returncode or 2)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('action',choices=['pre','stage','tsc','actual','raster','compare']);action=p.parse_args().action
 if action=='pre':pre();print('MUGI_SIX_OPENING_REFERENCE_1315_PRECHECK_EXACT')
 elif action=='stage':stage()
 else:run(action)
