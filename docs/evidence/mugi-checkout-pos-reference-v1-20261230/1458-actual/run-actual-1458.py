"""Root-only one actual reference sidecar worker. Never mutates native or adopted source."""
from pathlib import Path as P
import hashlib as H,json,os,re,shutil,subprocess,sys
BASE=P('/workspace/scratch/ccdb7c42ce26/floor-point-compact-touch1454-work/candidate-private')
W=P('/workspace/scratch/ccdb7c42ce26/mugi-optional-pos-reference-1458-work')
E=P('/tmp/mugi-checkout-pos-reference-v1')
N=P('/tmp/mugi-flow/current30.floorplan.json')
COMPACT=P('/tmp/floor-point-compact-touch1454-prereg/final-actual-manifest.json')
SOURCE=[1458,'8f5a7a07bc2c4026b908744c3b9306d71822c6b241717ee5edface897f9511d2']
SCRIPTS=[76,'600e39c5c1518ff6e9074ce458be8bb94b91c707801cbab1d4e71c212c15bb8c']
VITE='2a9ec60feacfbe80c66b88d4acce79829846f66c'
NATIVE='fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b'
WORKER='693a1e1cd734a6984bfa1a70ca490150c75f88f3'
CORRECTION='97cfa437399de432c1276cd7ebedb65bc38db904'
PINS={
'src/lib/checkoutSupportPlanningRefV1.ts':'9dae373372e97f9aeddb1655d9a09f594a11adddb2e7958d5e7f9be51f6e2ddc',
'src/lib/walkthroughPlanV1.ts':'4d2d0fe6537a09cb2057f70a00891c1065eea97ae86cfe1d9246ea22db1ee1e5',
'src/lib/fixturePlacement.ts':'fa76545635a18c5a1e03800e0ec31c0a0b7f599ae927a3630a36330ff20eb599',
'src/lib/a3RecoveryCanonicalSource.ts':'b5f62344b20e2466cb2dfd6f5ed7bf4ae9b040a7cb5f82527f0fc29612e04389',
'src/assets/builtin/storeexpress-61-830-18-1-white-smalltop-open-h1100-v0.1.0-near.glb':'aa53d4ee19006db63b0d1ab9a1fcb8885e37ad247847f936833ec7d4a878e7f2',
'src/assets/builtin/toshibatec-qt300-15-white-max419-v0.1.1-near.glb':'d3bf40ddd50fe883c67517f370b6a185ecd5739d0d9b474795ac09681354d88c',
'assets/catalog/storeexpress-61-830-18-1-white-smalltop-open-h1100.json':'1ced967b2bd9c422ff3a211cef5ce7a3a47de4b89379d34b77528d5d6a32f630',
'assets/catalog/toshibatec-qt300-15-white-max419.json':'d8296ffa5fb91580c86f338f1786bb4d351765ff8ca84b36789d332e21490802'}
def sha(p):return H.sha256(p.read_bytes()).hexdigest()
def git(p):
 b=p.read_bytes();return H.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def inv(root,d):
 files={}
 for p in (root/d).rglob('*'):
  assert not p.is_symlink(),p
  if p.is_file():files[p.relative_to(root).as_posix()]=[p.stat().st_size,sha(p)]
 return files
def fp(files):
 return [len(files),H.sha256(''.join(f'{k}\0{n}\0{h}\n'for k,(n,h)in sorted(files.items())).encode()).hexdigest()]
def gate(r):
 assert fp(inv(r,'src'))==SOURCE and fp(inv(r,'scripts'))==SCRIPTS and git(r/'vite.config.ts')==VITE
 for k,v in PINS.items():assert sha(r/k)==v,(k,sha(r/k),v)
 assert sha(N)==NATIVE and git(E/'optional-reference.worker.test.ts')==WORKER and git(E/'STAND-CLASSIFICATION-CORRECTION.md')==CORRECTION
 f=json.loads(COMPACT.read_bytes());assert f['terminal']=='PASS_COMPACT1458_DORMANT_SOURCE_STATIC_AND_RAW_ONLY' and f['candidateSource']==SOURCE and f['scripts']==SCRIPTS and f['defaultOff'] and f['actual']['ordinaryRaw54DirectExact'] and f['actual']['fullNativePdfRaw22DirectExact']
def write(p,j):
 with p.open('x')as f:json.dump(j,f,ensure_ascii=False,indent=2);f.write('\n')
def mem():
 m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M).group(1));assert m>=4500000,'HOLD_MEMORY_GATE';return m
