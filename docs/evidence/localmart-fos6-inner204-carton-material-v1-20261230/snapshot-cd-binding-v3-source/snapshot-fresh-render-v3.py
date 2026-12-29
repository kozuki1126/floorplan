"""Root-only FOS6 compressed scene fresh reopen; one arm, same fixed camera and exact two carton slots."""
from pathlib import Path as P
import os,sys,time,json,hashlib,importlib.util,traceback,gc
import bpy
D=P('/tmp/fos6-inner204-material-v1');ROOT=P('/workspace/scratch/ccdb7c42ce26/fos6-carton-material-snapshot-v3')
helper=D/'snapshot-contract-v3.py';assert hashlib.sha256(helper.read_bytes()).hexdigest()=='2d613d18e1a22fd4a160f22c5f40fbee00178d043c588d59b2d7fcce22d85fd1';sp=importlib.util.spec_from_file_location('fos6_snapshot_contract',helper);c=importlib.util.module_from_spec(sp);sp.loader.exec_module(c)
assert bpy.app.version_string=='4.3.2'and c.sha_file(bpy.app.binary_path)=='0dfe9af0f3e67643ecf15327fa5e14e7315f61d1a81afdcafe76a71b1918e2b4'
args=sys.argv[sys.argv.index('--')+1:];assert len(args)==1 and args[0]in('A0','B','A1');arm=args[0];out=ROOT/('actual-'+arm);assert not out.exists();out.mkdir()
r={'terminal':'HOLD_FOS6_CARTON_FRESH_REOPEN_'+arm,'scope':'Fresh immutable same B snapshot, only two carton material slots may change in memory. Exact actual static materializer support/first-hit proof retained; not repeated BVH or source import; no native/physical/stock/price/real product/video/whole quality admission.','arm':arm,'frames':[],'nativeMutation':False,'registeredInventoryMutation':False,'stockContribution':0,'priceContribution':0,'physicalSupportAdmission':False,'wholeQualityAdmission':False}
def put():
 p=out/'receipt.json';tmp=p.with_suffix('.tmp');assert not tmp.exists();tmp.write_text(json.dumps(r,indent=2,allow_nan=False,ensure_ascii=False)+'\n');tmp.replace(p)
