"""Y1 isolated private SVG source candidate atop adopted IME1454. No raster/PDF/normal build/adoption."""
from pathlib import Path as P
import hashlib,json,os,re,subprocess,shutil,sys
BASE=P('/workspace/scratch/ccdb7c42ce26/floor-point-ime-boundary1450-work/candidate-private')
ROOT=P('/workspace/scratch/ccdb7c42ce26/yoru-hierarchy-reference-v1-ime1458-work')
PAYLOAD=P('/tmp/yoru-hierarchy-reference-v1-payload')
ACT=P('/tmp/yoru-hierarchy-reference-v1-ime1458-actual')
PIN={'base':[1454,'f5539da9f43cefa0823fe4b8ae2f0a3213b54e74d769ce00b461ee134a7b3b8f'],'candidate':[1458,'5bf7b55c64e30c1c577dcdce5d87dfe06c134ae893914f2a881375878c16b09f'],'scripts':[76,'600e39c5c1518ff6e9074ce458be8bb94b91c707801cbab1d4e71c212c15bb8c']}
DELTA={'a3YoruHierarchyReferenceV1.ts':'afe2a1e9975bdfa07d5e98c6bcb7ad88456d92d4','a3YoruHierarchyReferenceV1.test.ts':'02a871ecd1470d6ec0c02dc05f0893261f8def04','yoruHierarchyPanelV1.ts':'1a2935450157b1caa8cc726a065251a7fd115066','yoruHierarchySourceDataV1.ts':'5ca84cb6680a035df41d586efc361782eed50704'}
WORKER='c71e7d64bab86df8162b0b0f1cd50df22374cf39'
VITE='0b97f08cbc7a37e079cf7faf46f4cca9b2190fc2'
H=lambda b:hashlib.sha256(b).hexdigest()
def sha(p):return H(p.read_bytes())
def gh(p):
 b=p.read_bytes();return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def inv(r,sub):
 out={}
 for f in (r/sub).rglob('*'):
  assert not f.is_symlink(),f
  if f.is_file():out[f.relative_to(r).as_posix()]=[f.stat().st_size,sha(f)]
 return out
def fp(d):return [len(d),H(''.join(f'{k}\0{n}\0{h}\n'for k,(n,h)in sorted(d.items())).encode())]
def assets(r):
 d={}
 for f in (r/'assets').rglob('*'):
  k=f.relative_to(r).as_posix()
  if f.is_symlink():assert f.is_file();d[k]=['link',os.readlink(f),f.stat().st_size]
  elif f.is_file():d[k]=['file',f.stat().st_size,sha(f)]
  else:assert f.is_dir();d[k]=['dir']
 return d
def mem():
 m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M).group(1));assert m>=4194304,'HOLD_MEMORY_GATE';return m
def cpu():return re.search(r'^Cpus_allowed_list:\s*(\d+)',P('/proc/self/status').read_text(),re.M).group(1)
def fresh(p):assert not os.path.lexists(p),p
def write(p,j):
 with p.open('x')as f:json.dump(j,f,ensure_ascii=False,indent=2);f.write('\n')
def basegate():
 assert fp(inv(BASE,'src'))==PIN['base'] and fp(inv(BASE,'scripts'))==PIN['scripts'] and gh(BASE/'vite.config.ts')==VITE
 m=json.loads(P('/tmp/floor-point-ime-boundary1450-requal/final-actual-manifest.json').read_bytes());assert m['terminal']=='PASS_IME1454_DORMANT_SOURCE_STATIC_AND_RAW_ONLY' and m['source']==PIN['base'] and m['scripts']==PIN['scripts'] and m['runtimeDefaultUnchanged'] and m['actual']['old20StaticDirectExact'] and m['actual']['ordinaryRaw54DirectExact'] and m['actual']['nativePdfFull22DirectExact']
 z=json.loads((BASE.parent/'raw-full-independent.json').read_bytes());assert z['terminal']=='PASS_FULL22_DIRECT_EXACT_ONLY' and z['source']==PIN['base'] and z['fullPrivateNativePdfArchiveExact'] and z['all22DirectExact']
 for k,v in DELTA.items():assert gh(PAYLOAD/k)==v and not (BASE/'src/lib'/k).exists()
 assert gh(PAYLOAD/'actual-yoru-hierarchy-worker.test.ts')==WORKER
 assert gh(PAYLOAD/'independent-yoru-hierarchy-source.py')=='e80b0cc95a91adc6c8f79438822747e1da569e2d'
 assert gh(P('/tmp/yoru-hibiki-drawing-hierarchy-v1-source-prereg/source-hierarchy-audit-v3.json'))=='e873bd20190086c2a3055f8ac8502d92a99b866f'
 t=P('/tmp/yoru-native-vector-v1-1452-actual');assert sha(t/'source-FP-01.svg')=='35ca23fe47cbb01402928b0b9150b859feb77e61ccf14fc142902a63702ee296'and sha(t/'source-native.json')=='e85f66ab7ce5a68e66d261b12add0f8e51218c124f46802ed3e9bf2cdfc871f1'
