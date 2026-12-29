"""Private transformed App/Panel typecheck in a distinct physical copy; ordinary candidate unchanged."""
from pathlib import Path as P
import importlib.util,json,re,hashlib,shutil,subprocess
D=P('/tmp/hibiki-complete-ui-v3-fos1369-ninth-runners');spec=importlib.util.spec_from_file_location('gate',D/'stage-target-tsc.py');g=importlib.util.module_from_spec(spec);spec.loader.exec_module(g)
g.stagegate();[g.prior(k)for k in ('target','app-tsc','node-tsc')]
W=P('/tmp/hibiki-complete-ui-v3-fos1369-ninth-transformed-typecheck');LOG=P('/tmp/hibiki-complete-ui-v3-fos1369-ninth-transformed-tsc.log');Q=P('/tmp/hibiki-complete-ui-v3-fos1369-ninth-transformed-tsc.json')
for p in (W,LOG,Q):g.fresh(p)
g.mem();assert shutil.disk_usage('/tmp').free>=140*1024*1024
shutil.copytree(g.B,W,symlinks=True)
pindoc=json.loads((D/'source-pins.json').read_bytes())
pins={k:(r, g.sha(g.B/k), pindoc['transformedFiles'][k]['sha256'])for k,r in [('src/App.tsx','APP'),('src/components/ExportPanel.tsx','PANEL'),('src/lib/planSvg.ts','PLAN')]}
for k,(role,old,new)in pins.items():
 s=(W/'src/lib'/('hibikiLinkedPrimaryPrivatePlanTransformV3.ts' if role=='PLAN' else 'hibikiLinkedPrimaryPrivateAppTransformV3.ts')).read_text()
 p=W/k;assert g.sha(p)==old;orig=p.read_bytes().decode();x=orig
 edits=json.loads(re.search(r'export const HIBIKI_LINKED_'+role+r'_EDITS_V3=(\[.*?\]) as const;',s,re.S).group(1))
 for e in edits:assert x.count(e['before'])==1 and e['after']not in x;x=x.replace(e['before'],e['after'],1)
 inverse=x
 for e in reversed(edits):assert inverse.count(e['after'])==1;inverse=inverse.replace(e['after'],e['before'],1)
 assert inverse==orig;p.write_bytes(x.encode());assert g.sha(p)==new
def gates():
 g.stagegate();a=g.inv(g.B,'src');b=g.inv(W,'src');assert [len(b),g.fp(b)]==pindoc['transformed']
 assert {k for k in a if a[k]!=b[k]}==set(pins)
 assert g.sha(W/'vite.config.ts')==g.sha(g.B/'vite.config.ts')
gates();cmd=['taskset','-c',g.cpu(),'./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json'];mem=g.mem()
with LOG.open('xb')as f:r=subprocess.run(cmd,cwd=W,env=g.env(),stdout=f,stderr=subprocess.STDOUT)
gates();ok=r.returncode==0;g.write(Q,{'terminal':'TRANSFORMED_APP_TSC_PASS_ONLY'if ok else'HOLD','source':g.CANDIDATE,'transformedSource':pindoc['transformed'],'actualExit':r.returncode,'argv':cmd,'logSHA':g.sha(LOG),'MemAvailableKiB':mem,'sourceExact':True,'appPanelInverseExact':True,'ordinarySourceUntouched':True,'adoption':False})
if not ok:raise SystemExit(r.returncode or 2)
