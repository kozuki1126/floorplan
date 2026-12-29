"""A3 vector continuation source-only stage on adopted archive V2 route1413 with exact scripts76 overlay, ordinary source unchanged."""
from pathlib import Path as P
import argparse,hashlib,json,os,re,subprocess,shutil,stat
ROOT=P('/tmp/a3-worker-raster-imagebitmap-1316-b');A=P('/workspace/scratch/ccdb7c42ce26/floor-point-anchor-keyboard1432-work/candidate-private');B=P('/workspace/scratch/ccdb7c42ce26/hibiki-native-full-pdf-v2-keyboard1436-work/candidate-private');PREFIX=P('/workspace/scratch/ccdb7c42ce26/hibiki-native-full-pdf-v2-keyboard1436-work/evidence')
SCRIPTS_ROOT=P('/tmp/w5-v4-orchestration-1413-requal/overlay');OLD_SCRIPTS73=[73,'b2712d29b60e791e2367af45be9459010b5531ea9ecec9e2bae5f1bda40663d1'];SCRIPTS76=[76,'600e39c5c1518ff6e9074ce458be8bb94b91c707801cbab1d4e71c212c15bb8c']
ROOTBASE=[1317,'08bd8f958902991d05aa199acd2b6a159af6041df92fd82e0a895096a7d5c7b5']
BASE=[1436, 'be6518b0b846dd9c3704e9dcbcbe345de5c01181cd828ba846d8ef3b801e7915']
CANDIDATE=[1450, '50e509e923ac322bb4627b0a6c4c3664676ac8f99027fe2d693bb6730736ff55']
DELTA={'src/lib/a3PrimaryNativeVectorGrammarV1.test.ts': {'old': None, 'new': {'bytes': 2168, 'sha256': '62aa104b790832b171e8fcbe84d3f75d8696fa36827edbf17e07a10fc16336e7', 'git': '19feee0bd4978c5e1e36fe1d76eb3c2462459daa', 'mode': '100644'}}, 'src/lib/a3PrimaryNativeVectorGrammarV1.ts': {'old': None, 'new': {'bytes': 15381, 'sha256': 'cebc63a90d283a3f29fdb62b397887b2c2734530bfde02d93da60deedd345887', 'git': 'ab601825bb40353b4df530daf8c78ba5c522a7cf', 'mode': '100644'}}, 'src/lib/a3PrimaryNativeVectorPdfSinkV1.test.ts': {'old': None, 'new': {'bytes': 1815, 'sha256': '04815d1e5a772de4ee85dcdf25f4a4f6eebe6a174644ba84c88b95246af2b08a', 'git': '5957f860fabda562fbc77d8df79d3075b102a507', 'mode': '100644'}}, 'src/lib/a3PrimaryNativeVectorPdfSinkV1.ts': {'old': None, 'new': {'bytes': 13763, 'sha256': '704ee890ede167cd42d6c0363da986d47bccfd44aab5c839328d34c3cf2bc2be', 'git': '9ebec3e26b7a2f89a402f45d13e5685dbf705f5e', 'mode': '100644'}}, 'src/lib/a3PrimaryTrueTypeOutlineV1.test.ts': {'old': None, 'new': {'bytes': 1411, 'sha256': '5ce7f1cebad12a5f08f9aa4ce9dd21c2e7f8ec64b40299047aeb7e6e90126d00', 'git': '081358ad532b11580bac143bc756ac4eb1b2b2ca', 'mode': '100644'}}, 'src/lib/a3PrimaryTrueTypeOutlineV1.ts': {'old': None, 'new': {'bytes': 7092, 'sha256': '81fefe4ef64d5243787a9c591c1b3f79e3313432064aa94223faa32c991ebfb5', 'git': '12f617cfafffdf0a3ed751d8b0cb41227ca77ac7', 'mode': '100644'}}, 'src/lib/hibikiFullNativePdfPackageV2.test.ts': {'old': None, 'new': {'bytes': 1415, 'sha256': 'e3635321432ab271354b14306a53fb0305c6b19bd6feaaf88c098293c4186222', 'git': '431d3746dd5d6f6b410d231eaedde68ad6677886', 'mode': '100644'}}, 'src/lib/hibikiFullNativePdfPackageV2.ts': {'old': None, 'new': {'bytes': 10482, 'sha256': '9584cb8e91ccc07c5189c49385e851f475eb352b9c32670cf53d259151b696ee', 'git': 'bbf2399fb1a93a67b1a642ce4944d805033d877d', 'mode': '100644'}}, 'src/lib/hibikiFullNativePdfPrivateBuildV2.test.ts': {'old': None, 'new': {'bytes': 2471, 'sha256': 'e8d7531694f80e9b90b0c2ba4a42875d22b6c4e133d0141d02b2320790f0f69f', 'git': '587885678aa030db0bb04b77d0c881d0f975fdf3', 'mode': '100644'}}, 'src/lib/hibikiFullNativePdfPrivateBuildV2.ts': {'old': None, 'new': {'bytes': 3198, 'sha256': '8ba525fbc983f21b137f56919545fcd34c58ba433c09c5ef6077d94b9706f6b3', 'git': '0c0667193684ad38b9e0865406bba3c7b55ec1b2', 'mode': '100644'}}, 'src/lib/hibikiFullNativePdfSessionV2.test.ts': {'old': None, 'new': {'bytes': 6054, 'sha256': '8cb3a5d12c3ce17efb8aeb44e35ad8ae331621ff849d4969abc29c9ccdb57a33', 'git': '6a7aaebf44496fd8beed0a24cac3b3ab83861470', 'mode': '100644'}}, 'src/lib/hibikiFullNativePdfSessionV2.ts': {'old': None, 'new': {'bytes': 7932, 'sha256': 'd808d7e006bbae1ca472aed3fd49cb0ff270af4c4b1846cee8c53ae5ba3b09cd', 'git': '72aaba4c0b2c3763d858a3b8f15c5f3da1fe1feb', 'mode': '100644'}}, 'src/components/useHibikiFullNativePdfAppActionV2.test.tsx': {'old': None, 'new': {'bytes': 1550, 'sha256': '4b536cb49beae33e147c0358585545737d58a15217ca66f092b2075f86c25b01', 'git': '62a3edec450da3ce06321658e2ad7344f7d65a11', 'mode': '100644'}}, 'src/components/useHibikiFullNativePdfAppActionV2.tsx': {'old': None, 'new': {'bytes': 4475, 'sha256': '221a490197c572175b6993094b5c96179d55e157cf48c02988e47dfee669b1e7', 'git': '88aaa8423865f94668416a2583a4c2e1ba0ca0a0', 'mode': '100644'}}}
CONFIG={'old': {'bytes': 14228, 'sha256': '92f0eb0819fab380df58fa18943f22c51c05b4ca31dfdad28d5d3115f86fb501', 'git': '32dbb1e22a74a59c9776e2e1217bd420fa40abce', 'mode': '100644'}, 'new': {'bytes': 14689, 'sha256': 'dc64f726d78e69f31c5d3c09bf79fd06f421a7bb8d5c0915201c328cc38910e6', 'git': '7c6fda5e1515d7f119fbb9517a8bdaa90796d087', 'mode': '100644'}}
FLAGS=['VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE','VITE_GENERIC_OPENING_DETAIL_REFERENCE_V1_PRIVATE','VITE_ATELIER_DRAWING_REFERENCE_CHAIN_V1_PRIVATE','VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V1_PRIVATE','VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V2_PRIVATE','VITE_HIBIKI_LINKED_PRIMARY_REFERENCE_PACKAGE_V3_PRIVATE','VITE_FOS_DOUBLE_PRIVATE_REFERENCE_V1','VITE_ARCHIVE_GENERATED_REFERENCE_PANEL_V1','VITE_FLOOR_POINT_EXTENDED_PRESETS_V2','VITE_HIBIKI_LINKED_PRIMARY_REFERENCE_PACKAGE_V4_PRIVATE','VITE_ARCHIVE_GENERATED_REFERENCE_PANEL_V2','VITE_HIBIKI_NATIVE_CONTINUATION_PDF_V1','VITE_BUILTIN_EXTERNAL_DELIVERY_V1','VITE_HIBIKI_FULL_NATIVE_PDF_V2','VITE_FLOOR_POINT_KEYBOARD_ANCHOR_V1']
TARGET=['src/lib/continuationDrawingSetPreflightV1.test.ts', 'src/lib/continuationDrawingSetScheduleSvgV1.test.ts', 'src/lib/continuationScheduleReferenceZipV1.test.ts', 'src/lib/continuationScheduleTableReferenceV2.test.ts', 'src/lib/continuationScheduleReferenceZipV2.test.ts', 'src/lib/hibikiContinuationReferenceSessionV2.test.ts', 'src/lib/hibikiContinuationReferencePrivateBuildTransformV2.test.ts', 'src/components/useHibikiContinuationDrawingReferenceAppActionV2.test.tsx', 'src/lib/hibikiLinkedPrimaryReferenceV3.test.ts', 'src/lib/hibikiLinkedPrimaryReferenceSessionV3.test.ts', 'src/lib/hibikiLinkedPrimaryPrivateTransformsV3.test.ts', 'src/components/useHibikiLinkedPrimaryReferenceAppActionV3.test.tsx', 'src/lib/hibikiLinkedPrimaryPrivateTransformsV4.test.ts', 'src/components/useHibikiLinkedPrimaryReferenceAppActionV4.test.tsx', 'src/lib/hibikiLinkedPrimaryReferenceSessionV4.test.ts', 'src/lib/hibikiLinkedPrimaryReferenceV4.test.ts', 'src/lib/hibikiRow7InternalReferenceV2.test.ts', 'src/lib/hibikiNativeContinuationPdfPrivateBuildV1.test.ts', 'src/components/useHibikiNativeContinuationPdfAppActionV1.test.tsx', 'src/lib/hibikiNativeContinuationPdfSessionV1.test.ts', 'src/lib/hibikiV4NativeContinuationPdfPackageV1.test.ts', 'src/lib/a3NativeVectorFontLoaderV1.test.ts', 'src/lib/a3ContinuationVectorReferenceV1.test.ts', 'src/components/useHibikiFullNativePdfAppActionV2.test.tsx', 'src/lib/a3PrimaryNativeVectorGrammarV1.test.ts', 'src/lib/a3PrimaryNativeVectorPdfSinkV1.test.ts', 'src/lib/a3PrimaryTrueTypeOutlineV1.test.ts', 'src/lib/hibikiFullNativePdfPackageV2.test.ts', 'src/lib/hibikiFullNativePdfPrivateBuildV2.test.ts', 'src/lib/hibikiFullNativePdfSessionV2.test.ts']
H=lambda b:hashlib.sha256(b).hexdigest()
def sha(p):
 h=hashlib.sha256()
 with p.open('rb')as f:
  while z:=f.read(1048576):h.update(z)
 return h.hexdigest()
