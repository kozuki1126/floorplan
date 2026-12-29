"""Root-only separate mode-specific regression after strict baseline wrapper HOLD."""
import pathlib,json,hashlib,sys,re
P=pathlib.Path;D=P('/tmp/floor-point-anchor-keyboard1432-requal');W=P('/workspace/scratch/ccdb7c42ce26/floor-point-anchor-keyboard1432-work')
sys.path.insert(0,str(D));from verify import Gate,H,sha
assert sys.argv[1:]==['--root-authorized']
g=Gate(D/'plan.json','fae2a3f8572597f85456374d903d79c5fbc48b918134fbb3e2c7c1b7ae6d2005',W)
source=g.candidate()
r0=json.loads((W/'new-target.json').read_text());r1=json.loads((W/'target.json').read_text())
for role,q in [('new-target',r0),('target',r1)]:
 assert q['terminal']=='PASS_ONLY'and q['actualExit']==0 and q['source']==source and q['logSHA']==sha(W/(role+'.log'))
old=(W/'target.log').read_text();assert '6 passed | 1 skipped (7)'in old and '36 passed | 3 skipped (39)'in old
assert '2 passed (2)'in (W/'new-target.log').read_text() and '7 passed (7)'in (W/'new-target.log').read_text()
f=g.C/'src/lib/floorPointExtendedNativeV2.test.tsx';src=f.read_text();assert "describe.runIf(EXTENDED)"in src and "process.env[FLOOR_POINT_EXTENDED_FLAG_V2]==='1'&&process.env[FLOOR_POINT_EXISTING_FLAG_V1]==='1'"in src
prior={k:sha(W/k)for k in ('new-target.json','new-target.log','target.json','target.log')}
g.run('extended-mode-target',['./node_modules/.bin/vitest','run','--maxWorkers=1','--exclude','evidence/**','src/lib/floorPointKeyboardAnchorV1.test.ts','src/lib/floorPointKeyboardAnchorPrivateBuildV1.test.ts','src/lib/floorPointExtendedNativeV2.test.tsx'],mode='keyboard-extended')
raw=(W/'extended-mode-target.log').read_text();assert re.search(r'Test Files\s+3 passed \(3\)',raw)and re.search(r'Tests\s+10 passed \(10\)',raw),'mode specific actual HOLD'
assert all(sha(W/k)==v for k,v in prior.items())
(W/'mode-specific-regression.json').write_text(json.dumps({'terminal':'PASS_OFF36_AND_EXTENDED10_DISTINCT_MODES_ONLY','source':source,'defaultExecuted':36,'defaultModeGateSkipped':3,'extendedModeExecuted':10,'distinctPreviouslySkippedExecuted':3,'totalDistinctAuthoredTestsExecuted':39,'exactPriorWrapperHoldPreserved':prior,'extendedModeLogSHA':sha(W/'extended-mode-target.log'),'noThresholdChange':True,'noAdoption':True},indent=2)+'\n')
g.run('app-tsc',['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json'])
g.run('node-tsc',['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.node.json'])
g.transformed()
print('PASS_MODE_SPECIFIC_REGRESSION_AND_TSC_ONLY')
