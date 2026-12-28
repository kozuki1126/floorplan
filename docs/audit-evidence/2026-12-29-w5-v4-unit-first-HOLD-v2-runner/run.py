"""Sequential test-only W5 unit -> App hook stage. Root grants execution.
No source input writes, no browser/Vite build/render/deploy; first nonzero HOLD."""
from pathlib import Path as P
import argparse,hashlib,json,os,shutil,subprocess,re,time,sys
HERE=P(__file__).resolve().parent
PIN_SHA='18512185329986db4cba4c5c846450db8c0f23bbb45509f93c5abbd7ed5392ed'
H=lambda b:hashlib.sha256(b).hexdigest()
sha=lambda p:H(P(p).read_bytes())
def need(x,msg):
 if not x:raise RuntimeError(msg)
def write(p,obj):
 p.write_text(json.dumps(obj,ensure_ascii=False,indent=2,allow_nan=False)+'\n')
def inventory(root):
 d={}
 for p in (root/'src').rglob('*'):
  need(not p.is_symlink(),'source symlink '+str(p))
  if p.is_file():d[str(p.relative_to(root))]=[p.stat().st_size,sha(p)]
 return d
def inv(d):
 return {'files':len(d),'sha256':H(''.join(f'{k}\0{n}\0{h}\n'for k,(n,h)in sorted(d.items())).encode())}
def memory():
 a=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M).group(1));need(a>=4194304,'MemAvailable below 4 GiB: '+str(a))
 need(shutil.disk_usage('/tmp').free>=120*1024*1024,'tmp free below120 MiB')
 return a
def verify_unit_result(m,provided):
 U=P('/tmp/w5-v4-unit-1293-v2-actual');rpath=U/'w5-v4-result.json';need(rpath.is_file()and sha(rpath)==provided,'unit receipt exact hash required')
 r=json.loads(rpath.read_text());need(r.get('runnerVersion')==2 and r['terminal']=='W5_V4_UNIT_TARGET_TSC_PASS_ONLY'and r['sourceInventoryAfter']==m['unit']['inventory'] and r['sourceInventoryBefore']==m['unit']['inventory'],'exact unit success required')
 need(inv(inventory(U))==m['unit']['inventory'],'unit source still exact')
 need([x['id']for x in r['steps']]==['target','app-tsc','node-tsc']and all(x['exitCode']==0 for x in r['steps']),'unit steps exact')
 for x in r['steps']:need(sha(U/x['log'])==x['sha256'],'unit successful log altered '+x['log'])
 return provided
def configcheck(root,m):
 for fn,h in m['configs'].items():need(sha(root/fn)==h,'config changed '+fn)
def stage(m,mode,root):
 b=P(m['base']);baseRows=inventory(b);need(inv(baseRows)==m['baseInventory'],'base1287 exact inventory')
 configcheck(b,m);need(not root.exists()and not root.is_symlink(),'fresh stage required')
 # copy actual source/config/scripts (no hardlinks to input source). Read-only
 # external evidence/assets already shared by the previous private stage.
 root.mkdir()
 for n in ['src','scripts','assets']:shutil.copytree(b/n,root/n,symlinks=True)
 for fn in m['configs']:shutil.copy2(b/fn,root/fn)
 for n in ['public','docs','evidence','artifacts']:
  if (b/n).exists():os.symlink((b/n).resolve(),root/n,target_is_directory=True)
 # Local node_modules folder with dependency symlinks and local caches;
 # do not reuse root .vite/.tmp/.cache writable directories.
 nm=(b/'node_modules').resolve();local=root/'node_modules';local.mkdir()
 for p in nm.iterdir():
  if p.name not in ('.vite','.vite-temp','.cache','.tmp','.vitest'):
   os.symlink(p,local/p.name,target_is_directory=p.is_dir())
 for n in ['.vite','.tmp','.cache']: (local/n).mkdir()
 # Exact unit source additions; App mode independently adds same units and
 # later guarded three replacements/three additions from frozen manifests.
 rows=dict(baseRows)
 for q in m['unit']['files']+(m['app']['files']if mode=='app'else[]):
  d=root/q['path'];p=P(q['source'])
  need(sha(p)==q['postSha']and p.stat().st_size==q['bytes'],'new source pin '+q['path'])
  if q['preSha']is None:need(not d.exists()and q['path']not in rows,'source already present '+q['path'])
  else:need(d.is_file()and sha(d)==q['preSha'],'replacement preimage '+q['path'])
  d.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(p,d);rows[q['path']]=[q['bytes'],q['postSha']]
 need(inv(rows)==m[mode]['inventory']and inventory(root)==rows,'exact post overlay source')
 need(inv(inventory(b))==m['baseInventory'],'base mutation')
 configcheck(root,m)
 return inv(rows)