def exact(a,b):
 if a.stat().st_size!=b.stat().st_size:return False
 with a.open('rb')as f,b.open('rb')as g:
  while True:
   x,y=f.read(1048576),g.read(1048576)
   if x!=y:return False
   if not x:return True
def inv(r,sub=''):
 d={}
 for f in (r/sub).rglob('*'):
  assert not f.is_symlink()
  if f.is_file():d[f.relative_to(r).as_posix()]=[f.stat().st_size,sha(f)]
 return d
def fp(d):return H(''.join(f'{k}\0{n}\0{h}\n'for k,(n,h)in sorted(d.items())).encode())
def assets(r):
 d={}
 for f in (r/'assets').rglob('*'):
  k=f.relative_to(r).as_posix()
  if f.is_symlink():
   assert f.is_file();d[k]=['link',os.readlink(f),f.stat().st_size,sha(f)]
  elif f.is_file():d[k]=['file',f.stat().st_size,sha(f)]
  else:assert f.is_dir();d[k]=['dir']
 return d
def checkblob(p,v):
 if v is None:assert not os.path.lexists(p);return
 assert p.is_file()and not p.is_symlink()and stat.S_IMODE(p.stat().st_mode)==0o644
 b=p.read_bytes();assert len(b)==v['bytes'] and H(b)==v['sha256'] and hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()==v['git']
