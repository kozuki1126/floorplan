"""Root-only exact pre-import private FOS6 image alias + original current 204/42 stocked B reconstruction. No render."""
import hashlib,os,ast,json
from pathlib import Path as P
D=P('/tmp/fos6-stocked-alias-snapshot-v1');F=P('/tmp/fos6-inner204-material-v1');ROOT=P('/workspace/scratch/ccdb7c42ce26/fos6-stocked-preimport-alias-v1')
assert os.environ.get('FOS6_CARTON_MATERIAL_ARM')=='static' and not ROOT.exists()
b=D/'preimport-raw-candidate/private-import-only.glb';r=D/'preimport-raw-candidate/receipt.json';assert hashlib.sha256(b.read_bytes()).hexdigest()=='3e54001211a2c0619f4c8a7239581e9a116f186cfb05dff602ba5e2d1367a125';proof=json.loads(r.read_bytes());assert proof['terminal']=='PASS_FOS6_PREIMPORT_EXACT_PRIVATE_DERIVATIVE_ONLY'and proof['sourceBINExact']and proof['nonImageJSONExact']and proof['materialSlotWrapperSamplerUVUnchanged']and proof['candidateImageRows']==16
p=F/'carton-material-actual.py';raw=p.read_bytes();assert hashlib.sha256(raw).hexdigest()=='57fb828b00eb16263474485de4287cb0553d625b98c1e16a4381d322cf36a1e0'
s=raw.decode();before='prefix=src0.split(cut)[0]';after=before+"\nneedle='bpy.ops.import_scene.gltf(filepath=str(G))';replacement=\"bpy.ops.import_scene.gltf(filepath=str(Path('/tmp/fos6-stocked-alias-snapshot-v1/preimport-raw-candidate/private-import-only.glb')))\"\nassert prefix.count(needle)==1;prefix=prefix.replace(needle,replacement)"
assert s.count(before)==1;s=s.replace(before,after);assert s.replace(after,before)==raw.decode()
a=ast.parse(s);tail=next(x.value.value for x in a.body if isinstance(x,ast.Assign)and any(isinstance(t,ast.Name)and t.id=='tail'for t in x.targets))
before="assert O==Q/('actual-'+arm)";after="assert O==Path('/workspace/scratch/ccdb7c42ce26/fos6-stocked-preimport-alias-v1/materialized-alias') and arm=='static'";assert tail.count(before)==1;tail=tail.replace(before,after)
start=" if arm=='static':res['terminal']='PASS_FOS6_CARTON_MATERIAL_ACTUAL_STATIC_ONLY'";end="except Exception as ex:";assert tail.count(start)==tail.count(end)==1
snapshot=r'''
 # Original V1 support and source/stocked first-hit geometry gates have run from unchanged raw G; only import used previously verified alias bytes.
 import importlib.util,resource,signal
 AD=Path('/tmp/fos6-stocked-alias-snapshot-v1');helper=AD/'preimport-contract.py';assert sha(helper)=='a3457ec7d658d74aabf38ad2da784cfc65280a32f6931dbe2c52aae8ef9f6d54'
 sp=importlib.util.spec_from_file_location('fos6_preimport_contract',helper);c=importlib.util.module_from_spec(sp);sp.loader.exec_module(c)
 m,audit,originalSnapshot=c.source();g0,ec,hh=c.setup(s);names={'sourceMesh':sorted(o.name for o in src),'oldInnerProps':sorted(o.name for o in old)}
 group=g0.groups_scene(s,names['sourceMesh'],names['oldInnerProps']);assert names==m['sourceOwnerNames'] and set(m['targetIDs'])==target and target_after==m['targetMaterialSHA']
 # Source has exactly the same native/owner/204 geometry, support/first hit, settings and rig. Source material raw name digest alone may differ.
 assert set(report_static)==set(m['static']) and all(c.same(report_static[k],m['static'][k])for k in report_static if k!='sourceMaterialSHA')
 originalOwnerMap=m['snapshotSourceContract']['sourceOwnerMap'];assert {o.name:owners[o]for o in src}==originalOwnerMap
 imageMap,originalByNode,nodeRows,witness=c.preimport_groups(m,audit,group)
 assert c.expected_original_mat_sig(hh,src,originalByNode)==m['static']['sourceMaterialSHA']
 assert report_static['sourceMaterialSHA']!=m['static']['sourceMaterialSHA']
 state=g0.capture(s,group,target,originalOwnerMap,hh,ec,report_static)
 original=m['snapshotSourceContract'];assert all(c.same(state[k],original[k])for k in original if k not in ('sourceMaterialSHA','sourceAndPropPackedImageClosure'))
 assert len(state['sourceAndPropPackedImageClosure'])==16 and sum(len(x['uses'])for x in state['sourceAndPropPackedImageClosure'])==516
 # V3 B carton material variant remains active exactly; alias import affects only source image identities.
 slots=m['targetSlots'];assert g0.exact_slots(group,target,slots,True)
 assert state['targetMaterialSHA']==original['targetMaterialSHA'] and len(bpy.data.images)==16
 # Save derivative-specific source material hash, exact semantic original-name digest and current actual image use/decode witnesses.
 res.update(terminal='HOLD_FOS6_STOCKED_PREIMPORT_ALIAS_MATERIALIZE',originalSnapshotSHA=c.H(originalSnapshot),originalMaterializationReceiptSHA=c.H(c.BASE/'receipt.json'),rawSourceAuditSHA=c.H(AD/'source-alias-audit.json'),preImportDerivativeSHA=c.H(AD/'preimport-raw-candidate/private-import-only.glb'),preImportDerivativeReceiptSHA=c.H(AD/'preimport-raw-candidate/receipt.json'),preImportNeverCreated329=True,priorV3StaticExactExceptSourceImageNames=True,originalSourceMaterialSHANormalizedExact=True,originalSourceMaterialSHA=m['static']['sourceMaterialSHA'],aliasOnlySourceMaterialSHAExpected=report_static['sourceMaterialSHA'],aliasStatic=report_static,aliasContract=state,aliasNodeRows=nodeRows,originalToAliasedImageNames=imageMap,exactActualBlenderDecodeGroups=witness,packedImageCountBefore=345,packedImageCountAfter=16,shaderImageNodeCountBefore=516,shaderImageNodeCountAfter=516,sourceGeometryRolesMaterialSlotsRigCameraExact=True,sourceOwnerSupportProofFromV3Materializer=True,actualSupportAndFirstHitRepeated=True,sourceBeforeAliasExact=True)
 def aliasguard():
  guard();bpy.context.view_layer.update();assert g0.exact_slots(group,target,slots,True) and len(bpy.data.images)==16
  cc=g0.capture(s,group,target,originalOwnerMap,hh,ec,report_static);assert c.same(cc,state)
  rr,_=c.node_roster(group);assert c.same(c.node_rows(rr),nodeRows)
  assert c.expected_original_mat_sig(hh,src,originalByNode)==m['static']['sourceMaterialSHA'] and c.H(originalSnapshot)==res['originalSnapshotSHA'] and c.H(c.BASE/'receipt.json')==res['originalMaterializationReceiptSHA'] and c.H(AD/'preimport-raw-candidate/private-import-only.glb')==res['preImportDerivativeSHA']
 aliasguard();res['resourceBeforeScratchRelease']=ec.resource(O.parent)
 del ts,tb,actual,supports,hist,fail,by,raw,labels,pts,nodes,actnodes,mapping;gc.collect();aliasguard();res['resourceBeforeSnapshotSave']=ec.resource(O.parent);reserve=300*1024**2;assert min(res['resourceBeforeSnapshotSave']['tmpFreeBytes'],res['resourceBeforeSnapshotSave']['stageFreeBytes'])>=reserve
 cap=min(100*1024**2,res['resourceBeforeSnapshotSave']['stageFreeBytes']-reserve);lim=resource.getrlimit(resource.RLIMIT_FSIZE)
 if lim[0]!=resource.RLIM_INFINITY:cap=min(cap,lim[0])
 if lim[1]!=resource.RLIM_INFINITY:cap=min(cap,lim[1])
 assert cap>=32*1024**2,('DISK_SNAPSHOT_HOLD',cap)
 snap=O/'fos6-stocked-B-alias-only.blend';assert not snap.exists();saveR()
 sig=signal.signal(signal.SIGXFSZ,signal.SIG_IGN);resource.setrlimit(resource.RLIMIT_FSIZE,(cap,lim[1]))
 try:bpy.ops.wm.save_as_mainfile(filepath=str(snap),check_existing=False,compress=True,copy=True)
 finally:resource.setrlimit(resource.RLIMIT_FSIZE,lim);signal.signal(signal.SIGXFSZ,sig)
 assert snap.is_file()and 0<snap.stat().st_size<=cap;aliasguard();after=ec.resource(O.parent);assert min(after['tmpFreeBytes'],after['stageFreeBytes'])>=reserve
 res.update(terminal='MATERIALIZED_FOS6_STOCKED_ALIAS_SNAPSHOT_PENDING_FRESH_REOPEN',snapshot={'file':snap.name,'bytes':snap.stat().st_size,'sha256':c.H(snap),'compressed':True,'capBytes':cap,'reserveBytes':reserve,'copySave':True,'filesystemLimitEnforced':True},resourceAfterSave=after,postSaveExact=True)
'''
tail=tail.split(start)[0]+snapshot+end+tail.split(end)[1];assert 'bpy.ops.render.render' not in tail
old="sys.exit(0 if res['terminal'].startswith(('PASS','CAPTURED'))else 2)";new="sys.exit(0 if res['terminal'].startswith('MATERIALIZED_')else 2)";assert tail.count(old)==1;tail=tail.replace(old,new)
for node in a.body:
 if isinstance(node,ast.Assign)and any(isinstance(t,ast.Name)and t.id=='tail'for t in node.targets):node.value=ast.Constant(value=tail);break
else:raise AssertionError('tail')
ROOT.mkdir(parents=True,exist_ok=False);exec(compile(ast.fix_missing_locations(a),str(p),'exec'))