def run():
 ap=argparse.ArgumentParser();ap.add_argument('mode',choices=['unit','app']);ap.add_argument('--unit-receipt-sha');a=ap.parse_args()
 need(sha(HERE/'pins.json')==PIN_SHA,'preregistered source pins');
 m=json.loads((HERE/'pins.json').read_text());mode=a.mode
 original=P('/tmp/w5-v4-unit-1293-actual')
 need(sha(original/'w5-v4-result.json')=='ee05733b97556461e9fb937aaa7bd4ac8be8d606fb4502d17f46ae20e8d79ef5'and sha(original/'w5-v4-target.log')=='6e182c6a60d73b8252004cfedab3acd8782bf8eab0e185d0607de7f8c8de7393','V1 HOLD evidence pin')
 need(inv(inventory(original))==m['unit']['inventory'],'original V1 source unchanged')
 root=P('/tmp/w5-v4-unit-1293-v2-actual'if mode=='unit'else'/tmp/w5-v4-app-1296-v2-actual')
 need(not root.exists(),'fresh exclusive stage');mem=memory()
 prior=None
 if mode=='app':
  need(a.unit_receipt_sha is not None,'unit successful receipt required');prior=verify_unit_result(m,a.unit_receipt_sha)
 else:need(a.unit_receipt_sha is None,'unexpected unit prerequisite')
 result={'runnerVersion':2,'priorV1HoldSha':sha(original/'w5-v4-result.json'),'diagnosisSha':sha(HERE/'diagnosis.json'),'terminal':'HOLD_W5_V4_'+mode.upper()+'_PENDING','sourceInventoryExpected':m[mode]['inventory'],'baseInventory':m['baseInventory'],'unitPrereqReceiptSha':prior,'prelaunchMemAvailableKiB':mem,'steps':[],'browserAdmission':False,'rendererAdmission':False,'qualityAdmission':False,'ordinaryExportActualAdmission':False}
 try:
  result['sourceInventoryBefore']=stage(m,mode,root);write(root/'w5-v4-result.json',result)
  env=os.environ.copy()
  for k in ['VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE']:env.pop(k,None)
  env['CI']='1'
  steps=[('target',['./node_modules/.bin/vitest','run',*m[mode]['targets'],'--exclude','evidence/**','--maxWorkers=1']),('app-tsc',['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json','--pretty','false']),('node-tsc',['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.node.json','--pretty','false'])]
  for key,cmd in steps:
   mem=memory();log=root/('w5-v4-'+key+'.log');need(not log.exists(),'fresh log');t=time.monotonic()
   with log.open('xb') as f:r=subprocess.run(cmd,cwd=root,env=env,stdout=f,stderr=subprocess.STDOUT,check=False)
   result['steps'].append({'id':key,'command':cmd,'log':log.name,'exitCode':r.returncode,'elapsedSec':time.monotonic()-t,'sha256':sha(log),'prelaunchMemAvailableKiB':mem})
   result['sourceInventoryAfter']=inv(inventory(root));need(result['sourceInventoryAfter']==m[mode]['inventory'],'source mutated during '+key);configcheck(root,m)
   need(inv(inventory(P(m['base'])))==m['baseInventory'],'base source mutated during '+key)
   if r.returncode:
    result['terminal']='HOLD_W5_V4_'+mode.upper()+'_'+key.upper()+'_EXIT';write(root/'w5-v4-result.json',result);print(result['terminal'],r.returncode,flush=True);return 2
   if key=='target':
    text=log.read_text(errors='replace');files=re.search(r'Test Files\s+(\d+) passed \((\d+)\)',text);tests=re.search(r'Tests\s+(\d+) passed \((\d+)\)',text)
    need(not re.search(r'^\s*(?:FAIL|❯|✓)\s+evidence/',text,re.M),'evidence archive selected');need(files and tests and int(files[1])==int(files[2])==len(m[mode]['targets'])and int(tests[1])==int(tests[2])and int(tests[1])>0,'target count/skip exact oracle')
    result['targetCounts']={'files':int(files[1]),'tests':int(tests[1])}
   write(root/'w5-v4-result.json',result)
  result['terminal']='W5_V4_'+mode.upper()+'_TARGET_TSC_PASS_ONLY';write(root/'w5-v4-result.json',result);print(result['terminal'],result['targetCounts'],sha(root/'w5-v4-result.json'),flush=True);return 0
 except Exception as e:
  result['terminal']='HOLD_W5_V4_'+mode.upper()+'_PREFLIGHT_OR_AUDIT';result['failure']=str(e)
  if root.exists():write(root/'w5-v4-result.json',result)
  print(result['terminal'],str(e),flush=True);return 2
if __name__=='__main__':raise SystemExit(run())
