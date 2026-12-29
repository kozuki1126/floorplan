"""Root-only 4 TSC diagnostics on fresh temp copies after exact initial pass."""
from pathlib import Path as P
import argparse,hashlib,importlib.util,json,os,re,shutil,subprocess
D=P(__file__).resolve().parent
RUNNER=D/'run-initial.py'
PLAN=D/'tsc-plan.json'
WORK=P('/tmp/inspector-wall-gap-disclosure1494-tsc-actual')
PLAN_SHA='777510d33681b7ae9cd0e12cdd5644a9b80c0251319db78be9e11c7a2450cd64'
RUNNER_SHA='9e230330749590eea04b686356223e9ca1e814aa9f5b05371ac535ea56ed1161'
assert hashlib.sha256(RUNNER.read_bytes()).hexdigest()==RUNNER_SHA and hashlib.sha256(PLAN.read_bytes()).hexdigest()==PLAN_SHA
spec=importlib.util.spec_from_file_location('wall_gap_initial',RUNNER);R=importlib.util.module_from_spec(spec);spec.loader.exec_module(R)
def exact():
 assert R.meta(RUNNER)['sha256']==RUNNER_SHA and R.meta(PLAN)['sha256']==PLAN_SHA
 p=json.loads(PLAN.read_text());assert p['source']==R.NEW and p['scripts']==R.SCRIPTS and p['initialRunnerSHA']==RUNNER_SHA
 assert R.meta(R.W/'initial-final.json')==p['initialFinalReceipt'] and R.meta(R.W/'stage.json')==p['initialSourceStageReceipt']
 assert p['initialFinalReceipt']['git']=='9c423a545beac661b5fe5d47ac21e1d7ac364543'
 final=json.loads((R.W/'initial-final.json').read_text());assert final['terminal']=='PASS_WALL_GAP1494_INITIAL_THREE_MODES_ONLY'
 for mode in R.MODES:
  j=R.W/f'{mode}-target.json';q=json.loads(j.read_text())
  assert R.meta(j)==final['receipts'][mode] and q['terminal']=='PASS_WALL_GAP1494_INITIAL_MODE_ONLY' and q['actualExit']==0 and q['logSHA']==R.meta(R.W/f'{mode}-target.log')['sha256']
 R.candidate();return p
def validate(stage,mode,p):
 q,_=R.candidate();a=R.inv(R.C,'src');b=R.inv(stage,'src')
 expected=p['profiles'][mode]['changedFiles'] if mode!='off' else {}
 transformed=p['profiles'][mode]['transformedSource'] if mode!='off'else R.NEW
 assert R.fp(b)==transformed and b=={**a,**expected}
 assert R.inv(stage,'scripts')==R.inv(R.C,'scripts')
 assert not(stage/R.AUDIT).exists()and R.meta(R.B/R.AUDIT)==R.AUDIT_META
 for k in R.FILES:assert R.meta(stage/k)==R.meta(R.C/k)
 for k,v in q['h1NineAdditionsExact'].items():assert R.meta(stage/k)==v
 assert R.peripheral(stage)==R.peripheral(R.C)
 return transformed
def stage(mode,p):
 out=WORK/('source-'+mode);assert not out.exists();before=R.resources(True)
 shutil.copytree(R.C,out,symlinks=True)
 step_proof=[]
 for row in p['profiles'][mode]['steps']if mode!='off' else []:
  path=out/row['file'];m=out/row['module'];assert R.meta(m)==row['moduleMeta']
  s=path.read_bytes().decode();assert R.H(s.encode())==row['inputSHA']
  text=m.read_text();pin=re.search(r'export const '+row['pinConstant']+r"='([a-f0-9]{64})';",text)[1];assert pin==row['inputSHA']
  edits=json.loads(re.search(r'(?:export )?const '+row['edits']+r'=(\[.*?\]) as const;',text,re.S)[1]);assert len(edits)==row['count']
  t=s
  for e in edits:assert t.count(e['before'])==1 and e['after']not in t;t=t.replace(e['before'],e['after'],1)
  back=t
  for e in reversed(edits):assert back.count(e['after'])==1;back=back.replace(e['after'],e['before'],1)
  assert back==s and R.H(t.encode())==row['outputSHA'];path.write_bytes(t.encode());step_proof.append(row)
 source=validate(out,mode,p);after=R.resources()
 R.save(WORK/f'{mode}-stage.json',{'terminal':'PASS_TSC_PHYSICAL_SOURCE_STAGE_ONLY','mode':mode,'candidateSource':R.NEW,'transformedSource':source,'scripts':R.SCRIPTS,'steps':step_proof,'rootAuditSvgOriginalUnchanged':R.AUDIT_META,'resourceBefore':before,'resourceAfter':after,'noTscYet':True,'noAdoption':True});return out
