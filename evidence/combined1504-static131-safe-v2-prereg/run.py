"""Root-only combined1504 fresh static 131 modes, one owned /tmp dist, immutable historical hash comparator."""
from pathlib import Path as P
import argparse,hashlib,json,os,re,shutil,stat,subprocess,tarfile,importlib.util
D=P(__file__).resolve().parent;Q=P('/tmp/floorplan-combined1490-source-prereg');OLD=P('/tmp/hibiki-h1-private-export-v1-1490-full-matrix-archive');W=P('/tmp/combined1504-static131-safe-v2-actual');WORKSPACE=P('/workspace/scratch/ccdb7c42ce26');TEMP=W/'generated-only';MARK=TEMP/'owner.json';H=lambda b:hashlib.sha256(b).hexdigest();sha=lambda p:H(p.read_bytes());PLAN='eb89b8bc4bdbfdd9f3d02b8ad5a9742947d0cb34fc6440f949202224f8f44bd5';PROOF='25f32bc83dd6e7fc2d357084b06b671f404d4dbd36f8a302c4ce20d12ac3025c';RUNNER='5cd4b5bf00b8929447a750c15f9d96ea9060ca0d8b15b54d5515192ac5ec8777';assert sha(Q/'combined-test-plan.json')==PLAN and sha(Q/'source-proof.json')==PROOF and sha(Q/'run-initial.py')==RUNNER
M=json.loads((Q/'combined-test-plan.json').read_text());S=json.loads((Q/'source-proof.json').read_text());spec=importlib.util.spec_from_file_location('combined_initial',Q/'run-initial.py');R=importlib.util.module_from_spec(spec);spec.loader.exec_module(R);C=R.C;B=R.B
TSC=P('/tmp/floorplan-combined1504-tsc-actual');OWNER={'terminal':'OWNED_COMBINED1504_STATIC_V2_DIST_ONLY','root':str(TEMP),'planSHA256':PLAN,'source':M['source'],'cleanupVerifiedCurrentDerivedOnly':True}
MIB=1024**2;MIN=400*MIB;NEW_MARKERS=['inspector-compact-wall-gap-disclosure','archive-bl031-plan-comparison-v1','tenant-handoff-coverage','tenant-handoff-coverage-hold']
def fsd(p):
 fd=os.open(p,os.O_RDONLY|os.O_DIRECTORY)
 try:os.fsync(fd)
 finally:os.close(fd)
def save(p,obj):
 assert not p.exists() and not p.is_symlink();b=(json.dumps(obj,ensure_ascii=False,indent=2)+'\n').encode()
 with p.open('xb') as f:f.write(b);f.flush();os.fsync(f.fileno())
 fsd(p.parent);assert p.read_bytes()==b;return H(b)
def resources(launch=False,assert_gate=True):
 q={'memKiB':int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M)[1]),'workspaceFreeBytes':shutil.disk_usage(WORKSPACE).free,'tmpFreeBytes':shutil.disk_usage('/tmp').free}
 if assert_gate:assert q['memKiB']>=4194304 and q['workspaceFreeBytes']>=MIN and q['tmpFreeBytes']>=(450*MIB if launch else MIN),'RESOURCE_HOLD'
 return q
def source():
 R.candidate();assert sha(Q/'combined-test-plan.json')==PLAN and sha(Q/'source-proof.json')==PROOF and sha(Q/'run-initial.py')==RUNNER
 assert len(M['modes'])==131 and len(M['smallFirstStatic'])==9
 assert sum(x['expected']!='exact-reject-no-dist'for x in M['modes'].values())==28
 assert sum(x['expected']=='exact-reject-no-dist'for x in M['modes'].values())==103
 final=R.W/'initial-final.json';assert sha(final)=='29187f304ae9e94998ceb40844dea3c7053cb6d8d1e4976b550a52be47f8059b'
 f=TSC/'tsc-final.json';q=json.loads(f.read_text());assert q['terminal']=='PASS_COMBINED1504_SIX_TSC_ONLY' and q['candidateSource']==M['source'] and q['scripts']==S['scripts'] and len(q['receipts'])==6
 for n,v in q['receipts'].items():
  p=TSC/(n+'.json');assert R.meta(p)==v;z=json.loads(p.read_text());assert z['terminal']=='PASS_COMBINED1504_TSC_ONLY' and z['actualExit']==0 and z['sourceExactAfter'] and z['logSHA']==sha(TSC/(n+'.log'))
 return sha(f)
