"""Root-only HIBIKI H1 private app source and raw controller qualification."""
import argparse,pathlib,json,hashlib,os,re,shutil,subprocess
P=pathlib.Path;D=P(__file__).resolve().parent;B=P('/workspace/scratch/ccdb7c42ce26/generated-equipment-v3-1481-work/candidate-private');W=P('/workspace/scratch/ccdb7c42ce26/hibiki-h1-private-export-v1-1490-work');C=W/'candidate';T=W/'transformed';O=P('/tmp/hibiki-h1-private-export-v1-1490-actual');H=lambda b:hashlib.sha256(b).hexdigest();sha=lambda p:H(p.read_bytes());M=json.loads((D/'prereg.json').read_text());assert M['runnerSHA256']==sha(P(__file__)) and M['baseCommit']=='3ae62517a846803c3c1c804b638fd9b83810377d' and M['baseTree']=='1d229c28b1f03a52cfbdd5fb294d89fd0386e0d4';BASE=[1481,'193fb97b5eee1d721d95b3c05c59f2080f5d1b669751855ba430249e924f530c'];CAND=[1490,'ea17acde35c89824d353ea64f852ba20e5059807c33d40ca2f989f2c9678ba0c'];TRANS=[1490,'035ea2489d2e3c089a154dc627da125f041f4f9249feb86bcdeee0d28c512e64'];SCRIPTS=[76,'600e39c5c1518ff6e9074ce458be8bb94b91c707801cbab1d4e71c212c15bb8c']
def inv(root,sub):
 rows={}
 for p in (root/sub).rglob('*'):
  if p.is_file()and '__pycache__' not in p.parts:assert not p.is_symlink();rows[p.relative_to(root).as_posix()]=[p.stat().st_size,sha(p)]
 return rows
def fp(rows):return [len(rows),H(''.join(k+'\0'+str(n)+'\0'+h+'\n'for k,(n,h)in sorted(rows.items())).encode())]
def rec(p,v):assert not p.exists();p.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n')
def mem():
 m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M)[1]);assert m>=4194304 and shutil.disk_usage(W.parent).free>=400*1024**2,'RESOURCE_PRELAUNCH_HOLD';return m
def base():
 assert M['baseSource']==BASE and M['candidateSource']==CAND and M['transformedSource']==TRANS and M['scripts']==SCRIPTS;assert fp(inv(B,'src'))==BASE and fp(inv(B,'scripts'))==SCRIPTS and sha(B/'vite.config.ts')==M['baseViteSHA'];assert all(sha(P(v['payload']))==v['sha256'] for v in M['sourceDelta'].values()) and all(sha(D/k)==v['sha256'] for k,v in M['files'].items());assert sha(D/'vite.config.ts')==M['candidateViteSHA'];assert sha(P('/tmp/hibiki-hierarchy-reference-v1-1484-actual/reference-HIBIKI-H1.zip'))==M['referenceArchiveSHA256'];assert sha(B.parent/'raw-full/private-linked-primary-reference-v4.zip')==M['sourceV4ArchiveSHA256']
def verify():
 base();a,b=inv(B,'src'),inv(C,'src');assert fp(b)==CAND and all(b[k]==v for k,v in a.items()) and set(b)-set(a)==set(M['sourceDelta']);assert inv(B,'scripts')==inv(C,'scripts') and sha(C/'vite.config.ts')==M['candidateViteSHA'];return b
def stage():
 base();mem();assert not W.exists();W.mkdir();shutil.copytree(B,C,symlinks=True)
 for k,v in M['sourceDelta'].items():p=C/k;p.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(P(v['payload']),p)
 shutil.copy2(D/'vite.config.ts',C/'vite.config.ts');verify();rec(W/'stage.json',{'terminal':'EXACT_SOURCE_STAGE_ONLY','source':CAND,'scripts':SCRIPTS,'noAdoption':True})