put()
try:
 scene=bpy.context.scene;ec,hh=c.contract_helpers(scene);r['resourceAtFreshOpen']=ec.resource(ROOT);put();ec.require_resource(ROOT)
 mrp=ROOT/'materialized-scene/receipt.json';snapshot=ROOT/'materialized-scene/fos6-204-carton-B-reference.blend';expected=os.environ.get('FOS6_CARTON_MATERIALIZATION_SHA');assert expected and len(expected)==64 and c.sha_file(mrp)==expected
 mr=c.jd(mrp);assert mr['terminal']=='MATERIALIZED_FOS6_CARTON_B_SNAPSHOT_PENDING_FRESH_REOPEN' and mr['freshStaticExactToV2Hold'] and mr['priorV2HoldSHA']=='509d5103acd457146418aba470dbab85269a76eea02937ba4ca1c6f1b97d675d' and mr['actualStaticOwnerSupportGateRepeated'] and mr['liveBaselineVariantReversibleExact'] and mr['preSnapshotSourceCameraRigExact'] and mr['postSnapshotSourceCameraRigExact'] and not mr['frames']
 assert mr['snapshot']['compressed'] and mr['snapshot']['diskBacked'] and mr['snapshot']['copySave'] and mr['snapshot']['filesystemLimitEnforced'] and mr['snapshot']['reserveBytes']==300*1024**2 and 0<mr['snapshot']['bytes']<=mr['snapshot']['capBytes']<=100*1024**2 and mr['resourceAfterSnapshotSave']['stageFreeBytes']>=300*1024**2
 assert P(bpy.data.filepath).resolve()==snapshot.resolve()and snapshot.stat().st_size==mr['snapshot']['bytes']and c.sha_file(snapshot)==mr['snapshot']['sha256']
 raw=P('/tmp/localmart-fos-outer-link-v1/restore/localmart-fos6-raw-v1/B/offline-diagnostic.glb');assert c.sha_file(raw)==mr['static']['sourceRawSHA']=='e0e6c771c985589e845892a1890be1322af66cb3f22c5751eedb506c5800232d'
 assert c.sha_file(D/'static-props-receipt.json')==mr['static']['staticPlanSHA']=='a5ada1ec5891005067a2aae2fd568b32a73b7a5d56cddd1911db88e67188a1cb'and c.sha_file(D/'fixed-roi-source.json')==mr['static']['fixedROISHA']=='320e560b45addc85ce5e64c722ada05c60a166340486f70aa5442ba6df885958'
 assert mr['static']['supportWitnesses']==2040 and mr['static']['grid4Rows']==14400 and mr['static']['grid4HistoricalMismatches']==0 and mr['static']['innerProps']==204 and mr['static']['propTriangles']==4128 and mr['static']['targetCount']==42
 names=mr['sourceOwnerNames'];g=c.groups_scene(scene,names['sourceMesh'],names['oldInnerProps']);targetIDs=set(mr['targetIDs']);slots=mr['targetSlots'];expectedB=mr['snapshotSourceContract'];expectedA=mr['snapshotBaselineContract'];ownerMap=expectedB['sourceOwnerMap']
 assert c.same(c.expected_baseline(expectedB,slots,mr['static']['targetOriginalMaterialSHA']),expectedA)
 # Fully reconstruct pre-save scene contract from freshly loaded immutable B snapshot.
 mesh=c.exact_slots(g,targetIDs,slots,True);current=c.capture(scene,g,targetIDs,ownerMap,hh,ec,mr['static']);assert c.same(current,expectedB)
 r['freshLoadedBSourceRosterPackedRigExact']=True;on=arm=='B'
 if not on:
  for q in slots:mesh[q['mesh']].materials[0]=bpy.data.materials[q['original']]
 bpy.context.view_layer.update();c.exact_slots(g,targetIDs,slots,on);expectedState=expectedB if on else expectedA
 state=c.capture(scene,g,targetIDs,ownerMap,hh,ec,mr['static']);assert c.same(state,expectedState)
 if not on:assert hh['frozen_mesh_signature'](g['oldInnerProps'])==mr['static']['priorPropSignature']
 r.update(static=mr['static'],variantActive=on,targetMaterialSHA=state['targetMaterialSHA'],materializerReceiptSHA=expected,snapshotSHA=c.sha_file(snapshot),snapshotBytes=snapshot.stat().st_size,sourceOwnerRosterExact=True,sourcePackedImageClosureExact=True,sourceCameraRigExact=True,all2040SupportAnd14400FirstHitSourceGateFromMaterializer=True,actualSupportAndFirstHitRepeatedInRenderProcess=False,liveSlotChanges=0 if on else 2)
 def guard():
  bpy.context.view_layer.update();c.exact_slots(g,targetIDs,slots,on);assert c.same(c.capture(scene,g,targetIDs,ownerMap,hh,ec,mr['static']),expectedState)
  assert c.sha_file(snapshot)==mr['snapshot']['sha256'] and c.sha_file(mrp)==expected and c.sha_file(raw)==mr['static']['sourceRawSHA'] and c.sha_file(D/'fixed-roi-source.json')==mr['static']['fixedROISHA']
  if not on:assert hh['frozen_mesh_signature'](g['oldInnerProps'])==mr['static']['priorPropSignature']
 guard();r['freshPreRenderSourceCameraRigExact']=True;r['resourceBeforeScratchRelease']=ec.resource(ROOT);put()
 del current,state;gc.collect();r['resourceBeforeRender']=ec.resource(ROOT);put();r['resourceGateBeforeRender']=ec.require_resource(ROOT);put()
 p=out/(arm+'.png');assert not p.exists();scene.render.filepath=str(p);start=time.monotonic();bpy.ops.render.render(write_still=True);elapsed=time.monotonic()-start;guard()
 r.update(terminal='CAPTURED_FOS6_CARTON_FRESH_REOPEN_ARM_PENDING_INDEPENDENT',frames=[{'arm':arm,'sha256':c.sha_file(p),'bytes':p.stat().st_size,'seconds':elapsed,'preRenderMemAvailableKiB':r['resourceGateBeforeRender']['MemAvailableKiB']}],freshPostRenderSourceCameraRigExact=True,snapshotReadOnlyExact=True,resourceAfterRender=ec.resource(ROOT))
except Exception as ex:r.update(error=repr(ex),traceback=traceback.format_exc(),terminal='HOLD_FOS6_CARTON_FRESH_REOPEN_'+arm)
put();print(r['terminal'],flush=True);sys.exit(0 if r['terminal'].startswith('CAPTURED_')else 2)
