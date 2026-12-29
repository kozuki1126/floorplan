"""Physical V4 private transformed source TSC, exact inverse to V3 and ordinary source."""
from pathlib import Path as P
import importlib.util,json,re,shutil,subprocess
D=P('/tmp/hibiki-native-full-pdf-v2-precision1432-runners');spec=importlib.util.spec_from_file_location('gate',D/'stage-target-tsc.py');g=importlib.util.module_from_spec(spec);spec.loader.exec_module(g)
g.stagegate();[g.prior(k)for k in ('target','app-tsc','node-tsc')]
W=g.B.parent/'transformed-typecheck';LOG=P(str(g.PREFIX)+'-transformed-tsc.log');Q=P(str(g.PREFIX)+'-transformed-tsc.json')
for p in (W,LOG,Q):g.fresh(p)
g.mem();assert shutil.disk_usage(W.parent).free>=140*1024*1024
shutil.copytree(g.B,W,symlinks=True);pd=json.loads((D/'source-pins.json').read_bytes())
pins={'src/App.tsx':'APP','src/components/ExportPanel.tsx':'PANEL','src/lib/planSvg.ts':'PLAN'}
for k,role in pins.items():
 p=W/k;orig=p.read_bytes().decode();x=orig
 s=(W/'src/lib'/('hibikiLinkedPrimaryPrivatePlanTransformV3.ts'if role=='PLAN'else'hibikiLinkedPrimaryPrivateAppTransformV3.ts')).read_text()
 edits=json.loads(re.search(r'export const HIBIKI_LINKED_'+role+r'_EDITS_V3=(\[.*?\]) as const;',s,re.S).group(1))
 for e in edits:assert x.count(e['before'])==1 and e['after']not in x;x=x.replace(e['before'],e['after'],1)
 prior=x
 if role!='PLAN':
  s=(W/'src/lib/hibikiLinkedPrimaryPrivateAppTransformV4.ts').read_text();e4=json.loads(re.search(r'export const HIBIKI_LINKED_'+role+r'_EDITS_V4=(\[.*?\]) as const;',s,re.S).group(1))
  for e in e4:assert x.count(e['before'])==e['count']and e['after']not in x;x=x.replace(e['before'],e['after'])
  inv=x
  for e in reversed(e4):assert inv.count(e['after'])==e['count'];inv=inv.replace(e['after'],e['before'])
  assert inv==prior
  previous=x
  s=(W/'src/lib/hibikiNativeContinuationPdfPrivateBuildV1.ts').read_text();e5=json.loads(re.search(r'export const HIBIKI_NATIVE_PDF_'+role+r'_EDITS_V1=(\[.*?\]) as const;',s,re.S).group(1))
  for e in e5:assert x.count(e['before'])==e['count']and e['after']not in x;x=x.replace(e['before'],e['after'])
  inv=x
  for e in reversed(e5):assert inv.count(e['after'])==e['count'];inv=inv.replace(e['after'],e['before'])
  assert inv==previous
  previous=x
  s=(W/'src/lib/hibikiFullNativePdfPrivateBuildV2.ts').read_text();e6=json.loads(re.search(r'export const HIBIKI_FULL_NATIVE_PDF_'+role+r'_EDITS_V2=(\[.*?\]) as const;',s,re.S).group(1))
  for e in e6:assert x.count(e['before'])==e['count']and e['after']not in x;x=x.replace(e['before'],e['after'])
  inv=x
  for e in reversed(e6):assert inv.count(e['after'])==e['count'];inv=inv.replace(e['after'],e['before'])
  assert inv==previous
 inv=prior
 for e in reversed(edits):assert inv.count(e['after'])==1;inv=inv.replace(e['after'],e['before'],1)
 assert inv==orig;p.write_bytes(x.encode());assert g.sha(p)==pd['transformedFiles'][k]['sha256']
def gates():
 g.stagegate();a=g.inv(g.B,'src');b=g.inv(W,'src');assert [len(b),g.fp(b)]==pd['transformed'];assert {k for k in a if a[k]!=b[k]}==set(pins);assert g.sha(W/'vite.config.ts')==g.sha(g.B/'vite.config.ts')
gates();cmd=['taskset','-c',g.cpu(),'./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json'];mem=g.mem()
with LOG.open('xb')as f:r=subprocess.run(cmd,cwd=W,env=g.env(),stdout=f,stderr=subprocess.STDOUT)
gates();ok=r.returncode==0;g.write(Q,{'terminal':'TRANSFORMED_APP_TSC_PASS_ONLY'if ok else'HOLD','source':g.CANDIDATE,'transformedSource':pd['transformed'],'actualExit':r.returncode,'argv':cmd,'logSHA':g.sha(LOG),'MemAvailableKiB':mem,'sourceExact':True,'fullNativeV2InverseToV1Exact':True,'modifierV4InverseExact':True,'v4V3InverseExact':True,'ordinarySourceInverseExact':True,'adoption':False})
if not ok:raise SystemExit(r.returncode or 2)