def independent():
 p=W/'actual'; assert (p/'receipt.json').is_file() and (p/'optional-checkout-reference-v1.json').is_file()
 r=json.loads((p/'receipt.json').read_bytes()); ref=json.loads((p/'optional-checkout-reference-v1.json').read_bytes()); g=r['result']['geometry'];
 assert r['terminal']=='MUGI_OPTIONAL_CHECKOUT_SIDECAR_PROJECTION_ONLY' and r['sourceRawSHA']==NATIVE and r['canonicalSha']==ref['source']['canonicalSha256'] and r['sourceNativeUnchanged'] and r['nativeFixtures']==30 and r['sourceNativeQT300Count']==0
 assert r['result']['ok'] and r['result']['status']=='reference-projection-contained-only' and all(r['result'][k]is False for k in ['nativeAdmission','supportAdmission','fixtureCreated','physicalAdmission','rendererAdmission','videoAdmission'])
 assert all(r['result'][k]=='unknown' for k in ['load','installation','operation','electrical']) and r['result']['collision']=='not-assessed'
 assert g['baseFlMm']==900 and g['topFlMm']==1319 and g['marginsMm']=={'left':698.3,'right':98.29999999999995,'front':60,'rear':60} and g['boundaryContact']is False and g['deviceScreenDirectionPlan']=={'x':0,'y':1}
 assert ref['state']=='planning-reference-only' and ref['poseLocalMm']=={'centerX':300,'centerY':-100,'rotationDeg':0} and ref['source']['rawNativeSha256']==NATIVE
 assert g['planeWorldMm']==[{'x':8227.8,'y':11300},{'x':7072.2,'y':11300},{'x':7072.2,'y':10900},{'x':8227.8,'y':10900}]
 assert g['deviceWorldMm']==[{'x':7529.5,'y':11240},{'x':7170.5,'y':11240},{'x':7170.5,'y':10960},{'x':7529.5,'y':10960}]
 assert all(r[k] is False for k in ['pricingAdmission','purchaseAdmission','actualBlender','actualRender']) and r['checkoutOperationUnknown'] and r['backgroundGlazingOcclusionUnverified']
 return {f.name:{'bytes':f.stat().st_size,'sha256':sha(f)}for f in sorted(p.iterdir())if f.is_file()}
def run():
 gate(BASE);m=mem();assert not os.path.lexists(W);assert shutil.disk_usage(W.parent).free>=160*1024*1024;W.mkdir()
 stage=W/'candidate';shutil.copytree(BASE,stage,symlinks=True);gate(stage)
 worker=stage/'private-worker';worker.mkdir();shutil.copy2(E/'optional-reference.worker.test.ts',worker/'actual.test.ts');assert git(worker/'actual.test.ts')==WORKER
 write(W/'stage.json',{'terminal':'EXACT_STAGE_ONLY','source':SOURCE,'scripts':SCRIPTS,'viteGit':VITE,'input':NATIVE,'pins':PINS,'workerGit':WORKER,'classificationCorrectionGit':CORRECTION,'memAvailableKiB':m})
 env={k:v for k,v in os.environ.items()if not k.startswith('VITE_')};env.update(MUGI_POS_REFERENCE_NATIVE=str(N),MUGI_POS_REFERENCE_OUT=str(W/'actual'),NO_COLOR='1',CI='1')
 cmd=['./node_modules/.bin/vitest','run','private-worker/actual.test.ts','--maxWorkers=1']
 # Root can monitor immutable output. Retain failure before raising.
 mem()
 with (W/'target.log').open('xb')as f:result=subprocess.run(cmd,cwd=stage,env=env,stdout=f,stderr=subprocess.STDOUT,timeout=120)
 gate(BASE);gate(stage);assert git(worker/'actual.test.ts')==WORKER
 log=(W/'target.log').read_text();one=bool(re.search(r'Test Files\s+1 passed \(1\)',log))and bool(re.search(r'Tests\s+1 passed \(1\)',log))
 write(W/'target.json',{'terminal':'PASS_WORKER_ONLY'if result.returncode==0 and one else'HOLD_WORKER','actualExit':result.returncode,'oneTestPass':one,'source':SOURCE,'scripts':SCRIPTS,'logSHA':sha(W/'target.log'),'nativeUnchanged':sha(N)==NATIVE})
 assert result.returncode==0 and one,'HOLD_ACTUAL_WORKER'
 actual=independent()
 write(W/'independent.json',{'terminal':'PASS_ACTUAL_REFERENCE_ONLY','source':SOURCE,'scripts':SCRIPTS,'nativeInput':NATIVE,'files':actual,'workerGit':WORKER,'classificationCorrectionGit':CORRECTION,'unchangedSourceAndNative':True,'allAdmissionsFalse':True,'wholeAuthority':'HOLD','actualBrowser':False,'actualRender':False})
if __name__=='__main__':
 if sys.argv[1:]==['verify']:gate(BASE);print('BASE_SOURCE_ONLY_PASS')
 elif sys.argv[1:]==['run']:run()
 else:raise SystemExit('specify verify or run')
