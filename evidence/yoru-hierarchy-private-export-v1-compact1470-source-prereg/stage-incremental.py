"""Y1 private ZIP opt-in candidate on adopted compact1458. Source tests first; no default build or public action."""
from pathlib import Path as P
import hashlib,json,os,re,subprocess,shutil,sys
BASE=P('/workspace/scratch/ccdb7c42ce26/floor-point-compact-touch1454-work/candidate-private')
ROOT=P('/workspace/scratch/ccdb7c42ce26/yoru-hierarchy-private-export-v1-compact1470-work')
Y1=P('/tmp/yoru-hierarchy-reference-v1-payload');PAYLOAD=P('/tmp/yoru-hierarchy-private-export-v1-payload')
ACT=P('/tmp/yoru-hierarchy-private-v1-compact1470-actual')
PIN={'base':[1458,'8f5a7a07bc2c4026b908744c3b9306d71822c6b241717ee5edface897f9511d2'],'candidate':[1470,'1dd4eb50952dac0071d543da42d6f60b8d2e8e14e4ecfbbe96d5be47bc8efb28'],'transformed':[1470,'693409855bbbe23e40527312e4718f2f0ffe5ed478e6982db885b376be725217'],'scripts':[76,'600e39c5c1518ff6e9074ce458be8bb94b91c707801cbab1d4e71c212c15bb8c']}
YDELTA={'src/lib/a3YoruHierarchyReferenceV1.test.ts':'02a871ecd1470d6ec0c02dc05f0893261f8def04','src/lib/a3YoruHierarchyReferenceV1.ts':'afe2a1e9975bdfa07d5e98c6bcb7ad88456d92d4','src/lib/yoruHierarchyPanelV1.ts':'1a2935450157b1caa8cc726a065251a7fd115066','src/lib/yoruHierarchySourceDataV1.ts':'5ca84cb6680a035df41d586efc361782eed50704'}
PDELTA={'src/lib/yoruHierarchyReferencePrivateBuildV1.test.ts':'d720fb6007e5e2d9a443a339edea5998770a5ec8','src/lib/yoruHierarchyReferencePrivateBuildV1.ts':'b569779fb201d42afd25deeabbe8f4ae0e6679a6','src/components/useYoruHierarchyReferenceAppActionV1.test.tsx':'b802ea51fbbfe4941ff88cf9175e9db08743d909','src/components/useYoruHierarchyReferenceAppActionV1.tsx':'cf607e82ad6d89fd34bcc708736fb27cfd82ae7e','src/lib/yoruHierarchyReferenceSessionV1.test.ts':'e7d08c78cbe3c173f31dffbc9087447020e1c475','src/lib/yoruHierarchyReferenceSessionV1.ts':'1e077124b8794c1a28ec6fef4198032bcdc70d98','src/lib/yoruHierarchyReferenceZipV1.test.ts':'9e5305226d0312a84b86d95ba4c60b33854a200f','src/lib/yoruHierarchyReferenceZipV1.ts':'1576607fd878797f6ce4edea2e37d5c284765760'}
DELTA={**YDELTA,**PDELTA};OLD_VITE='2a9ec60feacfbe80c66b88d4acce79829846f66c';NEW_VITE='2279045c10acafa61636bf30774f531ecf698e01';WORKER='808e18d6faaca2d257d04aa1fbc3fce68f464950'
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
 assert fp(inv(BASE,'src'))==PIN['base'] and fp(inv(BASE,'scripts'))==PIN['scripts'] and gh(BASE/'vite.config.ts')==OLD_VITE
 p=P('/tmp/yoru-hierarchy-reference-v1-compact1462-rebase-plan/plan.json');assert gh(p)=='c68fbe8fcd4e88fba6010b1167dd5fd035d46623';q=json.loads(p.read_bytes());assert q['compactPhysicalCandidate']==PIN['base']
 for name,v in q['compactCandidateActualReceipts'].items():assert sha(BASE.parent/name)==v['sha256']
 actual=P('/tmp/yoru-hierarchy-reference-v1-compact1462-actual');r=json.loads((actual/'independent-hierarchy-source-v2.json').read_bytes());assert r['terminal']=='YORU_Y1_PRIVATE_HIERARCHY_EXACT_SOURCE_SCOPE_ONLY' and r['referenceSvgSHA256']==sha(actual/'hierarchy-reference.svg')=='3c0bd4bb80c8d8a69afd8826854be68491fe69ad760dbf7e84a3b0a5869fd2e4' and r['inverseSourceByteExact']
 r=json.loads(P('/tmp/yoru-hierarchy-reference-v1-compact1462-raster-actual/raster-receipt.json').read_bytes());assert r['terminal']=='YORU_Y1_PRIVATE_HIERARCHY_RASTER_FIXED_SCOPE_PASS_VISUAL_PENDING' and r['outsideChangedPixels']==0 and r['actualGlyphQueries']==36 and not r['errors']
 for d,delta in [(Y1,YDELTA),(PAYLOAD,PDELTA)]:
  for k,v in delta.items():assert gh(d/P(k).name)==v and not (BASE/k).exists()
 assert gh(PAYLOAD/'vite.config.ts')==NEW_VITE and gh(PAYLOAD/'actual-yoru-reference-worker.test.ts')==WORKER
 assert sha(BASE/'assets/samples/fictional-projects/yoru-original.floorplan.json')=='c40c6c344e23c54cff0207fbbe0b6d6fed4999a246d0d909848c86a699f62ad8'
