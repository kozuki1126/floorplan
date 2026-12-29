from pathlib import Path as P
import os,hashlib,json,subprocess,re,sys,shutil
D=P('/tmp/hibiki-row7-internal-reference-v1-route1377-runners');S=P('/workspace/scratch/ccdb7c42ce26/hibiki-row7-internal-reference-v1-route1377-work/candidate-private');W=P('/workspace/scratch/ccdb7c42ce26/hibiki-row7-internal-reference-v1-route1377-work/worker');OUT=P('/tmp/hibiki-row7-internal-reference-v1-route1377-actual')
assert not OUT.exists() and not W.exists() and S.is_dir() and (S/'node_modules').is_symlink()
assert P('/tmp/hibiki-continuation-table-v2-actual/independent-render.json').is_file()
subprocess.run(['python','/tmp/hibiki-row7-internal-reference-v1-route1377-runners/stage-target-tsc.py','verify'],check=True)
cp=re.search(r'^Cpus_allowed_list:\s*(\d+)',P('/proc/self/status').read_text(),re.M).group(1)
mem=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M).group(1));assert mem>=4194304
assert shutil.disk_usage(W.parent).free>=140*1024*1024
shutil.copytree(S,W,symlinks=True)
def inv(r,n):
 return {p.relative_to(r).as_posix():[p.stat().st_size,hashlib.sha256(p.read_bytes()).hexdigest()]for p in (r/n).rglob('*')if p.is_file()}
def gates():
 assert inv(S,'src')==inv(W,'src') and len(inv(W,'src'))==1377
 assert inv(S,'scripts')==inv(W,'scripts') and len(inv(W,'scripts'))==66
 assert (S/'vite.config.ts').read_bytes()==(W/'vite.config.ts').read_bytes()
 for name in ('node_modules','public','docs','evidence','artifacts'):assert os.readlink(S/name)==os.readlink(W/name)
gates()
extra=W/'private-actual-worker';extra.mkdir();shutil.copy2(D/'actual-worker.test.ts',extra/'actual-worker.test.ts')
env=dict(os.environ)
for k in ['VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE','VITE_GENERIC_OPENING_DETAIL_REFERENCE_V1_PRIVATE','VITE_ATELIER_DRAWING_REFERENCE_CHAIN_V1_PRIVATE','VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V1_PRIVATE','VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V2_PRIVATE','VITE_HIBIKI_LINKED_PRIMARY_REFERENCE_PACKAGE_V3_PRIVATE','VITE_FOS_DOUBLE_PRIVATE_REFERENCE_V1','NODE_OPTIONS']:env.pop(k,None)
log=D/'actual-worker.log'
with log.open('xb')as f:r=subprocess.run(['taskset','-c',cp,str(W/'node_modules/.bin/vitest'),'run','private-actual-worker/actual-worker.test.ts','--maxWorkers=1'],cwd=W,env=env,stdout=f,stderr=subprocess.STDOUT)
print(log.read_text());gates();sys.exit(r.returncode)
