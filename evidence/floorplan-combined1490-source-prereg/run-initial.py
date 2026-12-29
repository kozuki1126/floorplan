"""Root-only fresh /tmp initial test stages; no build/TSC/browser/reference update.
Combined default 7 files/27 plus compact two modes 2/6 each, fail closed."""
from pathlib import Path as P
import argparse,hashlib,json,os,re,shutil,subprocess
D=P(__file__).resolve().parent
B=P('/workspace/scratch/ccdb7c42ce26/hibiki-h1-private-export-v1-1490-work/candidate')
PAYLOAD=D/'payload'
W=P('/tmp/floorplan-combined1504-initial-actual')
C=W/'candidate'
WORKSPACE=P('/workspace/scratch/ccdb7c42ce26')
BASE=[1490,'ea17acde35c89824d353ea64f852ba20e5059807c33d40ca2f989f2c9678ba0c']
NEW=[1504,'f9dc0c8fd2b8bb1bd60ae8139a97b80af7035585caffbb6a77c7e61f0d3c7511']
SCRIPTS=[76,'600e39c5c1518ff6e9074ce458be8bb94b91c707801cbab1d4e71c212c15bb8c']
BASE_COMMIT='0f4076bd9673c22459366ba7c28fa31f3b5e690a'
PROOF_SHA='25f32bc83dd6e7fc2d357084b06b671f404d4dbd36f8a302c4ce20d12ac3025c'
PLAN_SHA='eb89b8bc4bdbfdd9f3d02b8ad5a9742947d0cb34fc6440f949202224f8f44bd5'
H1_PROOF=P('/tmp/inspector-wall-gap-disclosure1490-requal/source-proof.json')
H1_PROOF_SHA='83be302fd0179c0c7725a0081d8608e1fa85c075c820f396ac611b7ba8c64fe2'
AUDIT='floorplan-a3-audit.svg'
AUDIT_META={'bytes':75880,'sha256':'55560a4429cef8f9a3e48e722e6bfdd51b6b73267fa1781964a7262c196ee34e','git':'85d150f160017b669a37778e94821ca04d5d9354'}
FILES=['README.md','package.json','package-lock.json','index.html','tsconfig.json','tsconfig.app.json','tsconfig.node.json','vite.config.ts']
DIRS=['src','scripts','assets','evidence']
LINKS=['artifacts','docs','node_modules','public']
TESTS=['src/components/InspectorCompactWallGapDisclosureV1.test.tsx','src/lib/inspectorCompactWallGapBuildV1.test.tsx','src/lib/tenantHandoffCoverageV1.test.tsx','src/lib/tenantHandoffCoveragePrivateBuildV1.test.ts','src/lib/archiveBL031PlanComparisonV1.test.tsx','src/components/ArchiveGeneratedReferencePanelV1.test.tsx','src/lib/archiveBL031PrivateLegacyTransformV1.test.tsx']
MODES=['off','compact','compact-extended']
MIB=1024**2
def H(b):return hashlib.sha256(b).hexdigest()
def meta(p):
 assert p.is_file()and not p.is_symlink(),p
 b=p.read_bytes();return {'bytes':len(b),'sha256':H(b),'git':hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()}
def inv(r,sub):
 rows={}
 for p in (r/sub).rglob('*'):
  if p.is_symlink():raise AssertionError(f'Nonregular source/script: {p}')
  if p.is_file()and '__pycache__'not in p.parts:rows[p.relative_to(r).as_posix()]=[p.stat().st_size,H(p.read_bytes())]
 return rows
def fp(d):return [len(d),H(''.join(k+'\0'+str(n)+'\0'+h+'\n'for k,(n,h)in sorted(d.items())).encode())]
def peripheral(r):
 # Copy regular assets/evidence and preserve exact approved existing link targets;
 # do not dereference giant asset or dependency links.
 out={}
 for stem in ['assets','evidence']:
  for here,ds,fs in os.walk(r/stem,followlinks=False):
   for k in sorted(ds+fs):
    p=P(here)/k;key=p.relative_to(r).as_posix()
    if p.is_symlink():out[key]={'linkTarget':os.readlink(p)}
    elif p.is_file():out[key]=meta(p)
 for k in LINKS:
  p=r/k;assert p.is_symlink();out[k]={'linkTarget':os.readlink(p)}
 return out
