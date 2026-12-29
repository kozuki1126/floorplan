"""Independent actual 1481 small-target/typecheck receipt verifier; no execution."""
from pathlib import Path
import re,json,hashlib,tarfile,io
D=Path(__file__).parent;W=Path('/workspace/scratch/ccdb7c42ce26/generated-equipment-v3-1481-work')
H=lambda b:hashlib.sha256(b).hexdigest()
P=json.loads((D/'plan.json').read_text())
assert H((D/'plan.json').read_bytes())=='272163d0917b87da6dab781201b6f971fecdd3f89148254c04b9f4e18c9c6c24'
assert H((D/'verify.py').read_bytes())=='f75998aee116b931b81722194b6be0d317c68c5a193954a52ed274507f59c839'
stage=json.loads((W/'stage.json').read_text());assert stage['terminal']=='SOURCE_EXACT_STAGE_ONLY'and stage['source']==P['candidateSource']and stage['normalRegistryUnchanged']
def fingerprint(r,sub):
 out=[]
 for p in (r/sub).rglob('*'):
  if p.is_file():
   assert not p.is_symlink();b=p.read_bytes();out.append((p.relative_to(r).as_posix(),len(b),H(b)))
 return [len(out),H(''.join(k+'\0'+str(n)+'\0'+h+'\n'for k,n,h in sorted(out)).encode())]
assert fingerprint(W/'candidate-private','src')==P['candidateSource']
assert fingerprint(W/'candidate-private','scripts')==P['baseScripts']
assert fingerprint(W/'typecheck-v3','src')==P['transformedAppSource']
assert fingerprint(W/'typecheck-v3','scripts')==P['baseScripts']
assert H((W/'candidate-private/src/App.tsx').read_bytes())==P['baseApp']['sha256']
assert H((W/'typecheck-v3/src/App.tsx').read_bytes())==P['transformedApp']['sha256']
for t in P['transports']:
 q=W/'candidate-private'/t['path'];assert q.is_symlink()and q.resolve()==Path(t['local']).resolve() and H(q.read_bytes())==t['sha256']and q.stat().st_size==t['bytes']
rows=[];names=['stage.json']
for phase in ('target-off','target-archive-v3','app-tsc','node-tsc','transformed-app-tsc'):
 q=json.loads((W/(phase+'.json')).read_text());log=(W/(phase+'.log')).read_bytes()
 assert q['terminal']=='PASS_PROCESS_ONLY'and q['actualExit']==0 and q['source']==P['candidateSource']and q['preMemKiB']>=4194304 and q['logSHA']==H(log)and q['argv'][:2]==['taskset','-c']
 if phase.startswith('target-'):
  s=log.decode('utf-8');assert re.search(r'Test Files\s+7 passed \(7\)',s)and re.search(r'Tests\s+25 passed \(25\)',s)
 else:assert log==b''
 rows.append({'phase':phase,'actualExit':q['actualExit'],'preMemKiB':q['preMemKiB'],'mode':q['mode'],'logSHA':H(log),'targetFiles':7 if phase.startswith('target-')else None,'targetTests':25 if phase.startswith('target-')else None})
 names += [phase+'.json',phase+'.log']
print(json.dumps({'status':'PASS_ACTUAL_TARGETS_50_AND_TSC3_ONLY','stageSource':P['candidateSource'],'transformedSource':P['transformedAppSource'],'baseAppUnchanged':True,'transportExact2':True,'proofRows':rows,'actualLogs':[{'file':n,'bytes':(W/n).stat().st_size,'sha256':H((W/n).read_bytes())}for n in names],'wholeVisual':'HOLD','actualBuild':False,'actualRaw':False,'actualBrowser':False,'publicActivation':False,'normalRegistryMutation':False},indent=2))
