"""Append-only full regression isolation V2. Original 1309 source/actual worker/HOLD untouched.
Fresh private source and ORIGINAL ordinary scripts; exact original npm test command, no extra exclude."""
from pathlib import Path as P
import argparse,hashlib,importlib.util,json,os,re,shutil,subprocess,sys
ORIG=P('/tmp/opening-drawing-six-quarterturn-1309.py')
OLD_STAGE=P('/tmp/opening-drawing-six-quarterturn-1309-private')
FRESH=P('/tmp/opening-drawing-six-quarterturn-1309-full-v2-private')
PREFIX=P('/tmp/opening-drawing-six-quarterturn-1309')
WORKER_REL='opening-location-panel-quarter1309.actual.test.ts'
NEW=(1309,'dfc3eb0e8bf34c01368612b0151bc740aebc6a08525eecf9ef2930e1c4e7e430')
H=lambda b:hashlib.sha256(b).hexdigest()
G=lambda b:hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
assert G(ORIG.read_bytes())=='61c28d468a09e274765adacca16f66d47d0ce6bc'
spec=importlib.util.spec_from_file_location('opening_six_original',ORIG);orig=importlib.util.module_from_spec(spec);spec.loader.exec_module(orig)
assert orig.B==OLD_STAGE and orig.NEW==NEW
def fresh(p):assert not os.path.lexists(p),str(p)
def script_inventory(root):
 return {f.relative_to(root).as_posix():[f.stat().st_size,H(f.read_bytes())]for f in root.rglob('*')if f.is_file()}
def script_proof():
 original=script_inventory(orig.BASE/'scripts');actual=script_inventory(OLD_STAGE/'scripts')
 assert len(original)==57 and len(actual)==58
 assert set(actual)==set(original)|{WORKER_REL}
 assert all(actual[k]==v for k,v in original.items())
 w=OLD_STAGE/'scripts'/WORKER_REL;b=w.read_bytes()
 assert G(b)=='945f489a316abdf00981696d2ac460fdcebd24f5'and H(b)=='50a54e576327213544c1fb93c4e0f715ec1b509086c83748b1e0b7c2264229be'
 assert not any(k.endswith('.actual.test.ts')for k in original)
 return original,actual
def pre_source():
 assert orig.verify();assert orig.prior('target')['actualCounts']==[3,10]
 for t in ('app-tsc','node-tsc','docs'):orig.prior(t)
 # Prior actual worker already admitted independently; preserve raw receipts.
 rr=P('/tmp/opening-location-panel-actual-quarter1309-actual.json');aa=json.loads(rr.read_bytes())
 assert G(rr.read_bytes())=='a81a05ba079602c58eecea92f49fc767b8fa7c8d'and aa['terminal']=='ACTUAL_PASS_ONLY'and aa['source']==list(NEW)
 cc=P('/tmp/opening-location-panel-actual-quarter1309-compare.log');d=json.loads(cc.read_bytes())
 assert G(cc.read_bytes())=='ec862fa7d0b92e0c126da5a0393e68f8597ad9af'and d['terminal']=='OPENING_LOCATION_PANEL_V2_QUARTERTURN1309_RAW_REQUALIFICATION_PASS'
 p=P('/tmp/opening-location-panel-actual-quarter1309-preview/receipt.json');d=json.loads(p.read_bytes())
 assert G(p.read_bytes())=='bfa4c3019854bc062ebfc40503d8e20dc4244ef0'and d['terminal']=='ACTUAL_PANEL_V2_QUARTERTURN1309_RASTER_REQUALIFICATION_EXACT'
 a,b=script_proof();return a,b
