"""Read-only independent V2 A0 witness; no test rerun or source write."""
from pathlib import Path as P
import hashlib,json,re
H=lambda b:hashlib.sha256(b).hexdigest();sha=lambda p:H(p.read_bytes())
Q=P('/tmp/asset-read-lifecycle-1314-v3-v2-a0');L=P(str(Q)+'-target.log');R=P(str(Q)+'-target.json');ST=P(str(Q)+'-stage.json');MR=P(str(Q)+'-target-resource-first-hold.json')
pins={L:'13ea7781cc8f8ef82adb7efc73392f0302669408fa18ce466e89c045958defcd',R:'0bfcdb09deb6ec5761ea2502743342d01c31d21f96930218266e6e752a3f971d',ST:'95fc1e21bedc371ff51890963fa88703f6e13b0770f37c128e0abf48f323a2d2',MR:'d1511bb8ef3576760ed625a3966ef235cffb8b56f5f7df9c82cdcc433615fb4f',Q/'src/lib/assetStoreReadLifecycle.test.ts':'b746a3b84449dc74befd9956353462ef870100470240a0f27329d80a9d9eff7d',Q/'src/lib/assetStore.ts':'361ae5c36aaf245aba70b9d8df5758989c671d7659746f508fb1aac371deaca9'}
assert all(sha(p)==h for p,h in pins.items())
st=json.loads(ST.read_text());r=json.loads(R.read_text());mr=json.loads(MR.read_text())
source=[1315,'dc07dc169e075719485d64b93f3859b18b555e65c98b248bb7beae924104874e']
assert st['terminal']=='SOURCE_STAGE_EXACT_ONLY'and st['source']==source and st['sourceExact']and st['arm']=='a0'and st['stage']==str(Q)
assert r['terminal']=='HOLD'and r['source']==source and r['sourceExact']and r['actualExit']==1 and r['arm']=='a0'and r['cwd']==str(Q)and r['logSHA']==sha(L)and r['logBytes']==L.stat().st_size and r['MemAvailableKiB']==4232988 and r['actualBrowser']is False and r['adoption']is False
assert mr['terminal']=='RESOURCE_HOLD_BEFORE_TEST_LAUNCH'and mr['actualAvailableKiB']==4162548 and mr['gateKiB']==4194304 and mr['actualTestExecuted']is False
rows={f.relative_to(Q).as_posix():[f.stat().st_size,sha(f)]for f in(Q/'src').rglob('*')if f.is_file()};assert [len(rows),H(''.join(f'{k}\0{v[0]}\0{v[1]}\n' for k,v in sorted(rows.items())).encode())]==source
raw=L.read_bytes();plain=re.sub(rb'\x1b\[[0-?]*[ -/]*[@-~]',b'',raw).decode('utf8')
assert re.findall(r'Test Files\s+(\d+) failed \((\d+)\)',plain)==[('1','1')]
assert re.findall(r'Tests\s+(\d+) failed \| (\d+) passed \((\d+)\)',plain)==[('6','4','10')]
names=['request-error','transaction-abort','transaction-throw','store-throw','get-throw','request-error-then-abort']
tail=' preserves original rejection identity and closes owned DB exactly once'
expected=[j+tail for j in names]
groups=re.findall(r'^ FAIL  src/lib/assetStoreReadLifecycle\.test\.ts > user asset DB read connection lifecycle; no browser or storage write > (.+)$',plain,re.M)
bullets=re.findall(r'^\s+× (.+) \d+ms$',plain,re.M)
assert groups==expected and bullets==expected and len(re.findall(r'^ FAIL ',plain,re.M))==6
assert re.findall(r'^AssertionError: (.+)$',plain,re.M)==['expected "vi.fn()" to be called 1 times, but got 0 times']
assert re.findall(r'^ ❯ src/lib/assetStoreReadLifecycle\.test\.ts:(\d+):(\d+)$',plain,re.M)==[('48','133')]
assert len(re.findall(r'AssertionError:',plain))==1 and '[1/6]' in plain
# Vitest grouped the six identical stack locations. Independent exact source file
# identifies one-based column 133 as the close matcher, not the earlier open matcher.
line=(Q/'src/lib/assetStoreReadLifecycle.test.ts').read_text().splitlines()[47]
literal="expect(f.close).toHaveBeenCalledTimes(1);"
assert len(line)==157 and line.count(literal)==1 and line[116:]==literal and line[132:]=='toHaveBeenCalledTimes(1);'
assert line.index('expect(f.close)')+1==117 and line.index('toHaveBeenCalledTimes(1)',116)+1==133 and line.index('expect(f.open)')+1==3
assert 'f.close).toHaveBeenCalledTimes(1)'not in plain # exact missing reporter excerpt; original runner HOLD remains
out=dict(terminal='PASS_EXPECTED_A0_CLOSE_WITNESS_ONLY_ORIGINAL_RUNNER_HOLD_PRESERVED',source=source,oldRuntimeSHA=pins[Q/'src/lib/assetStore.ts'],testSourceSHA=pins[Q/'src/lib/assetStoreReadLifecycle.test.ts'],actualTargetLogSHA=sha(L),actualTargetHoldSHA=sha(R),actualStageSHA=sha(ST),resourceHoldSHA=sha(MR),actualLaunchKiB=r['MemAvailableKiB'],resourceHoldKiB=mr['actualAvailableKiB'],actualExit=1,failed=groups,passedCount=4,failedCount=6,groupedOneAssertion='expected "vi.fn()" to be called 1 times, but got 0 times',location=dict(file='src/lib/assetStoreReadLifecycle.test.ts',line=48,column=133,closeExpectColumn=117,exactSourceLine=line),originalRunnerHoldPreserved=True,reporterExcerptMissing=True,otherFailures=0,actualTestRerun=False,nativeOrBrowserAdmission=False,measuredMemoryGain=False)
print(json.dumps(out,indent=2,sort_keys=True)+'\n',end='')
