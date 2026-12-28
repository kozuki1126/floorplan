"""V3 append-only unit TSC continuation after exact V2 target PASS + resource-HOLD.
Root execution only. Fresh receipt/log paths, no prior result/source writes."""
from pathlib import Path as P
import argparse,hashlib,json,os,shutil,subprocess,re,time,importlib.util
HERE=P(__file__).resolve().parent
V2=P('/tmp/w5-v4-sequential-1287-v2-prereg')
U=P('/tmp/w5-v4-unit-1293-v2-actual')
T=P('/tmp/w5-v4-unit-1293-v3-tsc-actual')
A=P('/tmp/w5-v4-app-1296-v3-actual')
H=lambda b:hashlib.sha256(b).hexdigest();sha=lambda p:H(P(p).read_bytes())
PINS='18512185329986db4cba4c5c846450db8c0f23bbb45509f93c5abbd7ed5392ed'
V2RUN='0921adc17ecd167afd48eeeb8db153121aeec8957d9bd37cca0985d7db91f539'
V2RESULT='39e2eb7421c9569e3dca98b557b7ff451b87dcc80e323d99a2db5059e1c89496'
V2LOG='ec427891c34788c6cdf0853b2782e44b18b67b0253c0355fd3dac383f3666fad'
V1RESULT='ee05733b97556461e9fb937aaa7bd4ac8be8d606fb4502d17f46ae20e8d79ef5'
V1LOG='6e182c6a60d73b8252004cfedab3acd8782bf8eab0e185d0607de7f8c8de7393'
def need(x,msg):
 if not x:raise RuntimeError(msg)
def write(p,obj):p.write_text(json.dumps(obj,ensure_ascii=False,indent=2,allow_nan=False)+'\n')
need(sha(V2/'run.py')==V2RUN and sha(V2/'pins.json')==PINS,'V2 runner and pins exact')
spec=importlib.util.spec_from_file_location('w5v2',V2/'run.py');prior=importlib.util.module_from_spec(spec);spec.loader.exec_module(prior)
m=json.loads((V2/'pins.json').read_bytes())
def target_command(mode):return ['./node_modules/.bin/vitest','run',*m[mode]['targets'],'--exclude','evidence/**','--maxWorkers=1']
TSC=[('app-tsc',['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json','--pretty','false']),('node-tsc',['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.node.json','--pretty','false'])]
def verify_prior():
 need(sha(U/'w5-v4-result.json')==V2RESULT and sha(U/'w5-v4-target.log')==V2LOG,'V2 target/HOLD bytes exact')
 r=json.loads((U/'w5-v4-result.json').read_bytes())
 need(r['runnerVersion']==2 and r['terminal']=='HOLD_W5_V4_UNIT_PREFLIGHT_OR_AUDIT'and r['failure']=='MemAvailable below 4 GiB: 4165904','resource-only interruption before TSC')
 need(r['targetCounts']=={'files':5,'tests':28}and len(r['steps'])==1,'V2 target count')
 x=r['steps'][0];need(x['id']=='target'and x['exitCode']==0 and x['command']==target_command('unit')and x['sha256']==V2LOG,'exact actual 5/28 target PASS only')
 need(not (U/'w5-v4-app-tsc.log').exists()and not(U/'w5-v4-node-tsc.log').exists(),'no prior TSC log should exist')
 text=(U/'w5-v4-target.log').read_text();need('Test Files  5 passed (5)'in text and 'Tests  28 passed (28)'in text,'exact target log counts')
 need(r['sourceInventoryBefore']==r['sourceInventoryAfter']==m['unit']['inventory'] and prior.inv(prior.inventory(U))==m['unit']['inventory'],'V2 unit source exact')
 prior.configcheck(U,m)
 B=P(m['base']);need(prior.inv(prior.inventory(B))==m['baseInventory'],'base1287 source intact');prior.configcheck(B,m)
 O=P('/tmp/w5-v4-unit-1293-actual');need(sha(O/'w5-v4-result.json')==V1RESULT and sha(O/'w5-v4-target.log')==V1LOG,'original V1 HOLD intact')
 return r
def memory_wait():
 start=time.monotonic();checks=[]
 while True:
  mem=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M).group(1));free=shutil.disk_usage('/tmp').free
  checks.append({'memAvailableKiB':mem,'tmpFreeBytes':free,'elapsedSec':round(time.monotonic()-start,3)})
  if mem>=4194304 and free>=120*1024*1024:return mem,checks
  if time.monotonic()-start>=90:raise RuntimeError('resource preflight HOLD after 90s at unchanged 4GiB/120MiB thresholds: '+json.dumps(checks))
  time.sleep(5)
