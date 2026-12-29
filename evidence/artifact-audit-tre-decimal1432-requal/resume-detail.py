"""Root-only distinct output detail after wrapper naming collision; original HOLD/log/receipt preserved."""
import pathlib,json,hashlib,subprocess,sys,os,re
P=pathlib.Path
D=P('/tmp/artifact-audit-tre-decimal1432-requal');W=P('/workspace/scratch/ccdb7c42ce26/artifact-audit-tre-decimal1432-work')
sys.path.insert(0,str(D));from verify import Gate,H,sha,mem
assert sys.argv[1:]==['--root-authorized']
g=Gate(D/'plan.json','257106eea5487adb25a8f0427b21b71eb90c743f4223ece716606da08e4ba12f',W)
si=g.candidate()
for role in ('new-target','target','app-tsc','node-tsc','actual-reaudit'):
 r=json.loads((W/(role+'.json')).read_text());assert r['terminal']=='PASS_ONLY'and r['actualExit']==0 and r['source']==si and r['logSHA']==sha(W/(role+'.log'))
prior=(W/'actual-reaudit.json').read_bytes();priorLog=(W/'actual-reaudit.log').read_bytes()
assert b'PASS_ACTUAL_TRE90_DECIMAL_REFERENCE_SCHEMA_ONLY' in priorLog
out=W/'actual-reaudit-detail.json';log=W/'actual-reaudit-detail.log';rec=W/'actual-reaudit-detail-receipt.json';assert not any(p.exists()for p in (out,log,rec))
m=mem(W);cpu=re.search(r'^Cpus_allowed_list:\s*(\d+)',P('/proc/self/status').read_text(),re.M)[1]
cmd=['taskset','-c',cpu,'node','--experimental-strip-types',str(D/'portable-reaudit.mjs'),str(g.B/'src/lib/artifactAudit.ts'),str(g.C/'src/lib/artifactAudit.ts'),str(g.P/'original/diagnostic-only-candidate.glb'),str(g.P/'original/diagnostic-only-audit.json'),str(out)]
with log.open('xb')as f:r=subprocess.run(cmd,stdout=f,stderr=subprocess.STDOUT,timeout=60)
assert r.returncode==0 and g.candidate()==si
expected=g.P/'actual-reaudit.json';assert out.read_bytes()==expected.read_bytes()
assert (W/'actual-reaudit.json').read_bytes()==prior and (W/'actual-reaudit.log').read_bytes()==priorLog
rec.write_text(json.dumps({'terminal':'PASS_DISTINCT_DETAIL_RESUME_ONLY','source':si,'oldWrapperReceiptSHA':H(prior),'oldChildLogSHA':H(priorLog),'exactOriginalReauditDetail':True,'detailSHA':sha(out),'logSHA':sha(log),'memoryKiB':m,'noSourceChange':True,'noAdmission':True},indent=2)+'\n');print('PASS_DISTINCT_DETAIL_RESUME_ONLY')
