"""Root-only East34 V5 stage 1: exact source materialization, immutable disk-backed .blend copy, no render.
Original V4 render resource HOLD retained; materialization is NOT a render or video approval."""
from pathlib import Path as P
import hashlib,json,sys,os,ast,importlib.util
S=P('/tmp/east34-entry-source-v1');D=P('/tmp/cafe-tabletop-context-v1');V5_ROOT=P('/workspace/scratch/ccdb7c42ce26/east34-v5-snapshot')
def H(p):return hashlib.sha256(P(p).read_bytes()).hexdigest()
assert sys.argv[sys.argv.index('--')+1:]==['materialize'];assert not V5_ROOT.exists()
assert H(S/'actual-stills-v4-lean.py')=='df7a0a78a45cfc59374d6c18ff713ea7d2b0a5e437ad85e79f38c7707c22da14'
assert H(S/'actual-stills-v4-lean-14/receipt.json')=='57489badb474a40b16b030a22958cfec4ab6652da83296199420542e86f00837'
v4=json.loads((S/'actual-stills-v4-lean-14/receipt.json').read_bytes());assert v4['terminal']=='HOLD_EAST34_ENTRY_LEAN_V4_STILL' and v4['freshPreRenderReimportCameraRigExact']and v4['privatePrecisionA1Exact']and v4['resourceBeforeRender']['MemAvailableKiB']==4247136 and not v4['frames']
ACCEPTED_PATH=S/'actual-static-v3/receipt.json';ACCEPTED_MASK=S/'actual-static-v3/anchor-masks.npz';ACCEPTED_PRIVATE=S/'actual-static-v3/private-import-only.glb';ACCEPTED_SHA=os.environ.get('EAST34_ENTRY_STATIC_SHA')
assert ACCEPTED_SHA=='9d791cfb907d9266353a29b9985338c7acd9098253eff447ac9cb0c32ba37c43' and H(ACCEPTED_PATH)==ACCEPTED_SHA
ACCEPTED_V3=json.loads(ACCEPTED_PATH.read_bytes());assert ACCEPTED_V3['terminal']=='PASS_EAST34_ENTRY_ACTUAL_STATIC_ONLY'and ACCEPTED_V3['privatePrecisionA1Exact']and set(ACCEPTED_V3['gates'])=={'body183All','near915All','sourceOwnerDistanceAll','bothClosedDoorRays','all18ActualCameraTransforms','threeActualAnchorMasks','sourceRigGeometryExact'} and all(ACCEPTED_V3['gates'].values()) and not ACCEPTED_V3['frames']
assert H(ACCEPTED_MASK)==ACCEPTED_V3['anchorMaskSha256']=='91c16797a7ad92c3cc91a14a8caa3b36031b25af47aeabc0eb1944a951b9d5bb' and H(ACCEPTED_PRIVATE)==ACCEPTED_V3['sourcePrivateDirectedSha256']=='b2168f37c7bf1c4d7509d5229d41a9a4211d892108d60567c23634ae119a2755'
old_src=D/'detail-actual-v1.py';assert H(old_src)=='58c325b4cedac089a8fb5fb6e267e3228f7e02e125641ad11b1f3b8625a52e23'and H(D/'detail-actual-pins.json')=='ff43e2ad8cb9206a6be75b9cef9bfdb1c88f24040795fc14439022afa9d21356'
helper=S/'v5-scene-contract.py';assert H(helper)=='b407027746e006fd69620de9c2ab671e0e7285e178c6013952ffdc8aa5dbdb9d'
sp=importlib.util.spec_from_file_location('east34_v5_contract',helper);contract=importlib.util.module_from_spec(sp);sp.loader.exec_module(contract)
FRAME_INDEX=14;sys.argv=sys.argv[:sys.argv.index('--')+1]+['static']
v4source=ast.parse((S/'actual-stills-v4-lean.py').read_text());patches=ast.literal_eval(next(t for t in v4source.body if isinstance(t,ast.Assign)and any(isinstance(k,ast.Name)and k.id=='patches'for k in t.targets)).value)
prefix=old_src.read_text().split(" eye=Vector(pre['cameraPose']['eyeWorldM']);",1)[0]
for before,after in patches:assert prefix.count(before)==1;prefix=prefix.replace(before,after)
before="out=S/('actual-stills-v4-lean-'+str(FRAME_INDEX))";after="out=V5_ROOT/'materialized-scene'";assert prefix.count(before)==1;prefix=prefix.replace(before,after)
V5_ROOT.mkdir(exist_ok=False)
tail=r'''
 import gc
 report.update(terminal='HOLD_EAST34_V5_MATERIALIZATION',scope='Exact fresh East34 source reimport and immutable disk-backed .blend materialization only. Historical V3 route/masks not repeated. No render, no video, no native mutation; no measured memory benefit.',priorV4ResourceHoldSHA='57489badb474a40b16b030a22958cfec4ab6652da83296199420542e86f00837',priorV4MemAvailableKiB=4247136)
 assert contract.same(tally if 'tally'in globals() else {'native':contract.tri_count(imported),'oldSite':contract.tri_count(oldsite),'court':contract.tri_count(newsite),'total':contract.tri_count(source),'meshObjects':sum(o.type=='MESH'for o in source)},ACCEPTED_V3['actualTriangleRoster'])
 assert srcfp==ACCEPTED_V3['combinedSourceFingerprint'] and supp==ACCEPTED_V3['sourceSupplementalFingerprint'] and rig()==ACCEPTED_V3['rig'] and config(scene)==ACCEPTED_V3['settings']
 assert H(S/'camera-math.json')=='c763a710f40fba476b2feee60b41d74496810b218eab86523cbcb4a0aa20df5a'and H(S/'sidecar.json')=='a4d0d171014493759189e400bd281a776d83617550733f1798feef65267b6e14'
 mathgate=jd(S/'camera-math.json');side=jd(S/'sidecar.json');assert side['shots'][2]['transition']=={'kind':'hard-cut','reason':'closed-door-reference','openingId':'opening-fictional-cafe-morning-light-entry'}
 cd=bpy.data.cameras.new('EAST34 entry reference');cam=bpy.data.objects.new(cd.name,cd);scene.collection.objects.link(cam);scene.camera=cam
 transforms=[]
 for p in mathgate['frames']:
  actual=adj.set_camera(scene,cam,p);transforms.append({'index':p['index'],'shot':p['shotId'],'actual':actual})
 assert transforms==ACCEPTED_V3['cameraTransforms'] and len(transforms)==18
 assert adj.set_camera(scene,cam,mathgate['frames'][14])==transforms[14]['actual']
 groups={'imported':[o.name for o in imported],'oldSite':[o.name for o in oldsite],'newSite':[o.name for o in newsite],'oldLights':[o.name for o in lights],'proxies':[o.name for o in proxies],'addedLights':[o.name for o in added],'camera':[cam.name]}
 assert contract.grouped(scene,groups)
 sourceRows=contract.roster(source,base);packed=contract.image_closure(source);world=contract.world(scene);rigRows=contract.rig(scene,groups,pf,adj,light);assert rigRows==ACCEPTED_V3['rig'] and contract.config(scene)==ACCEPTED_V3['settings']
 cameraSaved=contract.camera(cam)
 report.update(historicalStaticReceiptSHA=ACCEPTED_SHA,historicalStaticMaskSHA=H(ACCEPTED_MASK),routeBodyNearMasksRepeated=False,perNodeGeometryMaterialExact=True,perNodeTriangleRows=len(refs),perNodeLineRows=len(lines),privateDerivativeByteExactRebuiltAndReused=True,privateDerivativeSha256=H(ACCEPTED_PRIVATE),actualTriangleRoster=ACCEPTED_V3['actualTriangleRoster'],sourceFingerprint=old['sourceFingerprint'],priorContextFingerprint=old['priorContextFingerprint'],newContextFingerprint=old['newContextFingerprint'],combinedSourceFingerprint=srcfp,sourceSupplementalFingerprint=supp,acceptedPanePrecisionCandidateExact=True,rig=rigRows,settings=contract.config(scene),cameraTransforms=transforms,all18CameraTransformsExact=True,snapshotSourceGroups=groups,snapshotSourceRoster=sourceRows,snapshotPackedImageClosure=packed,snapshotWorld=world,snapshotCamera=cameraSaved,snapshotCameraFrame=14,entryTransition=side['shots'][2]['transition'])
 def guard():
  bpy.context.view_layer.update()
  assert base.digest(source)==srcfp and light.supplemental(source)==supp and contract.same(contract.roster(source,base),sourceRows)and contract.same(contract.image_closure(source),packed)
  assert contract.rig(scene,groups,pf,adj,light)==rigRows and contract.config(scene)==ACCEPTED_V3['settings'] and contract.same(contract.world(scene),world)and contract.same(contract.camera(cam),cameraSaved)and scene.camera==cam
  assert contract.grouped(scene,groups) and H(ACCEPTED_PATH)==ACCEPTED_SHA and H(ACCEPTED_MASK)==ACCEPTED_V3['anchorMaskSha256'] and H(ACCEPTED_PRIVATE)==ACCEPTED_V3['sourcePrivateDirectedSha256']
 guard();report['preSaveSourceCameraRigExact']=True;report['resourceBeforeScratchRelease']=contract.resource(V5_ROOT)
 del j,buf,mapping,refs,lines,proof0,pre,recipe,pc,ctxr;gc.collect();report['resourceBeforeSnapshotSave']=contract.resource(V5_ROOT)
 # Saving is not rendering. The original render-specific second 4.5M threshold remains in the separate reopen stage.
 assert min(report['resourceBeforeSnapshotSave']['tmpFreeBytes'],report['resourceBeforeSnapshotSave']['stageFreeBytes'])>=300*1024**2
 # Compressed .blend on disk only, strict filesystem limit protects reserve even if size estimate fails.
 import resource,signal
 disk=contract.resource(V5_ROOT);reserve=300*1024**2;rawCap=min(100*1024**2,disk['stageFreeBytes']-reserve)
 oldLimit=resource.getrlimit(resource.RLIMIT_FSIZE);cap=rawCap if oldLimit[0]==resource.RLIM_INFINITY else min(rawCap,oldLimit[0])
 if oldLimit[1]!=resource.RLIM_INFINITY:cap=min(cap,oldLimit[1])
 assert cap>=32*1024**2,('DISK_SNAPSHOT_HOLD',disk,cap)
 report['snapshotDiskGuard']={'reserveBytes':reserve,'capBytes':cap,'compressed':True,'estimatedBytesNotMeasured':True,'packedImageTotalBytes':sum(f['bytes']for im in packed for f in im['packedFiles']),'rawDerivativeBytes':ACCEPTED_PRIVATE.stat().st_size,'filesystemLimitEnforced':True}
 snapshot=out/'east34-accepted-v5.blend';assert not snapshot.exists();put(out/'receipt.json',report)
 oldSig=signal.signal(signal.SIGXFSZ,signal.SIG_IGN);resource.setrlimit(resource.RLIMIT_FSIZE,(cap,oldLimit[1]))
 try:bpy.ops.wm.save_as_mainfile(filepath=str(snapshot),check_existing=False,compress=True,copy=True)
 finally:resource.setrlimit(resource.RLIMIT_FSIZE,oldLimit);signal.signal(signal.SIGXFSZ,oldSig)
 assert snapshot.is_file()and 0<snapshot.stat().st_size<=cap;guard()
 afterSave=contract.resource(V5_ROOT);assert min(afterSave['tmpFreeBytes'],afterSave['stageFreeBytes'])>=reserve,('DISK_RESERVE_HOLD',afterSave)
 report['snapshot']={'file':snapshot.name,'bytes':snapshot.stat().st_size,'sha256':contract.sha_file(snapshot),'compression':True,'diskBacked':True,'copySave':True,'capBytes':cap,'reserveBytes':reserve};report['postSaveSourceCameraRigExact']=True;report['resourceAfterSnapshotSave']=afterSave
 for p0,h in pins.items():assert H(p0)==h
 report['terminal']='MATERIALIZED_EAST34_V5_SNAPSHOT_PENDING_FRESH_REOPEN';put(out/'receipt.json',report)
except Exception as e:report.update(error=repr(e),traceback=traceback.format_exc(),terminal='HOLD_EAST34_V5_MATERIALIZATION')
finally:
 if restore is not None:
  try:restore();assert base.digest(imported)==original_fp;report['privatePrecisionA1Exact']=True
  except Exception as e:report.update(rollbackError=repr(e),terminal='HOLD_EAST34_V5_MATERIALIZATION')
put(out/'receipt.json',report);print(report['terminal'],flush=True);sys.exit(0 if report['terminal'].startswith('MATERIALIZED_')else 2)
'''
assert 'bpy.ops.render.render' not in prefix+tail
exec(compile(prefix+tail,str(old_src),'exec'))