def firsthold():
 pre_source();r=orig.rec('full');l=orig.log('full');d=json.loads(r.read_bytes());raw=l.read_bytes()
 assert d['terminal']=='HOLD'and d['source']==list(NEW)and d['sourceExact']and d['returncode']!=0 and H(raw)==d['logSha256']
 clean=re.sub(rb'\x1b\[[0-?]*[ -/]*[@-~]',b'',raw)
 assert re.search(rb'Test Files\s+1 failed \| 497 passed \(498\)',clean),(clean[-1500:])
 assert re.search(rb'Tests\s+1 failed \| 5021 passed \(5022\)',clean),(clean[-1500:])
 assert clean.count(b'scripts/opening-location-panel-quarter1309.actual.test.ts (1 test | 1 failed)')==1
 assert b'AssertionError: expected false to be true' in clean
 assert b'out.startsWith(' in clean and b'opening-location-panel-quarter1309.actual.test.ts:44' in clean
 # Literal full command failure retained, intended ordinary tests all passed but rerun clean.
 return{'fullFirstHoldReceiptSHA256':H(r.read_bytes()),'fullFirstHoldReceiptGit':G(r.read_bytes()),'fullFirstHoldLogSHA256':H(raw),'fullFirstHoldLogGit':G(raw),'fullFirstHoldLogBytes':len(raw),'ordinaryIntendedPassed':[497,5021],'extraDiagnosticFailed':[1,1],'extraDiagnosticActualPriorPass':True,'firstHoldPreserved':True}
def rec(t):return P(str(PREFIX)+'-full-v2'+(''if t=='full'else'-'+t)+'.json')
def log(t):return P(str(PREFIX)+'-full-v2'+(''if t=='full'else'-'+t)+'.log')
def write(p,d):fresh(p);p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n');print(p.read_text(),flush=True)
def verify_clean():
 a,b=pre_source();hold=firsthold()
 old,oi=orig.source(OLD_STAGE);now,ni=orig.source(FRESH,True);assert old==now and orig.inv(now)==NEW and all(oi[k][:2]!=ni[k][:2]for k in old)
 assert script_inventory(FRESH/'scripts')==a and not(FRESH/'scripts'/WORKER_REL).exists()
 for n in orig.CFG:assert (FRESH/n).read_bytes()==(OLD_STAGE/n).read_bytes()and not(FRESH/n).is_symlink()
 for n in orig.LINKS:assert (FRESH/n).is_symlink()and(FRESH/n).resolve(strict=True)==(OLD_STAGE/n).resolve(strict=True)
 return hold
def stage():
 a,b=pre_source();hold=firsthold();fresh(FRESH);fresh(rec('stage'));assert shutil.disk_usage(FRESH.parent).free>=100*1024*1024
 old,oi=orig.source(OLD_STAGE)
 FRESH.mkdir()
 for n in ('src','assets'):shutil.copytree(OLD_STAGE/n,FRESH/n,symlinks=True,copy_function=shutil.copy2)
 # Fresh copy of original ordinary scripts, not the actual diagnostic stage.
 shutil.copytree(orig.BASE/'scripts',FRESH/'scripts',symlinks=True,copy_function=shutil.copy2)
 for n in orig.CFG:shutil.copy2(OLD_STAGE/n,FRESH/n)
 for n in orig.LINKS:assert (OLD_STAGE/n).is_symlink();(FRESH/n).symlink_to((OLD_STAGE/n).resolve(strict=True),target_is_directory=True)
 assert verify_clean()==hold and orig.source(OLD_STAGE)==(old,oi) and script_proof()==(a,b)
 write(rec('stage'),{'terminal':'FULL_V2_CLEAN_ORDINARY_STAGE_EXACT_ONLY','source':NEW,'stage':str(FRESH),'sourcePrivateInodes':True,'original1309StageUnchanged':True,'ordinaryScriptsExactOriginal57':True,'diagnosticWorkerPreservedOldStageOnly':True,'ordinaryTestCommandUnchanged':True,'extraExcludeAdded':False,'priorActualArchiveGit':'28942402b58b7b1e0d5102b0a453d57d557d5ef8',**hold,'adoption':False})
