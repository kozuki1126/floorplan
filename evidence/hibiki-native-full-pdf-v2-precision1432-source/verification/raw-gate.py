from pathlib import Path as P
import importlib.util,json,subprocess,shutil,sys,argparse
D=P('/tmp/hibiki-native-full-pdf-v2-precision1432-runners');spec=importlib.util.spec_from_file_location('gate',D/'stage-target-tsc.py');g=importlib.util.module_from_spec(spec);spec.loader.exec_module(g)
def run(mode):
 g.stagegate();[g.prior(k)for k in ('target','app-tsc','node-tsc')]
 if mode=='B':assert json.loads(P(str(g.PREFIX)+'-transformed-tsc.json').read_bytes())['terminal']=='TRANSFORMED_APP_TSC_PASS_ONLY'
 S=g.B.parent/'transformed-typecheck'if mode=='B'else g.A;W=g.B.parent/('raw-stage-'+mode);OUT=g.B.parent/('raw-'+mode);LOG=P(str(g.PREFIX)+'-raw-'+mode+'.log')
 for p in (W,OUT,LOG):g.fresh(p)
 g.mem();assert shutil.disk_usage(W.parent).free>=140*1024*1024
 shutil.copytree(S,W,symlinks=True)
 if mode!='B':g.overlay_scripts(W)
 def gates():assert g.inv(S,'src')==g.inv(W,'src')and g.inv(g.A,'scripts')==g.inv(W,'scripts')and g.sha(S/'vite.config.ts')==g.sha(W/'vite.config.ts')
 gates();extra=W/'private-raw-worker';extra.mkdir();shutil.copy2(D/('raw-worker-B.test.ts'if mode=='B'else'raw-worker-common.test.ts'),extra/'actual.test.ts')
 env=g.env();env['HIBIKI_CONTINUATION_PRIVATE_RAW_ARM']=mode;cmd=['taskset','-c',g.cpu(),'./node_modules/.bin/vitest','run','private-raw-worker/actual.test.ts','--maxWorkers=1']
 with LOG.open('xb')as f:r=subprocess.run(cmd,cwd=W,env=env,stdout=f,stderr=subprocess.STDOUT)
 print(LOG.read_text());gates();sys.exit(r.returncode)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('mode',choices=['A0','B','A1']);run(p.parse_args().mode)
