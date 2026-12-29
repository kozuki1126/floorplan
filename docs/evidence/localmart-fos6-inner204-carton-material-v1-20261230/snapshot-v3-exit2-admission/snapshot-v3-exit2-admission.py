"""Independent read-only V3 materialization audit; process exit2 not rewritten as zero."""
from pathlib import Path as P
import json,hashlib,ast,collections,copy
D=P('/tmp/fos6-inner204-material-v1');ROOT=P('/workspace/scratch/ccdb7c42ce26');V2=ROOT/'fos6-carton-material-snapshot-v2/materialized-scene/receipt.json';R=ROOT/'fos6-carton-material-snapshot-v3/materialized-scene';V3=R/'receipt.json';S=R/'fos6-204-carton-B-reference.blend';L=D/'snapshot-materialize-v3-root.log'
def H(p):
 h=hashlib.sha256()
 with p.open('rb')as f:
  for x in iter(lambda:f.read(1048576),b''):h.update(x)
 return h.hexdigest()
assert H(V2)=='509d5103acd457146418aba470dbab85269a76eea02937ba4ca1c6f1b97d675d' and H(V3)=='daf560e0ddc71838d3f67564d5c13a31c613a794500a1346b7adad6068af37d6' and H(S)=='7ba6bfc886ccb38873082a0336584c66ec91c5f7c828616594a4354e99d72f24' and H(L)=='8bf1725a183de5bf7a51497e379f1fff772c0f12bf464d53389090a1cc3db8a5'
a=json.loads(V2.read_bytes());b=json.loads(V3.read_bytes());assert a['terminal']=='HOLD_FOS6_CARTON_MATERIAL_static'and a['error']=="NameError(\"name 'cd' is not defined\")" and not a['frames']
assert b['terminal']=='MATERIALIZED_FOS6_CARTON_B_SNAPSHOT_PENDING_FRESH_REOPEN' and not b['frames'] and 'error' not in b and 'traceback' not in b
assert a['static']==b['static'] and len(b['static'])==28 and a['targetMaterialSHA']==b['targetMaterialSHA'] and not b['historicalGridMismatchRows']
assert all(b[k] for k in ('freshStaticExactToV2Hold','snapshotBVariantActive','actualStaticOwnerSupportGateRepeated','liveBaselineVariantReversibleExact','preSnapshotSourceCameraRigExact','postSnapshotSourceCameraRigExact')) and b['priorV2HoldSHA']==H(V2)
st=b['static'];assert st['sourceTriangles']==99710 and st['propTriangles']==4128 and st['innerProps']==204 and st['targetCount']==42 and st['nonTargetCount']==162 and st['supportWitnesses']==2040 and st['grid4Rows']==14400 and st['grid4HistoricalMismatches']==0
assert S.stat().st_size==b['snapshot']['bytes']==4022135 and S.is_file()and S.resolve()==S and b['snapshot']['sha256']==H(S);assert S.open('rb').read(4)==bytes.fromhex('28b52ffd')
assert all(b['snapshot'][k]for k in ('compressed','copySave','diskBacked','filesystemLimitEnforced'))and b['snapshot']['reserveBytes']==314572800 and b['snapshot']['capBytes']==104857600 and b['resourceAfterSnapshotSave']['stageFreeBytes']>=314572800 and b['resourceAfterSnapshotSave']['tmpFreeBytes']>=314572800
bc=b['snapshotSourceContract'];ac=b['snapshotBaselineContract'];assert set(bc)==set(ac) and {k for k in bc if bc[k]!=ac[k]}=={'targetMaterialSHA','roster'}
assert bc['targetMaterialSHA']==b['targetMaterialSHA'] and ac['targetMaterialSHA']==st['targetOriginalMaterialSHA']
target=set(b['targetIDs']);assert len(target)==42;slots={x['mesh']:x for x in b['targetSlots']};assert set(slots)=={'CG_ONLY_carton_slate','CG_ONLY_carton_ochre'}
expected=copy.deepcopy(bc);expected['targetMaterialSHA']=st['targetOriginalMaterialSHA'];changed=[]
for row in expected['roster']:
 if row['name'] not in target:continue
 assert row['group']=='oldInnerProps'and row['data']in slots and row['materials']==[slots[row['data']]['variant']]
 row['materials']=[slots[row['data']]['original']];changed.append(row['data'])