def resources(beforeStage=False):
 m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M)[1])
 ds=shutil.disk_usage(WORKSPACE).free;tmp=shutil.disk_usage('/tmp').free
 assert m>=4194304 and ds>=400*MIB and tmp>=(450 if beforeStage else 400)*MIB, 'RESOURCE_PRELAUNCH_HOLD'
 return {'MemAvailableKiB':m,'workspaceFreeBytes':ds,'tmpFreeBytes':tmp,'beforeStage':beforeStage}
def save(p,x):
 assert not p.exists(),p;p.write_text(json.dumps(x,indent=2,ensure_ascii=False)+'\n')
def base():
 assert not W.is_symlink() and W.parent.resolve()==P('/tmp').resolve() and W.name=='floorplan-combined1504-initial-actual'
 assert meta(D/'source-proof.json')['sha256']==PROOF_SHA and meta(D/'combined-test-plan.json')['sha256']==PLAN_SHA
 p=json.loads((D/'source-proof.json').read_text());q=json.loads((D/'combined-test-plan.json').read_text())
 assert p['baseCommit']==BASE_COMMIT and p['baseSource']==q['baseSource']==BASE and p['candidateSource']==q['source']==NEW and p['scripts']==SCRIPTS and q['sourceProof']==meta(D/'source-proof.json')
 assert q['targetPlan']['default']=={'files':TESTS,'expectedFiles':7,'expectedTests':27}
 assert all(q['targetPlan'][mode]=={'files':TESTS[:2],'expectedFiles':2,'expectedTests':6}for mode in MODES[1:])
 assert len(q['modes'])==131 and len(q['optionalNineStandaloneModifierViteNegatives'])==9 and q['primaryMatrix131']['positive28']and q['primaryMatrix131']['negative103']
 assert meta(H1_PROOF)['sha256']==H1_PROOF_SHA;h1=json.loads(H1_PROOF.read_text())['h1NineAdditionsExact'];assert len(h1)==9
 assert set(x.name for x in B.iterdir())==set(FILES+DIRS+LINKS+[AUDIT]),'unrecognized base root entry; cannot silently omit'
 assert meta(B/AUDIT)==AUDIT_META,'root SVG changed; HOLD for new root pin, never rewrite'
 a=inv(B,'src');assert fp(a)==BASE and fp(inv(B,'scripts'))==SCRIPTS
 entries=p['sourceEntries'];assert len(entries)==15 and entries['vite.config.ts']['old']['git']=='261fe0e35d44ae911cd508f891f18d8a4c368ace'
 for k,x in entries.items():
  if x['old'] is None:assert not (B/k).exists()
  else:assert meta(B/k)==x['old']
  assert meta(PAYLOAD/k)==x['new']
 assert fp({**a,**{k:[v['new']['bytes'],v['new']['sha256']]for k,v in entries.items()if k.startswith('src/')}})==NEW
 for k,x in h1.items():assert meta(B/k)==x
 assert all(line in (PAYLOAD/'vite.config.ts').read_text()for line in p['h1RoutingExact'])
 return p,q
def candidate():
 p,q=base();assert C.is_dir()and not C.is_symlink() and not (C/AUDIT).exists(),'root actual SVG must remain excluded from isolated source stage'
 assert fp(inv(C,'src'))==NEW and inv(C,'scripts')==inv(B,'scripts')
 a=inv(B,'src');b=inv(C,'src');assert {k for k in set(a)|set(b)if a.get(k)!=b.get(k)}=={k for k in p['sourceEntries']if k.startswith('src/')}
 for k in FILES:
  if k=='vite.config.ts':assert meta(C/k)==p['sourceEntries'][k]['new']
  else:assert meta(C/k)==meta(B/k)
 for k,x in p['sourceEntries'].items():assert meta(C/k)==x['new']
 for k,x in json.loads(H1_PROOF.read_text())['h1NineAdditionsExact'].items():assert meta(C/k)==x
 assert peripheral(C)==peripheral(B),'asset/evidence/link topology mismatch'
 assert meta(B/AUDIT)==AUDIT_META
 return p,q
