"""Private transformed App/Panel typecheck in a distinct physical copy; ordinary candidate unchanged."""
from pathlib import Path as P
import importlib.util,json,re,hashlib,shutil,subprocess
D=P('/tmp/atelier-drawing-ui-1333-runners');spec=importlib.util.spec_from_file_location('gate',D/'stage-target-tsc.py');g=importlib.util.module_from_spec(spec);spec.loader.exec_module(g)
g.stagegate();[g.prior(k)for k in ('target','app-tsc','node-tsc')]
W=P('/tmp/atelier-drawing-ui-1333-transformed-typecheck');LOG=P('/tmp/atelier-drawing-ui-1333-transformed-tsc.log');Q=P('/tmp/atelier-drawing-ui-1333-transformed-tsc.json')
for p in (W,LOG,Q):g.fresh(p)
g.mem();assert shutil.disk_usage('/tmp').free>=140*1024*1024
shutil.copytree(g.B,W,symlinks=True)
s=(W/'src/lib/atelierDrawingReferencePrivateBuildTransformV1.ts').read_text()
pins={'src/App.tsx':('APP','cd8da255c69ba9b52154ab36572d6972724e5e61ba2eac42a0bface2bcc37601','274498a3cd0e80fb83a5b90eb7cb1302ed1c1281c8142b51b42f405c0fe55dd9'),'src/components/ExportPanel.tsx':('PANEL','19de773c9aad4946147498a586233bb33485f872dcd792f3942c41748af7aecd','bb3585378761709dd6733ce06d93ecb12b7b658d84c14c933712aa2d82e1b79a')}
for k,(role,old,new)in pins.items():
 p=W/k;assert g.sha(p)==old;orig=p.read_bytes().decode();x=orig
 edits=json.loads(re.search(r'export const ATELIER_PRIVATE_'+role+r'_EDITS=(\[.*?\]) as const;',s,re.S).group(1))
 for e in edits:assert x.count(e['before'])==1 and e['after']not in x;x=x.replace(e['before'],e['after'],1)
 inverse=x
 for e in reversed(edits):assert inverse.count(e['after'])==1;inverse=inverse.replace(e['after'],e['before'],1)
 assert inverse==orig;p.write_bytes(x.encode());assert g.sha(p)==new
def gates():
 g.stagegate();a=g.inv(g.B,'src');b=g.inv(W,'src');assert [len(b),g.fp(b)]==[1333,'68a77295031046d482a8e401d7b53f204ea3eb37aeb7adbb31d23cc863239830']
 assert {k for k in a if a[k]!=b[k]}==set(pins)
 assert g.sha(W/'vite.config.ts')==g.sha(g.B/'vite.config.ts')
gates();cmd=['taskset','-c',g.cpu(),'./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json'];mem=g.mem()
with LOG.open('xb')as f:r=subprocess.run(cmd,cwd=W,env=g.env(),stdout=f,stderr=subprocess.STDOUT)
gates();ok=r.returncode==0;g.write(Q,{'terminal':'TRANSFORMED_APP_TSC_PASS_ONLY'if ok else'HOLD','source':g.CANDIDATE,'transformedSource':[1333,'68a77295031046d482a8e401d7b53f204ea3eb37aeb7adbb31d23cc863239830'],'actualExit':r.returncode,'argv':cmd,'logSHA':g.sha(LOG),'MemAvailableKiB':mem,'sourceExact':True,'appPanelInverseExact':True,'ordinarySourceUntouched':True,'adoption':False})
if not ok:raise SystemExit(r.returncode or 2)
