"""Root-only exact private route source1375 stage + target/type gates.
Candidate uses disk-backed scratch, not tmpfs, to conserve shared memory.
"""
from pathlib import Path as P
import hashlib,json,os,re,shutil,stat,argparse,subprocess
D=P('/tmp/fos-private-reference-route-after-v3-1375');WORK=P('/workspace/scratch/ccdb7c42ce26/fos-private-reference-route-after-v3-1375-work');OLD=P('/tmp/hibiki-complete-ui-v3-fos1369-ninth');A=P(str(OLD)+'-private');B=WORK/'candidate-private'
META=json.loads((D/'delta.json').read_bytes());BASE=META['base'];CAND=META['source'];DELTA=META['delta']
assert BASE==[1369,'06189158eae86d80517bf5d297a1590e294ba8d40dfdc0da7dcf7c61c1d35896']and CAND==[1375,'6c74018f18255ddd8c349db876c907ab7df660c0166cfbe6a320c9883527d9f1']
assert META['baseCommit']=='e480b51354a5a9f45a81c6919cd0623c31a50297'
H=lambda b:hashlib.sha256(b).hexdigest()
def sha(p):
 h=hashlib.sha256()
 with p.open('rb')as f:
  while b:=f.read(1<<20):h.update(b)
 return h.hexdigest()
def inv(r,sub='src'):
 d={}
 for f in (r/sub).rglob('*'):
  assert not f.is_symlink()
  if f.is_file():d[f.relative_to(r).as_posix()]=[f.stat().st_size,sha(f)]
 return d
def fp(d):return H(''.join(f'{k}\0{n}\0{h}\n'for k,(n,h)in sorted(d.items())).encode())
def assets(r):
 d={}
 for f in (r/'assets').rglob('*'):
  k=f.relative_to(r).as_posix()
  if f.is_symlink():assert f.is_file();d[k]=['link',os.readlink(f),f.stat().st_size,sha(f)]
  elif f.is_file():d[k]=['file',f.stat().st_size,sha(f)]
  else:assert f.is_dir();d[k]=['dir']
 return d
def blob(p,m):
 if m is None:assert not os.path.lexists(p);return
 assert p.is_file()and not p.is_symlink()and stat.S_IMODE(p.stat().st_mode)==0o644
 b=p.read_bytes();assert [len(b),H(b),hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()]==[m['bytes'],m['sha256'],m['git']]
def basegate():
 a=inv(A);assert [len(a),fp(a)]==BASE and not any(k.endswith('.actual.test.ts')for k in a)
 for k,m in DELTA.items():blob(A/k,m['old']);blob(D/'payload'/k,m['new'])
 for n in ['stage','target','app-tsc','node-tsc','transformed-tsc','build-off','build-floor','build-atelier','build-hibiki','build-complete']:
  r=json.loads(P(str(OLD)+'-'+n+'.json').read_bytes());assert r['source']==BASE and r['sourceExact']
  if n!='stage':assert r['actualExit']==0
  if n.startswith('build-') and n!='build-complete':assert r['all8DirectByteExactAdoptedFOS1360']
  if n=='build-complete':assert r['nonIndex7DirectByteExactAdoptedFOS1360'] and r['hibikiMarkersPresent']
 r=json.loads(P(str(OLD)+'-independent-raw.json').read_bytes());assert r['terminal']=='HIBIKI_COMPLETE_PRIVATE_UI_V3_1369_RAW_SCOPE_ONLY' and r['ordinary17EachDirectExact'] and r['inheritedV2ArchiveAllArmsDirectExact'] and r['ordinaryPrimaryDenseHoldPreserved'] and r['privateArchiveFiles']['private-linked-primary-reference.zip']['sha256']=='c02bc90df4eb4a6f2927a5a25fdb46c1026706e6ffdfc9ba3a68146cd786227f'
 assert sha(A/'src/App.tsx')=='cd8da255c69ba9b52154ab36572d6972724e5e61ba2eac42a0bface2bcc37601'
 assert sha(A/'src/lib/__fixtures__/fos-double-9999-8181rk1512-unadopted-near.glb')=='0745b2915d4b186dfc26d07ee5c377213918470489ea6cc22481fa8ad3708efc'
 assert len(inv(A,'scripts'))==66
 return a