def prior():
 old=P('/tmp/combined1504-static131-safe-actual');proof=D/'v1-hold-proof.json';assert sha(proof)=='3dd88487b8c1860a4089bd3845f9cb20b9abff58b0ae17282bfd39640a049241';j=json.loads(proof.read_text());assert j['terminal']=='V1_MARKER_VERIFIER_HOLD_ACTUAL_BUNDLE_MARKER_PRESENT'
 for n,x in j['rawFiles'].items():assert R.meta(old/n)==x
 held=P(j['v1DistRetainedPath']);assert held.is_dir()and not held.is_symlink()
 for n,x in j['outputInventory'].items():assert R.meta(held/n)==x
 assert set(p.relative_to(held).as_posix()for p in held.rglob('*')if p.is_file())==set(j['outputInventory'])
 p=OLD/'matrix-actual.tar.gz';assert R.meta(p)==M['prior1490Archive']; assert R.meta(OLD/'independent-matrix.json')==M['priorStaticIndependent'];assert sha(OLD/'remote-readback.json')=='4338f043fbda59ebe0e254e32d467c10169c3b8d2b0479a2f4f8ae9d937c8bf8';r=json.loads((OLD/'remote-readback.json').read_text());assert r['commit']=='b6b83f95d5811ddaaabab3b8b7460b0b5ab03a74' and r['remote3ChunksByteExact'] and r['all421ArchiveMembersVerified'] and r['reconstructedWholeArchiveSHA256']==sha(p)
 with tarfile.open(p,'r:gz')as t:
  for name,x in M['modes'].items():
   if x['expected']=='exact-reject-no-dist':
    if name.startswith('tenant-conflict-'):continue
    z=t.extractfile(name+'-build.log').read().decode();assert z.splitlines().count('Error: '+x['expectedExactError'])==1;continue
   b=t.extractfile(x['priorMode']+'-manifest.json').read();assert H(b)==x['priorManifestSHA'];a=json.loads(b);assert a['actualOutputInventory']==x['archivedInventory'] and a['terminal']=='PASS_POSITIVE_CURRENT_FRESH_BUILD_ONLY' and a['source']==M['baseSource'] and a['artifactCount']==len(x['archivedInventory'])
 return sha(p)
def owned():
 assert W.parent==P('/tmp') and W.is_dir() and not W.is_symlink() and W.resolve()==W and TEMP.is_dir() and TEMP.parent==W and TEMP.resolve()==TEMP and not TEMP.is_symlink() and MARK.is_file()and not MARK.is_symlink() and json.loads(MARK.read_text())==OWNER
 assert all(x not in TEMP.parents for x in (B,C,OLD,WORKSPACE))
def outpath(n):
 owned();assert n in M['modes'] and re.fullmatch('[a-z0-9-]+',n);p=TEMP/('dist-'+n);assert p.resolve()==p and p.parent==TEMP and not p.is_symlink();return p
def init():
 t=source();a=prior();q=resources(True);assert not W.exists()and not W.is_symlink();W.mkdir();TEMP.mkdir();save(MARK,OWNER);save(W/'matrix-init.json',{'terminal':'FRESH_COMBINED1504_131_MATRIX_ONLY','source':M['source'],'planSHA256':PLAN,'sourceProofSHA256':PROOF,'tscFinalSHA256':t,'historicalArchiveSHA256':a,'historicalInventoryComparison':'archived immutable size+SHA256+Git blob; physical prior no longer present, no direct byte-comparison claim','noUntestedOrHistoricalArtifactCredit':True,'v1CompactSameCaptureMayBeExplicitlyRevalidated':True,'v1MarkerHoldRetained':True,'resources':q,'raw76AndH1NotRun':True});owned()
