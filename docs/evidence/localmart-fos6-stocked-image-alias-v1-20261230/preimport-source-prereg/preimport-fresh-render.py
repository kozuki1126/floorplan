"""Root-only one actual fixed material-B still, original or exact alias snapshot; no slot changes."""
from pathlib import Path as P
import sys,os,json,hashlib,importlib.util,gc,time,traceback,resource
import bpy
D=P('/tmp/fos6-stocked-alias-snapshot-v1');h=D/'preimport-contract.py';assert hashlib.sha256(h.read_bytes()).hexdigest()=='a3457ec7d658d74aabf38ad2da784cfc65280a32f6931dbe2c52aae8ef9f6d54';sp=importlib.util.spec_from_file_location('alias_contract',h);c=importlib.util.module_from_spec(sp);sp.loader.exec_module(c)
args=sys.argv[sys.argv.index('--')+1:];assert len(args)==1 and args[0]in('A0','B','A1');arm=args[0];out=c.ROOT/('render-'+arm);assert not out.exists();out.mkdir()
r={'terminal':'HOLD_FOS6_STOCKED_ALIAS_ARM_'+arm,'scope':'Single actual fixed camera from immutable original/alias B carton material scene; alias identity only, no native/stock/physical/price/whole quality claim.','arm':arm,'stage':'OPEN','frames':[]}
def put():
 p=out/'receipt.json';tmp=p.with_suffix('.tmp');assert not tmp.exists();tmp.write_text(json.dumps(r,indent=2,allow_nan=False)+'\n');tmp.replace(p)