def gate():
 a=basegate();b=inv(B);assert [len(b),fp(b)]==CAND and {k for k in set(a)|set(b)if a.get(k)!=b.get(k)}=={k for k in DELTA if k.startswith('src/')}
 for k,m in DELTA.items():blob(B/k,m['new'])
 for k in a:assert not os.path.samefile(A/k,B/k)
 assert inv(A,'scripts')==inv(B,'scripts') and assets(A)==assets(B)
 for k in ('package.json','package-lock.json','tsconfig.json','tsconfig.app.json','tsconfig.node.json','index.html','README.md'):assert sha(A/k)==sha(B/k)
 for k in ('public','node_modules','docs','evidence','artifacts'):assert (A/k).is_symlink()and (B/k).is_symlink()and os.readlink(A/k)==os.readlink(B/k)
 assert sha(B/'src/App.tsx')==sha(A/'src/App.tsx')
def stage():
 basegate();assert not WORK.exists();assert shutil.disk_usage(WORK.parent).free>=800*1024*1024
 WORK.mkdir();shutil.copytree(A,B,symlinks=True)
 for k,m in DELTA.items():shutil.copy2(D/'payload'/k,B/k)
 gate();r={'terminal':'FOS_PRIVATE_REFERENCE_ROUTE_1375_STAGED_EXACT_ONLY','base':BASE,'baseCommit':META['baseCommit'],'source':CAND,'sourceExact':True,'delta':DELTA,'ordinaryAppUnchanged':True,'privateViteConfigChanged':True,'actualBrowser':False,'runtimeAdmission':False,'adoption':False}
 (WORK/'stage.json').write_text(json.dumps(r,indent=2)+'\n');print(r['terminal'],r['source'])
def mem():
 m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M).group(1));print('MEM_GATE_AVAILABLE_KIB',m,flush=True);assert m>=4194304,'HOLD_BEFORE_EXECUTION';return m
def cpu():return re.search(r'^Cpus_allowed_list:\s*(\d+)',P('/proc/self/status').read_text(),re.M).group(1)
FLAGS={'off':None,'floor':'VITE_FLOOR_POINT_PLACEMENT_PILOT','catalog':'VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','walkthrough':'VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','opening':'VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE','generic-opening':'VITE_GENERIC_OPENING_DETAIL_REFERENCE_V1_PRIVATE','atelier':'VITE_ATELIER_DRAWING_REFERENCE_CHAIN_V1_PRIVATE','hibiki-v1':'VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V1_PRIVATE','hibiki':'VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V2_PRIVATE','hibiki-v3':'VITE_HIBIKI_LINKED_PRIMARY_REFERENCE_PACKAGE_V3_PRIVATE','fos':'VITE_FOS_DOUBLE_PRIVATE_REFERENCE_V1'}
def env(*flag):
 e=dict(os.environ)
 for k in FLAGS.values():
  if k:e.pop(k,None)
 e.pop('NODE_OPTIONS',None)
 for name in flag:
  if name:e[name]='1'
 return e
def prior(n):
 r=json.loads((WORK/(n+'.json')).read_bytes());assert r['terminal']==n.upper()+'_PASS_ONLY' and r['actualExit']==0 and r['source']==CAND and r['sourceExact'] and r['logSHA']==sha(WORK/(n+'.log'))
