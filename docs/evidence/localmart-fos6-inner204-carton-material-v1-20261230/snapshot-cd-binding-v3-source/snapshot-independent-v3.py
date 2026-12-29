"""Read-only fresh-snapshot independent verification; exact V1 local pixel gates with new paths only."""
from pathlib import Path as P
import hashlib,json
D=P('/tmp/fos6-inner204-material-v1');ROOT=P('/workspace/scratch/ccdb7c42ce26/fos6-carton-material-snapshot-v3');p=D/'carton-material-independent.py';raw=p.read_bytes();assert hashlib.sha256(raw).hexdigest()=='8785b51223d487479d72f19e00eda7b7889e7613ded86a7fe07c2a6fdbbd60ff'
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();J=lambda p:json.loads(p.read_bytes())
m=ROOT/'materialized-scene/receipt.json';st=J(m);assert st['terminal']=='MATERIALIZED_FOS6_CARTON_B_SNAPSHOT_PENDING_FRESH_REOPEN'and st['freshStaticExactToV2Hold']and st['priorV2HoldSHA']=='509d5103acd457146418aba470dbab85269a76eea02937ba4ca1c6f1b97d675d'and st['liveBaselineVariantReversibleExact']and st['postSnapshotSourceCameraRigExact']and not st['frames']
snap=ROOT/'materialized-scene/fos6-204-carton-B-reference.blend';assert snap.stat().st_size==st['snapshot']['bytes']and H(snap)==st['snapshot']['sha256']
for arm in ('A0','B','A1'):
 r=J(ROOT/('actual-'+arm)/'receipt.json');assert r['terminal']=='CAPTURED_FOS6_CARTON_FRESH_REOPEN_ARM_PENDING_INDEPENDENT'and r['materializerReceiptSHA']==H(m)and r['snapshotSHA']==H(snap)and r['snapshotReadOnlyExact']and r['freshLoadedBSourceRosterPackedRigExact']and r['freshPreRenderSourceCameraRigExact']and r['freshPostRenderSourceCameraRigExact']and r['sourceOwnerRosterExact']and r['sourcePackedImageClosureExact']and r['sourceCameraRigExact']and r['all2040SupportAnd14400FirstHitSourceGateFromMaterializer']and r['actualSupportAndFirstHitRepeatedInRenderProcess']is False and r['liveSlotChanges']==(0 if arm=='B'else 2)and r['resourceGateBeforeRender']['MemAvailableKiB']>=4500000
s=raw.decode();prior=s
changes=[
("st=J(D/'actual-static/receipt.json');assert st['terminal']=='PASS_FOS6_CARTON_MATERIAL_ACTUAL_STATIC_ONLY'","st=J(P('/workspace/scratch/ccdb7c42ce26/fos6-carton-material-snapshot-v3/materialized-scene/receipt.json'));assert st['terminal']=='MATERIALIZED_FOS6_CARTON_B_SNAPSHOT_PENDING_FRESH_REOPEN'"),
("O=D/('actual-'+arm);r=J(O/'receipt.json');assert r['terminal']=='CAPTURED_FOS6_CARTON_MATERIAL_ARM_PENDING_INDEPENDENT'","O=P('/workspace/scratch/ccdb7c42ce26/fos6-carton-material-snapshot-v3')/('actual-'+arm);r=J(O/'receipt.json');assert r['terminal']=='CAPTURED_FOS6_CARTON_FRESH_REOPEN_ARM_PENDING_INDEPENDENT'"),
("'sourceStaticSHA':H(D/'actual-static/receipt.json')","'sourceStaticSHA':H(P('/workspace/scratch/ccdb7c42ce26/fos6-carton-material-snapshot-v3/materialized-scene/receipt.json')),'immutableSnapshotSHA':H(P('/workspace/scratch/ccdb7c42ce26/fos6-carton-material-snapshot-v3/materialized-scene/fos6-204-carton-B-reference.blend')),'snapshotFreshReopenExact':True,'materializerSupportAndOwnerProofRetained':True,'BVHNotRepeatedInRenderProcess':True"),
("p=D/'actual-independent.json'","p=P('/workspace/scratch/ccdb7c42ce26/fos6-carton-material-snapshot-v3/actual-independent.json')")]
for a,b in changes:assert s.count(a)==1;s=s.replace(a,b)
rev=s
for a,b in reversed(changes):assert rev.count(b)==1;rev=rev.replace(b,a)
assert rev==prior
exec(compile(s,str(p),'exec'))
