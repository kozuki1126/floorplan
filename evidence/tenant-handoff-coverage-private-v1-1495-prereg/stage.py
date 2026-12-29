"""Root-only tenant coverage source stage and small contract/TSC qualification."""
import argparse,pathlib,json,hashlib,os,re,shutil,subprocess
P=pathlib.Path;D=P(__file__).resolve().parent;B=P('/workspace/scratch/ccdb7c42ce26/hibiki-h1-private-export-v1-1490-work/candidate');W=P('/tmp/tenant-handoff-coverage-private-v1-1495-work');C=W/'candidate';T=W/'transformed';H=lambda b:hashlib.sha256(b).hexdigest();sha=lambda p:H(p.read_bytes());M=json.loads((D/'prereg.json').read_text());assert M['runnerSHA256']==sha(P(__file__)) and M['baseCommit']=='0f4076bd9673c22459366ba7c28fa31f3b5e690a';BASE=[1490,'ea17acde35c89824d353ea64f852ba20e5059807c33d40ca2f989f2c9678ba0c'];CAND=[1495,'c3f15ebc1114034c9e70413594a5402d1b207ddaae2869bc5dc9e674a875aaa7'];TRANS=[1495,'9045aa4ff31dbfd06bf27bb4b6deca65f2259c76afa7a7673486cd6de8cafcdb'];SCRIPTS=[76,'600e39c5c1518ff6e9074ce458be8bb94b91c707801cbab1d4e71c212c15bb8c']
def inv(root,sub):
 rows={}
 for p in (root/sub).rglob('*'):
  if p.is_file()and '__pycache__'not in p.parts:assert not p.is_symlink();rows[p.relative_to(root).as_posix()]=[p.stat().st_size,sha(p)]
 return rows
def fp(rows):return [len(rows),H(''.join(k+'\0'+str(n)+'\0'+h+'\n'for k,(n,h)in sorted(rows.items())).encode())]
def mem():
 m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M)[1]);assert m>=4194304 and shutil.disk_usage(W.parent).free>=400*1024**2 and shutil.disk_usage(B.parent).free>=400*1024**2,'RESOURCE_PRELAUNCH_HOLD';return m
def rec(p,v):assert not p.exists();p.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n')
def base():
 assert M['baseSource']==BASE and M['privateCandidateSource']==CAND and M['privateTransformedSource']==TRANS and M['scripts']==SCRIPTS;assert fp(inv(B,'src'))==BASE and fp(inv(B,'scripts'))==SCRIPTS and sha(B/'vite.config.ts')==M['baseVite']['sha256'] and sha(B/'src/App.tsx')==M['originalAppSHA256'];assert sha(D/'vite.config.ts')==M['newVite']['sha256'] and all(sha(D/P(k).name)==v['sha256'] for k,v in M['sourceDelta'].items());assert all(sha(B/'assets/samples/fictional-projects'/f'{n}.floorplan.json')==v['rawSHA256']for n,v in M['sourceAudit'].items())
def candidate():
 base();a,b=inv(B,'src'),inv(C,'src');assert fp(b)==CAND and all(b[k]==v for k,v in a.items()) and set(b)-set(a)==set(M['sourceDelta']);assert inv(B,'scripts')==inv(C,'scripts') and sha(C/'vite.config.ts')==M['newVite']['sha256'];return b
def stage():
 base();mem();assert not W.exists();W.mkdir();shutil.copytree(B,C,symlinks=True)
 for k in M['sourceDelta']:
  p=C/k;p.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(D/P(k).name,p)
 shutil.copy2(D/'vite.config.ts',C/'vite.config.ts');candidate();rec(W/'stage.json',{'terminal':'EXACT_SOURCE_STAGE_ONLY','source':CAND,'scripts':SCRIPTS,'noAdoption':True})
def transform_stage():
 a=candidate();mem();assert not T.exists();shutil.copytree(C,T,symlinks=True);p=T/'src/App.tsx';s=p.read_bytes().decode();assert H(s.encode())==M['originalAppSHA256'];ed=json.loads(re.search(r'export const TENANT_HANDOFF_COVERAGE_APP_EDITS_V1=(\[.*?\]) as const;', (T/'src/lib/tenantHandoffCoveragePrivateBuildV1.ts').read_text(),re.S)[1]);t=s
 for e in ed:assert t.count(e['before'])==1 and e['after']not in t;t=t.replace(e['before'],e['after'],1)
 inverse=t
 for e in reversed(ed):assert inverse.count(e['after'])==1;inverse=inverse.replace(e['after'],e['before'],1)
 assert inverse==s and H(t.encode())==M['transformedAppSHA256'];p.write_bytes(t.encode());b=inv(T,'src');assert fp(b)==TRANS and {k for k,v in a.items()if b[k]!=v}=={'src/App.tsx'};assert inv(C,'scripts')==inv(T,'scripts');rec(W/'transform-stage.json',{'terminal':'PHYSICAL_PRIVATE_APP_TRANSFORM_EXACT_ONLY','source':TRANS,'inverseExact':True,'noAdoption':True})
def run(kind,argv,cwd=C):
 candidate();m=mem();cpu=re.search(r'^Cpus_allowed_list:\s*(\d+)',P('/proc/self/status').read_text(),re.M)[1];args=['taskset','-c',cpu,*argv];log=W/(kind+'.log');env={k:v for k,v in os.environ.items()if not k.startswith('VITE_')and k!='NODE_OPTIONS'}
 if cwd==T:assert fp(inv(T,'src'))==TRANS
 with log.open('xb')as f:r=subprocess.run(args,cwd=cwd,env=env,stdout=f,stderr=subprocess.STDOUT,timeout=300)
 candidate();rec(W/(kind+'.json'),{'terminal':'PASS_EXEC_ONLY'if r.returncode==0 else'HOLD','source':CAND,'transformedSource':TRANS if cwd==T else None,'scripts':SCRIPTS,'argv':args,'actualExit':r.returncode,'logSHA':sha(log),'memAvailableKiB':m,'noAdoption':True});assert r.returncode==0
 if cwd==T:assert fp(inv(T,'src'))==TRANS
 return log.read_text()
def target():
 t=run('target',['./node_modules/.bin/vitest','run','src/lib/tenantHandoffCoverageV1.test.tsx','src/lib/tenantHandoffCoveragePrivateBuildV1.test.ts','--maxWorkers=1']);assert re.search(r'Test Files\s+2 passed \(2\)',t)and re.search(r'Tests\s+8 passed \(8\)',t)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('phase',choices=['preflight','stage','target','app-tsc','node-tsc','transform_stage','transformed-tsc']);p.add_argument('--root-authorized',action='store_true');a=p.parse_args();base()
 if a.phase=='preflight':print('PASS_BASE_SOURCE_PREFLIGHT_ONLY')
 else:
  assert a.root_authorized
  if a.phase=='app-tsc':run(a.phase,['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json'])
  elif a.phase=='node-tsc':run(a.phase,['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.node.json'])
  elif a.phase=='transformed-tsc':run(a.phase,['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json'],T)
  else:globals()[a.phase]()
