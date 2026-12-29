"""East34 root-only lean V4 fixed still. Uses immutable independently accepted V3 static proof, DOES NOT repeat body/near/masks.
Fresh exact reimport and all18 camera transforms, per-node geometry/materials, exact source/rig/world/settings, then one fixed still.
Both original in-process 4.5M KiB/300MiB checks retained. No measured memory improvement claimed."""
from pathlib import Path as P
import hashlib,json,sys,os
S=P('/tmp/east34-entry-source-v1');D=P('/tmp/cafe-tabletop-context-v1');old_src=D/'detail-actual-v1.py'
H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
assert H(old_src)=='58c325b4cedac089a8fb5fb6e267e3228f7e02e125641ad11b1f3b8625a52e23'
assert H(D/'detail-actual-pins.json')=='ff43e2ad8cb9206a6be75b9cef9bfdb1c88f24040795fc14439022afa9d21356'
v=sys.argv[sys.argv.index('--')+1:];assert tuple(v) in (('2',),('8',),('14',));FRAME_INDEX=int(v[0])
ACCEPTED_PATH=S/'actual-static-v3/receipt.json';ACCEPTED_MASK=S/'actual-static-v3/anchor-masks.npz';ACCEPTED_PRIVATE=S/'actual-static-v3/private-import-only.glb'
ACCEPTED_SHA=os.environ.get('EAST34_ENTRY_STATIC_SHA');assert ACCEPTED_SHA and ACCEPTED_SHA=='9d791cfb907d9266353a29b9985338c7acd9098253eff447ac9cb0c32ba37c43' and H(ACCEPTED_PATH)==ACCEPTED_SHA
ACCEPTED_V3=json.loads(ACCEPTED_PATH.read_bytes());assert ACCEPTED_V3['terminal']=='PASS_EAST34_ENTRY_ACTUAL_STATIC_ONLY' and ACCEPTED_V3['privatePrecisionA1Exact'] and set(ACCEPTED_V3['gates'])=={'body183All','near915All','sourceOwnerDistanceAll','bothClosedDoorRays','all18ActualCameraTransforms','threeActualAnchorMasks','sourceRigGeometryExact'} and all(ACCEPTED_V3['gates'].values()) and len(ACCEPTED_V3['actualSamples'])==183 and len(ACCEPTED_V3['actualOwnerWitnesses'])==33 and len(ACCEPTED_V3['cameraTransforms'])==18 and len(ACCEPTED_V3['representativeMasks'])==3 and not ACCEPTED_V3['frames']
assert H(ACCEPTED_MASK)==ACCEPTED_V3['anchorMaskSha256']=='91c16797a7ad92c3cc91a14a8caa3b36031b25af47aeabc0eb1944a951b9d5bb'
assert H(ACCEPTED_PRIVATE)==ACCEPTED_V3['sourcePrivateDirectedSha256']=='b2168f37c7bf1c4d7509d5229d41a9a4211d892108d60567c23634ae119a2755'
sys.argv=sys.argv[:sys.argv.index('--')+1]+['static']
prefix=old_src.read_text().split(" eye=Vector(pre['cameraPose']['eyeWorldM']);",1)[0]
patches=[
("mode=args[0];out=D/('detail-actual-'+mode);assert not out.exists();out.mkdir()","mode=args[0];out=S/('actual-stills-v4-lean-'+str(FRAME_INDEX));assert not out.exists();out.mkdir()"),
("report={'terminal':'HOLD_EAST34_DETAIL_'+mode.upper(),'scope':'Separate fictional tabletop detail insert of unmodified East34 B-new-court scene. Not wide, real SKU, merchandise, stock, price, installation, physical support, optical, route or full video/quality approval.','nativeMutation':False,'historicalWideSourceHOLDsRetained':True,'frames':[]}","report={'terminal':'HOLD_EAST34_ENTRY_LEAN_V4_STILL','scope':'Fresh exact historical East34 B-new-court base reimport, source and all18 camera transforms; historical immutable V3 route/owner masks are retained only as previous static proof and overlay, not repeated body/near/mask proof. Single independent actual still. No native changes, no physical passage, no optical/real site/AAA/video approval.','nativeMutation':False,'historicalWideSourceHOLDsRetained':True,'frames':[],'historicalStaticReceiptSHA':ACCEPTED_SHA,'historicalStaticMaskSHA':H(ACCEPTED_MASK),'routeBodyNearMasksRepeated':False,'memoryImprovementClaim':False}"),
("p=out/'private-import-only.glb';p.write_bytes(priv);del priv,lin","p=ACCEPTED_PRIVATE;assert H(p)==ACCEPTED_V3['sourcePrivateDirectedSha256'] and p.read_bytes()==priv;del priv,lin"),
(" def rig():return "," def rig(q=q):return ")]
for before,after in patches:assert prefix.count(before)==1;prefix=prefix.replace(before,after)
tail=r'''
 # No BVH creation, no dense image ray masks, no rerun of V3 route proof.
 import gc
 assert H(ACCEPTED_PATH)==ACCEPTED_SHA and H(ACCEPTED_MASK)==ACCEPTED_V3['anchorMaskSha256']
 assert old['sourceFingerprint']==ACCEPTED_V3['sourceFingerprint'] and old['priorContextFingerprint']==ACCEPTED_V3['priorContextFingerprint'] and old['newContextFingerprint']==ACCEPTED_V3['newContextFingerprint']
 assert srcfp==ACCEPTED_V3['combinedSourceFingerprint']=='e922a08b5cfa7d2fac70da0e155315bafd005a9c8f35e09f5b1ffa075759953f' and supp==ACCEPTED_V3['sourceSupplementalFingerprint']=='a332100ee52a11bddbb920e0a2b8522a5d8492ece4737d94b59883478d6836b3'
 assert config(scene)==ACCEPTED_V3['settings']==old['settingsTuple'] and rig()==ACCEPTED_V3['rig']==old['referenceRig']
 def tri_count(objs):
  n=0
  for ob in objs:
   if ob.type=='MESH':ob.data.calc_loop_triangles();n+=len(ob.data.loop_triangles)
  return n
 tally={'native':tri_count(imported),'oldSite':tri_count(oldsite),'court':tri_count(newsite),'total':tri_count(source),'meshObjects':sum(o.type=='MESH'for o in source)}
 assert tally==ACCEPTED_V3['actualTriangleRoster']=={'native':189990,'oldSite':90,'court':720,'total':190800,'meshObjects':987}
 assert len([o for o in scene.objects if o.type=='MESH'])==987 and len([o for o in scene.objects if o.type=='LIGHT'])==14 and all(not o.hide_render for o in source)
 assert H(S/'camera-math.json')=='c763a710f40fba476b2feee60b41d74496810b218eab86523cbcb4a0aa20df5a' and H(S/'sidecar.json')=='a4d0d171014493759189e400bd281a776d83617550733f1798feef65267b6e14' and H(S/'raw-route-proof.json')=='207babb15bfe643acf0a89c9678527ee5791b128a243bc21745daee13acbd31a'
 mathgate=jd(S/'camera-math.json');side=jd(S/'sidecar.json');assert mathgate['terminal']=='SOURCE_CAMERA_MATH_PASS_NO_PACKAGE_ADMISSION' and mathgate['poseSetSha256']=='c5a971e8115444ea35751bc13982b96b4b73a845ea0fdacf0f55692be9d9e66c' and mathgate['framesSha256']=='a643f5e4a629a06607590f57c4db73d654d59f49b6dee40173819d810094b51a'
 assert [p['index']for p in mathgate['frames']if p['firstFrameOfShot']]==[0,6,12] and side['shots'][2]['transition']=={'kind':'hard-cut','reason':'closed-door-reference','openingId':'opening-fictional-cafe-morning-light-entry'}
 cd=bpy.data.cameras.new('EAST34 entry reference');cam=bpy.data.objects.new(cd.name,cd);scene.collection.objects.link(cam);scene.camera=cam
 transforms=[]
 for p in mathgate['frames']:
  actual=adj.set_camera(scene,cam,p);transforms.append({'index':p['index'],'shot':p['shotId'],'actual':actual})
 assert transforms==ACCEPTED_V3['cameraTransforms'] and len(transforms)==18
 report.update(rawGlbSha256=H(R),privateDerivativeSha256=H(ACCEPTED_PRIVATE),privateDerivativeByteExactRebuiltAndReused=True,perNodeGeometryMaterialExact=True,perNodeTriangleRows=len(refs),perNodeLineRows=len(lines),actualTriangleRoster=tally,sourceFingerprint=old['sourceFingerprint'],priorContextFingerprint=old['priorContextFingerprint'],newContextFingerprint=old['newContextFingerprint'],combinedSourceFingerprint=srcfp,sourceSupplementalFingerprint=supp,acceptedPanePrecisionCandidateExact=True,rig=rig(),settings=config(scene),cameraTransforms=transforms,all18CameraTransformsExact=True,historicalV3StaticGates=ACCEPTED_V3['gates'],historicalV3MaskUse='historical static first-hit overlay only; no mask repeat after fresh reimport',actualFixedFrameIndex=FRAME_INDEX,actualStillAcceptedStaticVersion='actual-static-v3',actualStillStaticProofSHA=ACCEPTED_SHA,entryTransition=side['shots'][2]['transition'])
 def resource():
  v=P('/proc/meminfo').read_text().splitlines();g=P('/proc/self/status').read_text().splitlines()
  return {'MemAvailableKiB':int(next(x.split()[1]for x in v if x.startswith('MemAvailable:'))),'processRSSKiB':int(next(x.split()[1]for x in g if x.startswith('VmRSS:'))),'diskFreeBytes':shutil.disk_usage(D).free}
 report['scratchRelease']={'scope':'Python proof/import scratch only; no scene datablock deletion, no BVH rebuilt, no memory savings claim','before':resource()}
 del j,buf,mapping,refs,lines,proof0,pre,recipe,pc,ctxr;gc.collect()
 report['scratchRelease']['after']=resource()
 pose=mathgate['frames'][FRAME_INDEX];expectedCamera=transforms[FRAME_INDEX]['actual'];assert adj.set_camera(scene,cam,pose)==expectedCamera
 matrix=tuple(map(tuple,cam.matrix_world));lens=(cd.type,cd.sensor_fit,cd.lens,cd.sensor_width,cd.sensor_height,cd.clip_start,cd.clip_end)
 def guard():
  bpy.context.view_layer.update();assert base.digest(source)==srcfp and light.supplemental(source)==supp and rig()==ACCEPTED_V3['rig'] and config(scene)==ACCEPTED_V3['settings']
  assert len([o for o in scene.objects if o.type=='LIGHT'])==14 and len([o for o in scene.objects if o.type=='MESH'])==987 and all(not o.hide_render for o in source)
  assert scene.camera==cam and tuple(map(tuple,cam.matrix_world))==matrix and (cd.type,cd.sensor_fit,cd.lens,cd.sensor_width,cd.sensor_height,cd.clip_start,cd.clip_end)==lens
  assert np.max(np.abs(np.array(bg.inputs[0].default_value)-[.65,.65,.65,1]))<=1e-6 and abs(bg.inputs[1].default_value-.45)<=1e-6
  assert H(ACCEPTED_PATH)==ACCEPTED_SHA and H(ACCEPTED_MASK)==ACCEPTED_V3['anchorMaskSha256'] and H(ACCEPTED_PRIVATE)==ACCEPTED_V3['sourcePrivateDirectedSha256']
 guard();report['freshPreRenderReimportCameraRigExact']=True;report['resourceBeforeRender']=resource();put(out/'receipt.json',report);mem()
 dest=out/('anchor-%02d.png'%FRAME_INDEX);assert not dest.exists();scene.render.filepath=str(dest);t=time.monotonic();bpy.ops.render.render(write_still=True);elapsed=time.monotonic()-t
 guard();report['freshPostRenderSourceCameraRigExact']=True;report['resourceAfterRender']=resource()
 data=dest.read_bytes();decoded=adj.decode_rgb(data);assert len(decoded)==640*360*3
 report['frames'].append({'frameIndex':FRAME_INDEX,'shot':pose['shotId'],'file':dest.name,'rawSHA256':hashlib.sha256(data).hexdigest(),'decodedRgbSHA256':hashlib.sha256(decoded).hexdigest(),'bytes':len(data),'renderSeconds':elapsed,'width':640,'height':360,'samples':32,'threads':1,'cameraMathFrame':pose,'actualCamera':expectedCamera})
 for p0,h in pins.items():assert H(p0)==h
 report['terminal']='CAPTURED_EAST34_ENTRY_LEAN_V4_STILL_PENDING_INDEPENDENT_VISUAL_REVIEW'
except Exception as e:report.update(error=repr(e),traceback=traceback.format_exc(),terminal='HOLD_EAST34_ENTRY_LEAN_V4_STILL')
finally:
 if restore is not None:
  try:restore();assert base.digest(imported)==original_fp;report['privatePrecisionA1Exact']=True
  except Exception as e:report.update(rollbackError=repr(e),terminal='HOLD_EAST34_ENTRY_LEAN_V4_STILL')
put(out/'receipt.json',report);print(report['terminal'],flush=True);sys.exit(0 if report['terminal'].startswith('CAPTURED_')else 2)
'''
assert (prefix+tail).count('bpy.ops.render.render')==1 and 'sb,so,st=bvh' not in prefix+tail
exec(compile(prefix+tail,str(old_src),'exec'))
