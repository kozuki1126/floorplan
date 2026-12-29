"""Finalize verified relocation of exactly two obsolete assistant-generated duplicate stages.
Preserve both independently verified destination copies and earlier A0 source/actual receipts.
"""
import importlib.util,pathlib,shutil,json,os,sys,time
P=pathlib.Path
assert sys.argv[1:]==['--finalize-verified-relocation-only']
p=P('/tmp/relocate-generated-copies-v1-copy-verify.py');spec=importlib.util.spec_from_file_location('proof',p);v=importlib.util.module_from_spec(spec);spec.loader.exec_module(v)
assert v.H(p.read_bytes())=='8c4d3307d8c00d31d8baa16e8305c672a55022f475910ad4414589ca55685d75'
copy=json.loads(P('/tmp/relocate-generated-copies-v1-root-copy.log').read_text());rd=json.loads(P('/tmp/relocate-generated-copies-v1-root-readback.log').read_text())
assert copy['terminal']=='TWO_GENERATED_STAGE_RELOCATION_COPY_VERIFIED_ONLY' and rd['terminal']=='TWO_GENERATED_STAGE_RELOCATION_SEPARATE_READBACK_PASS_ONLY' and copy['destination']==rd['destination'] and copy['originalsUnchanged'] and rd['originalsUnchanged'] and rd['existingA0Unchanged'] and rd['remainingAtLeast441MiB']
oldnames=['/tmp/catalog-support-compact1319-native-raw-v2-stage-A1','/tmp/catalog-support-compact-chain-combined1329-native-raw-v2-stage-A1'];assert [x[1] for x in v.SPECS]==oldnames and shutil.rmtree.avoids_symlink_attacks
maps=[v.load_map(P(x+'-metadata.json'),sp) for x,sp in zip(oldnames,v.SPECS)]
check=[]
for m,(_,old,kept,_,_,_) in zip(maps,v.SPECS):
 dst=v.DEST/P(old).name
 assert P(old).parent==P('/tmp') and P(old).resolve(strict=True)==P(old) and dst.is_dir() and not dst.is_symlink() and dst.parent==v.DEST
 a=v.verify(m,P(old),dst,'candidate','destination');b=v.verify(m,P(kept),dst,'kept','destination');assert a==b
 check.append(a)
def mem():return int(next(x.split()[1] for x in P('/proc/meminfo').read_text().splitlines() if x.startswith('MemAvailable:')))
before={'tmpFree':shutil.disk_usage('/tmp').free,'workspaceFree':shutil.disk_usage(v.W).free,'memAvailableKiB':mem()}
removed=[]
for m,(_,old,kept,_,_,_) in zip(maps,v.SPECS):
 dst=v.DEST/P(old).name
 # Recheck exact distinct actual copies immediately before freeing the old temp location.
 assert v.verify(m,P(old),dst,'candidate','destination')==v.verify(m,P(kept),dst,'kept','destination')
 shutil.rmtree(old);assert not P(old).exists() and not P(old).is_symlink() and dst.is_dir()
 removed.append(old)
post=[]
for m,(_,old,kept,_,_,_) in zip(maps,v.SPECS):
 dst=v.DEST/P(old).name;post.append(v.verify(m,P(kept),dst,'kept','destination'))
assert post==check
out={'terminal':'VERIFIED_RELOCATION_FINALIZED_OLD_TEMP_COPIES_ONLY','copyProofCommit':'a8464affe45b49ea416c28a84735fe2ac6dc92d0','removedOldDuplicateLocations':removed,'newDestinationCopiesRetained':rd['destination'],'allRetainedSourceAndMetadataExact':post,'before':before,'after':{'tmpFree':shutil.disk_usage('/tmp').free,'workspaceFree':shutil.disk_usage(v.W).free,'memAvailableKiB':mem()},'restoreRecipe':'Only if old path absent, copytree(destination,old,symlinks=True), apply set_candidate_metadata from exact Git map, verify direct and metadata against destination and retained A0; no overwrite. Actual raw outputs untouched.'}
with (v.DEST/'finalized-receipt.json').open('x') as f:json.dump(out,f,indent=2);f.write('\n');f.flush();os.fsync(f.fileno())
print(json.dumps(out,indent=2))