def gate(w,transformed=False):
 basegate();a=inv(BASE,'src');b=inv(w,'src');expected=set(DELTA)
 if transformed:expected|={'src/App.tsx','src/components/ExportPanel.tsx'}
 assert fp(b)==PIN['transformed' if transformed else 'candidate'] and {k for k in set(a)|set(b)if a.get(k)!=b.get(k)}==expected
 for k,v in DELTA.items():assert gh(w/k)==v
 assert inv(w,'scripts')==inv(BASE,'scripts') and gh(w/'vite.config.ts')==NEW_VITE
 assert assets(w)==assets(BASE) and len([v for v in assets(w).values()if v[0]!='dir'])==301
 for k in ['package.json','package-lock.json','tsconfig.json','tsconfig.app.json','tsconfig.node.json','index.html','README.md']:assert sha(w/k)==sha(BASE/k)
 for k in ['public','node_modules','docs','evidence','artifacts']:assert (w/k).is_symlink()and os.readlink(w/k)==os.readlink(BASE/k)
 assert not any(k.endswith('.actual.test.ts')for k in b)
 return w
def receipt(name):return ROOT/(name+'.json')
def require(name):
 p=receipt(name);r=json.loads(p.read_bytes());assert r['terminal']=='PASS_ONLY'and r['actualExit']==0 and r['source']==PIN['candidate']and r['scripts']==PIN['scripts']and r['logSHA']==sha(p.with_suffix('.log'))
def stage():
 basegate();fresh(ROOT);mem();assert shutil.disk_usage(ROOT.parent).free>=240*1024*1024
 ROOT.mkdir();w=ROOT/'candidate';shutil.copytree(BASE,w,symlinks=True)
 for d,delta in [(Y1,YDELTA),(PAYLOAD,PDELTA)]:
  for k in delta:shutil.copy2(d/P(k).name,w/k)
 shutil.copy2(PAYLOAD/'vite.config.ts',w/'vite.config.ts')
 gate(w);write(receipt('stage'),{'terminal':'EXACT_STAGE_ONLY','source':PIN['candidate'],'scripts':PIN['scripts'],'baseSource':PIN['base'],'viteGit':NEW_VITE,'ordinaryAppPanelUnchanged':True,'normalBuildActuallyRun':False,'adoption':False})
