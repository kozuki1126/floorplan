"""Root-only fresh seat0 B snapshot render, exact materialized candidate and base V5 source.
Single frame14 fixed camera/rig. No new design, no current physical access, no repeated route/body/mask proof.
Both fresh 4.5M KiB/300MiB checkpoints preserved; no render on HOLD."""
from pathlib import Path as P
import os,sys,json,hashlib,time,traceback,importlib.util,gc
import bpy,numpy as np
from mathutils import Vector
S=P('/tmp/east34-entry-source-v1');D=P('/tmp/cafe-tabletop-context-v1');E=D/'east-current';V5_ROOT=P('/workspace/scratch/ccdb7c42ce26/east34-v5-snapshot');B_ROOT=P('/workspace/scratch/ccdb7c42ce26/east34-seat0-cg-delta-v1')
helper=S/'v5-scene-contract.py';assert hashlib.sha256(helper.read_bytes()).hexdigest()=='b407027746e006fd69620de9c2ab671e0e7285e178c6013952ffdc8aa5dbdb9d';sp=importlib.util.spec_from_file_location('east34_seat0_contract',helper);c=importlib.util.module_from_spec(sp);sp.loader.exec_module(c)
H=c.sha_file;jd=lambda p:json.loads(P(p).read_bytes())
assert bpy.app.version_string=='4.3.2'and H(bpy.app.binary_path)=='0dfe9af0f3e67643ecf15327fa5e14e7315f61d1a81afdcafe76a71b1918e2b4'
assert sys.argv[sys.argv.index('--')+1:]==['B'];out=B_ROOT/'render-B';assert not out.exists();out.mkdir()
report={'terminal':'HOLD_EAST34_SEAT0_CG_B_FRESH_STILL','scope':'One seat0 four-prop CG-only tabletop delta, fresh B snapshot read-only after candidate support/owner/route static PASS. No repeated new route/mask proof in fresh B renderer. Same camera14/rig/native scene, no stock/native/price/physical support/whole quality/video admission.','frames':[],'nativeMutation':False,'routeBodyNearMasksRepeated':False}
def put():
 p=out/'receipt.json';tmp=out/'receipt.tmp';assert not tmp.exists();tmp.write_text(json.dumps(report,indent=2,allow_nan=False)+'\n');tmp.replace(p)
