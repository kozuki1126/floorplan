"""Read-only audit of own disposed-candidate TSC physical copies. No deletion."""
from pathlib import Path as P
import os,stat,hashlib,json,re
D=P(__file__).resolve().parent
W=P('/tmp/inspector-wall-gap-disclosure1494-tsc-actual')
I=P('/tmp/inspector-wall-gap-disclosure1494-initial-actual')
C=I/'candidate';K=P('/tmp/inspector-wall-gap-disclosure1490-requal')
BASE=P('/workspace/scratch/ccdb7c42ce26/hibiki-h1-private-export-v1-1490-work/candidate')
MODES=['off','compact','compact-extended'];roots=[W/('source-'+m)for m in MODES]
def hashes(path,size):
 h=hashlib.sha256();g=hashlib.sha1(f'blob {size}\0'.encode())
 with path.open('rb')as f:
  while b:=f.read(1024**2):h.update(b);g.update(b)
 return {'sha256':h.hexdigest(),'git':g.hexdigest()}
def meta(path):
 st=path.lstat();base={'mode':stat.S_IMODE(st.st_mode),'uid':st.st_uid,'gid':st.st_gid,'mtimeNs':st.st_mtime_ns,'allocatedBytes':st.st_blocks*512}
 if stat.S_ISLNK(st.st_mode):return{**base,'kind':'link','target':os.readlink(path)}
 if stat.S_ISDIR(st.st_mode):return{**base,'kind':'dir'}
 if stat.S_ISREG(st.st_mode):return{**base,'kind':'file','bytes':st.st_size,**hashes(path,st.st_size)}
 raise AssertionError(f'unexpected special node {path}')
def inventory(root):
 assert root.is_dir()and not root.is_symlink()
 rows={'.':meta(root)}
 for here,ds,fs in os.walk(root,followlinks=False):
  for name in sorted(ds+fs):
   p=P(here)/name;k=p.relative_to(root).as_posix();assert k not in rows
   rows[k]=meta(p)
 return dict(sorted(rows.items()))
def content(v):return{k:x for k,x in v.items()if k not in('mode','uid','gid','mtimeNs','allocatedBytes')}
def source_fp(rows):
 s={k:[v['bytes'],v['sha256']]for k,v in rows.items()if k.startswith('src/')and v['kind']=='file'}
 return[len(s),hashlib.sha256(''.join(k+'\0'+str(n)+'\0'+h+'\n'for k,(n,h)in sorted(s.items())).encode()).hexdigest()]
def active_refs():
 prefixes=[str(r)for r in roots];hits=[];counts={'cmdlineReadable':0,'cwdReadable':0,'fdDirectoryReadable':0,'unreadable':0}
 def match(s):return any(x in s for x in prefixes)
 for p in P('/proc').iterdir():
  if not p.name.isdigit():continue
  try:
   args=(p/'cmdline').read_bytes().decode(errors='replace');counts['cmdlineReadable']+=1
   if match(args):hits.append({'pid':int(p.name),'kind':'cmdlineTargetMatch'})
  except OSError:counts['unreadable']+=1
  try:
   target=os.readlink(p/'cwd');counts['cwdReadable']+=1
   if match(target):hits.append({'pid':int(p.name),'kind':'cwdTargetMatch'})
  except OSError:counts['unreadable']+=1
  try:
   fs=list((p/'fd').iterdir());counts['fdDirectoryReadable']+=1
   for f in fs:
    try:
     if match(os.readlink(f)):hits.append({'pid':int(p.name),'kind':'openFdTargetMatch','fd':f.name})
    except OSError:pass
  except OSError:counts['unreadable']+=1
 return {'hits':hits,'scopeCounts':counts,'notAbsoluteProofForUnreadableProcesses':True}
def restore_text(source,mode,plan):
 texts={}
 for row in plan['profiles'][mode]['steps']if mode!='off'else []:
  f=row['file'];s=texts.get(f,(source/f).read_bytes().decode());m=(source/row['module']).read_text();assert hashlib.sha256(s.encode()).hexdigest()==row['inputSHA']
  pin=re.search(r'export const '+row['pinConstant']+r"='([a-f0-9]{64})';",m)[1];assert pin==row['inputSHA']
  edits=json.loads(re.search(r'(?:export )?const '+row['edits']+r'=(\[.*?\]) as const;',m,re.S)[1]);assert len(edits)==row['count']
  t=s
  for e in edits:assert t.count(e['before'])==1 and e['after']not in t;t=t.replace(e['before'],e['after'],1)
  inverse=t
  for e in reversed(edits):assert inverse.count(e['after'])==1;inverse=inverse.replace(e['after'],e['before'],1)
  assert inverse==s and hashlib.sha256(t.encode()).hexdigest()==row['outputSHA'];texts[f]=t
 return texts