TARGET=['src/lib/fosPrivateReferenceMapV1.test.ts','src/lib/fosPrivateReferenceBuildTransformV1.test.ts','src/components/FosDoublePrivateReferenceAppPanel.test.tsx','src/lib/fosDoublePrivateReferencePlacementIntentV1.test.ts','src/components/FosDoublePrivateReferencePlacementSession.test.tsx','src/lib/fosDoublePrivateNear.test.ts','src/lib/rcs612nTrialContract.test.ts','src/lib/rcs612nCatalogTrial.test.ts','src/lib/rcs612nAppTrial.test.ts','src/lib/w900AppTrial.test.ts']
def transformed():
 # Exact JSON edits are independently inverted; actual transform executes in target tests and Vite.
 t=(B/'src/lib/fosPrivateReferenceBuildTransformV1.ts').read_text()
 edits=json.loads(t.split('FOS_PRIVATE_REFERENCE_APP_EDITS_V1=',1)[1].split(' as const;',1)[0])
 orig=(B/'src/App.tsx').read_bytes().decode();s=orig
 for e in edits:
  assert s.count(e['before'])==1 and e['after']not in s;s=s.replace(e['before'],e['after'],1)
 inverse=s
 for e in reversed(edits):
  assert inverse.count(e['after'])==1;inverse=inverse.replace(e['after'],e['before'],1)
 assert inverse==orig
 b=s.encode();m=META['transformedApp'];assert [len(b),H(b),hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()]==[m['bytes'],m['sha256'],m['git']]
 return b
def same_workspace(W,transformed_app=False):
 a=inv(B);b=inv(W)
 if transformed_app:
  t=transformed();a['src/App.tsx']=[len(t),H(t)]
 assert a==b and all(not os.path.samefile(B/k,W/k)for k in a)
 assert inv(B,'scripts')==inv(W,'scripts') and assets(B)==assets(W)
 for k in ('vite.config.ts','package.json','package-lock.json','tsconfig.json','tsconfig.app.json','tsconfig.node.json','index.html','README.md'):assert sha(B/k)==sha(W/k)
def run(n):
 gate();m=mem();want=None;cwd=B
 p=WORK/(n+'.json');log=WORK/(n+'.log');assert not p.exists()and not log.exists()
 if n=='target':cmd=['./node_modules/.bin/vitest','run','--maxWorkers=1','--exclude','evidence/**',*TARGET];want=[10,43]
 elif n in ('app-tsc','node-tsc'):
  prior('target');cmd=['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json'if n=='app-tsc'else'tsconfig.node.json']
 elif n=='transformed-app-tsc':
  [prior(k)for k in ('target','app-tsc','node-tsc')];cwd=WORK/'transformed-typecheck';assert not cwd.exists()
  shutil.copytree(B,cwd,symlinks=True);(cwd/'src/App.tsx').write_bytes(transformed());same_workspace(cwd,True)
  cmd=['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json']
 else:raise ValueError(n)
 cmd=['taskset','-c',cpu(),*cmd]
 with log.open('xb')as f:r=subprocess.run(cmd,cwd=cwd,env=env(),stdout=f,stderr=subprocess.STDOUT)
 gate();ok=r.returncode==0;detail={}
 if n=='transformed-app-tsc':same_workspace(cwd,True);detail['transformedExact']=META['transformedApp']
 if want:
  raw=log.read_text();got=all(re.search(rf'{k}\s+{v} passed \({v}\)',raw)for k,v in zip(['Test Files','Tests'],want));ok=ok and got;detail={'expectedCounts':want,'exactCounts':got}
 p.write_text(json.dumps({'terminal':n.upper()+'_PASS_ONLY'if ok else'HOLD','source':CAND,'actualExit':r.returncode,'sourceExact':True,'logSHA':sha(log),'MemAvailableKiB':m,**detail,'actualBrowser':False,'adoption':False},indent=2)+'\n')
 if not ok:raise SystemExit(r.returncode or 2)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('mode',choices=['stage','verify','target','app-tsc','node-tsc','transformed-app-tsc']);q=p.parse_args().mode
 if q=='stage':stage()
 elif q=='verify':gate();print('FOS_PRIVATE_REFERENCE_ROUTE_1375_EXACT_STAGE')
 else:run(q)