def transform_stage():
 w=gate(ROOT/'candidate');require('target-pure');require('target-package');require('app-tsc');require('node-tsc');t=ROOT/'transformed-private';fresh(t);mem()
 shutil.copytree(w,t,symlinks=True)
 s=(PAYLOAD/'yoruHierarchyReferencePrivateBuildV1.ts').read_text()
 for v,k in [('APP','src/App.tsx'),('PANEL','src/components/ExportPanel.tsx')]:
  edits=json.loads(re.search(r'export const YORU_HIERARCHY_PRIVATE_'+v+r'_EDITS=(\[.*?\]) as const;',s,re.S).group(1));old=(w/k).read_bytes().decode('utf8');n=old
  for e in edits:assert n.count(e['before'])==1 and e['after']not in n;n=n.replace(e['before'],e['after'])
  inv=n
  for e in edits[::-1]:assert inv.count(e['after'])==1;inv=inv.replace(e['after'],e['before'])
  assert inv==old;(t/k).write_bytes(n.encode('utf8'))
 gate(t,True);write(receipt('transform-stage'),{'terminal':'EXACT_TRANSFORM_STAGE_ONLY','source':PIN['candidate'],'transformed':PIN['transformed'],'inverseOriginalAppPanelExact':True,'adoption':False})
def run(name):
 w=gate(ROOT/'candidate')
 if name=='target-pure':
  cmd=['./node_modules/.bin/vitest','run','--maxWorkers=1','--exclude','evidence/**','src/lib/a3YoruHierarchyReferenceV1.test.ts','src/lib/yoruHierarchyReferencePrivateBuildV1.test.ts','src/components/useYoruHierarchyReferenceAppActionV1.test.tsx'];expected=(3,6)
 elif name=='target-package':
  require('target-pure');cmd=['./node_modules/.bin/vitest','run','--maxWorkers=1','--exclude','evidence/**','src/lib/yoruHierarchyReferenceZipV1.test.ts','src/lib/yoruHierarchyReferenceSessionV1.test.ts'];expected=(2,7)
 elif name in ('app-tsc','node-tsc'):
  require('target-pure');require('target-package');cmd=['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json'if name=='app-tsc'else'tsconfig.node.json'];expected=None
 elif name=='transformed-tsc':
  w=gate(ROOT/'transformed-private',True);cmd=['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json'];expected=None
 elif name=='actual':
  require('transformed-tsc');w=gate(ROOT/'transformed-private',True);d=w/'private-worker';fresh(d);d.mkdir();shutil.copy2(PAYLOAD/'actual-yoru-reference-worker.test.ts',d/'actual.test.ts');assert gh(d/'actual.test.ts')==WORKER
  cmd=['./node_modules/.bin/vitest','run','private-worker/actual.test.ts','--maxWorkers=1'];expected=(1,1)
 else:raise ValueError(name)
 out=receipt(name);log=out.with_suffix('.log');fresh(out);fresh(log);m=mem();e=dict(os.environ)
 for k in list(e):
  if k.startswith('VITE_')or k=='NODE_OPTIONS':e.pop(k)
 e['YORU_HIERARCHY_PRIVATE_ACTUAL_OUT']=str(ACT);argv=['taskset','-c',cpu(),*cmd]
 with log.open('xb')as f:r=subprocess.run(argv,cwd=w,env=e,stdout=f,stderr=subprocess.STDOUT)
 gate(w,w.name=='transformed-private');ok=r.returncode==0
 if expected:
  raw=log.read_text();ok=ok and all(re.search(rf'{k}\s+{v} passed \({v}\)',raw)for k,v in zip(['Test Files','Tests'],expected))
 write(out,{'terminal':'PASS_ONLY'if ok else'HOLD','source':PIN['candidate'],'scripts':PIN['scripts'],'actualExit':r.returncode,'argv':argv,'logSHA':sha(log),'MemAvailableKiB':m,'expectedCounts':expected,'normalBuildActuallyRun':False,'adoption':False})
 if not ok:raise SystemExit(r.returncode or 2)
if __name__=='__main__':
 name=sys.argv[1]
 if name=='base':basegate();print('EXACT_ADOPTED_COMPACT1458_Y1_PRIVATE_ZIP_SOURCE_CANDIDATE')
 elif name=='stage':stage()
 elif name=='transform-stage':transform_stage()
 else:run(name)