assert expected==ac and collections.Counter(changed)=={'CG_ONLY_carton_slate':24,'CG_ONLY_carton_ochre':18}
rosters=collections.Counter(q['group']for q in bc['roster']);assert rosters=={'sourceMesh':1018,'oldInnerProps':204,'sourceEmpties':155,'lights':15,'camera':1}
packed=bc['sourceAndPropPackedImageClosure'];assert len(packed)==345 and all(x['packedFiles']for x in packed)and sum(f['bytes']for x in packed for f in x['packedFiles'])==17241028
for k in ('sourceGeometrySHA','sourceMaterialSHA','sourceFrozenMeshSignature','allPropGeometrySHA','nonTargetMaterialSHA','rig','settings'):assert bc[k]==st[k]
assert set(bc['sourceOwnerMap'])==set(b['sourceOwnerNames']['sourceMesh'])and len(b['sourceOwnerNames']['oldInnerProps'])==204
# Source-only control-flow reconstruction; don't invoke Blender. V3 materializer replaces only static/render branch, retaining final V1 exit predicate.
src=D/'carton-material-actual.py';mat=D/'snapshot-materialize-v3.py';assert H(src)=='57fb828b00eb16263474485de4287cb0553d625b98c1e16a4381d322cf36a1e0'
raw=src.read_text();root=ast.parse(raw);tail=next(x.value.value for x in root.body if isinstance(x,ast.Assign)and any(isinstance(t,ast.Name)and t.id=='tail'for t in x.targets));end="saveR();print(res['terminal'],flush=True);sys.exit(0 if res['terminal'].startswith(('PASS','CAPTURED'))else 2)";assert tail.count(end)==1
ms=mat.read_text();assert "tail=tail.split(start)[0]+snapshot+end+tail.split(end)[1]" in ms and "end=\"except Exception as ex:\"" in ms
# The inherited final predicate occurs after except and remains intact; actual log ends with materialized terminal.
log=L.read_text();assert log.rstrip().endswith('MATERIALIZED_FOS6_CARTON_B_SNAPSHOT_PENDING_FRESH_REOPEN\nBlender 4.3.2') and 'Info: Saved "fos6-204-carton-B-reference.blend"'in log and 'Traceback (most recent call last)'not in log
code=0 if b['terminal'].startswith(('PASS','CAPTURED'))else 2;assert code==2
res={'terminal':'PROCESS_EXIT2_PRESERVED_ARTIFACT_CONTRACT_ELIGIBLE_FOR_FRESH_REOPEN_ONLY','scope':'Independent read-only materialization receipt and exact snapshot artifact audit; process status remains exit2 HOLD, not a rerender or a claim of exit0. Root may verify exact immutable snapshot via fresh reopen and all original resources/guards; no render acceptance, no whole quality/native/physical/stock/price/video approval.','rootReportedProcessExitCode':2,'inheritedExitPredicateComputedCode':code,'expectedMaterializationTerminal':b['terminal'],'processStatusHoldPreserved':True,'snapshotArtifactReadbackExact':True,'savedSnapshotStillRequiresActualFreshReopenVerification':True,'freshStaticFieldsEqualV2':28,'freshStaticTargetMaterialEqualV2':True,'sourceOwnerSupportFirstHitStatic':{'supportWitnesses':2040,'historicalGridRows':14400,'gridMismatchRows':0},'baselineOnlyDifference':{'targetMaterialSHA':True,'exact42RosterMaterialSlots':dict(collections.Counter(changed))},'rosterCounts':dict(rosters),'packedImageCount':len(packed),'packedImageBytes':17241028,'snapshot':b['snapshot'],'materializationReceiptSHA':H(V3),'rawLogSHA':H(L),'priorV2HoldSHA':H(V2),'inheritedSourceV1SHA':H(src),'materializerV3SHA':H(mat),'sourceGeometryAndCameraRigPostSaveExact':True,'noActualRender':True,'priorResourceSafetyGatesUnchanged':True}
p=D/'snapshot-v3-exit2-admission.json';assert not p.exists();p.write_text(json.dumps(res,indent=2)+'\n');print(res['terminal'],res['snapshot']['bytes'],res['snapshot']['sha256'])