put()
try:
 assert bpy.app.version_string=='4.3.2' and c.H(bpy.app.binary_path)=='0dfe9af0f3e67643ecf15327fa5e14e7315f61d1a81afdcafe76a71b1918e2b4'
 scene=bpy.context.scene;g0,ec,hh=c.setup(scene);r['resourceAtFreshOpen']=ec.resource(c.ROOT);put();r['resourceGateAtFreshOpen']=ec.require_resource(c.ROOT)
 m,audit,orig=c.source();mrp=c.ROOT/'materialized-alias/receipt.json';expected=os.environ.get('FOS6_ALIAS_MATERIALIZATION_SHA');assert expected and len(expected)==64 and c.H(mrp)==expected
 am=c.J(mrp);alias=c.ROOT/'materialized-alias/fos6-stocked-B-alias-only.blend'
 assert am['terminal']=='MATERIALIZED_FOS6_STOCKED_ALIAS_SNAPSHOT_PENDING_FRESH_REOPEN' and am['postSaveExact']and am['sourceBeforeAliasExact']and am['sourceGeometryRolesMaterialSlotsRigCameraExact']and am['sourceOwnerSupportProofFromV3Materializer']and am['actualSupportAndFirstHitRepeated'] and am['priorV3StaticExactExceptSourceImageNames'] and am['originalSourceMaterialSHANormalizedExact']and not am['frames']
 assert am['packedImageCountBefore']==345 and am['packedImageCountAfter']==16 and am['shaderImageNodeCountBefore']==am['shaderImageNodeCountAfter']==516 and am['preImportNeverCreated329'] and len(am['exactActualBlenderDecodeGroups'])==16
 assert alias.stat().st_size==am['snapshot']['bytes']and c.H(alias)==am['snapshot']['sha256'] and am['snapshot']['compressed'] and am['snapshot']['copySave'] and am['snapshot']['filesystemLimitEnforced']
 on=arm=='B';path=alias if on else orig;assert P(bpy.data.filepath).resolve()==path.resolve()
 names=m['sourceOwnerNames'];g=g0.groups_scene(scene,names['sourceMesh'],names['oldInnerProps']);target=set(m['targetIDs']);slots=m['targetSlots'];assert g0.exact_slots(g,target,slots,True)
 st=am['aliasStatic']if on else m['static'];expectedState=am['aliasContract']if on else m['snapshotSourceContract'];ownerMap=expectedState['sourceOwnerMap'];state=g0.capture(scene,g,target,ownerMap,hh,ec,st);assert c.same(state,expectedState)
 rows,_=c.node_roster(g);nodeExpected=am['aliasNodeRows']if on else [{**z,'image':z['image']}for z in c.node_rows(rows)]
 # Original source nodes from actual V3 closure and current alias node rows; compare sampling separately only by known canonical substitution.
 if not on:
  mp=am['originalToAliasedImageNames'];assert c.same(c.expected_node_rows(rows,mp),am['aliasNodeRows'])
 else:assert c.same(c.node_rows(rows),nodeExpected)
 assert len(rows)==516 and len(bpy.data.images)==(16 if on else 345)and state['targetMaterialSHA']==m['targetMaterialSHA']
 # Decode exactly same 16 canonical representatives in ALL arms (not all aliases, no biased prewarm).
 dc=[]
 for x in am['exactActualBlenderDecodeGroups']:
  name=x['aliasedImageName'] if on else x['canonical'];im=bpy.data.images[name];d=c.pixels_sha(im);assert d==x['actualBlenderFloatPixelsSHA']and c.same(c.metadata(im),x['actualMetadata']);dc.append([x['canonical'],d])
 assert len(dc)==16
 snapshotSHA=c.H(path);sourceMaterialSHA=state['sourceMaterialSHA'];r.update(snapshotSHA=snapshotSHA,aliasMaterializerReceiptSHA=expected,variantCartonBPreserved=True,sourceGeometryRolesRigCameraExact=True,sourceMaterialSHA=sourceMaterialSHA,sourcePackedImageCount=len(state['sourceAndPropPackedImageClosure']),shaderImageNodes=516,packedImageClosureExact=True,canonicalFloatDecode16AllArms=True,canonicalFloatDecodeSHA=c.hashlib.sha256(json.dumps(dc,sort_keys=True,separators=(',',':')).encode()).hexdigest(),sourceOwnerSupportProofFromV3Materializer=True,actualSupportFirstHitRepeated=False,staticSourceGeometrySHA=st['sourceGeometrySHA'],propGeometrySHA=st['allPropGeometrySHA'])
 def guard():
  bpy.context.view_layer.update();assert g0.exact_slots(g,target,slots,True);ss=g0.capture(scene,g,target,ownerMap,hh,ec,st);assert c.same(ss,expectedState);n,_=c.node_roster(g)
  assert c.same(c.node_rows(n),nodeExpected)and len(bpy.data.images)==(16 if on else 345) and c.H(path)==snapshotSHA and c.H(mrp)==expected
  assert c.H(orig)==am['originalSnapshotSHA']and c.H(c.BASE/'receipt.json')==am['originalMaterializationReceiptSHA']
 guard();del state,rows;gc.collect();r['resourceBeforeRender']=ec.resource(c.ROOT);put();r['resourceGateBeforeRender']=ec.require_resource(c.ROOT);r['stage']='RENDER';put()
 p=out/(arm+'.png');assert not p.exists();scene.render.filepath=str(p);t=time.monotonic();bpy.ops.render.render(write_still=True);elapsed=time.monotonic()-t;r['stage']='AFTER_RENDER';r['resourceAtRenderEnd']=ec.resource(c.ROOT);put();guard()
 r.update(terminal='CAPTURED_FOS6_STOCKED_ALIAS_ARM_PENDING_INDEPENDENT',stage='DONE',frames=[{'arm':arm,'sha256':c.H(p),'bytes':p.stat().st_size,'seconds':elapsed}],freshPostRenderExact=True,resourceAfterGuard=ec.resource(c.ROOT),internalKernelMaxRSSKiB=int(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss))
except Exception as ex:r.update(terminal='HOLD_FOS6_STOCKED_ALIAS_ARM_'+arm,stage='HOLD',error=repr(ex),traceback=traceback.format_exc(),internalKernelMaxRSSKiB=int(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss))
put();print(r['terminal'],flush=True);sys.exit(0 if r['terminal'].startswith('CAPTURED_')else 2)