def verify_init():
 p=W/'matrix-init.json';x=json.loads(p.read_text());assert x['source']==M['source'] and x['planSHA256']==PLAN and x['sourceProofSHA256']==PROOF and x['tscFinalSHA256']==sha(TSC/'tsc-final.json') and x['historicalArchiveSHA256']==M['prior1490Archive']['sha256'];owned()
def tree(root):
 assert root.is_dir() and not root.is_symlink();files={};dirs=[];dev=root.stat().st_dev
 for here,ds,fs in os.walk(root,followlinks=False):
  p=P(here);assert p.resolve()==p and p.is_dir()and not p.is_symlink();dirs.append(p.relative_to(root).as_posix())
  for n in ds:
   q=p/n;s=q.lstat();assert stat.S_ISDIR(s.st_mode)and s.st_dev==dev
  for n in fs:
   q=p/n;s=q.lstat();assert stat.S_ISREG(s.st_mode)and s.st_nlink==1 and s.st_dev==dev;files[q.relative_to(root).as_posix()]=q
 return files,sorted(dirs)
def sig(f):return {k:[v.stat().st_size,v.stat().st_mtime_ns,v.stat().st_ino,v.stat().st_dev,v.stat().st_nlink]for k,v in sorted(f.items())}
def blob(p):
 a=p.stat();h=hashlib.sha256();g=hashlib.sha1(f'blob {a.st_size}\0'.encode());n=0
 with p.open('rb')as f:
  while b:=f.read(1024*1024): h.update(b);g.update(b);n+=len(b)
 z=p.stat();assert n==a.st_size and (a.st_size,a.st_mtime_ns,a.st_ino)==(z.st_size,z.st_mtime_ns,z.st_ino);return {'bytes':n,'sha256':h.hexdigest(),'git':g.hexdigest()}
def marker(text,key):
 # Vite/Rolldown actual output uses template-literal strings. Verify exact
 # property:value pairs, not raw-substring or a relaxed quote search.
 if key=='floor-point-compact-tray':
  exact=text.count('"data-floor-point-compact-tray":``')
  assert text.count('"data-floor-point-compact-tray"')==exact,('tray-property-syntax-hold',exact)
  return exact
 exact=text.count('"data-role":`'+key+'`')
 quoted=sum(text.count(q+key+q)for q in ('"',"'","`"))
 assert quoted==exact,('role-property-syntax-hold',key,quoted,exact)
 return exact
def validate_markers(n,path,x):
 t=path.read_text();counts={k:marker(t,k)for k in NEW_MARKERS}
 expected={k:0 for k in NEW_MARKERS}
 if n in ('compact','compact-extended'):expected[NEW_MARKERS[0]]=1
 elif n=='archive-v3':expected[NEW_MARKERS[1]]=1
 elif n=='tenant':expected[NEW_MARKERS[2]]=expected[NEW_MARKERS[3]]=1
 assert counts==expected,(n,counts,expected)
 if 'existingMarker'in x:assert marker(t,x['existingMarker'])==1
 # H1 marker is unchanged when all-exact and must not leak into new tenant.
 if n=='tenant':assert marker(t,'hibiki-hierarchy-private-reference-action')==0
 return counts
