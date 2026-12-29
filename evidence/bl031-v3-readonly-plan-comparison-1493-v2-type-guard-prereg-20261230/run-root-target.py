"""Root-authorized isolated source-only targeted qualification; no build/adoption."""
import sys,pathlib,json,hashlib,os,re,shutil,subprocess
P=pathlib.Path;D=P(__file__).resolve().parent;B=P('/workspace/scratch/ccdb7c42ce26/hibiki-h1-private-export-v1-1490-work/candidate');PAY=P('/tmp/bl031-v3-card-source-v2');W=P('/tmp/bl031-v3-card-1493-v2-work');C=W/'candidate';H=lambda x:hashlib.sha256(x).hexdigest();sha=lambda p:H(p.read_bytes())
assert sys.argv[1:]==['--root-authorized'] and not W.exists()
HOLD=P('/tmp/bl031-v3-card-1493-work');assert sha(HOLD/'app-tsc.log')=='26514ad556c5ce76fc7244c905f98de357f769518d2c21b3ba6db6204e298b92' and sha(HOLD/'app-tsc.json')=='d827ed5d793c89239b44f1f00e12d34d8373a1056edf991a5ebb680d4a1c5b9b' and sha(HOLD/'target.log')=='8cc7ba5e78fdea9ff177731152c09aa114afb095d87de7ccaf71b1c17f7209b5'
M=json.loads((D/'rebase-receipt.json').read_text());assert M['baseCommit']=='0f4076bd9673c22459366ba7c28fa31f3b5e690a' and M['baseSource']==[1490,'ea17acde35c89824d353ea64f852ba20e5059807c33d40ca2f989f2c9678ba0c'] and M['candidateSource']==[1493,'731879f594e90c453420b71696c1b598c65a3c4a4b0d99f0e5d3a75ae6eaf7a2']
def inv(root,sub):
 rows={}
 for p in (root/sub).rglob('*'):
  if p.is_file() and '__pycache__' not in p.parts:
   assert not p.is_symlink();rows[p.relative_to(root).as_posix()]=[p.stat().st_size,sha(p)]
 return rows
def fp(rows):return [len(rows),H(''.join(k+'\0'+str(n)+'\0'+h+'\n'for k,(n,h)in sorted(rows.items())).encode())]
def guard(stage=False):
 m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M)[1]);ws=shutil.disk_usage(B.parent.parent).free;tmp=shutil.disk_usage('/tmp').free
 return {'memoryKiB':m,'workspaceFreeBytes':ws,'tmpFreeBytes':tmp,'pass':m>=4194304 and ws>=400*1024**2 and tmp>=(450 if stage else 400)*1024**2}
def base():
 a=inv(B,'src');s=inv(B,'scripts');assert fp(a)==M['baseSource'] and fp(s)==M['scripts'] and sha(B/'vite.config.ts')==M['viteSHA256'] and sha(B/'src/App.tsx')==M['appSHA256']
 assert sha(D/'connected-base.json')==M['baseConnectedProofSHA256'];assert all(sha(PAY/k)==v['sha256'] for k,v in M['delta'].items()) and set(a).isdisjoint(M['delta'])
 return a,s
def verify():
 a,s=base();b=inv(C,'src');assert fp(b)==M['candidateSource'] and all(b[k]==v for k,v in a.items()) and set(b)-set(a)==set(M['delta'])
 assert inv(C,'scripts')==s and sha(C/'vite.config.ts')==M['viteSHA256'] and sha(C/'src/App.tsx')==M['appSHA256']
 return b
def rec(path,q):assert not path.exists();path.write_text(json.dumps(q,indent=2)+'\n')
base()
g=guard(True)
if not g['pass']:
 # Fresh path only receipt, no copy if the resource bar has not been met.
 W.mkdir();rec(W/'stage.json',{'status':'HOLD_RESOURCE_PRE_GATE','resource':g,'sourceOnly':True});sys.exit(2)
W.mkdir()
shutil.copytree(B,C,symlinks=True) # Existing assets/node_modules symlinks preserved; all src/scripts regular files true copied.
for k,v in M['delta'].items():
 p=C/k;assert not p.exists();shutil.copy2(PAY/k,p)
verify();g2=guard();rec(W/'stage.json',{'status':'PASS_SOURCE_STAGE_ONLY' if g2['pass'] else'HOLD_RESOURCE_POST_STAGE','initial':g,'after':g2,'source':M['candidateSource'],'base':M['baseSource'],'sourceOnly':True,'noAdoption':True})
if not g2['pass']:sys.exit(2)
cpu=re.search(r'^Cpus_allowed_list:\s*(\d+)',P('/proc/self/status').read_text(),re.M)[1];env={k:v for k,v in os.environ.items() if not k.startswith('VITE_') and k!='NODE_OPTIONS'}
steps=[('target',['./node_modules/.bin/vitest','run','src/lib/archiveBL031PlanComparisonV1.test.tsx','src/components/ArchiveGeneratedReferencePanelV1.test.tsx','--maxWorkers=1']),('app-tsc',['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json']),('node-tsc',['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.node.json'])]
for name,cmd in steps:
 verify();g=guard();r={'phase':name,'resource':g,'candidateSource':M['candidateSource'],'noAdoption':True}
 if not g['pass']:r['status']='HOLD_RESOURCE_PRE_GATE';rec(W/(name+'.json'),r);sys.exit(2)
 argv=['taskset','-c',cpu,*cmd];f=W/(name+'.log')
 try:
  with f.open('xb')as log:process=subprocess.run(argv,cwd=C,env=env,stdout=log,stderr=subprocess.STDOUT,timeout=300)
  ok=process.returncode==0
  if name=='target':t=f.read_text();ok=ok and bool(re.search(r'Test Files\s+2 passed \(2\)',t)) and bool(re.search(r'Tests\s+10 passed \(10\)',t))
  verify();r.update({'status':'PASS_EXEC_ONLY'if ok else'HOLD','exit':process.returncode,'argv':argv,'logSHA256':sha(f)})
 except Exception as e:ok=False;r.update({'status':'HOLD_EXCEPTION','error':repr(e),'argv':argv})
 rec(W/(name+'.json'),r)
 if not ok:sys.exit(2)
rec(W/'terminal.json',{'status':'PASS_TARGET_AND_2TSC_ONLY_UNMOUNTED','source':M['candidateSource'],'noRuntimeIntegration':True,'noAdoption':True})