def tsc(stage,mode,name,config,p):
 assert mode in ('off','compact','compact-extended')and config in('tsconfig.app.json','tsconfig.node.json')
 before=R.resources();source=validate(stage,mode,p);log=WORK/(name+'.log');receipt=WORK/(name+'.json');assert not log.exists()and not receipt.exists()
 cpu=re.search(r'^Cpus_allowed_list:\s*(\d+)',P('/proc/self/status').read_text(),re.M)[1]
 env={k:v for k,v in os.environ.items()if not k.startswith('VITE_')and k not in('NODE_OPTIONS','FLOORPLAN_EXTERNAL_BUILTIN_TRANSFORMED_TEST')}
 argv=['taskset','-c',cpu,'./node_modules/.bin/tsc','--noEmit','-p',config];code=None;err=None;check=False
 with log.open('xb')as f:
  try:code=subprocess.run(argv,cwd=stage,env=env,stdout=f,stderr=subprocess.STDOUT,timeout=300).returncode
  except (subprocess.TimeoutExpired,OSError)as e:err=type(e).__name__+': '+str(e)
 try:assert validate(stage,mode,p)==source;check=True
 except Exception as e:err=str(e)
 ok=code==0 and err is None and check
 R.save(receipt,{'terminal':'PASS_WALL_GAP1494_TSC_ONLY'if ok else'HOLD_WALL_GAP1494_TSC','name':name,'mode':mode,'candidateSource':R.NEW,'physicalSource':source,'scripts':R.SCRIPTS,'argv':argv,'actualExit':code,'resourceBefore':before,'logSHA':R.meta(log)['sha256'],'sourceExactAfter':check,'rootAuditSvgOriginalUnchanged':R.AUDIT_META if check else None,'error':err,'browserActual':False,'noAdoption':True})
 assert ok,'STOP TSC HOLD: '+name
def run():
 p=exact();assert not WORK.exists()and not WORK.is_symlink();R.resources(True);WORK.mkdir()
 off=stage('off',p);tsc(off,'off','default-app-tsc','tsconfig.app.json',p);tsc(off,'off','default-node-tsc','tsconfig.node.json',p)
 for mode in ('compact','compact-extended'):
  out=stage(mode,p);tsc(out,mode,mode+'-app-tsc','tsconfig.app.json',p)
 names=['default-app-tsc','default-node-tsc','compact-app-tsc','compact-extended-app-tsc']
 exact()
 R.save(WORK/'tsc-final.json',{'terminal':'PASS_WALL_GAP1494_FOUR_TSC_ONLY','candidateSource':R.NEW,'scripts':R.SCRIPTS,'priorInitialActualExact':p['initialFinalReceipt'],'profileSource':{k:v['transformedSource']for k,v in p['profiles'].items()},'receipts':{k:R.meta(WORK/(k+'.json'))for k in names},'rootAuditSvgOriginalUnchanged':R.AUDIT_META,'noBuild':True,'browserActual':False,'noAdoption':True})
if __name__=='__main__':
 a=argparse.ArgumentParser();a.add_argument('--root-authorized-wall-gap-tsc',action='store_true');q=a.parse_args();assert q.root_authorized_wall_gap_tsc,'ROOT_AUTHORIZATION_REQUIRED';run()