def audit():
 plan=json.loads((K/'tsc-plan.json').read_text());final=json.loads((W/'tsc-final.json').read_text());initial=json.loads((I/'initial-final.json').read_text())
 assert final['terminal']=='PASS_WALL_GAP1494_FOUR_TSC_ONLY'and final['candidateSource']==plan['source'] and initial['source']==plan['source']
 assert hashes(W/'tsc-final.json',(W/'tsc-final.json').stat().st_size)['git']=='3b50b8bfedc05900e6b92aa23abb0965a0e4ef62'
 assert hashes(I/'initial-final.json',(I/'initial-final.json').stat().st_size)['git']=='9c423a545beac661b5fe5d47ac21e1d7ac364543'
 for name,v in final['receipts'].items():
  p=W/(name+'.json');assert hashes(p,p.stat().st_size)=={'sha256':v['sha256'],'git':v['git']};r=json.loads(p.read_text());assert r['actualExit']==0 and r['sourceExactAfter']
  assert hashes(W/(name+'.log'),(W/(name+'.log')).stat().st_size)['sha256']==r['logSHA']
 rootSvg=BASE/'floorplan-a3-audit.svg';assert hashes(rootSvg,rootSvg.stat().st_size)['git']=='85d150f160017b669a37778e94821ca04d5d9354'
 initialInv=inventory(C);assert source_fp(initialInv)==plan['source']
 allrows={};metrics={}
 for mode,root in zip(MODES,roots):
  rows=inventory(root);assert set(rows)==set(initialInv),'Unexpected generated files or removed paths'
  texts=restore_text(C,mode,plan)
  for key,row in rows.items():
   if key in texts:
    b=texts[key].encode();assert (root/key).read_bytes()==b and row['sha256']==hashlib.sha256(b).hexdigest()
   else:assert content(row)==content(initialInv[key]),'Unreconstructible file/link '+key
  assert source_fp(rows)==(plan['source']if mode=='off'else plan['profiles'][mode]['transformedSource'])
  allrows[mode]=rows;metrics[mode]={'totalPaths':len(rows),'regularFiles':sum(v['kind']=='file'for v in rows.values()),'dirs':sum(v['kind']=='dir'for v in rows.values()),'symlinks':sum(v['kind']=='link'for v in rows.values()),'logicalRegularBytes':sum(v.get('bytes',0)for v in rows.values()if v['kind']=='file'),'allocatedBytes':sum(v['allocatedBytes']for v in rows.values()),'reconstructedChangedFiles':sorted(texts),'allContentsDerivableFromRetainedInitial':True}
 refs=active_refs();assert not refs['hits'],'Active process target ref HOLD'
 common=allrows['off'];delta={m:{k:v for k,v in allrows[m].items()if v!=common[k]}for m in ['compact','compact-extended']}
 assert all({**common,**delta[m]}==allrows[m]for m in delta)
 retained={k:meta(W/k)for k in sorted(x.name for x in W.iterdir()if x.is_file())};assert len(retained)==12
 out={'terminal':'READ_ONLY_OWN_TSC_STAGES_RESTORABLE_CLEANUP_PREREG','source':plan['source'],'actualTscGit':'8f6241d3598a9ceeaf80fc2813ce301df5938222','priorInitialActualGit':'1f64903306f83ac1a0c315684e2998f5e6b840bc','tscPlanSHA':hashes(K/'tsc-plan.json',(K/'tsc-plan.json').stat().st_size)['sha256'],'roots':[str(r)for r in roots],'retainedInitial':str(C),'retainedTscRootFiles':retained,'rootAuditSvg':meta(rootSvg),'currentActiveReferences':refs,'knownFutureDependencies':'Small smoke plan uses retained initial candidate and tsc-final.json only; run-tsc.py requires a fresh root and never reuses these stage copies. Later full/raw work uses retained initial/base. Root must recheck other active/future work before cleanup.','metrics':metrics,'totalEstimatedAllocatedBytes':sum(x['allocatedBytes']for x in metrics.values()),'commonOffInventory':common,'metadataAndContentDeltas':delta,'mtimeNsModeUidGidAndSymlinkTargetsPreserved':True,'neverFollowSymlinkTargets':True,'noDeletionOccurred':True,'noRestorationExecuted':True,'rootOnlyCleanupAndRestore':True}
 (D/'inventory.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
 print(metrics,refs,'estimated bytes',out['totalEstimatedAllocatedBytes'],'inventory', (D/'inventory.json').stat().st_size)
if __name__=='__main__':audit()