put()
try:
 report['resourceAtFreshOpen']=c.resource(B_ROOT);put();c.require_resource(B_ROOT)
 acceptedPath=S/'actual-static-v3/receipt.json';maskPath=S/'actual-static-v3/anchor-masks.npz';materialPath=V5_ROOT/'materialized-scene/receipt.json';snapshot=V5_ROOT/'materialized-scene/east34-accepted-v5.blend';bmat=B_ROOT/'materialized-B/receipt.json';bsnapshot=bmat.parent/'seat0-B-accepted.blend';bmask=bmat.parent/'seat0-actual-owner-masks.npz'
 acceptedSHA=os.environ.get('EAST34_ENTRY_STATIC_SHA');materialSHA=os.environ.get('EAST34_ENTRY_V5_MATERIALIZED_SHA');bSHA=os.environ.get('EAST34_SEAT0_B_MATERIALIZED_SHA')
 assert acceptedSHA=='9d791cfb907d9266353a29b9985338c7acd9098253eff447ac9cb0c32ba37c43' and H(acceptedPath)==acceptedSHA and materialSHA=='12bac38291e924b733b24c256d81a00d5d41eb85f4bb0b75025f73e346ea3e89' and H(materialPath)==materialSHA and bSHA and len(bSHA)==64 and H(bmat)==bSHA
 a=jd(acceptedPath);mr=jd(materialPath);bm=jd(bmat);assert a['terminal']=='PASS_EAST34_ENTRY_ACTUAL_STATIC_ONLY'and all(a['gates'].values())and a['privatePrecisionA1Exact']
 assert mr['terminal']=='MATERIALIZED_EAST34_V5_SNAPSHOT_PENDING_FRESH_REOPEN'and mr['privatePrecisionA1Exact']and mr['preSaveSourceCameraRigExact']and mr['postSaveSourceCameraRigExact']
 assert bm['terminal']=='MATERIALIZED_EAST34_SEAT0_CG_B_STATIC_PASS_PENDING_FRESH_CAUSAL_STILLS'and bm['baseCandidatePreSaveExact']and bm['baseCandidatePostSaveExact']and bm['snapshotReadOnlyBaseExact']and all(bm['actualLocalStaticGates'].values())and not bm['frames']
 assert set(bm['actualLocalStaticGates'])=={'support9','volumeOverlap0','coplanarTableContactOnly','exactHistoricalBaseMask','sameTableOnly','hostRetain90','frameMargin12','newMin100','trayMin30','saucerMin10','cupMin20','napkinMin8','candidateBody183Near915','candidate33PriorWitnessesRetained','candidateBothClosedDoorRaysRetained'}
 assert bm['historicalStaticReceiptSHA']==acceptedSHA and bm['materializationReceiptSHA']==materialSHA and H(maskPath)==a['anchorMaskSha256']==bm['historicalStaticMaskSHA'] and H(bmask)==bm['candidateMaskSHA']
 assert H(snapshot)==mr['snapshot']['sha256']==bm['snapshotSHA']=='07b935657149c55cb247a61aa0218014f8c4ccbd3c070c572bbf1bfaf33176d3' and P(bpy.data.filepath).resolve()==bsnapshot.resolve() and H(bsnapshot)==bm['candidateSnapshot']['sha256']and bsnapshot.stat().st_size==bm['candidateSnapshot']['bytes']and bm['candidateSnapshot']['compression']and bm['candidateSnapshot']['bytes']<=bm['candidateSnapshot']['capBytes']<=100*1024**2 and bm['candidateSnapshot']['reserveBytes']==300*1024**2
 assert bm['candidateSnapshot']['diskBacked'] if 'diskBacked'in bm['candidateSnapshot'] else bsnapshot.is_relative_to(B_ROOT)
 delta=S/'seat0-cg-only-source-delta-v1.json';recipePath=D/'fictional-tabletop-recipe.json';assert H(delta)==bm['candidateDeltaSha256']=='927ea2be95c7e32a1670ba8e1b01a7688af10e2c2b54cc1cd6968154b5e818ff' and H(recipePath)==bm['candidateRecipeSha256']=='08d0c77383d8dcd6d9d054c28a183628cce491eabc6d6f9490922cf9e7ec16f4'
 ds=jd(delta);recipe=jd(recipePath);center=Vector(ds['placement']['transformBlenderM']['translation']);target=ds['host']['id']
 base14=V5_ROOT/'render-14/receipt.json';image14=V5_ROOT/'render-14/anchor-14.png';assert H(base14)=='ba75cd902e037938fa7dcc9904fc4b699d709f77b1069b0c2b74629bb3cca5d6'and H(image14)=='bed7f5ac9559a9ae484f9446ed02a110ce02ae27395e258714156d59862400b6'
 assert H(D/'detail-actual-pins.json')=='ff43e2ad8cb9206a6be75b9cef9bfdb1c88f24040795fc14439022afa9d21356';pins=jd(D/'detail-actual-pins.json')
 for p,h in pins.items():assert H(p)==h
 base=c.exact_module(E/'static-bvh-probe.py',pins[str(E/'static-bvh-probe.py')]);adj=c.exact_module(E/'xfx3_adjacent23_25_diagnostic.py',pins[str(E/'xfx3_adjacent23_25_diagnostic.py')]);light=c.exact_module(E/'render-lighting-v2.py',pins[str(E/'render-lighting-v2.py')]);pf=jd(E/'source-preflight.receipt.json')
 scene=bpy.context.scene;groups=mr['snapshotSourceGroups'];bGroups=bm['candidateGroups'];assert {k:v for k,v in bGroups.items()if k!='seat0CGProps'}==groups;g=c.grouped(scene,bGroups);source=g['imported']+g['oldSite']+g['newSite'];props=g['seat0CGProps'];cam=g['camera'][0]
 assert scene.camera==cam and c.same(c.camera(cam),mr['snapshotCamera'])and len(props)==4 and len([o for o in scene.objects if o.type=='MESH'])==991 and len([o for o in scene.objects if o.type=='LIGHT'])==14 and c.tri_count(source)==190800 and c.tri_count(props)==1344
 sourceRows=c.roster(source,base);packed=c.image_closure(source);world=c.world(scene);fp=base.digest(source);supp=light.supplemental(source);rig=c.rig(scene,groups,pf,adj,light)
 assert c.same(sourceRows,mr['snapshotSourceRoster'])and c.same(packed,mr['snapshotPackedImageClosure'])and c.same(world,mr['snapshotWorld'])and fp==a['combinedSourceFingerprint']==bm['combinedSourceFingerprint'] and supp==a['sourceSupplementalFingerprint']==bm['sourceSupplementalFingerprint']and base.digest(g['imported'])==a['sourceFingerprint']and base.digest(g['oldSite'])==a['priorContextFingerprint']and base.digest(g['newSite'])==a['newContextFingerprint']and rig==a['rig']==bm['rig']and c.config(scene)==a['settings']==bm['settings']
 candfp=base.digest(props);candsupp=light.supplemental(props);candrows=c.roster(props,base);assert candfp==bm['candidateFingerprint']and candsupp==bm['candidateSupplementalFingerprint']and c.same(candrows,bm['candidateSourceRoster'])and c.image_closure(props)==[]
 lin=lambda z:z/12.92 if z<=.04045 else ((z+.055)/1.055)**2.4
 for o,q in zip(props,recipe['props']):
  assert o['cgOnlyTabletopRole']==q['name']and o['referenceHostId']==target and o.get('presentationContextOnly')is True
  v=np.array([list(o.matrix_world@x.co)for x in o.data.vertices]);expect=np.asarray(q['verticesLocalM'])+np.asarray(center);o.data.calc_loop_triangles();assert np.max(abs(v-expect))<=2e-6 and [list(t.vertices)for t in o.data.loop_triangles]==q['faces']
  bs=o.data.materials[0].node_tree.nodes.get('Principled BSDF');q0=q['material'];assert max(abs(bs.inputs['Base Color'].default_value[k]-lin(int(q0['sRGB'][1+k*2:3+k*2],16)/255))for k in range(3))<1e-6 and abs(bs.inputs['Roughness'].default_value-q0['roughness'])<1e-6 and abs(bs.inputs['Metallic'].default_value-q0['metallic'])<1e-6
 assert H(S/'camera-math.json')=='c763a710f40fba476b2feee60b41d74496810b218eab86523cbcb4a0aa20df5a'
 mathgate=jd(S/'camera-math.json');transforms=[]
 for p in mathgate['frames']:
  actual=adj.set_camera(scene,cam,p);transforms.append({'index':p['index'],'shot':p['shotId'],'actual':actual})
 assert transforms==a['cameraTransforms']==mr['cameraTransforms']==bm['cameraTransforms'] and len(transforms)==18
 pose=mathgate['frames'][14];exp=transforms[14]['actual'];assert adj.set_camera(scene,cam,pose)==exp;selected=c.camera(cam)
 report.update(historicalStaticReceiptSHA=acceptedSHA,historicalStaticMaskSHA=H(maskPath),baseMaterializationReceiptSHA=materialSHA,baseSnapshotSHA=H(snapshot),candidateMaterializationReceiptSHA=bSHA,candidateSnapshotSHA=H(bsnapshot),candidateMaskSHA=H(bmask),candidateDeltaSHA=H(delta),candidateRecipeSHA=H(recipePath),candidateFingerprint=candfp,candidateSupplementalFingerprint=candsupp,combinedSourceFingerprint=fp,sourceSupplementalFingerprint=supp,sourceRigExact=True,rig=rig,settings=c.config(scene),all18CameraTransformsExact=True,actualCamera=exp,materializedCandidateStaticGates=bm['actualLocalStaticGates'],baseSnapshotReadOnlyExact=True,sourcePaneRollbackExactFromBaseMaterialization=True,acceptedCandidateGeometryMaterialReopenedExact=True,actualBaseGeometryRosterExact=True)
 def guard():
  bpy.context.view_layer.update();assert c.grouped(scene,bGroups)and scene.camera==cam and c.same(c.camera(cam),selected)
  assert base.digest(source)==fp and light.supplemental(source)==supp and c.same(c.roster(source,base),sourceRows)and c.same(c.image_closure(source),packed)and c.same(c.world(scene),world)and c.rig(scene,groups,pf,adj,light)==rig and c.config(scene)==a['settings']
  assert base.digest(props)==candfp and light.supplemental(props)==candsupp and c.same(c.roster(props,base),candrows)and c.image_closure(props)==[]and c.tri_count(source+props)==192144 and len([o for o in scene.objects if o.type=='MESH'])==991 and len([o for o in scene.objects if o.type=='LIGHT'])==14 and all(not o.hide_render for o in source+props)
  assert H(snapshot)==mr['snapshot']['sha256']and H(bsnapshot)==bm['candidateSnapshot']['sha256']and H(bmat)==bSHA and H(materialPath)==materialSHA and H(acceptedPath)==acceptedSHA and H(maskPath)==a['anchorMaskSha256']and H(bmask)==bm['candidateMaskSHA']
 guard();report['freshPreRenderSourceCandidateCameraRigExact']=True;gc.collect();report['resourceBeforeRender']=c.resource(B_ROOT);put();c.require_resource(B_ROOT)
 dest=out/'seat0-B-14.png';assert not dest.exists();scene.render.filepath=str(dest);t=time.monotonic();bpy.ops.render.render(write_still=True);dt=time.monotonic()-t;guard();report['freshPostRenderSourceCandidateCameraRigExact']=True;report['resourceAfterRender']=c.resource(B_ROOT)
 raw=dest.read_bytes();rgb=adj.decode_rgb(raw);assert len(rgb)==640*360*3;report['frames'].append({'arm':'B','frameIndex':14,'file':dest.name,'rawSHA256':H(dest),'decodedRgbSHA256':hashlib.sha256(rgb).hexdigest(),'bytes':len(raw),'seconds':dt,'width':640,'height':360,'samples':32,'threads':1,'actualCamera':exp})
 for p,h in pins.items():assert H(p)==h
 report['bothSnapshotsReadOnlyExact']=True;report['terminal']='CAPTURED_EAST34_SEAT0_CG_B_PENDING_A0_A1_INDEPENDENT_VISUAL'
except Exception as e:report.update(error=repr(e),traceback=traceback.format_exc(),terminal='HOLD_EAST34_SEAT0_CG_B_FRESH_STILL')
put();print(report['terminal'],flush=True);sys.exit(0 if report['terminal'].startswith('CAPTURED_')else 2)
