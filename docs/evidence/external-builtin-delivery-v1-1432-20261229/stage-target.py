"""Root-only source stage + bounded target/TSC; no automatic heavy invocation."""
from pathlib import Path as P
import os,sys,stat,re,json,hashlib,shutil,subprocess
D=P('/tmp/floorplan-builtin-external-delivery-v1-rebased1427');A=P('/workspace/scratch/ccdb7c42ce26/hibiki-v4-native-continuation-pdf-modifier-archive1427-work/candidate-private');W=P('/workspace/scratch/ccdb7c42ce26/floorplan-builtin-external-delivery-v1-rebased1427-work');B=W/'candidate-private'; S=P('/tmp/w5-v4-orchestration-1413-requal/overlay');M=json.loads((D/'delta.json').read_bytes());H=lambda b:hashlib.sha256(b).hexdigest(); G=lambda b:hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def inv(r,sub):return {p.relative_to(r).as_posix():[p.stat().st_size,H(p.read_bytes())]for p in (r/sub).rglob('*')if p.is_file()and not p.is_symlink()and '__pycache__'not in p.parts}
def fp(a):return [len(a),H(''.join(f'{k}\0{n}\0{h}\n'for k,(n,h)in sorted(a.items())).encode())]
def verifyfile(p,m):
 if m is None: assert not p.exists();return
 b=p.read_bytes();assert [len(b),H(b),G(b)]==[m['bytes'],m['sha256'],m['git']]and not p.is_symlink()
def base():
 assert fp(inv(A,'src'))==M['baseSource'] and fp(inv(A,'scripts'))==M['adoptedScripts'];assert inv(A,'scripts')==inv(S,'scripts')
 for k,v in M['delta'].items():verifyfile(A/k,v['old']);verifyfile(D/'payload'/k,v['new'])
def gate():
 base();assert fp(inv(B,'src'))==M['candidate']and fp(inv(B,'scripts'))==M['adoptedScripts'];old=inv(A,'src');new=inv(B,'src');assert {k for k in set(old)|set(new)if old.get(k)!=new.get(k)}=={k for k in M['delta']if k.startswith('src/')}
 for k,v in M['delta'].items():verifyfile(B/k,v['new'])
 for k in ['package.json','package-lock.json','tsconfig.json','tsconfig.app.json','tsconfig.node.json','index.html','README.md']:assert (B/k).read_bytes()==(A/k).read_bytes()
 for k in ['public','node_modules','docs','evidence','artifacts']:assert (A/k).is_symlink()and(B/k).is_symlink()and os.readlink(A/k)==os.readlink(B/k)
def stage():
 base();assert not W.exists();assert shutil.disk_usage(W.parent).free>=400*1024**2;W.mkdir();shutil.copytree(A,B,symlinks=True)
 for k in M['delta']:
  p=B/k;p.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(D/'payload'/k,p)
 gate();(W/'stage.json').write_text(json.dumps({'terminal':'SOURCE1432_EXACT_STAGED_ONLY','source':M['candidate'],'scripts':M['adoptedScripts'],'adoption':False},indent=2)+'\n');print(M['candidate'])
FLAGS={'off':{},'floor':{'VITE_FLOOR_POINT_PLACEMENT_PILOT':'1'},'extended-v2':{'VITE_FLOOR_POINT_PLACEMENT_PILOT':'1','VITE_FLOOR_POINT_EXTENDED_PRESETS_V2':'1'},'catalog':{'VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE':'1'},'walkthrough':{'VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE':'1'},'opening':{'VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE':'1'},'generic-opening':{'VITE_GENERIC_OPENING_DETAIL_REFERENCE_V1_PRIVATE':'1'},'atelier':{'VITE_ATELIER_DRAWING_REFERENCE_CHAIN_V1_PRIVATE':'1'},'hibiki-v1':{'VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V1_PRIVATE':'1'},'hibiki':{'VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V2_PRIVATE':'1'},'hibiki-v3':{'VITE_HIBIKI_LINKED_PRIMARY_REFERENCE_PACKAGE_V3_PRIVATE':'1'},'v4':{'VITE_HIBIKI_LINKED_PRIMARY_REFERENCE_PACKAGE_V4_PRIVATE':'1'},'fos':{'VITE_FOS_DOUBLE_PRIVATE_REFERENCE_V1':'1'},'archive':{'VITE_ARCHIVE_GENERATED_REFERENCE_PANEL_V1':'1'},'archive-v2':{'VITE_ARCHIVE_GENERATED_REFERENCE_PANEL_V1':'1','VITE_ARCHIVE_GENERATED_REFERENCE_PANEL_V2':'1'},'modifier':{'VITE_HIBIKI_LINKED_PRIMARY_REFERENCE_PACKAGE_V4_PRIVATE':'1','VITE_HIBIKI_NATIVE_CONTINUATION_PDF_V1':'1'},'external-v1':{'VITE_BUILTIN_EXTERNAL_DELIVERY_V1':'1'}}
def env(mode='off'):return {**{k:v for k,v in os.environ.items()if not k.startswith('VITE_')and k not in ('NODE_OPTIONS','FLOORPLAN_EXTERNAL_BUILTIN_TRANSFORMED_TEST')},**FLAGS[mode]}
def mem():
 m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M)[1]);print('mem',m,flush=True);assert m>=4194304;return m
def run(name,cmd,mode='off',cwd=B,expectExit=0):
 gate();m=mem();cpu=re.search(r'^Cpus_allowed_list:\s*(\d+)',P('/proc/self/status').read_text(),re.M)[1];log=W/(name+'.log');assert not log.exists();with_cmd=['taskset','-c',cpu,*cmd]
 with log.open('xb')as f:p=subprocess.run(with_cmd,cwd=cwd,env=env(mode),stdout=f,stderr=subprocess.STDOUT,timeout=300)
 gate();r={'terminal':'PASS_ONLY'if p.returncode==expectExit else'HOLD','source':M['candidate'],'scripts':M['adoptedScripts'],'argv':with_cmd,'mode':mode,'actualExit':p.returncode,'memoryKiB':m,'logSHA':H(log.read_bytes())};(W/(name+'.json')).write_text(json.dumps(r,indent=2)+'\n');assert p.returncode==expectExit;return r
TARGET=['src/lib/externalBuiltinDeliveryV1.test.ts','src/lib/externalBuiltinDeliveryTransformedV1.test.ts','src/lib/builtinAssets.test.ts','src/lib/catalogSearch.test.ts','src/lib/fixtureGeometryInspection.test.ts','src/lib/tenantDepthFixtureAdmission.test.ts','src/lib/tenantDepthFixtureRosterScene.test.ts','src/lib/artifactAudit.test.ts']
def target():run('target',['./node_modules/.bin/vitest','run','--maxWorkers=1','--exclude','evidence/**',*TARGET])
def tsc():run('app-tsc',['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json']);run('node-tsc',['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.node.json'])
if __name__=='__main__':{'stage':stage,'target':target,'tsc':tsc,'verify':gate}[sys.argv[1]]()
