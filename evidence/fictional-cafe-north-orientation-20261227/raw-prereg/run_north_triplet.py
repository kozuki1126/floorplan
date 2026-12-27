"""Root's exclusive actual slot only. No build/render/source edit; stop at first failure."""
import pathlib,sys,json,subprocess,argparse,traceback
from north_raw_compare import *
P=pathlib.Path(__file__).resolve().parent
p=argparse.ArgumentParser()
for k in ['chromium','a0-project','b-project','out']:p.add_argument('--'+k,type=pathlib.Path,required=True)
a=p.parse_args();pin=json.loads((P/'pins.json').read_text())
assert sha(a.chromium)==pin['chromiumSHA']
assert sha(P/'public_north_arm.py')==pin['publicRunnerSHA'] and sha(P/'north_raw_compare.py')==pin['rawComparatorSHA'] and sha(P/'verify.py')==pin['verifyHelperSHA']
assert a.out.resolve().is_relative_to(pathlib.Path('/tmp')) and not a.out.exists()
project=projectcheck(a.a0_project,a.b_project)
a.out.mkdir(parents=True);receipt={'terminal':'HOLD','pinSHA':sha(P/'pins.json'),'arms':[]}
def record(): (a.out/'triplet-terminal.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n')
try:
 for arm in ['A0','B','A1']:
  target=a.b_project if arm=='B' else a.a0_project;out=a.out/arm
  cmd=[sys.executable,str(P/'public_north_arm.py'),'--root',pin['stages']['A']['path'],'--chromium',str(a.chromium),'--project',str(target),'--project-sha',pin['inputSHAByArm'][arm],'--out',str(out),'--phase','glb','--width','1440','--pin-file',str(P/'pins.json'),'--arm',arm]
  with (a.out/(arm+'-public.log')).open('wb')as log:rc=subprocess.run(cmd,stdout=log,stderr=subprocess.STDOUT).returncode
  row={'arm':arm,'publicRC':rc};receipt['arms'].append(row);record();assert rc==0
  glb=publicproof(out,pin['inputSHAByArm'][arm],target,pin['stages']['A']['indexSHA']);row['GLBSHA']=sha(glb);record()
  if arm!='B':assert sha(glb)==BASEGLB,'old corrected A raw SHA not exact'
  rows=audit_arm(glb,project,180 if arm=='B'else 0)
  (out/'north-role-raw.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2)+'\n')
  row['roleSHA']=sha(out/'north-role-raw.json')
  if arm=='A0':ag,_=graph(glb,0);ar=rows
  elif arm=='B':
   bg,_=graph(glb,180);assert bg==ag,'non-target graph changed or target descendants not exact'
   for k in TARGET:
    eqnear(ar[k]['roleCanonicalLocalBoundsMeters'],rows[k]['roleCanonicalLocalBoundsMeters'],1e-6,(k,'role inverse rotation'))
    eqnear(ar[k]['worldBboxMeters'],rows[k]['worldBboxMeters'],1e-6,(k,'same closed envelope'))
  row['rawRoleAndGraph']='PASS_SCOPE';record();print(arm,row,flush=True)
 compare(a.a0_project,a.b_project,a.out/'A0',a.out/'B',a.out/'A1',a.out/'raw-comparison.json')
 receipt['rawComparisonSHA']=sha(a.out/'raw-comparison.json');receipt['terminal']='PUBLIC_N180_RAW_ORIENTATION_ONLY_PASS_NOT_OPERATIONAL'
except Exception as ex:receipt['failure']=str(ex);receipt['traceback']=traceback.format_exc()
finally:record()
print(receipt['terminal'],flush=True);sys.exit(0 if receipt['terminal'].startswith('PUBLIC_N180_RAW_ORIENTATION_ONLY_PASS')else 1)