def basegate():
 p=P('/tmp/a3-raster-imagebitmap-1317-root-adoption-proof.json');assert sha(p)=='ed0ba44837e213b91522ccfaf50fea090542ae24071f3028306752b9073e3a2e';assert json.loads(p.read_bytes())['source']==ROOTBASE
 root=inv(ROOT,'src');assert [len(root),fp(root)]==ROOTBASE
 latest=A.parent;r=json.loads((latest/'independent-final.json').read_bytes());assert r['terminal']=='PASS_INDEPENDENT_KEYBOARD1436_STATIC17_NEW2_REJECT2_RAW54_ONLY'and r['source']==BASE and r['scripts']==SCRIPTS76 and r['all54RawDirectExact'] and r['priorModeAllArtifactsByteExact']==17 and r['newModeIndexOnlyChanged']==2 and r['expectedRejectsNoDist']==2
 modes=('off','floor','extended','atelier','hibiki','hibiki-v3','fos','archive','archive-v2','catalog','opening','generic-opening','hibiki-v1','walkthrough','v4','modifier','external','keyboard','keyboard-extended')
 for n in modes+('keyboard-alone','keyboard-external-conflict'):
  q=json.loads((latest/('build-'+n+'.json')).read_bytes());proof=r['buildModes'][n];assert q['source']==BASE and q['scripts']==SCRIPTS76 and q['terminal']=='PASS_ONLY'and proof['receiptSHA']==sha(latest/('build-'+n+'.json'))and proof['logSHA']==sha(latest/('build-'+n+'.log'))
  if n in modes:
   expected={'archive':10,'archive-v2':12,'external':259,'modifier':9}.get(n,8);assert q['actualExit']==0 and proof['artifacts']==expected and (proof['onlyIndexChanged']and proof['nonIndexDirectExact']==7 if n.startswith('keyboard')else proof['allPriorDirectExact'])
  else:assert q['actualExit']!=0 and proof['expectedRejection']and proof['noDist']
 prior=P('/workspace/scratch/ccdb7c42ce26/hibiki-v4-native-continuation-pdf-modifier-archive1427-work');q=json.loads((prior/'independent-raw.json').read_bytes());assert q['terminal']=='HIBIKI_V4_NATIVE_PDF_MODIFIER_1427_ACTUAL_RAW_SCOPE_ONLY'and q['ordinary17EachDirectExact']and q['newPackageActualMatchesIndependentPrediction']
 assert sha(prior/'raw-B/private-v4-native-continuation-pdf-package.zip')=='a82789ed5a067ea51e4aa25588fcbeda0324084e5a928cf96065ed2bc41a26d8'
 actual=P('/tmp/a3-primary-native-pdf-v1-1433-v3-actual');q=json.loads((actual/'independent-native-operators.json').read_bytes());assert q['terminal']=='PRIMARY_NATIVE_PDF_OPERATOR_SCOPE_ONLY'and q['pdfSHA256']=='4164084123ffaf8cf30c501b8b160eac1b609d2ee14ecb4c83052e8a76630b66'
 q=json.loads((actual/'independent-raster/independent-raster-receipt.json').read_bytes());assert q['terminal']=='PRIMARY_NATIVE_RASTER_FIXED_SCOPE_PASS_VISUAL_PENDING'and not q['errors']
 q=json.loads((actual/'independent-v2-v3-parity.json').read_bytes());assert q['nonCentralBlocksByteOperatorExact']==470 and q['centralBlocksOnlyChanged']==14
 assert sha(actual/'FP-01-native-trial.pdf')=='4164084123ffaf8cf30c501b8b160eac1b609d2ee14ecb4c83052e8a76630b66'
 checkblob(A/'vite.config.ts',CONFIG['old']);a=inv(A,'src');assert [len(a),fp(a)]==BASE and not any(k.endswith('.actual.test.ts')for k in a)
 scripts=inv(A,'scripts');assert [len(scripts),fp(scripts)]==SCRIPTS76 and not any(k.endswith('.actual.test.ts')for k in scripts)
 for k,v in DELTA.items():checkblob(A/k,v['old'])
 return a
