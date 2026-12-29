"""Frozen 1427 -> 1429 grammar -> 1433 native PDF source-only trial.
Separate physical stages; no public deployment/default graph change.
Every heavy command belongs to parent-authorized sequential execution."""
from pathlib import Path as P
import hashlib,json,os,re,subprocess,shutil,sys
BASE=P('/workspace/scratch/ccdb7c42ce26/hibiki-v4-native-continuation-pdf-modifier-archive1427-work/candidate-private')
GRAMMAR_ROOT=P('/workspace/scratch/ccdb7c42ce26/a3-primary-native-verification-v1-canonical-zero-v2-work');ROOT=P('/workspace/scratch/ccdb7c42ce26/a3-primary-native-verification-v1-ideographic-em-v3-work')
PAYLOAD_G=P('/tmp/a3-primary-native-vector-v1-canonical-zero-v2-payload')
PAYLOAD_P=P('/tmp/a3-primary-native-vector-sink-v1-ideographic-em-v3-payload')
RUN=P('/tmp/a3-primary-native-verification-v1-ideographic-em-v3-runners')
TAPE=P('/tmp/a3-primary-native-vector-v1-1429-v2-actual')
PDF=P('/tmp/a3-primary-native-pdf-v1-1433-v3-actual')
PIN={
 'base':[1427,'512903cb35da33816fce3a536409e86eec12d132f064d4755209b29e1213a1c3'],
 'grammar':[1429,'387f3a86d637193aa9a82a491ee6c7f27f7dc23a2d03705c00d8c2cffd19176c'],
 'sink':[1433,'10a67c18c391b4519e90cdb6573bd70866053b682826bb76185f2d1b5987dcd6'],
 'scripts':[76,'600e39c5c1518ff6e9074ce458be8bb94b91c707801cbab1d4e71c212c15bb8c']}
D_G={
 'a3PrimaryNativeVectorGrammarV1.ts':'ab601825bb40353b4df530daf8c78ba5c522a7cf',
 'a3PrimaryNativeVectorGrammarV1.test.ts':'19feee0bd4978c5e1e36fe1d76eb3c2462459daa'}
D_P={
 'a3PrimaryTrueTypeOutlineV1.ts':'12f617cfafffdf0a3ed751d8b0cb41227ca77ac7',
 'a3PrimaryTrueTypeOutlineV1.test.ts':'081358ad532b11580bac143bc756ac4eb1b2b2ca',
 'a3PrimaryNativeVectorPdfSinkV1.ts':'9ebec3e26b7a2f89a402f45d13e5685dbf705f5e',
 'a3PrimaryNativeVectorPdfSinkV1.test.ts':'5957f860fabda562fbc77d8df79d3075b102a507'}
WORKERS={'grammar':(PAYLOAD_G/'actual-tape-worker.test.ts','7efd7511016d0e7c01c3fad6b90fc321313ce3f2'),'sink':(PAYLOAD_P/'actual-primary-pdf-worker.test.ts','a6e0a5e80f418cbd057e7cc8e63dc021c7f592b7')}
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
def mem():
 m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M).group(1));assert m>=4194304,'HOLD_MEMORY_GATE';return m
def cpu():return re.search(r'^Cpus_allowed_list:\s*(\d+)',P('/proc/self/status').read_text(),re.M).group(1)
def fresh(p):assert not os.path.lexists(p),p
def write(p,j):
 with p.open('x')as f:json.dump(j,f,ensure_ascii=False,indent=2);f.write('\n')
def basegate():
 assert fp(inv(BASE,'src'))==PIN['base'] and fp(inv(BASE,'scripts'))==PIN['scripts']
 prior=json.loads((BASE.parent/'independent-raw.json').read_bytes());assert prior['terminal']=='HIBIKI_V4_NATIVE_PDF_MODIFIER_1427_ACTUAL_RAW_SCOPE_ONLY'and prior['newPackageActualMatchesIndependentPrediction']and prior['ordinary17EachDirectExact']
 assert sha(BASE/'src/lib/a3NativeVectorFontPackV1.json')=='4f8e83e1608b4b670f13b30cc1c719cbcad6f83d3c14c01a6aaa6c0557b13071'
 for d,p in [(D_G,PAYLOAD_G),(D_P,PAYLOAD_P)]:
  for k,v in d.items():assert gh(p/k)==v and not (BASE/'src/lib'/k).exists()
 for p,h in WORKERS.values():assert gh(p)==h
def gate(phase):
 basegate();w=ROOT/phase;a=inv(BASE,'src');b=inv(w,'src')
 delta=D_G if phase=='grammar'else {**D_G,**D_P}
 assert fp(b)==PIN[phase] and {k for k in set(a)|set(b)if a.get(k)!=b.get(k)}=={'src/lib/'+k for k in delta}
 for k,v in delta.items():assert gh(w/'src/lib'/k)==v
 assert inv(w,'scripts')==inv(BASE,'scripts') and sha(w/'vite.config.ts')==sha(BASE/'vite.config.ts')
 for k in ['package.json','package-lock.json','tsconfig.json','tsconfig.app.json','tsconfig.node.json','index.html','README.md']:assert sha(w/k)==sha(BASE/k)
 for k in ['public','node_modules','docs','evidence','artifacts']:assert (w/k).is_symlink()and os.readlink(w/k)==os.readlink(BASE/k)
 assert not any(k.endswith('.actual.test.ts')for k in b)
 return w