def full():
 hold=verify_clean();s=json.loads(rec('stage').read_bytes());assert s['terminal']=='FULL_V2_CLEAN_ORDINARY_STAGE_EXACT_ONLY'and s['source']==list(NEW)
 m=orig.mem('full-v2');fresh(rec('full'));fresh(log('full'))
 cmd=['taskset','-c',orig.cpu(),'npm','test','--','--maxWorkers=1']
 with log('full').open('xb')as f:r=subprocess.run(cmd,cwd=FRESH,env=orig.env(),stdout=f,stderr=subprocess.STDOUT)
 raw=log('full').read_bytes();got,valid=orig.counts(raw,[497,5021]);docs=bool(re.search(rb'Documentation links:\s+\d+ indexes checked,\s+0 broken\.',raw))
 ok=r.returncode==0 and valid and docs;checks={}
 try:assert verify_clean()==hold;checks['sourceExact']=True
 except Exception as ex:ok=False;checks.update(sourceExact=False,sourceError=str(ex))
 write(rec('full'),{'terminal':'FULL_PASS_ONLY'if ok else'HOLD','source':NEW,'stage':str(FRESH),'argv':cmd,'returncode':r.returncode,'logSha256':H(raw),'logBytes':len(raw),'MemAvailableKiBBefore':m,'actualCounts':got,'expectedCounts':[497,5021],'exactCounts':valid,'docsNoBroken':docs,**checks,**hold,'extraExcludeAdded':False,'adoption':False})
 if not ok:raise SystemExit(r.returncode or 2)
def full_pass():
 hold=verify_clean();d=json.loads(rec('full').read_bytes());assert d['terminal']=='FULL_PASS_ONLY'and d['source']==list(NEW)and d['stage']==str(FRESH)and d['actualCounts']==[497,5021]and d['returncode']==0 and d['sourceExact']and H(log('full').read_bytes())==d['logSha256']
 return hold,d
def build(t):
 hold,fullproof=full_pass()
 mode=t.removeprefix('build-')
 if mode=='floor-on':
  q=json.loads(orig.rec('build-off').read_bytes());assert q['terminal']=='BUILD-OFF_PASS_ONLY'and q['source']==list(NEW)and q['all8ByteExactToSelectedPredecessor']and H(orig.log('build-off').read_bytes())==q['logSha256']
 ref,p=orig.build_reference(mode);dest=P(str(PREFIX)+'-dist-'+mode);fresh(dest);fresh(orig.rec(t));fresh(orig.log(t));assert shutil.disk_usage(dest.parent).free>=120*1024*1024
 m=orig.mem(t+'-full-v2');cmd=['taskset','-c',orig.cpu(),'./node_modules/.bin/vite','build','--outDir',str(dest)]
 with orig.log(t).open('xb')as f:r=subprocess.run(cmd,cwd=FRESH,env=orig.env(mode),stdout=f,stderr=subprocess.STDOUT)
 raw=orig.log(t).read_bytes();ok=r.returncode==0;checks={}
 try:
  assert full_pass()==(hold,fullproof);checks['sourceExact']=True
 except Exception as ex:ok=False;checks.update(sourceExact=False,sourceError=str(ex))
 try:
  actual=orig.artifacts(dest);assert len(actual)==8 and actual==p['actual']and all((dest/k).read_bytes()==(ref/k).read_bytes()for k in actual)
  checks.update(all8ByteExactToSelectedPredecessor=True,mode=mode,dist=str(dest),artifacts=actual)
 except Exception as ex:ok=False;checks.update(all8ByteExactToSelectedPredecessor=False,artifactError=str(ex))
 write(orig.rec(t),{'terminal':t.upper()+'_PASS_ONLY'if ok else'HOLD','source':NEW,'stage':str(FRESH),'argv':cmd,'returncode':r.returncode,'logSha256':H(raw),'logBytes':len(raw),'MemAvailableKiBBefore':m,'fullV2ReceiptSHA256':H(rec('full').read_bytes()),**checks,'originalFullHoldPreserved':True,'adoption':False,'publicActivation':False})
 if not ok:raise SystemExit(r.returncode or 2)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('action',choices=['pre-source','pre','stage','full','build-off','build-floor-on','all']);t=p.parse_args().action
 if t=='pre-source':a,b=pre_source();print(json.dumps({'terminal':'FULL_V2_SOURCE_ONLY_PREFLIGHT_EXACT','source':NEW,'ordinaryScripts':len(a),'oldActualScripts':len(b),'extraOnly':WORKER_REL,'noFullRerun':True},indent=2))
 elif t=='pre':print(json.dumps(firsthold(),indent=2))
 elif t=='stage':stage()
 elif t=='full':full()
 elif t=='all':stage();full();build('build-off');build('build-floor-on')
 else:build(t)