def build(n):
 verify_init();tsc=source();out=outpath(n);assert not out.exists() and set(TEMP.iterdir())=={MARK};assert not any((W/f'{n}-{k}').exists()for k in ['build.log','process.json','manifest.json','cleanup.json']);x=M['modes'][n];q=resources(True);negative=x['expected']=='exact-reject-no-dist';cpu=re.search(r'^Cpus_allowed_list:\s*(\d+)',P('/proc/self/status').read_text(),re.M)[1]
 env={**{k:v for k,v in os.environ.items()if not k.startswith('VITE_') and k not in ('NODE_OPTIONS','FLOORPLAN_EXTERNAL_BUILTIN_TRANSFORMED_TEST','BL031_CARD_SSR_OUT')},**x['flags']};argv=['taskset','-c',cpu,'./node_modules/.bin/vite','build','--outDir',str(out)];log=W/f'{n}-build.log';code=None;err=None
 with log.open('xb')as f:
  try:code=subprocess.run(argv,cwd=C,env=env,stdout=f,stderr=subprocess.STDOUT,timeout=300).returncode
  except (subprocess.TimeoutExpired,OSError)as e:err=type(e).__name__+': '+str(e)
  f.flush();os.fsync(f.fileno())
 fsd(log.parent);post=resources(assert_gate=False);source_ok=False
 try:assert source()==tsc;source_ok=True
 except Exception as e:err=str(e)
 resourceOK=post['memKiB']>=4194304 and post['workspaceFreeBytes']>=MIN and post['tmpFreeBytes']>=MIN
 ok=err is None and source_ok and resourceOK and code is not None and (code!=0 if negative else code==0)
 pr=save(W/f'{n}-process.json',{'terminal':'PASS_FRESH_PROCESS_SCOPE_ONLY'if ok else'HOLD_FRESH_PROCESS','mode':n,'source':M['source'],'planSHA256':PLAN,'flags':x['flags'],'argv':argv,'actualExit':code,'before':q,'after':post,'sourceExactAfter':source_ok,'logSHA256':sha(log),'error':err,'expectedNegative':negative});assert ok,'PROCESS_OR_RESOURCE_HOLD'
 common={'mode':n,'source':M['source'],'planSHA256':PLAN,'flags':x['flags'],'processReceiptSHA256':pr,'outputDir':str(out)}
 if negative:
  assert not out.exists()and not out.is_symlink();assert log.read_text().splitlines().count('Error: '+x['expectedExactError'])==1
  m={**common,'terminal':'PASS_FRESH_EXACT_REJECT_NO_DIST','expectedExactError':x['expectedExactError'],'noDist':True,'positive':False};h=save(W/f'{n}-manifest.json',m);save(W/f'{n}-cleanup.json',{'terminal':'EXPECTED_REJECT_NO_DIST_NO_CLEANUP','source':M['source'],'mode':n,'planSHA256':PLAN,'manifestSHA256':h,'noDist':True});resources();return
 pins=x['archivedInventory'];files,dirs=tree(out);assert set(files)==set(pins); expected_dirs={'.'}|{p.as_posix()for k in pins for p in P(k).parents if p.as_posix()!='.'};assert set(dirs)==expected_dirs
 initial=sig(files);actual={k:blob(p)for k,p in sorted(files.items())};assert sig(files)==initial;assert all(actual[k]==v for k,v in pins.items()if k!='index.html' or x['expected']=='all-exact')
 if x['expected']=='index-only':assert actual['index.html']['sha256']!=pins['index.html']['sha256']
 else:assert x['expected']=='all-exact'and actual==pins
 counts=validate_markers(n,files['index.html'],x);assert sig(files)==initial;assert source()==tsc;resources()
 m={**common,'terminal':'PASS_FRESH_ARCHIVED_HASH_SCOPE_ONLY','positive':True,'priorMode':x['priorMode'],'priorManifestSHA256':x['priorManifestSHA'],'actualOutputInventory':actual,'artifactCount':len(actual),'allExactArchivedHashes':x['expected']=='all-exact','indexOnlyDelta':x['expected']=='index-only','nonIndexExactCount':len(actual)-1,'markers':counts,'directPriorPhysicalComparison':False};h=save(W/f'{n}-manifest.json',m)
 # Only verified output, in our fresh owned generated-only root; never touch cache, source, historic dist or other paths.
 assert out==outpath(n) and set(TEMP.iterdir())=={MARK,out};f,dd=tree(out);assert dd==dirs and sig(f)==initial and sha(W/f'{n}-manifest.json')==h and json.loads((W/f'{n}-manifest.json').read_text())==m
 before=resources();shutil.rmtree(out);assert not out.exists()and not out.is_symlink();fsd(TEMP);after=resources(assert_gate=False);save(W/f'{n}-cleanup.json',{'terminal':'VERIFIED_CURRENT_DERIVED_DIST_ONLY_CLEANED','source':M['source'],'mode':n,'planSHA256':PLAN,'manifestSHA256':h,'path':str(out),'filesRemoved':len(initial),'removedBytes':sum(v[0]for v in initial.values()),'before':before,'after':after});resources()
