"""Frozen compact1337+candidate physical private ATELIER transform TSC, no ordinary source edits."""
from pathlib import Path as P
import argparse,importlib.util,json,re,hashlib,shutil,subprocess,os
R=P('/tmp/run-catalog-support-compact-frozen.py')
assert hashlib.sha256(R.read_bytes()).hexdigest()=='7ae879c5200bcd4eb9a1720475ed2aa45206d5e9ca052a525174e0d1b5bf55f0'
spec=importlib.util.spec_from_file_location('frozen',R);g=importlib.util.module_from_spec(spec);spec.loader.exec_module(g);m=g.m
t,A,B,PREFIX=g.cfg('1337')
W=P(str(PREFIX)+'-transformed-typecheck');LOG=P(str(PREFIX)+'-transformed-tsc.log');Q=P(str(PREFIX)+'-transformed-tsc.json')
TRANSFORM=[1339,'4272abbdf88263308077c42f1bd7d72b425c33ab4345d0642e0f808a3f442348']
PINS={'src/App.tsx':('APP','cd8da255c69ba9b52154ab36572d6972724e5e61ba2eac42a0bface2bcc37601','274498a3cd0e80fb83a5b90eb7cb1302ed1c1281c8142b51b42f405c0fe55dd9'),'src/components/ExportPanel.tsx':('PANEL','19de773c9aad4946147498a586233bb33485f872dcd792f3942c41748af7aecd','bb3585378761709dd6733ce06d93ecb12b7b658d84c14c933712aa2d82e1b79a')}
H=lambda b:hashlib.sha256(b).hexdigest()
def pre():
 g.gate('1337',True)
 for k in ['target','app-tsc','node-tsc']:
  r=json.loads(g.rec(PREFIX,k).read_bytes());assert r['terminal']==k.upper()+'_PASS_ONLY'and r['source']==t['candidate']and r['sourceExact']and r['actualExit']==0 and r['logSHA']==m.sha(P(str(PREFIX)+'-'+k+'.log'))
 s=(B/'src/lib/atelierDrawingReferencePrivateBuildTransformV1.ts').read_text()
 assert m.sha(B/'src/lib/atelierDrawingReferencePrivateBuildTransformV1.ts')=='eab4e0499d21d59a4a6f4747c2b38b5179a8e328cadee7959e3018d9951df219'
 new={}
 for k,(role,old,expected)in PINS.items():
  p=B/k;assert m.sha(p)==old;orig=p.read_bytes();x=orig.decode()
  edits=json.loads(re.search(r'export const ATELIER_PRIVATE_'+role+r'_EDITS=(\[.*?\]) as const;',s,re.S).group(1))
  for e in edits:assert x.count(e['before'])==1 and e['after']not in x;x=x.replace(e['before'],e['after'],1)
  inverse=x
  for e in reversed(edits):assert inverse.count(e['after'])==1;inverse=inverse.replace(e['after'],e['before'],1)
  assert inverse.encode()==orig and H(x.encode())==expected;new[k]=x.encode()
 a=m.inv(B,'src')
 # m.inv tuple/list layout [bytes, sha] confirmed in previous source proof.
 d={k:(len(v),H(v))for k,v in new.items()}
 for k,b in d.items():assert len(a[k])==2
 u=dict(a);u.update(d);assert [len(u),m.fp(u)]==TRANSFORM
 return new
def gates(new):
 assert pre()==new
 a,b=m.inv(B,'src'),m.inv(W,'src')
 assert [len(b),m.fp(b)]==TRANSFORM and {k for k in set(a)|set(b)if a.get(k)!=b.get(k)}==set(PINS)
 for k,v in new.items():assert (W/k).read_bytes()==v
 assert all(not os.path.samefile(B/k,W/k)for k in a)
 assert m.inv(B,'scripts')==m.inv(W,'scripts') and m.assets(B)==m.assets(W)
 for k in ['package.json','package-lock.json','tsconfig.json','tsconfig.app.json','tsconfig.node.json','index.html','README.md','vite.config.ts']:assert m.sha(B/k)==m.sha(W/k)
 for k in ['public','node_modules','docs','evidence','artifacts']:assert os.readlink(B/k)==os.readlink(W/k)
def run():
 new=pre()
 for p in (W,LOG,Q):m.fresh(p)
 m.mem();assert shutil.disk_usage('/tmp').free>=140*1024*1024
 shutil.copytree(B,W,symlinks=True)
 for k,v in new.items():(W/k).write_bytes(v)
 gates(new)
 cmd=['taskset','-c',m.cpu(),'./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json'];mem=m.mem()
 with LOG.open('xb')as f:r=subprocess.run(cmd,cwd=W,env=g.env(),stdout=f,stderr=subprocess.STDOUT)
 ok=r.returncode==0;extra={}
 try:gates(new);extra.update(sourceExact=True,appPanelInverseExact=True,ordinarySourceUntouched=True)
 except Exception as e:ok=False;extra.update(sourceExact=False,error=str(e))
 m.write(Q,{'terminal':'FROZEN_COMPACT_TRANSFORMED_APP_TSC_PASS_ONLY'if ok else'HOLD','source':t['candidate'],'transformedSource':TRANSFORM,'actualExit':r.returncode,'argv':cmd,'logSHA':m.sha(LOG),'MemAvailableKiB':mem,'transformedPaths':list(PINS),'viteCompanionUnchanged':True,**extra,'browserActual':False,'adoption':False})
 if not ok:raise SystemExit(r.returncode or 2)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('mode',choices=['pre','run']);a=p.parse_args()
 if a.mode=='pre':pre();print('FROZEN_COMPACT_TRANSFORMED_SOURCE_EXACT_PRECHECK_ONLY')
 else:run()