def gate():
 basegate();w=ROOT/'candidate';a=inv(BASE,'src');b=inv(w,'src')
 assert fp(b)==PIN['candidate'] and {k for k in set(a)|set(b)if a.get(k)!=b.get(k)}=={'src/lib/'+k for k in DELTA}
 for k,v in DELTA.items():assert gh(w/'src/lib'/k)==v
 assert inv(w,'scripts')==inv(BASE,'scripts') and gh(w/'vite.config.ts')==VITE
 assert assets(w)==assets(BASE) and len([v for v in assets(w).values()if v[0]!='dir'])==301
 for k in ['package.json','package-lock.json','tsconfig.json','tsconfig.app.json','tsconfig.node.json','index.html','README.md']:assert sha(w/k)==sha(BASE/k)
 for k in ['public','node_modules','docs','evidence','artifacts']:assert (w/k).is_symlink()and os.readlink(w/k)==os.readlink(BASE/k)
 assert not any(k.endswith('.actual.test.ts')for k in b)
 return w
def receipt(name):return ROOT/(name+'.json')
def require(name):
 p=receipt(name);r=json.loads(p.read_bytes());assert r['terminal']=='PASS_ONLY'and r['actualExit']==0 and r['source']==PIN['candidate']and r['scripts']==PIN['scripts']and r['logSHA']==sha(p.with_suffix('.log'))
def stage():
 basegate();fresh(ROOT);mem();assert shutil.disk_usage(ROOT.parent).free>=160*1024*1024
 ROOT.mkdir();w=ROOT/'candidate';shutil.copytree(BASE,w,symlinks=True)
 for k in DELTA:shutil.copy2(PAYLOAD/k,w/'src/lib'/k)
 gate();write(receipt('stage'),{'terminal':'EXACT_STAGE_ONLY','source':PIN['candidate'],'scripts':PIN['scripts'],'baseSource':PIN['base'],'viteGit':VITE,'allExistingSourceAndConfigUnchanged':True,'normalBuildActuallyRun':False,'adoption':False})
def run(name):
 w=gate()
 if name=='target':
  cmd=['./node_modules/.bin/vitest','run','--maxWorkers=1','--exclude','evidence/**','src/lib/a3YoruHierarchyReferenceV1.test.ts'];expected=(1,2)
 elif name in ('app-tsc','node-tsc'):
  require('target');cmd=['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json'if name=='app-tsc'else'tsconfig.node.json'];expected=None
 elif name=='actual':
  for n in ['target','app-tsc','node-tsc']:require(n)
  d=w/'private-worker';fresh(d);d.mkdir();shutil.copy2(PAYLOAD/'actual-yoru-hierarchy-worker.test.ts',d/'actual.test.ts');assert gh(d/'actual.test.ts')==WORKER
  cmd=['./node_modules/.bin/vitest','run','private-worker/actual.test.ts','--maxWorkers=1'];expected=(1,1)
 else:raise ValueError(name)
 out=receipt(name);log=out.with_suffix('.log');fresh(out);fresh(log);m=mem();e=dict(os.environ)
 for k in list(e):
  if k.startswith('VITE_')or k=='NODE_OPTIONS':e.pop(k)
 e['YORU_HIERARCHY_REFERENCE_OUT']=str(ACT);argv=['taskset','-c',cpu(),*cmd]
 with log.open('xb')as f:r=subprocess.run(argv,cwd=w,env=e,stdout=f,stderr=subprocess.STDOUT)
 gate();ok=r.returncode==0
 if expected:
  raw=log.read_text();ok=ok and all(re.search(rf'{k}\s+{v} passed \({v}\)',raw)for k,v in zip(['Test Files','Tests'],expected))
 write(out,{'terminal':'PASS_ONLY'if ok else'HOLD','source':PIN['candidate'],'scripts':PIN['scripts'],'actualExit':r.returncode,'argv':argv,'logSHA':sha(log),'MemAvailableKiB':m,'expectedCounts':expected,'normalBuildActuallyRun':False,'adoption':False})
 if not ok:raise SystemExit(r.returncode or 2)
if __name__=='__main__':
 name=sys.argv[1]
 if name=='base':basegate();print('EXACT_ADOPTED_IME1454_AND_FROZEN_Y1_SOURCE_CANDIDATE')
 elif name=='stage':stage()
 elif name=='verify':gate()
 else:run(name)