def execute(n):
 try:build(n)
 except Exception as e:
  p=W/f'{n}-hold.json'
  if not p.exists():
   out=TEMP/('dist-'+n)
   save(p,{'terminal':'HOLD_STOP_CURRENT_MATRIX','mode':n,'source':M['source'],'planSHA256':PLAN,'error':type(e).__name__+': '+str(e),'resources':resources(assert_gate=False),'derivedOutputPresent':out.exists(),'cleanupReceiptPresent':(W/f'{n}-cleanup.json').exists(),'noRetryOrUnverifiedCleanup':True})
  raise
def replay_compact(write=False):
 # Strictly revalidate same retained V1 capture. No copy, render, rebuild or
 # cleanup of its original output. V1 HOLD and bytes remain unchanged.
 verify_init();assert source()==sha(TSC/'tsc-final.json');resources()
 rec=D/'compact-revalidated-capture.json';assert sha(rec)=='7f4b04d0da9bd10ff70d4f80771ff98aef01115abf8a4154e89750398e62beb5';j=json.loads(rec.read_text());assert j['terminal']=='PASS_REVALIDATED_CURRENT1504_COMPACT_CAPTURE_ONLY_NO_FRESH_BUILD'and j['source']==M['source']and j['planSHA256']==PLAN
 old=P('/tmp/combined1504-static131-safe-actual');d=P(j['actualOldCapturePath']);proc=json.loads((old/'compact-process.json').read_text());x=M['modes']['compact'];assert sha(old/'compact-process.json')==j['actualProcessReceiptSHA256'] and sha(old/'compact-build.log')==j['actualProcessLogSHA256']==proc['logSHA256'] and sha(old/'compact-hold.json')==j['v1HoldReceiptSHA256'];assert proc['actualExit']==0 and proc['sourceExactAfter']and proc['source']==M['source']and proc['flags']==x['flags']and proc['argv'][-2:]==['--outDir',str(d)]
 files,dirs=tree(d);sg=sig(files);actual={k:blob(v)for k,v in sorted(files.items())};assert sig(files)==sg and actual==j['actualOutputInventory'];pins=x['archivedInventory'];assert set(actual)==set(pins) and all(actual[k]==v for k,v in pins.items()if k!='index.html')and actual['index.html']['sha256']!=pins['index.html']['sha256'];assert validate_markers('compact',files['index.html'],x)==j['actualExactRoleCounts'] and sig(files)==sg
 dest=W/'compact-revalidated.json';v={'terminal':'PASS_REVALIDATED_CURRENT1504_COMPACT_CAPTURE_ONLY_NO_FRESH_BUILD','mode':'compact','source':M['source'],'planSHA256':PLAN,'flags':x['flags'],'archivedPriorManifestSHA256':x['priorManifestSHA'],'positive':True,'actualOutputInventory':actual,'artifactCount':len(actual),'indexOnlyDelta':True,'nonIndexExactCount':7,'sourceActualCaptureReceiptSHA256':sha(rec),'originalProcessReceiptSHA256':j['actualProcessReceiptSHA256'],'originalV1HoldReceiptSHA256':j['v1HoldReceiptSHA256'],'originalDistPath':str(d),'originalDistRetained':True,'freshBuildV2':False,'revalidatedCapture':True}
 if write:assert not dest.exists() and not outpath('compact').exists();save(dest,v)
 else:assert json.loads(dest.read_text())==v
 return v
