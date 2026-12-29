"""Root only: exact own derived TSC trees cleanup OR restore, no other deletion."""
from pathlib import Path as P
import argparse,hashlib,importlib.util,json,os,shutil,stat
D=P(__file__).resolve().parent
A=D/'audit.py';F=D/'inventory.json'
assert hashlib.sha256(A.read_bytes()).hexdigest()=='84ebb067b4a4b9e45a83d2cd04177b89ab248ebd22368e152fda09b5e95de08d'
assert hashlib.sha256(F.read_bytes()).hexdigest()=='b5830556bbf6988339629ea351ee7c1dea50a1af6486a1aadba67dfb5b6ecc43'
spec=importlib.util.spec_from_file_location('own_tsc_cleanup_audit',A);R=importlib.util.module_from_spec(spec);spec.loader.exec_module(R)
M=json.loads(F.read_text())
def expected(mode):return {**M['commonOffInventory'],**M['metadataAndContentDeltas'].get(mode,{})}
def norm_alloc(rows):return {k:{f:v for f,v in x.items()if f!='allocatedBytes'}for k,x in rows.items()}
def preflight():
 assert M['terminal']=='READ_ONLY_OWN_TSC_STAGES_RESTORABLE_CLEANUP_PREREG'and M['noDeletionOccurred'] and M['roots']==[str(r)for r in R.roots]
 assert all(r.parent==R.W and r.name=='source-'+m for r,m in zip(R.roots,R.MODES))
 assert R.W.is_dir()and not R.W.is_symlink() and R.C.is_dir()and not R.C.is_symlink()
 assert R.W.resolve()==P('/tmp/inspector-wall-gap-disclosure1494-tsc-actual')
 assert R.C.resolve()==P('/tmp/inspector-wall-gap-disclosure1494-initial-actual/candidate')
 # The retained receipts and actual root SVG must never be modified.
 for k,v in M['retainedTscRootFiles'].items():assert R.meta(R.W/k)==v
 assert R.meta(R.BASE/'floorplan-a3-audit.svg')==M['rootAuditSvg']
 plan=json.loads((R.K/'tsc-plan.json').read_text());assert R.hashes(R.K/'tsc-plan.json',(R.K/'tsc-plan.json').stat().st_size)['sha256']==M['tscPlanSHA']
 initial=R.inventory(R.C);assert set(initial)==set(expected('off'))
 assert all(R.content(v)==R.content(expected('off')[k])for k,v in initial.items()) and R.source_fp(initial)==M['source']
 refs=R.active_refs();assert not refs['hits'],'HOLD active/cwd/fd reference to exact owned stage'
 return plan,refs
def save(name,d):
 p=D/name;assert not p.exists();p.write_text(json.dumps(d,indent=2)+'\n')
def cleanup():
 plan,refs=preflight()
 for mode,root in zip(R.MODES,R.roots):
  assert root.is_dir()and not root.is_symlink()and root.resolve()==root and R.inventory(root)==expected(mode),'HOLD stage path/inventory changed'
 # Validate ALL before deleting ANY, never follow links. Root asserts no active/future use.
 before=shutil.disk_usage('/tmp').free
 for root in R.roots:shutil.rmtree(root)
 assert all(not r.exists()and not r.is_symlink()for r in R.roots)
 _,after_refs=preflight()
 save('cleanup-actual.json',{'terminal':'OWN_DERIVED_TSC_COPIES_REMOVED_ONLY','removed':[str(r)for r in R.roots],'plannedEstimatedAllocatedBytes':M['totalEstimatedAllocatedBytes'],'tmpFreeBeforeBytes':before,'tmpFreeAfterBytes':shutil.disk_usage('/tmp').free,'retainedInitial':str(R.C),'retainedTscRootFilesExact':True,'rootSvgExact':True,'activeReferenceBefore':refs,'activeReferenceAfter':after_refs,'notGuaranteeMemoryGate':True})
def restore():
 plan,refs=preflight();assert all(not root.exists()and not root.is_symlink()for root in R.roots)
 # No regeneration from unknown base. Requires retained exact initial (or root
 # separately restores admitted 1490+four exact additions+Vite to that path).
 assert shutil.disk_usage('/tmp').free>=M['totalEstimatedAllocatedBytes']+400*1024**2,'RESOURCE_HOLD'
 for mode,root in zip(R.MODES,R.roots):
  shutil.copytree(R.C,root,symlinks=True)
  for k,t in R.restore_text(R.C,mode,plan).items():(root/k).write_bytes(t.encode())
  rows=expected(mode)
  # Restore metadata on every known path, never dereference links. Directories
  # last, deepest first, because file writes modify directory mtimes.
  ordered=sorted(rows,key=lambda k:(rows[k]['kind']=='dir',-k.count('/'),k))
  # Root '.' must be last (its mtime includes descendant directory changes).
  ordered=[k for k in ordered if k!='.']+['.']
  for key in ordered:
   v=rows[key];p=root/key;st=p.lstat()
   assert (st.st_uid,st.st_gid)==(v['uid'],v['gid']),'owner differs; no chown escalation'
   if v['kind']!='link':os.chmod(p,v['mode'],follow_symlinks=False)
   elif stat.S_IMODE(st.st_mode)!=v['mode']:raise AssertionError('symlink mode differs')
   os.utime(p,ns=(p.lstat().st_atime_ns,v['mtimeNs']),follow_symlinks=False)
  actual=R.inventory(root);assert norm_alloc(actual)==norm_alloc(rows),'restored metadata/content differs'
  assert R.source_fp(actual)==(plan['source']if mode=='off'else plan['profiles'][mode]['transformedSource'])
 _,after_refs=preflight()
 save('restore-actual.json',{'terminal':'OWN_TSC_COPIES_RESTORED_EXACT_SOURCE_BYTES_PATH_MODE_UID_GID_MTIME_LINKS','restored':[str(r)for r in R.roots],'allocatedBytesNotRequiredEqualAcrossFilesystem':True,'retainedInitial':str(R.C),'retainedTscRootFilesExact':True,'rootSvgExact':True,'activeReferences':after_refs})
if __name__=='__main__':
 a=argparse.ArgumentParser();a.add_argument('mode',choices=['cleanup','restore']);a.add_argument('--root-authorized-own-tsc-copies',action='store_true');a.add_argument('--confirm-no-active-or-future-stage-refs',action='store_true');args=a.parse_args()
 assert args.root_authorized_own_tsc_copies and args.confirm_no_active_or_future_stage_refs,'ROOT_AUTHORIZATION_REQUIRED'
 (cleanup if args.mode=='cleanup'else restore)()