def stage():
 p,q=base();assert not W.exists();before=resources(True)
 W.mkdir();C.mkdir()
 for k in FILES:shutil.copy2(B/k,C/k,follow_symlinks=False)
 for k in DIRS:shutil.copytree(B/k,C/k,symlinks=True)
 for k in LINKS:os.symlink(os.readlink(B/k),C/k)
 for k,x in p['sourceEntries'].items():
  dest=C/k;dest.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(PAYLOAD/k,dest)
 candidate();after=resources()
 save(W/'stage.json',{'terminal':'SOURCE_EXACT_TMP_STAGE_ONLY','baseCommit':BASE_COMMIT,'baseSource':BASE,'source':NEW,'scripts':SCRIPTS,'sourceProofSHA':PROOF_SHA,'testPlanSHA':PLAN_SHA,'resourceBefore':before,'resourceAfter':after,'rootAuditSvgExcluded':True,'rootAuditSvgOriginalUnchanged':AUDIT_META,'peripheralSymlinkTopologyExact':True,'actualTests':False,'browserActual':False,'noAdoption':True})
def initial():
 p,q=candidate();s=json.loads((W/'stage.json').read_text());assert s['terminal']=='SOURCE_EXACT_TMP_STAGE_ONLY'and s['source']==NEW and s['rootAuditSvgOriginalUnchanged']==AUDIT_META
 for mode in MODES:
  candidate();r=resources()
  log=W/f'{mode}-target.log';receipt=W/f'{mode}-target.json';assert not log.exists()and not receipt.exists(),'fresh receipt required; explicit root continuation only'
  flags=q['modes'][mode]['flags'];env={**{k:v for k,v in os.environ.items()if not k.startswith('VITE_')and k not in ('NODE_OPTIONS','FLOORPLAN_EXTERNAL_BUILTIN_TRANSFORMED_TEST','BL031_CARD_SSR_OUT')},**flags}
  target=q['targetPlan']['default' if mode=='off'else mode];nfiles=target['expectedFiles'];ntests=target['expectedTests']
  cpu=re.search(r'^Cpus_allowed_list:\s*(\d+)',P('/proc/self/status').read_text(),re.M)[1]
  argv=['taskset','-c',cpu,'./node_modules/.bin/vitest','run','--maxWorkers=1','--exclude','evidence/**',*target['files']]
  err=None;code=None
  with log.open('xb')as f:
   try:code=subprocess.run(argv,cwd=C,env=env,stdout=f,stderr=subprocess.STDOUT,timeout=180).returncode
   except (subprocess.TimeoutExpired,OSError)as e:err=type(e).__name__+': '+str(e)
  checks={}
  try:candidate();checks['sourceAndRootAuditExact']=True
  except Exception as e:checks['sourceAndRootAuditExact']=False;err=str(e)
  content=log.read_text(errors='replace')
  checks['exactTargetCount']=bool(re.search(r'Test Files\s+'+str(nfiles)+r' passed \('+str(nfiles)+r'\)',content)and re.search(r'Tests\s+'+str(ntests)+r' passed \('+str(ntests)+r'\)',content))
  ok=code==0 and err is None and all(checks.values())
  save(receipt,{'terminal':'PASS_COMBINED1504_INITIAL_MODE_ONLY'if ok else'HOLD_COMBINED1504_INITIAL_MODE','mode':mode,'source':NEW,'scripts':SCRIPTS,'expectedFiles':nfiles,'expectedTests':ntests,'flags':flags,'argv':argv,'actualExit':code,'resourceBefore':r,'logSHA':meta(log)['sha256'],'checks':checks,'error':err,'rootAuditSvgOriginalUnchanged':AUDIT_META if checks['sourceAndRootAuditExact']else None,'browserActual':False,'noAdoption':True})
  assert ok,'STOP initial mode HOLD: '+mode
 save(W/'initial-final.json',{'terminal':'PASS_COMBINED1504_INITIAL_THREE_MODES_ONLY','source':NEW,'scripts':SCRIPTS,'modes':MODES,'defaultFiles':7,'defaultTests':27,'compactEachFiles':2,'compactEachTests':6,'rootAuditSvgOriginalUnchanged':AUDIT_META,'receipts':{k:meta(W/f'{k}-target.json')for k in MODES},'noTscOrBuild':True,'browserActual':False,'noAdoption':True})
if __name__=='__main__':
 a=argparse.ArgumentParser();a.add_argument('mode',choices=['stage','initial']);a.add_argument('--root-authorized-combined1504-initial',action='store_true');args=a.parse_args()
 assert args.root_authorized_combined1504_initial,'ROOT_AUTHORIZATION_REQUIRED'
 (stage if args.mode=='stage'else initial)()
