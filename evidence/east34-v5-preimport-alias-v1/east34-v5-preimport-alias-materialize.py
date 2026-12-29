"""Root-only East34 V5 raw pre-import image alias materializer. Original source immutable."""
from pathlib import Path as P
import hashlib,ast
S=P('/tmp/east34-entry-source-v1/v5-materialize-scene-compressed-cap.py');raw=S.read_bytes();assert hashlib.sha256(raw).hexdigest()=='45b1fadb0e30ea677abace1559e6bcd31da88da07247b6fe8d6194c5a8c24928';s=raw.decode()
def sub(a,b):
 global s
 assert s.count(a)==1,(a[:100],s.count(a));s=s.replace(a,b,1)
sub("V5_ROOT=P('/workspace/scratch/ccdb7c42ce26/east34-v5-snapshot')","V5_ROOT=P('/workspace/scratch/ccdb7c42ce26/east34-v5-preimport-alias-v1')")
sub("assert sys.argv[sys.argv.index('--')+1:]==['materialize'];assert not V5_ROOT.exists()","assert sys.argv[sys.argv.index('--')+1:]==['root-authorized-east34-preimport-alias-v1']and len(os.sched_getaffinity(0))==1;assert not V5_ROOT.exists()")
sub("FRAME_INDEX=14;sys.argv=",'''ORIGINAL_ROOT=P('/workspace/scratch/ccdb7c42ce26/east34-v5-snapshot');ORIGINAL_MR=ORIGINAL_ROOT/'materialized-scene/receipt.json';ORIGINAL_SNAP=ORIGINAL_ROOT/'materialized-scene/east34-accepted-v5.blend'
assert H(ORIGINAL_MR)=='12bac38291e924b733b24c256d81a00d5d41eb85f4bb0b75025f73e346ea3e89'and H(ORIGINAL_SNAP)=='07b935657149c55cb247a61aa0218014f8c4ccbd3c070c572bbf1bfaf33176d3'
OMR=json.loads(ORIGINAL_MR.read_bytes());assert len(OMR['snapshotPackedImageClosure'])==293 and OMR['privatePrecisionA1Exact']
aliasutil=contract.exact_module(P('/workspace/scratch/ccdb7c42ce26/floorplan-restored/docs/audit-evidence/2026-12-29-mugi-rimg-dormant-prepass/walkthrough_renderer_image_alias_v1.py'),'c6542bbd38dc2427d8dd1e9fe31b69e7f45c45c2ec79fb04235b6faf4b470239')
prealias=contract.exact_module(P('/tmp/east34-v5-preimport-alias-helper.py'),'7f0b1ec5c75e1b0024c9fcb3ae0fcf0c976d81e5a0e74f66888ed5bca4948efa')
aliascontract=contract.exact_module(P('/tmp/east34-v5-image-alias-contract.py'),'01766fdb7f25196843d9138cd805cecb1958c4320f27c3123fd6d7e98285bd59')
FRAME_INDEX=14;sys.argv=''')
sub("V5_ROOT.mkdir(exist_ok=False)","""b="p=ACCEPTED_PRIVATE;assert H(p)==ACCEPTED_V3['sourcePrivateDirectedSha256'] and p.read_bytes()==priv;del priv,lin"
n="p=ACCEPTED_PRIVATE;assert H(p)==ACCEPTED_V3['sourcePrivateDirectedSha256'] and p.read_bytes()==priv;aliasBytes,aliasStatic=aliasutil._analyze_exact(priv);assert aliasStatic['sourceSHA']=='b2168f37c7bf1c4d7509d5229d41a9a4211d892108d60567c23634ae119a2755' and aliasStatic['candidateSHA']=='93311613b762e15ee06843de3f2b90ab061501772ed8073aa67367d445828791' and aliasStatic['originalImageRows']==293 and aliasStatic['candidateImageRows']==16 and aliasStatic['textureWrapperCount']==295 and aliasStatic['sourceBINExact'] and aliasStatic['nonImageJSONExact'] and aliasStatic['materialSlotWrapperSamplerUVUnchanged'];p=out/'private-image-alias.glb';assert not p.exists();p.write_bytes(aliasBytes);assert H(p)==aliasStatic['candidateSHA'];put(out/'raw-alias-static-receipt.json',aliasStatic);del priv,lin,aliasBytes;prealias.patch_modules(base,light,prealias.source_mapping(OMR))"
assert prefix.count(b)==1;prefix=prefix.replace(b,n)
V5_ROOT.mkdir(exist_ok=False)""")
sub("cameraSaved=contract.camera(cam)","""cameraSaved=contract.camera(cam)
 assert contract.same(sourceRows,OMR['snapshotSourceRoster'])and contract.same(world,OMR['snapshotWorld']) and contract.same(cameraSaved,OMR['snapshotCamera'])
 assert len(packed)==16
 aliasProof=prealias.verify_import(source,OMR,out,aliascontract)
 assert aliasProof['actualImageCount']==16 and aliasProof['historicalImageCount']==293
 assert contract.same(contract.image_closure(source),packed)
 report.update(preimportAliasProof=aliasProof,rawAliasStaticReceiptSHA=H(out/'raw-alias-static-receipt.json'),privateAliasSourceSHA=aliasStatic['sourceSHA'],privateAliasDerivativeSHA=aliasStatic['candidateSHA'],originalSnapshotSHA=H(ORIGINAL_SNAP),originalMaterializationReceiptSHA=H(ORIGINAL_MR),normalizedHistoricalImageIdentityFingerprints=True,actualAliasImages=16,historicalImageCount=293)""")
sub("report['terminal']='MATERIALIZED_EAST34_V5_SNAPSHOT_PENDING_FRESH_REOPEN';put(out/'receipt.json',report)","assert H(ORIGINAL_SNAP)==OMR['snapshot']['sha256'] and H(ORIGINAL_MR)=='12bac38291e924b733b24c256d81a00d5d41eb85f4bb0b75025f73e346ea3e89' and H(ACCEPTED_PRIVATE)==aliasStatic['sourceSHA'];report['terminal']='MATERIALIZED_EAST34_V5_PREIMPORT_ALIAS_PENDING_FRESH_REOPEN';put(out/'receipt.json',report)")
# Generated prefix and tail AST verification before execution (actual source guards remain).
ast.parse(s);exec(compile(s,'<east34-v5-preimport-alias-materializer>','exec'),{'__name__':'__main__','__file__':str(S)})