def execute(cwd,out,steps,result,mode,inventory):
 env=os.environ.copy()
 for k in ['VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE']:env.pop(k,None)
 env['CI']='1'
 for key,cmd in steps:
  mem,wait=memory_wait();lp=out/('w5-v4-'+key+'.log');need(not lp.exists(),'fresh '+key+' log');start=time.monotonic()
  with lp.open('xb')as f:r=subprocess.run(cmd,cwd=cwd,env=env,stdout=f,stderr=subprocess.STDOUT,check=False)
  result['steps'].append({'id':key,'command':cmd,'log':lp.name,'sha256':sha(lp),'exitCode':r.returncode,'elapsedSec':time.monotonic()-start,'prelaunchMemAvailableKiB':mem,'resourceWaitSamples':wait})
  result['sourceInventoryAfter']=prior.inv(prior.inventory(cwd));need(result['sourceInventoryAfter']==inventory,'source mutated during '+key);prior.configcheck(cwd,m);verify_prior()
  if r.returncode:
   result['terminal']='HOLD_W5_V4_'+mode.upper()+'_'+key.upper()+'_EXIT';write(out/'w5-v4-result.json',result);print(result['terminal'],r.returncode,flush=True);return 2
  if key=='target':
   text=lp.read_text(errors='replace');files=re.search(r'Test Files\s+(\d+) passed \((\d+)\)',text);tests=re.search(r'Tests\s+(\d+) passed \((\d+)\)',text)
   need(not re.search(r'^\s*(?:FAIL|❯|✓)\s+evidence/',text,re.M),'evidence archive selected')
   need(files and tests and int(files[1])==int(files[2])==len(m['app']['targets'])and int(tests[1])==int(tests[2])and int(tests[1])>0,'exact app target count')
   result['targetCounts']={'files':int(files[1]),'tests':int(tests[1])}
  write(out/'w5-v4-result.json',result)
 return 0
def verify_tsc_receipt(h):
 need(sha(T/'w5-v4-result.json')==h,'exact supplied continuation receipt SHA')
 r=json.loads((T/'w5-v4-result.json').read_bytes())
 need(r['runnerVersion']==3 and r['terminal']=='W5_V4_UNIT_V2_TARGET_V3_TSC_JOINED_PASS_ONLY'and r['priorV2ResultSha']==V2RESULT and r['priorV2TargetLogSha']==V2LOG and r['targetCounts']=={'files':5,'tests':28}and r['sourceInventoryAfter']==m['unit']['inventory'],'joined exact unit/TSC success')
 need([x['id']for x in r['steps']]==[i for i,_ in TSC]and all(x['exitCode']==0 for x in r['steps']),'actual continuation TSCs succeeded')
 for x,(key,cmd) in zip(r['steps'],TSC):need(x['command']==cmd and sha(T/x['log'])==x['sha256'],'TSC actual exact log/command')
 verify_prior();return r
def main():
 ap=argparse.ArgumentParser();ap.add_argument('mode',choices=['tsc','app']);ap.add_argument('--tsc-receipt-sha');a=ap.parse_args()
 verify_prior();out=T if a.mode=='tsc'else A;need(not out.exists(),'fresh continuation output required')
 r={'runnerVersion':3,'terminal':'HOLD_W5_V4_'+a.mode.upper()+'_PENDING','priorV2ResultSha':V2RESULT,'priorV2TargetLogSha':V2LOG,'priorV1HoldSha':V1RESULT,'sourceInventoryBefore':m['unit'if a.mode=='tsc'else'app']['inventory'],'steps':[],'browserAdmission':False,'rendererAdmission':False,'qualityAdmission':False,'ordinaryExportActualAdmission':False}
 if a.mode=='tsc':
  need(a.tsc_receipt_sha is None,'unexpected prerequisite');out.mkdir();r['targetCounts']={'files':5,'tests':28}
  write(out/'w5-v4-result.json',r)
  try:
   code=execute(U,out,TSC,r,'unit-v3-tsc',m['unit']['inventory'])
   if code:return code
   verify_prior();r['terminal']='W5_V4_UNIT_V2_TARGET_V3_TSC_JOINED_PASS_ONLY';write(out/'w5-v4-result.json',r);print(r['terminal'],sha(out/'w5-v4-result.json'),flush=True);return 0
  except Exception as e:r['terminal']='HOLD_W5_V4_UNIT_V3_TSC_PREFLIGHT_OR_AUDIT';r['failure']=str(e);write(out/'w5-v4-result.json',r);print(r['terminal'],str(e),flush=True);return 2
 else:
  need(a.tsc_receipt_sha is not None,'V3 TSC joined receipt required');verify_tsc_receipt(a.tsc_receipt_sha);r['joinedUnitReceiptSha']=a.tsc_receipt_sha
  try:
   memory_wait();r['sourceInventoryBefore']=prior.stage(m,'app',out);write(out/'w5-v4-result.json',r)
   code=execute(out,out,[('target',target_command('app')),*TSC],r,'app-v3',m['app']['inventory'])
   if code:return code
   verify_tsc_receipt(a.tsc_receipt_sha);r['terminal']='W5_V4_APP_V3_TARGET_TSC_PASS_ONLY';write(out/'w5-v4-result.json',r);print(r['terminal'],r['targetCounts'],sha(out/'w5-v4-result.json'),flush=True);return 0
  except Exception as e:
   r['terminal']='HOLD_W5_V4_APP_V3_PREFLIGHT_OR_AUDIT';r['failure']=str(e)
   if out.exists():write(out/'w5-v4-result.json',r)
   print(r['terminal'],str(e),flush=True);return 2
if __name__=='__main__':raise SystemExit(main())
