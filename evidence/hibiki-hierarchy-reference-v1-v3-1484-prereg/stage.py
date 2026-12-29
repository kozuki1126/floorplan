"""Root-only HIBIKI H1 source qualification. No static/public/browser/raster pass implied."""
import argparse,pathlib,json,hashlib,os,re,shutil,subprocess
P=pathlib.Path;D=P(__file__).resolve().parent;B=P('/workspace/scratch/ccdb7c42ce26/generated-equipment-v3-1481-work/candidate-private');W=P('/workspace/scratch/ccdb7c42ce26/hibiki-hierarchy-reference-v1-1484-work');C=W/'candidate';OLD=B.parent/'raw-full/private-linked-primary-reference-v4.zip';OUT=P('/tmp/hibiki-hierarchy-reference-v1-1484-actual');H=lambda b:hashlib.sha256(b).hexdigest();sha=lambda p:H(p.read_bytes());BASE=[1481,'193fb97b5eee1d721d95b3c05c59f2080f5d1b669751855ba430249e924f530c'];CAND=[1484,'e8952a71295a277839c1e8bee20687c4c7148e5f32ad3fb869560cec8d112bcc'];SCRIPTS=[76,'600e39c5c1518ff6e9074ce458be8bb94b91c707801cbab1d4e71c212c15bb8c'];VITE='ea9322bf6daf0d9d847373b5edcae5f077dc68782249e4102097f2488d276293';ARCHIVE='2010d485702431db18f1bedbd1bd6eff8dc7d4a1ed61e73a676cab279efe30f3';SOURCES=['hibikiHierarchySourceDataV1.ts','hibikiHierarchyReferenceV1.ts','hibikiHierarchyReferenceV1.test.ts'];FILES=SOURCES+['actual-hibiki-h1-worker.test.ts','independent-hibiki-h1.py'];
def inv(root,sub):
 rows={}
 for p in (root/sub).rglob('*'):
  if p.is_file() and '__pycache__' not in p.parts:assert not p.is_symlink();rows[p.relative_to(root).as_posix()]=[p.stat().st_size,sha(p)]
 return rows
def fp(rows):return [len(rows),H(''.join(k+'\0'+str(n)+'\0'+h+'\n'for k,(n,h)in sorted(rows.items())).encode())]
def mem():
 m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M)[1]);assert m>=4194304 and shutil.disk_usage(W.parent).free>=400*1024**2,'RESOURCE_PRELAUNCH_HOLD';return m
def rec(p,v):assert not p.exists();p.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n')
def base():
 assert fp(inv(B,'src'))==BASE and fp(inv(B,'scripts'))==SCRIPTS and sha(B/'vite.config.ts')==VITE and sha(OLD)==ARCHIVE
 q=json.loads((D/'prereg.json').read_text());assert q['baseCommit']=='3ae62517a846803c3c1c804b638fd9b83810377d' and q['baseTree']=='1d229c28b1f03a52cfbdd5fb294d89fd0386e0d4' and q['candidateSource']==CAND and q['baseSource']==BASE and all(sha(D/k)==q['files'][k]['sha256'] for k in FILES);assert sha(D/'stage.py')==q['runnerSHA256'];return q
def candidate():
 base();a,b=inv(B,'src'),inv(C,'src');assert fp(b)==CAND and all(b[k]==v for k,v in a.items()) and set(b)-set(a)=={'src/lib/'+x for x in SOURCES};assert inv(B,'scripts')==inv(C,'scripts') and sha(C/'vite.config.ts')==VITE;return b
def stage():
 base();mem();assert not W.exists();W.mkdir();shutil.copytree(B,C,symlinks=True)
 for x in SOURCES:shutil.copy2(D/x,C/'src/lib'/x)
 candidate();rec(W/'stage.json',{'terminal':'EXACT_SOURCE_STAGE_ONLY','source':CAND,'scripts':SCRIPTS,'noAdoption':True})
def run(kind,argv,extra={}):
 candidate();m=mem();cpu=re.search(r'^Cpus_allowed_list:\s*(\d+)',P('/proc/self/status').read_text(),re.M)[1];args=['taskset','-c',cpu,*argv];log=W/(kind+'.log');env={**{k:v for k,v in os.environ.items()if not k.startswith('VITE_') and k!='NODE_OPTIONS'},**extra}
 with log.open('xb')as f:r=subprocess.run(args,cwd=C,env=env,stdout=f,stderr=subprocess.STDOUT,timeout=300)
 candidate();rec(W/(kind+'.json'),{'terminal':'PASS_EXEC_ONLY'if r.returncode==0 else'HOLD','source':CAND,'scripts':SCRIPTS,'argv':args,'actualExit':r.returncode,'logSHA':sha(log),'memAvailableKiB':m,'noAdoption':True});assert r.returncode==0
 return log.read_text()
def target():
 t=run('target',['./node_modules/.bin/vitest','run','src/lib/hibikiHierarchyReferenceV1.test.ts','--maxWorkers=1']);assert re.search(r'Test Files\s+1 passed \(1\)',t) and re.search(r'Tests\s+4 passed \(4\)',t)
def actual():
 p=C/'private-hibiki-h1-worker';assert not p.exists() and not OUT.exists();p.mkdir();shutil.copy2(D/'actual-hibiki-h1-worker.test.ts',p/'actual.test.ts');t=run('actual',['./node_modules/.bin/vitest','run','private-hibiki-h1-worker/actual.test.ts','--maxWorkers=1'],{'HIBIKI_H1_ACTUAL_OUT':str(OUT),'HIBIKI_H1_V4_ARCHIVE':str(OLD)});assert re.search(r'Test Files\s+1 passed \(1\)',t) and re.search(r'Tests\s+1 passed \(1\)',t)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('phase',choices=['preflight','stage','target','app-tsc','node-tsc','actual','independent']);p.add_argument('--root-authorized',action='store_true');a=p.parse_args();base()
 if a.phase=='preflight':print('PASS_BASE_SOURCE_PREFLIGHT_ONLY')
 else:
  assert a.root_authorized
  if a.phase=='app-tsc':run(a.phase,['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json'])
  elif a.phase=='node-tsc':run(a.phase,['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.node.json'])
  elif a.phase=='independent':candidate();subprocess.run(['python',str(D/'independent-hibiki-h1.py'),str(OUT),str(OLD)],check=True)
  else:globals()[a.phase]()
