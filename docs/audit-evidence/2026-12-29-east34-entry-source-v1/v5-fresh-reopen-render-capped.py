"""Root-only East34 V5 stage2: fresh .blend reopen, exact snapshot and source contract, one still.
No repeat of V3 body/near masks and no new design data. Both fresh in-process resource gates 4.5M/300MiB unchanged."""
from pathlib import Path as P
import os,sys,json,hashlib,time,traceback,importlib.util,gc
import bpy
S=P('/tmp/east34-entry-source-v1');D=P('/tmp/cafe-tabletop-context-v1');E=D/'east-current';V5_ROOT=P('/workspace/scratch/ccdb7c42ce26/east34-v5-snapshot')
helper=S/'v5-scene-contract.py'
assert hashlib.sha256(helper.read_bytes()).hexdigest()=='b407027746e006fd69620de9c2ab671e0e7285e178c6013952ffdc8aa5dbdb9d';sp=importlib.util.spec_from_file_location('east34_v5_contract',helper);c=importlib.util.module_from_spec(sp);sp.loader.exec_module(c)
H=c.sha_file;jd=lambda p:json.loads(P(p).read_bytes())
assert bpy.app.version_string=='4.3.2'and H(bpy.app.binary_path)=='0dfe9af0f3e67643ecf15327fa5e14e7315f61d1a81afdcafe76a71b1918e2b4'
v=sys.argv[sys.argv.index('--')+1:];assert tuple(v) in (('2',),('8',),('14',));fi=int(v[0]);out=V5_ROOT/('render-'+str(fi));assert not out.exists();out.mkdir()
report={'terminal':'HOLD_EAST34_V5_FRESH_REOPEN_STILL','scope':'Fresh saved immutable scene reopen, exact source/geometry/material/rig/world and camera equivalence, one still only; prior V3 route/body/mask proof historical, no repeated masks, no geometry/natural site/native/physical/video/AAA admission.','frames':[],'nativeMutation':False,'routeBodyNearMasksRepeated':False,'memoryImprovementClaim':False}
def put():
 p=out/'receipt.json';temp=out/'receipt.tmp';assert not temp.exists();temp.write_text(json.dumps(report,indent=2,allow_nan=False)+'\n');temp.replace(p)