def receipt(phase,name):return (GRAMMAR_ROOT if phase=='grammar'else ROOT)/(phase+'-'+name+'.json')
def require(phase,name):
 p=receipt(phase,name);r=json.loads(p.read_bytes());assert r['terminal']=='PASS_ONLY'and r['actualExit']==0 and r['source']==PIN[phase]and r['scripts']==PIN['scripts']and r['logSHA']==sha(p.with_suffix('.log'))
def require_tape():
 q=json.loads((TAPE/'independent-tape.json').read_bytes());assert q['terminal']=='PRIMARY_NATIVE_TAPE_EXACT_XML_SCOPE_ONLY'and q['paintedLeavesCompared']==484 and q['allSourceIdsAndReferencesExact']and q['allSourceXmlPathsExact']and q['allMetadataExact']and q['clippedPaintLeaves']==30 and q['actualTapeSHA256']==sha(TAPE/'actual-tape.json')
 assert q['sourceSvgSHA256']==sha(TAPE/'source-FP-01.svg') and q['nativePdfProduced']is False
def stage(phase):
 basegate();w=ROOT/phase;fresh(w)
 if phase=='sink':
  for n in ['target','app-tsc','node-tsc','actual']:require('grammar',n)
  require_tape();ROOT.mkdir(exist_ok=False)
 else:raise ValueError('frozen grammar V2 already independently passed; no repeat permitted')
 mem();assert shutil.disk_usage(ROOT.parent).free>=160*1024*1024
 shutil.copytree(BASE,w,symlinks=True)
 for d,p in [(D_G,PAYLOAD_G),*([(D_P,PAYLOAD_P)]if phase=='sink'else[])]:
  for k in d:shutil.copy2(p/k,w/'src/lib'/k)
 gate(phase);write(receipt(phase,'stage'),{'terminal':'EXACT_STAGE_ONLY','source':PIN[phase],'scripts':PIN['scripts'],'baseSource':PIN['base'],'ordinarySourceUnchanged':True,'adoption':False})
def run(phase,name):
 w=gate(phase)
 if phase=='sink':require_tape()
 if name=='target':
  tests=[f'src/lib/{k}'for k in ({**D_G,**D_P}if phase=='sink'else D_G)if k.endswith('.test.ts')]
  cmd=['./node_modules/.bin/vitest','run','--maxWorkers=1','--exclude','evidence/**',*tests];expected=(3,8)if phase=='sink'else(1,3)
 elif name in ('app-tsc','node-tsc'):
  require(phase,'target');cmd=['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json'if name=='app-tsc'else'tsconfig.node.json'];expected=None
 elif name=='actual':
  for n in ['target','app-tsc','node-tsc']:require(phase,n)
  d=w/'private-worker';fresh(d);d.mkdir();src,h=WORKERS[phase];shutil.copy2(src,d/'actual.test.ts');assert gh(d/'actual.test.ts')==h
  cmd=['./node_modules/.bin/vitest','run','private-worker/actual.test.ts','--maxWorkers=1'];expected=(1,1)
 else:raise ValueError(name)
 out=receipt(phase,name);log=out.with_suffix('.log');fresh(out);fresh(log);m=mem()
 e=dict(os.environ)
 for k in list(e):
  if k.startswith('VITE_')or k=='NODE_OPTIONS':e.pop(k)
 e['A3_PRIMARY_VECTOR_TAPE_OUT']=str(TAPE);e['A3_PRIMARY_TAPE_ACTUAL']=str(TAPE);e['A3_PRIMARY_PDF_ACTUAL']=str(PDF)
 argv=['taskset','-c',cpu(),*cmd]
 with log.open('xb')as f:r=subprocess.run(argv,cwd=w,env=e,stdout=f,stderr=subprocess.STDOUT)
 gate(phase);ok=r.returncode==0
 if expected:
  raw=log.read_text();ok=ok and all(re.search(rf'{k}\s+{v} passed \({v}\)',raw)for k,v in zip(['Test Files','Tests'],expected))
 write(out,{'terminal':'PASS_ONLY'if ok else'HOLD','source':PIN[phase],'scripts':PIN['scripts'],'actualExit':r.returncode,'argv':argv,'logSHA':sha(log),'MemAvailableKiB':m,'expectedCounts':expected,'adoption':False})
 if not ok:raise SystemExit(r.returncode or 2)
if __name__=='__main__':
 if sys.argv[1]=='base':basegate();print('EXACT_ADOPTED_1427_AND_FROZEN_CANDIDATES')
 else:
  phase,name=sys.argv[1:3];assert phase in ('grammar','sink')
  if name=='stage':stage(phase)
  elif name=='verify':gate(phase)
  else:run(phase,name)