def srcgate():
 a=basegate();b=inv(B,'src');assert [len(b),fp(b)]==CANDIDATE and not any(k.endswith('.actual.test.ts') for k in b)
 assert {k for k in set(a)|set(b)if a.get(k)!=b.get(k)}=={k for k in DELTA if k.startswith('src/')}
 for k,v in DELTA.items():checkblob(B/k,v['new'])
 for k in a:assert not os.path.samefile(A/k,B/k)
 a,b=inv(A,'scripts'),inv(B,'scripts');assert b==a and [len(b),fp(b)]==SCRIPTS76
 a,b=assets(A),assets(B);assert a==b and len([v for v in a.values()if v[0]!='dir'])==301
 for k in ['package.json','package-lock.json','tsconfig.json','tsconfig.app.json','tsconfig.node.json','index.html','README.md']:assert sha(A/k)==sha(B/k)
 for k in ['public','node_modules','docs','evidence','artifacts']:assert (A/k).is_symlink()and (B/k).is_symlink()and os.readlink(A/k)==os.readlink(B/k)
 checkblob(A/'vite.config.ts',CONFIG['old']);checkblob(B/'vite.config.ts',CONFIG['new'])
 assert sha(B/'src/App.tsx')=='cd8da255c69ba9b52154ab36572d6972724e5e61ba2eac42a0bface2bcc37601' and sha(B/'src/components/ExportPanel.tsx')=='19de773c9aad4946147498a586233bb33485f872dcd792f3942c41748af7aecd'
def fresh(p):assert not os.path.lexists(p),str(p)
def rec(n):return P(str(PREFIX)+'-'+n+'.json')
def log(n):return P(str(PREFIX)+'-'+n+'.log')
def write(p,v):
 with p.open('x')as f:json.dump(v,f,ensure_ascii=False,indent=2);f.write('\n')