def transform_stage():
 a=verify();mem();assert not T.exists();shutil.copytree(C,T,symlinks=True)
 L=T/'src/lib';proof=M['transformProof']
 def rows(path,name):return json.loads(re.search(r'export const '+name+r'=(\[.*?\]) as const;',path.read_text(),re.S)[1])
 def apply(s,edits):
  t=s
  for e in edits:assert t.count(e['before'])==e.get('count',1) and e['after']not in t;t=t.replace(e['before'],e['after'])
  inv=t
  for e in reversed(edits):assert inv.count(e['after'])==e.get('count',1);inv=inv.replace(e['after'],e['before'])
  assert inv==s;return t
 for k,v in proof.items():
  p=T/k;s=p.read_bytes().decode();assert H(s.encode())==v['sourceSHA']
  if 'planSvg' in k:s=apply(s,rows(L/'hibikiLinkedPrimaryPrivatePlanTransformV3.ts','HIBIKI_LINKED_PLAN_EDITS_V3'))
  else:
   role='APP' if k=='src/App.tsx'else'PANEL';s=apply(s,rows(L/'hibikiLinkedPrimaryPrivateAppTransformV3.ts','HIBIKI_LINKED_'+role+'_EDITS_V3'));s=apply(s,rows(L/'hibikiLinkedPrimaryPrivateAppTransformV4.ts','HIBIKI_LINKED_'+role+'_EDITS_V4'));assert H(s.encode())==v['v4SHA'];s=apply(s,rows(L/'hibikiHierarchyReferencePrivateBuildV1.ts','HIBIKI_H1_'+role+'_EDITS'))
  assert H(s.encode())==v['h1SHA'];p.write_bytes(s.encode())
 b=inv(T,'src');assert fp(b)==TRANS and {k for k,v in a.items()if b[k]!=v}==set(proof);assert inv(T,'scripts')==inv(C,'scripts');rec(W/'transform-stage.json',{'terminal':'PHYSICAL_TRANSFORM_EXACT_ONLY','source':TRANS,'inverseV4AndSourceExact':True,'noAdoption':True})
def run(kind,argv,cwd=C,extra={}):
 verify();m=mem();cpu=re.search(r'^Cpus_allowed_list:\s*(\d+)',P('/proc/self/status').read_text(),re.M)[1];args=['taskset','-c',cpu,*argv];log=W/(kind+'.log');env={**{k:v for k,v in os.environ.items()if not k.startswith('VITE_') and k!='NODE_OPTIONS'},**extra}
 if cwd==T:assert fp(inv(T,'src'))==TRANS
 with log.open('xb')as f:r=subprocess.run(args,cwd=cwd,env=env,stdout=f,stderr=subprocess.STDOUT,timeout=300)
 verify();rec(W/(kind+'.json'),{'terminal':'PASS_EXEC_ONLY'if r.returncode==0 else'HOLD','source':CAND,'transformedSource':TRANS if cwd==T else None,'scripts':SCRIPTS,'argv':args,'actualExit':r.returncode,'logSHA':sha(log),'memAvailableKiB':m,'noAdoption':True});assert r.returncode==0
 if cwd==T:assert fp(inv(T,'src'))==TRANS
 return log.read_text()
def target():
 t=run('target',['./node_modules/.bin/vitest','run','src/lib/hibikiHierarchyReferenceV1.test.ts','src/lib/hibikiHierarchyReferenceSessionV1.test.ts','src/lib/hibikiHierarchyReferencePrivateBuildV1.test.ts','src/components/useHibikiHierarchyReferenceAppActionV1.test.tsx','--maxWorkers=1']);assert re.search(r'Test Files\s+4 passed \(4\)',t) and re.search(r'Tests\s+11 passed \(11\)',t)
def actual():
 assert fp(inv(T,'src'))==TRANS;p=T/'private-h1-worker';assert not p.exists()and not O.exists();p.mkdir();shutil.copy2(D/'actual-h1-controller-worker.test.ts',p/'actual.test.ts');t=run('actual',['./node_modules/.bin/vitest','run','private-h1-worker/actual.test.ts','--maxWorkers=1'],T,{'HIBIKI_H1_CONTROLLER_OUT':str(O)});assert re.search(r'Test Files\s+1 passed \(1\)',t)and re.search(r'Tests\s+1 passed \(1\)',t)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('phase',choices=['preflight','stage','target','app-tsc','node-tsc','transform_stage','transformed-tsc','actual','independent']);p.add_argument('--root-authorized',action='store_true');a=p.parse_args();base()
 if a.phase=='preflight':print('PASS_BASE_SOURCE_PREFLIGHT_ONLY')
 else:
  assert a.root_authorized
  if a.phase=='app-tsc':run(a.phase,['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json'])
  elif a.phase=='node-tsc':run(a.phase,['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.node.json'])
  elif a.phase=='transformed-tsc':run(a.phase,['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json'],T)
  elif a.phase=='independent':verify();subprocess.run(['python',str(D/'independent-controller.py'),str(O)],check=True)
  else:globals()[a.phase]()
