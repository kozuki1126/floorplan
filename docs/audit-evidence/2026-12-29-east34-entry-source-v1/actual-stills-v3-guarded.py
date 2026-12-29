"""Root-only fixed East34 prospective anchor stills after separate actual-static-v3 COMPLETE PASS only.
Reconstructs and repeats complete static proof; source geometry/light/camera/panes untouched.
No video/interpolation/audio. Exits HOLD before render if accepted proof/source/masks differ."""
import sys,hashlib,json,os
from pathlib import Path as P
S=P('/tmp/east34-entry-source-v1');src=S/'actual-static-v2.py'
assert hashlib.sha256(src.read_bytes()).hexdigest()=='f7dc0ff4fcd5747f4e6f547409cad2df997b13a419a7532c64257f25521c3c6d'
v=sys.argv[sys.argv.index('--')+1:];assert v and tuple(v) in (('2',),('8',),('14',),('2','8','14'))
REQUESTED_STILLS=[int(k) for k in v];RUN_ID='actual-stills-v3-guarded-'+'-'.join(v)
permit_sha=os.environ.get('EAST34_ENTRY_STATIC_SHA')
assert permit_sha and len(permit_sha)==64
accepted=S/'actual-static-v3/receipt.json';assert hashlib.sha256(accepted.read_bytes()).hexdigest()==permit_sha
a=json.loads(accepted.read_bytes());assert a['terminal']=='PASS_EAST34_ENTRY_ACTUAL_STATIC_ONLY' and a['privatePrecisionA1Exact'] and a['gates'].get('sourceRigGeometryExact')is True and set(a['gates'])=={'body183All','near915All','sourceOwnerDistanceAll','bothClosedDoorRays','all18ActualCameraTransforms','threeActualAnchorMasks','sourceRigGeometryExact'} and all(a['gates'].values()) and len(a['actualSamples'])==183 and len(a['cameraTransforms'])==18 and len(a['representativeMasks'])==3 and not a['frames']
# Alias the exact same CLI source to static, only fresh output and an authorized append before static terminal.
sys.argv=sys.argv[:sys.argv.index('--')+1]+['static']
raw=src.read_text()
before="out=S/'actual-static-v2'"
after="out=S/RUN_ID"
assert raw.count(before)==1;raw=raw.replace(before,after)
before=" report['terminal']='PASS_EAST34_ENTRY_ACTUAL_STATIC_ONLY'"
after=r''' # Separate actual accepted static and complete repeat must be semantically identical.
 import gc
 accept=jd(accepted);assert accept['terminal']=='PASS_EAST34_ENTRY_ACTUAL_STATIC_ONLY' and accept['gates'].get('sourceRigGeometryExact')is True and H(accepted)==permit_sha
 chk=json.loads(json.dumps(report));expected=dict(accept);assert expected.pop('privatePrecisionA1Exact')is True
 assert expected['terminal']=='PASS_EAST34_ENTRY_ACTUAL_STATIC_ONLY';expected['terminal']='HOLD_EAST34_ENTRY_ACTUAL_STATIC_ONLY'
 assert chk==expected,('accepted static proof semantic exact',[k for k in chk if chk.get(k)!=expected.get(k)])
 assert H(out/'anchor-masks.npz')==accept['anchorMaskSha256']==H(S/'actual-static-v3/anchor-masks.npz')
 z0=np.load(S/'actual-static-v3/anchor-masks.npz',allow_pickle=False);z1=np.load(out/'anchor-masks.npz',allow_pickle=False)
 assert set(z0.files)==set(z1.files)and all(np.array_equal(z0[k],z1[k])for k in z0.files)
 z0.close();z1.close()
 # Preserve accepted raw receipt and repeated static fields before adding independent actual image receipts.
 report['actualStillStaticProofSHA']=permit_sha
 report['actualStillAcceptedStaticVersion']='actual-static-v3'
 report['actualStillRequest']=REQUESTED_STILLS
 report['terminal']='HOLD_EAST34_ENTRY_ANCHOR_STILL_CAPTURE'
 put(out/'receipt.json',report)
 # Release analysis-only scratch (no source objects/materials/camera changes) before resource gate.
 del sb,so,st,triangleCodes,masks,features,arr,feat,objectCodes,mapping;gc.collect()
 def guard(matrix,lens):
  bpy.context.view_layer.update();assert base.digest(source)==srcfp and light.supplemental(source)==supp and rig()==old['referenceRig'] and config(scene)==old['settingsTuple']
  assert len([o for o in scene.objects if o.type=='LIGHT'])==14 and len([o for o in scene.objects if o.type=='MESH'])==987 and all(not o.hide_render for o in source)
  assert scene.camera==cam and tuple(map(tuple,cam.matrix_world))==matrix and (cd.type,cd.sensor_fit,cd.lens,cd.sensor_width,cd.sensor_height,cd.clip_start,cd.clip_end)==lens
  assert np.max(np.abs(np.array(bg.inputs[0].default_value)-[.65,.65,.65,1]))<=1e-6 and abs(bg.inputs[1].default_value-.45)<=1e-6
 for fi in REQUESTED_STILLS:
  assert fi in (2,8,14)
  p=mathGate['frames'][fi];exp=next(q['actual']for q in report['cameraTransforms']if q['index']==fi);assert adj.set_camera(scene,cam,p)==exp
  matrix=tuple(map(tuple,cam.matrix_world));lens=(cd.type,cd.sensor_fit,cd.lens,cd.sensor_width,cd.sensor_height,cd.clip_start,cd.clip_end);guard(matrix,lens);mem()
  dest=out/('anchor-%02d.png'%fi);assert not dest.exists();scene.render.filepath=str(dest);t=time.monotonic();bpy.ops.render.render(write_still=True);elapsed=time.monotonic()-t;guard(matrix,lens)
  data=dest.read_bytes();decoded=adj.decode_rgb(data);assert len(decoded)==640*360*3
  report['frames'].append({'frameIndex':fi,'shot':p['shotId'],'file':dest.name,'rawSHA256':hashlib.sha256(data).hexdigest(),'decodedRgbSHA256':hashlib.sha256(decoded).hexdigest(),'bytes':len(data),'renderSeconds':elapsed,'width':640,'height':360,'samples':32,'threads':1,'cameraMathFrame':p,'actualCamera':exp});put(out/'receipt.json',report)
 assert [q['frameIndex']for q in report['frames']]==REQUESTED_STILLS
 report['terminal']='CAPTURED_EAST34_ENTRY_ANCHOR_STILLS_PENDING_INDEPENDENT_VISUAL_REVIEW'
'''
assert raw.count(before)==1;raw=raw.replace(before,after)
before="assert 'bpy.ops.render.render' not in prefix+tail"
after="assert (prefix+tail).count('bpy.ops.render.render')==1 and 'accepted static proof semantic exact' in tail"
assert raw.count(before)==1;raw=raw.replace(before,after)
before="sys.exit(0 if report['terminal'].startswith('PASS_') else 2)"
after="sys.exit(0 if report['terminal'].startswith('CAPTURED_') else 2)"
assert raw.count(before)==1;raw=raw.replace(before,after)
# Preserve failure status for accepted static/partial capture, don't reinterpret as local static loss.
before="except Exception as e:report.update(error=repr(e),traceback=traceback.format_exc(),terminal='HOLD_EAST34_ENTRY_ACTUAL_STATIC_ONLY')"
after="except Exception as e:report.update(error=repr(e),traceback=traceback.format_exc(),terminal='HOLD_EAST34_ENTRY_ANCHOR_STILL_CAPTURE')"
assert raw.count(before)==1;raw=raw.replace(before,after)
before="except Exception as e:report.update(rollbackError=repr(e),terminal='HOLD_EAST34_ENTRY_ACTUAL_STATIC_ONLY')"
after="except Exception as e:report.update(rollbackError=repr(e),terminal='HOLD_EAST34_ENTRY_ANCHOR_STILL_CAPTURE')"
assert raw.count(before)==1;raw=raw.replace(before,after)
compile(raw,str(src),'exec');exec(compile(raw,str(src),'exec'))
