"""Root-only materialization of exact 204-stocked FOS6 carton B scene. Actual static source gate + compressed snapshot; no render."""
import hashlib,os,ast
from pathlib import Path as P
D=P('/tmp/fos6-inner204-material-v1');ROOT=P('/workspace/scratch/ccdb7c42ce26/fos6-carton-material-snapshot-v3')
assert os.environ.get('FOS6_CARTON_MATERIAL_ARM')=='static'and not ROOT.exists()
p=D/'carton-material-actual.py';raw=p.read_bytes();assert hashlib.sha256(raw).hexdigest()=='57fb828b00eb16263474485de4287cb0553d625b98c1e16a4381d322cf36a1e0'
s=raw.decode();a=ast.parse(s);tail=next(x.value.value for x in a.body if isinstance(x,ast.Assign)and any(isinstance(t,ast.Name)and t.id=='tail'for t in x.targets));old="assert O==Q/('actual-'+arm)";new="assert O==Path('/workspace/scratch/ccdb7c42ce26/fos6-carton-material-snapshot-v3/materialized-scene') and arm=='static'";assert tail.count(old)==1;tail=tail.replace(old,new)
start=" if arm=='static':res['terminal']='PASS_FOS6_CARTON_MATERIAL_ACTUAL_STATIC_ONLY'";end="except Exception as ex:"
assert tail.count(start)==tail.count(end)==1
snapshot=r'''
 # The complete original 2040 support and 14400 historical first-hit static gates ran above.
 import importlib.util,resource,signal,shutil
 V5_ROOT=O.parent;helper=Q/'snapshot-contract-v3.py';assert sha(helper)=='2d613d18e1a22fd4a160f22c5f40fbee00178d043c588d59b2d7fcce22d85fd1'
 spec=importlib.util.spec_from_file_location('fos6_snapshot_contract',helper);c0=importlib.util.module_from_spec(spec);spec.loader.exec_module(c0)
 ec,hh=c0.contract_helpers(s)
 # V2 actual failed only at helper camera-data binding; its static proof is durable and must remain exactly reproduced.
 v2HoldPath=Path('/workspace/scratch/ccdb7c42ce26/fos6-carton-material-snapshot-v2/materialized-scene/receipt.json')
 assert sha(v2HoldPath)=='509d5103acd457146418aba470dbab85269a76eea02937ba4ca1c6f1b97d675d'
 v2Hold=json.loads(v2HoldPath.read_bytes());assert v2Hold['terminal']=='HOLD_FOS6_CARTON_MATERIAL_static' and v2Hold['error']=='NameError("name \'cd\' is not defined")' and not v2Hold['frames'] and not v2Hold['historicalGridMismatchRows']
 assert c0.same(v2Hold['static'],report_static) and v2Hold['targetMaterialSHA']==target_after and v2Hold['variantActive'] is True
 res.update(priorV2HoldSHA=sha(v2HoldPath),freshStaticExactToV2Hold=True)
 names={'sourceMesh':sorted(o.name for o in src),'oldInnerProps':sorted(o.name for o in old)}
 group=c0.groups_scene(s,names['sourceMesh'],names['oldInnerProps']);rawOwnerMap={o.name:owners[o]for o in src}
 slots=[{'mesh':old_cache[('carton',mc)].name,'materialFamily':mc,'variant':variant[mc].name,'original':oldmat[mc].name}for mc in ('slate','ochre')]
 assert c0.exact_slots(group,target,slots,True)
 state=c0.capture(s,group,target,rawOwnerMap,hh,ec,report_static);assert state['targetMaterialSHA']==target_after
 baseline=c0.expected_baseline(state,slots,target_before)
 # Verify actual reversibility in the live stage, no geometry or unrelated materials changed.
 for q in slots:old_cache[('carton',q['materialFamily'])].materials[0]=oldmat[q['materialFamily']]
 bpy.context.view_layer.update();assert c0.exact_slots(group,target,slots,False)
 assert c0.same(c0.capture(s,group,target,rawOwnerMap,hh,ec,report_static),baseline)and frozen_mesh_signature(old)==old_sig
 for q in slots:old_cache[('carton',q['materialFamily'])].materials[0]=variant[q['materialFamily']]
 bpy.context.view_layer.update();guard();assert c0.same(c0.capture(s,group,target,rawOwnerMap,hh,ec,report_static),state)
 # Packed image closure and complete scene roster preserved; no hidden external texture dependency.
 assert state['sourceAndPropPackedImageClosure'] and state['targetMaterialSHA']!=baseline['targetMaterialSHA']
 res.update(terminal='HOLD_FOS6_CARTON_SNAPSHOT_MATERIALIZE',snapshotSourceContract=state,snapshotBaselineContract=baseline,targetSlots=slots,targetIDs=sorted(target),sourceOwnerNames=names,snapshotBVariantActive=True,actualStaticOwnerSupportGateRepeated=True,liveBaselineVariantReversibleExact=True,preSnapshotSourceCameraRigExact=True)
 res['resourceBeforeScratchRelease']=ec.resource(V5_ROOT)
 # Remove only temporary geometry/audit verification arrays; live scene untouched.
 del ts,tb,actual,supports,hist,fail,by,raw,labels,pts,nodes,actnodes,mapping;gc.collect();guard()
 res['resourceBeforeSnapshotSave']=ec.resource(V5_ROOT);assert min(res['resourceBeforeSnapshotSave']['tmpFreeBytes'],res['resourceBeforeSnapshotSave']['stageFreeBytes'])>=300*1024**2
 reserve=300*1024**2;cap=min(100*1024**2,res['resourceBeforeSnapshotSave']['stageFreeBytes']-reserve);oldLimit=resource.getrlimit(resource.RLIMIT_FSIZE)
 if oldLimit[0]!=resource.RLIM_INFINITY:cap=min(cap,oldLimit[0])
 if oldLimit[1]!=resource.RLIM_INFINITY:cap=min(cap,oldLimit[1])
 assert cap>=32*1024**2,('DISK_SNAPSHOT_HOLD',cap,res['resourceBeforeSnapshotSave'])
 saveR();snap=O/'fos6-204-carton-B-reference.blend';assert not snap.exists()
 oldSig=signal.signal(signal.SIGXFSZ,signal.SIG_IGN);resource.setrlimit(resource.RLIMIT_FSIZE,(cap,oldLimit[1]))
 try:bpy.ops.wm.save_as_mainfile(filepath=str(snap),check_existing=False,compress=True,copy=True)
 finally:resource.setrlimit(resource.RLIMIT_FSIZE,oldLimit);signal.signal(signal.SIGXFSZ,oldSig)
 assert snap.is_file()and snap.resolve()==snap and 0<snap.stat().st_size<=cap
 guard();assert c0.same(c0.capture(s,group,target,rawOwnerMap,hh,ec,report_static),state)
 after=ec.resource(V5_ROOT);assert min(after['tmpFreeBytes'],after['stageFreeBytes'])>=reserve
 res.update(terminal='MATERIALIZED_FOS6_CARTON_B_SNAPSHOT_PENDING_FRESH_REOPEN',snapshot={'file':snap.name,'bytes':snap.stat().st_size,'sha256':c0.sha_file(snap),'compressed':True,'copySave':True,'diskBacked':True,'filesystemLimitEnforced':True,'capBytes':cap,'reserveBytes':reserve},resourceAfterSnapshotSave=after,postSnapshotSourceCameraRigExact=True)
'''
tail=tail.split(start)[0]+snapshot+end+tail.split(end)[1];assert 'bpy.ops.render.render' not in tail
# Use immutable exact V1 wrapper prefix and historical exact light reconstruction, no outer props.
old="""tail=r'''""";assert s.count(old)==1
tree=ast.parse(s)
# The prefix and light segments are selected by V1's frozen code; only tail replaced in-memory.
for node in tree.body:
 if isinstance(node,ast.Assign)and any(isinstance(t,ast.Name)and t.id=='tail'for t in node.targets):node.value=ast.Constant(value=tail);break
else:raise AssertionError('tail')
ROOT.mkdir(parents=True,exist_ok=False)
exec(compile(ast.fix_missing_locations(tree),str(p),'exec'))