def checked(n):
 if n=='compact' and (W/'compact-revalidated.json').exists():return replay_compact()
 verify_init();x=M['modes'][n];p=W/f'{n}-manifest.json';c=W/f'{n}-cleanup.json';r=W/f'{n}-process.json';l=W/f'{n}-build.log';assert all(z.is_file()and not z.is_symlink()for z in [p,c,r,l]);a,b,z=[json.loads(y.read_text())for y in [p,c,r]];assert all(q['source']==M['source']and q['mode']==n and q['planSHA256']==PLAN for q in [a,b,z]);assert a['processReceiptSHA256']==sha(r)and b['manifestSHA256']==sha(p)and z['logSHA256']==sha(l)and z['terminal']=='PASS_FRESH_PROCESS_SCOPE_ONLY'and z['flags']==a['flags']==x['flags']and not outpath(n).exists()
 if x['expected']=='exact-reject-no-dist':assert a['terminal']=='PASS_FRESH_EXACT_REJECT_NO_DIST'and b['terminal']=='EXPECTED_REJECT_NO_DIST_NO_CLEANUP'and a['expectedExactError']==x['expectedExactError']and l.read_text().splitlines().count('Error: '+x['expectedExactError'])==1
 else:
  assert a['terminal']=='PASS_FRESH_ARCHIVED_HASH_SCOPE_ONLY'and b['terminal']=='VERIFIED_CURRENT_DERIVED_DIST_ONLY_CLEANED'and a['artifactCount']==b['filesRemoved'];actual=a['actualOutputInventory'];pins=x['archivedInventory'];assert set(actual)==set(pins) and all(actual[k]==v for k,v in pins.items()if k!='index.html'or x['expected']=='all-exact')
 return a
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('phase',choices=['preflight','init','capture','smoke','all','summary']);p.add_argument('--root-authorized',action='store_true');p.add_argument('--allow-only-verified-owned-dist-cleanup',action='store_true');a=p.parse_args();source();prior()
 if a.phase=='preflight':print('PASS_SOURCE_PRIOR_ARCHIVE_131_PREFLIGHT_ONLY')
 else:
  assert a.root_authorized and a.allow_only_verified_owned_dist_cleanup
  if a.phase=='init':init()
  elif a.phase=='capture':replay_compact(True)
  elif a.phase in ('smoke','all'):
   verify_init();assert not list(W.glob('*-hold.json')),'PRIOR_CURRENT_HOLD_STOP';order=M['smallFirstStatic']if a.phase=='smoke'else list(M['modes'])
   for n in order:
    if (W/f'{n}-manifest.json').exists()or(n=='compact'and (W/'compact-revalidated.json').exists()):checked(n)
    else:execute(n)
   if a.phase=='smoke':save(W/'smoke-summary.json',{'terminal':'PASS_CURRENT_9_SCOPE_ONLY','modes':order,'source':M['source'],'planSHA256':PLAN,'full131NotYetComplete':True,'revalidatedCompactCapture':(W/'compact-revalidated.json').exists(),'freshV2Modes':8 if (W/'compact-revalidated.json').exists()else 9,'raw76AndH1NotRun':True})
  else:
   rows=[checked(n)for n in M['modes']];assert len(rows)==131 and sum(q['positive']for q in rows)==28 and sum(not q['positive']for q in rows)==103 and set(TEMP.iterdir())=={MARK};resources();save(W/'matrix-final.json',{'terminal':'PASS_CURRENT_COMBINED1504_131_STATIC_SCOPE_ONLY','source':M['source'],'planSHA256':PLAN,'positive28':True,'negative103':True,'all131ActualOnExactCurrentSource':True,'freshV2ModeCount':sum(not q.get('revalidatedCapture',False)for q in rows),'revalidatedCaptureCount':sum(bool(q.get('revalidatedCapture',False))for q in rows),'prior24AllExactHash':True,'compact2ArchiveV3IndexOnly':True,'tenantIndexOnlyAgainstOff':True,'historicalComparisonArchivedSHAAndGitNotDirect':True,'raw76AndH1NotRun':True,'publicActivation':False,'browserActual':False,'adoption':False})
