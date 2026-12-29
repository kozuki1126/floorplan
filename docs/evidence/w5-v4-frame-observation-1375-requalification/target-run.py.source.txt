"""Root-only bounded pure Python candidate-target requalification. No renderer or npm."""
import argparse,json,hashlib,os,subprocess,sys,time,pathlib,shutil
P=pathlib.Path
def H(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def inventory(root):
 rows=[{'path':p.relative_to(root).as_posix(),'bytes':p.stat().st_size,'sha256':H(p)}for p in sorted((root/'scripts').rglob('*'))if p.is_file()and '__pycache__'not in p.parts]
 h=hashlib.sha256(''.join(r['path']+'\0'+str(r['bytes'])+'\0'+r['sha256']+'\n'for r in rows).encode()).hexdigest()
 return rows,[len(rows),h]
def main():
 p=argparse.ArgumentParser();p.add_argument('--stage',required=True,type=P);p.add_argument('--inventory',required=True,type=P);p.add_argument('--expected-inventory-sha',required=True);p.add_argument('--fixture-dir',required=True,type=P);p.add_argument('--out',required=True,type=P);p.add_argument('--root-authorized-target',action='store_true');a=p.parse_args()
 assert a.root_authorized_target and not a.out.exists()
 assert H(a.inventory)==a.expected_inventory_sha
 proof=json.loads(a.inventory.read_text());assert proof['terminal']=='SOURCE_ONLY_W5_DORMANT_SCRIPTS_REBASE_1375_INVENTORY_EXACT'and proof['baseCommit']=='ff31d8a9408ef472ab75115969ca70933540d934'
 before,b=inventory(a.stage);assert b==proof['scriptsCandidate']==[73,'b2712d29b60e791e2367af45be9459010b5531ea9ecec9e2bae5f1bda40663d1']
 assert before==[{k:v for k,v in row.items()if k in ('path','bytes','sha256')}for row in proof['candidateScripts']]
 k=int(next(l.split()[1]for l in P('/proc/meminfo').read_text().splitlines()if l.startswith('MemAvailable:')));assert k>=3*1024**2 and shutil.disk_usage(a.out.parent).free>=128*1024**2,'resource prelaunch HOLD'
 a.out.mkdir()
 env={k:v for k,v in os.environ.items()if not k.startswith('FLOORPLAN_')};env['PYTHONDONTWRITEBYTECODE']='1';env['PYTHONPATH']=str(a.stage/'scripts')
 jobs=[('new-observation-actual-fixture',['test_walkthrough_private_v4_frame_observation_v1.py','--fixture-dir',str(a.fixture_dir)]),('new-raw-portable',['test_walkthrough_private_v4_raw_exr_diagnostic_v1.py']),('existing-frame-ledger-portable',['test_walkthrough_frame_ledger_v1.py']),('existing-camera-math-portable',['test_walkthrough_camera_math_v1.py']),('existing-offline-v3-ledger-portable',['test_walkthrough_offline_ledger_v3.py'])]
 results=[]
 for name,args in jobs:
  start=time.monotonic();cmd=[sys.executable,'-B',str(a.stage/'scripts'/args[0]),*args[1:]];q=subprocess.run(cmd,capture_output=True,env=env,cwd=a.stage,timeout=90);log=a.out/(name+'.log');log.write_bytes(q.stdout+q.stderr)
  results.append({'name':name,'returncode':q.returncode,'seconds':time.monotonic()-start,'logSHA':H(log)})
  if q.returncode!=0:break
 after,b2=inventory(a.stage);same=before==after and b==b2
 out={'terminal':'PASS_W5_DORMANT_1375_TARGET_ONLY'if len(results)==len(jobs)and all(x['returncode']==0 for x in results)and same else'HOLD_W5_DORMANT_1375_TARGET','scriptsInventoryBeforeAfter':[b,b2],'scriptsUnchanged':same,'sourceInventoryUnchangedMetadataOnly':proof['sourceInventoryBeforeAfter'],'results':results,'rendererAdmission':False,'videoAdmission':False,'qualityAdmission':False,'ordinaryOutputRebuilt':False,'noAdoption':True}
 (a.out/'target-receipt.json').write_text(json.dumps(out,indent=2)+'\n');print(out['terminal']);return 0 if out['terminal'].startswith('PASS')else 2
if __name__=='__main__':raise SystemExit(main())