put()
try:
 # Fresh process checkpoint after loading the .blend and before source inspection. No lower threshold.
 report['resourceAtFreshOpen']=c.resource(V5_ROOT);put();c.require_resource(V5_ROOT)
 acceptedPath=S/'actual-static-v3/receipt.json';maskPath=S/'actual-static-v3/anchor-masks.npz';materialPath=V5_ROOT/'materialized-scene/receipt.json';snapshot=V5_ROOT/'materialized-scene/east34-accepted-v5.blend'
 acceptedSHA=os.environ.get('EAST34_ENTRY_STATIC_SHA');materialSHA=os.environ.get('EAST34_ENTRY_V5_MATERIALIZED_SHA')
 assert acceptedSHA=='9d791cfb907d9266353a29b9985338c7acd9098253eff447ac9cb0c32ba37c43' and H(acceptedPath)==acceptedSHA and materialSHA and len(materialSHA)==64 and H(materialPath)==materialSHA
 a=jd(acceptedPath);mr=jd(materialPath);assert a['terminal']=='PASS_EAST34_ENTRY_ACTUAL_STATIC_ONLY'and all(a['gates'].values())and a['privatePrecisionA1Exact']
 assert mr['terminal']=='MATERIALIZED_EAST34_V5_SNAPSHOT_PENDING_FRESH_REOPEN'and mr['privatePrecisionA1Exact']and mr['preSaveSourceCameraRigExact']and mr['postSaveSourceCameraRigExact']and mr['perNodeGeometryMaterialExact']and mr['all18CameraTransformsExact']and not mr['frames']and mr['routeBodyNearMasksRepeated']is False
 assert mr['historicalStaticReceiptSHA']==acceptedSHA and H(maskPath)==mr['historicalStaticMaskSHA']==a['anchorMaskSha256']=='91c16797a7ad92c3cc91a14a8caa3b36031b25af47aeabc0eb1944a951b9d5bb'
 assert mr['snapshot']['compression']is True and mr['snapshot']['capBytes']<=100*1024**2 and mr['snapshot']['reserveBytes']==300*1024**2 and mr['snapshotDiskGuard']['filesystemLimitEnforced']is True and 0<mr['snapshot']['bytes']<=mr['snapshot']['capBytes'] and mr['resourceAfterSnapshotSave']['stageFreeBytes']>=300*1024**2
 assert P(bpy.data.filepath).resolve()==snapshot.resolve()and snapshot.stat().st_size==mr['snapshot']['bytes']and H(snapshot)==mr['snapshot']['sha256']
 assert H(D/'detail-actual-pins.json')=='ff43e2ad8cb9206a6be75b9cef9bfdb1c88f24040795fc14439022afa9d21356';pins=jd(D/'detail-actual-pins.json')
 for p,h in pins.items():assert H(p)==h,(p,H(p),h)
 base=c.exact_module(E/'static-bvh-probe.py',pins[str(E/'static-bvh-probe.py')]);adj=c.exact_module(E/'xfx3_adjacent23_25_diagnostic.py',pins[str(E/'xfx3_adjacent23_25_diagnostic.py')]);light=c.exact_module(E/'render-lighting-v2.py',pins[str(E/'render-lighting-v2.py')]);pf=jd(E/'source-preflight.receipt.json')
 scene=bpy.context.scene;groups=mr['snapshotSourceGroups'];g=c.grouped(scene,groups);imported=g['imported'];oldsite=g['oldSite'];newsite=g['newSite'];source=imported+oldsite+newsite;cam=g['camera'][0]
 assert len(g['camera'])==1 and scene.camera==cam and c.same(c.camera(cam),mr['snapshotCamera'])and mr['snapshotCameraFrame']==14
 tally={'native':c.tri_count(imported),'oldSite':c.tri_count(oldsite),'court':c.tri_count(newsite),'total':c.tri_count(source),'meshObjects':sum(o.type=='MESH'for o in source)}
 assert tally==mr['actualTriangleRoster']==a['actualTriangleRoster']=={'native':189990,'oldSite':90,'court':720,'total':190800,'meshObjects':987}
 assert len([o for o in scene.objects if o.type=='LIGHT'])==14 and len([o for o in scene.objects if o.type=='MESH'])==987 and all(not o.hide_render for o in source)
 sourceRows=c.roster(source,base);packed=c.image_closure(source);world=c.world(scene)
 assert c.same(sourceRows,mr['snapshotSourceRoster'])and c.same(packed,mr['snapshotPackedImageClosure'])and c.same(world,mr['snapshotWorld'])
 fp=base.digest(source);supp=light.supplemental(source);rig=c.rig(scene,groups,pf,adj,light)
 assert fp==mr['combinedSourceFingerprint']==a['combinedSourceFingerprint']and supp==mr['sourceSupplementalFingerprint']==a['sourceSupplementalFingerprint']and base.digest(imported)==mr['sourceFingerprint']==a['sourceFingerprint']and base.digest(oldsite)==mr['priorContextFingerprint']==a['priorContextFingerprint']and base.digest(newsite)==mr['newContextFingerprint']==a['newContextFingerprint']and rig==mr['rig']==a['rig']and c.config(scene)==mr['settings']==a['settings']
 assert H(S/'camera-math.json')=='c763a710f40fba476b2feee60b41d74496810b218eab86523cbcb4a0aa20df5a'and H(S/'sidecar.json')=='a4d0d171014493759189e400bd281a776d83617550733f1798feef65267b6e14'
 mathgate=jd(S/'camera-math.json');side=jd(S/'sidecar.json');assert side['shots'][2]['transition']=={'kind':'hard-cut','reason':'closed-door-reference','openingId':'opening-fictional-cafe-morning-light-entry'}
 transforms=[]
 for p in mathgate['frames']:
  actual=adj.set_camera(scene,cam,p);transforms.append({'index':p['index'],'shot':p['shotId'],'actual':actual})
 assert transforms==mr['cameraTransforms']==a['cameraTransforms']and len(transforms)==18
 pose=mathgate['frames'][fi];exp=transforms[fi]['actual'];assert adj.set_camera(scene,cam,pose)==exp
 selectedCamera=c.camera(cam);report.update(historicalStaticReceiptSHA=acceptedSHA,historicalStaticMaskSHA=H(maskPath),materializationReceiptSHA=materialSHA,snapshotSHA=H(snapshot),snapshotBytes=snapshot.stat().st_size,actualFixedFrameIndex=fi,actualTriangleRoster=tally,snapshotLoadedCamera14Exact=True,snapshotSourceOwnerRosterExact=True,snapshotPackedImageClosureExact=True,snapshotPackedImageCount=len(packed),combinedSourceFingerprint=fp,sourceSupplementalFingerprint=supp,sourceFingerprint=mr['sourceFingerprint'],priorContextFingerprint=mr['priorContextFingerprint'],newContextFingerprint=mr['newContextFingerprint'],sourcePerNodeGeometryMaterialExactFromMaterialization=True,privatePrecisionA1ExactFromMaterialization=True,loadedAcceptedPaneFingerprintExact=True,rig=rig,settings=c.config(scene),world=world,cameraTransforms=transforms,all18CameraTransformsExact=True,selectedCamera=selectedCamera,entryTransition=side['shots'][2]['transition'],freshLoadedSourceCameraRigExact=True)
 def guard():
  bpy.context.view_layer.update();assert c.grouped(scene,groups)and scene.camera==cam and c.same(c.camera(cam),selectedCamera)
  assert base.digest(source)==fp and light.supplemental(source)==supp and c.same(c.roster(source,base),sourceRows)and c.same(c.image_closure(source),packed)and c.same(c.world(scene),world)
  assert c.rig(scene,groups,pf,adj,light)==rig and c.config(scene)==a['settings']and len([o for o in scene.objects if o.type=='LIGHT'])==14 and len([o for o in scene.objects if o.type=='MESH'])==987 and all(not o.hide_render for o in source)
  assert H(snapshot)==mr['snapshot']['sha256'] and H(materialPath)==materialSHA and H(acceptedPath)==acceptedSHA and H(maskPath)==a['anchorMaskSha256']
 guard();report['freshPreRenderSourceCameraRigExact']=True;report['resourceBeforeRender']=c.resource(V5_ROOT);put()
 # Identical pre-render checkpoint. No render if fresh process doesn't recover sufficient memory.
 c.require_resource(V5_ROOT)
 dest=out/('anchor-%02d.png'%fi);assert not dest.exists();scene.render.filepath=str(dest);t=time.monotonic();bpy.ops.render.render(write_still=True);elapsed=time.monotonic()-t;guard()
 report['freshPostRenderSourceCameraRigExact']=True;report['resourceAfterRender']=c.resource(V5_ROOT)
 data=dest.read_bytes();decoded=adj.decode_rgb(data);assert len(decoded)==640*360*3
 report['frames'].append({'frameIndex':fi,'shot':pose['shotId'],'file':dest.name,'rawSHA256':H(dest),'decodedRgbSHA256':hashlib.sha256(decoded).hexdigest(),'bytes':len(data),'renderSeconds':elapsed,'width':640,'height':360,'samples':32,'threads':1,'cameraMathFrame':pose,'actualCamera':exp})
 for p,h in pins.items():assert H(p)==h
 # Fresh reopen did not apply or modify pane precision; materializer proved restoration of original live scene.
 # Saved corrected reference remains immutable before/after, so no fresh pane mutation/rollback is claimed.
 report['snapshotReadOnlyExact']=True;report['terminal']='CAPTURED_EAST34_V5_FRESH_REOPEN_STILL_PENDING_INDEPENDENT_VISUAL_REVIEW'
except Exception as e:report.update(error=repr(e),traceback=traceback.format_exc(),terminal='HOLD_EAST34_V5_FRESH_REOPEN_STILL')
put();print(report['terminal'],flush=True);sys.exit(0 if report['terminal'].startswith('CAPTURED_')else 2)