def cpu():return re.search(r'^Cpus_allowed_list:\s*(\d+)',P('/proc/self/status').read_text(),re.M).group(1)
def mem():
 m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M).group(1));print('MEM_GATE_AVAILABLE_KIB',m,flush=True);assert m>=4194304,'HOLD_BEFORE_EXECUTION';return m
def env(flag=None):
 e=dict(os.environ)
 for k in FLAGS:e.pop(k,None)
 e.pop('NODE_OPTIONS',None)
 if flag:e[flag]='1'
 return e
def overlay_scripts(target):
 assert inv(target,'scripts')==inv(A,'scripts') and [len(inv(target,'scripts')),fp(inv(target,'scripts'))]==SCRIPTS76
def stage(payload):
 basegate();fresh(B);fresh(rec('stage'))
 PLOAD=P(payload);assert PLOAD.is_dir()
 for k,v in DELTA.items():checkblob(PLOAD/P(k).name,v['new'])
 checkblob(PLOAD/'vite.config.ts',CONFIG['new'])
 mem();assert shutil.disk_usage(B.parent.parent).free>=120*1024*1024;B.parent.mkdir(exist_ok=False)
 shutil.copytree(A,B,symlinks=True);overlay_scripts(B)
 for k,v in DELTA.items():shutil.copy2(PLOAD/P(k).name,B/k)
 shutil.copy2(PLOAD/'vite.config.ts',B/'vite.config.ts')
 srcgate()
 write(rec('stage'),{'terminal':'HIBIKI_FULL_NATIVE_PDF_V2_1450_STAGE_EXACT_ONLY','base':BASE,'source':CANDIDATE,'delta':DELTA,'configDelta':CONFIG,'scriptsInventory':SCRIPTS76,'adoptedScripts76Exact':True,'ordinaryAppPanelUnchanged':True,'sourceExact':True,'adoption':False})
def stagegate():
 srcgate();r=json.loads(rec('stage').read_bytes());assert r['terminal']=='HIBIKI_FULL_NATIVE_PDF_V2_1450_STAGE_EXACT_ONLY' and r['source']==CANDIDATE and r['sourceExact']
def prior(n):
 r=json.loads(rec(n).read_bytes());assert r['terminal']==n.upper()+'_PASS_ONLY' and r['source']==CANDIDATE and r['sourceExact']and r['actualExit']==0 and r['logSHA']==sha(log(n))
 return r
def counts(raw,expected):
 return all(re.search(rf'{k}\s+{v} passed \({v}\)',raw)for k,v in zip(['Test Files','Tests'],expected))
def run(n):
 stagegate();want=None
 if n=='target':cmd=['./node_modules/.bin/vitest','run','--maxWorkers=1','--exclude','evidence/**',*TARGET];want=[30,78]
 elif n in ('app-tsc','node-tsc'):
  prior('target');cmd=['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json'if n=='app-tsc'else'tsconfig.node.json']
 else:raise ValueError(n)
 fresh(log(n));fresh(rec(n));cmd=['taskset','-c',cpu(),*cmd];m=mem()
 with log(n).open('xb')as f:r=subprocess.run(cmd,cwd=B,env=env(),stdout=f,stderr=subprocess.STDOUT)
 ok=r.returncode==0;extra={}
 try:stagegate();extra['sourceExact']=True
 except Exception as e:ok=False;extra.update(sourceExact=False,sourceError=str(e))
 raw=log(n).read_text()
 if want:good=counts(raw,want);ok=ok and good;extra.update(expectedCounts=want,exactCounts=good)
 write(rec(n),{'terminal':n.upper()+'_PASS_ONLY'if ok else'HOLD','source':CANDIDATE,'actualExit':r.returncode,'argv':cmd,'logSHA':sha(log(n)),'MemAvailableKiB':m,**extra,'browserActual':False,'publicActivation':False,'adoption':False})
 if not ok:raise SystemExit(r.returncode or 2)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('mode',choices=['base','stage','verify','target','app-tsc','node-tsc']);p.add_argument('--payload');a=p.parse_args()
 if a.mode=='base':basegate();print('HIBIKI_FULL_NATIVE_PDF_V2_1450_EXACT_ADOPTED_KEYBOARD_1436_BASE')
 elif a.mode=='stage':assert a.payload;stage(a.payload)
 elif a.mode=='verify':stagegate();print('HIBIKI_FULL_NATIVE_PDF_V2_1450_EXACT_STAGE')
 else:run(a.mode)
