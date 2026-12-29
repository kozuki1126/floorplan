"""Root-only continuation of eight rejected modes after V2 RESOURCE HOLD. Same exact V2 code, gates, current source. Old HOLD and 123 verified scopes remain immutable."""
from pathlib import Path as P
import importlib.util,json,hashlib,argparse
D=P(__file__).resolve().parent;H=lambda b:hashlib.sha256(b).hexdigest();sha=lambda p:H(p.read_bytes());PIN='1b8bb395f98cdcbb88e44e7d39c2ec7894d574469750b4cf2f534ba21bb3250b';assert sha(D/'partial-files.json')==PIN;P2=json.loads((D/'partial-files.json').read_text());R=P('/tmp/combined1504-static131-safe-v2-prereg/run.py');assert sha(R)=='2b197a229885a561929644f745c92e184de65c2c72cda21ac2079b40080d6ab0'
def module(n):
 sp=importlib.util.spec_from_file_location(n,R);m=importlib.util.module_from_spec(sp);sp.loader.exec_module(m);return m
V2=module('v2_original_immutable');V3=module('v3_new_owned_paths');W=P('/tmp/combined1504-static131-safe-v3-continuation-actual');V3.W=W;V3.TEMP=W/'generated-only';V3.MARK=V3.TEMP/'owner.json';V3.OWNER={'terminal':'OWNED_COMBINED1504_STATIC_V3_CONTINUATION_DIST_ONLY','root':str(V3.TEMP),'planSHA256':V3.PLAN,'source':V3.M['source'],'cleanupVerifiedCurrentDerivedOnly':True}
EXPECTED=['tenant-conflict-modifier','tenant-conflict-keyboard','tenant-conflict-keyboard-extended','tenant-conflict-full','tenant-conflict-ime','tenant-conflict-ime-extended','tenant-conflict-compact-extended','tenant-conflict-yoru']
def partial():
 V2.source();V2.prior();assert P2['source']==V2.M['source']and P2['planSHA256']==V2.PLAN and P2['remainingModes']==EXPECTED
 assert len(P2['verifiedModes'])==123 and set(P2['verifiedModes'])|set(EXPECTED)==set(V2.M['modes']) and not set(P2['verifiedModes'])&set(EXPECTED)
 assert all(V2.M['modes'][n]['expected']=='exact-reject-no-dist'for n in EXPECTED)
 # Every V2 receipt/log and its ownership evidence must stay byte exact.
 actual={p.relative_to(V2.W).as_posix():p for p in V2.W.rglob('*')if p.is_file()}
 assert set(actual)==set(P2['files'])and set(V2.TEMP.iterdir())=={V2.MARK}
 for n,p in actual.items():assert V2.blob(p)==P2['files'][n],n
 rows=[V2.checked(n)for n in P2['verifiedModes']];assert sum(z['positive']for z in rows)==28 and sum(not z['positive']for z in rows)==95
 assert sum(bool(z.get('revalidatedCapture',False))for z in rows)==1
 h=json.loads((V2.W/'tenant-conflict-modifier-hold.json').read_text());r=json.loads((V2.W/'tenant-conflict-modifier-process.json').read_text());assert h['terminal']=='HOLD_STOP_CURRENT_MATRIX'and r['terminal']=='HOLD_FRESH_PROCESS'and r['before']['workspaceFreeBytes']>=419430400 and r['after']['workspaceFreeBytes']<419430400 and r['sourceExactAfter']and r['actualExit']==1 and not h['derivedOutputPresent']
 assert not(V2.W/'matrix-final.json').exists()
 return rows
def init():
 partial();V3.resources(True);V3.init();V3.save(W/'continuation-init.json',{'terminal':'V3_EIGHT_FRESH_REJECTS_ONLY_AFTER_V2_RESOURCE_HOLD','source':V3.M['source'],'planSHA256':V3.PLAN,'partialFileInventorySHA256':PIN,'priorVerifiedScopeCount':123,'remainingModes':EXPECTED,'noResourceRelaxation':True,'oldV2HoldRetained':True,'oldV1CompactRetained':True,'noOldCleanup':True})
def run():
 partial();V3.verify_init();assert json.loads((W/'continuation-init.json').read_text())['remainingModes']==EXPECTED;assert not list(W.glob('*-hold.json'))
 for n in EXPECTED:
  assert V3.M['modes'][n]['expected']=='exact-reject-no-dist'
  if (W/f'{n}-manifest.json').exists():V3.checked(n)
  else:V3.execute(n)
def summary():
 prior=partial();V3.verify_init();new=[V3.checked(n)for n in EXPECTED];assert len(new)==8 and all(not x['positive']for x in new);assert set(V3.TEMP.iterdir())=={V3.MARK};V3.resources()
 rows=prior+new;assert len(rows)==131 and sum(x['positive']for x in rows)==28 and sum(not x['positive']for x in rows)==103 and sum(bool(x.get('revalidatedCapture',False))for x in rows)==1
 V3.save(W/'matrix-final.json',{'terminal':'PASS_CURRENT_COMBINED1504_131_STATIC_SCOPE_ONLY','source':V3.M['source'],'planSHA256':V3.PLAN,'positive28':True,'negative103':True,'all131ActualOnExactCurrentSource':True,'freshV2ModeCount':122,'freshV3ContinuationModeCount':8,'freshCurrentSourceModeCount':130,'revalidatedCaptureCount':1,'prior24AllExactHash':True,'compact2ArchiveV3IndexOnly':True,'tenantIndexOnlyAgainstOff':True,'historicalComparisonArchivedSHAAndGitNotDirect':True,'v2ResourceHoldPreservedAndNotCredited':True,'v2PartialInventorySHA256':PIN,'v3FreshRejects':EXPECTED,'raw76AndH1NotRun':True,'publicActivation':False,'browserActual':False,'adoption':False})
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('phase',choices=['preflight','init','continue','summary']);p.add_argument('--root-authorized',action='store_true');p.add_argument('--allow-only-verified-owned-dist-cleanup',action='store_true');a=p.parse_args()
 if a.phase=='preflight':partial();V3.resources(True);print('PASS_V3_CONTINUATION_123_CURRENT_RECEIPTS_PREFLIGHT_ONLY')
 else:
  assert a.root_authorized and a.allow_only_verified_owned_dist_cleanup
  if a.phase=='init':init()
  elif a.phase=='continue':run()
  else:summary()
