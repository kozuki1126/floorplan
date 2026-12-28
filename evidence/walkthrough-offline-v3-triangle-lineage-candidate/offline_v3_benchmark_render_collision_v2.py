#!/usr/bin/env python3
"""One separately authorized offline v3 diagnostic frame; source-only plan.

V2 diagnostic only: collision-surface PASS is not visual fidelity admission.
Requires exact earlier collision-only gate and fresh independent re-check, explicit
external one-frame permit, and exact frozen source/handoff. Does NOT write
frame ledger paths or producer receipts. No final quality/video admission.
"""
import argparse,hashlib,importlib.util,json,math,os
from pathlib import Path
import sys,time
sys.dont_write_bytecode=True
import bpy
from mathutils import Vector,Quaternion
GATE_SHA='f739fed2386b8047232cc97e0990d34eece63965dd828f629c8686f9b067bbf3'
GEOMETRY_RECEIPT='0d6c2be4cc3403eaef50636cc40fe03b3c2046b3610081822c0e1a41222c16f1'
VISUAL_HOLD='HOLD_INVERSE_WINDING_SOURCE_FACE_REMOVAL'
PRESET='historical-W1-neutral-three-area-reference-v1'
FLAGS={'rendererAdmission':False,'packageAdmission':False,'videoAdmission':False,'audio':'none','video':'none'}
def canonical(x):return json.dumps(x,sort_keys=True,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode()
def sha(b):return hashlib.sha256(b).hexdigest()
def need(v,code):
 if not v:raise ValueError(code)
def exact(p,h):b=p.read_bytes();need(sha(b)==h,'input-sha:'+p.name);return b
def module(path):
 exact(path,GATE_SHA);s=importlib.util.spec_from_file_location('exact_offline_v3_static_gate',path);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def write_receipt(path,report):
 # One initial HOLD receipt then atomic same private receipt replacement.
 tmp=path.with_suffix('.tmp')
 with tmp.open('x',encoding='utf-8')as f:json.dump(report,f,ensure_ascii=False,indent=2,allow_nan=False);f.write('\n');f.flush();os.fsync(f.fileno())
 os.replace(tmp,path)
def point(obj,target):obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
def light(scene,name,loc,power,size,target):
 ld=bpy.data.lights.new(name,'AREA');ld.energy=power;ld.shape='DISK';ld.size=size;ld.color=(1,1,1)
 o=bpy.data.objects.new(name,ld);scene.collection.objects.link(o);o.location=loc;point(o,target);return o
def serial_light(o):return {'name':o.name,'locationM':list(o.location),'rotationEulerRad':list(o.rotation_euler),'powerReferenceW':float(o.data.energy),'sizeM':float(o.data.size),'shape':o.data.shape,'colorLinear':list(o.data.color)}
def camera_settings(scene,pose):
 l=pose['lens'];camdata=bpy.data.cameras.new('OFFLINE v3 candidate frame120');cam=bpy.data.objects.new('OFFLINE v3 candidate frame120',camdata);scene.collection.objects.link(cam);scene.camera=cam
 camdata.type='PERSP';camdata.sensor_fit=l['sensorFit'];camdata.lens=l['focalLengthMm'];camdata.sensor_width=l['sensorWidthMm'];camdata.sensor_height=l['sensorHeightEquivalentMm'];camdata.clip_start=l['nearClipM'];camdata.clip_end=1000
 cam.rotation_mode='QUATERNION';cam.location=pose['blenderEyeM'];cam.rotation_quaternion=Quaternion(pose['blenderQuaternionWXYZ'])
 bpy.context.view_layer.update()
 f=cam.matrix_world.to_quaternion()@Vector((0,0,-1));u=cam.matrix_world.to_quaternion()@Vector((0,1,0))
 need((cam.matrix_world.translation-Vector(pose['blenderEyeM'])).length<=2e-6 and (f-Vector(pose['blenderForward'])).length<=2e-6 and (u-Vector(pose['blenderUp'])).length<=2e-6,'camera-transform')
 hf=math.degrees(2*math.atan(camdata.sensor_width/(2*camdata.lens)));vf=math.degrees(2*math.atan((camdata.sensor_width*720/1280)/(2*camdata.lens)))
 need(abs(hf-l['horizontalFovDeg'])<1e-8 and abs(vf-l['verticalFovDeg'])<1e-8,'camera-fov')
 return cam
def settings(scene):
 scene.unit_settings.system='METRIC';scene.unit_settings.scale_length=1
 scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=32;scene.cycles.seed=17;scene.cycles.use_denoising=False;scene.cycles.use_adaptive_sampling=False
 scene.cycles.max_bounces=6;scene.cycles.diffuse_bounces=3;scene.cycles.glossy_bounces=3;scene.cycles.transmission_bounces=4
 scene.render.threads_mode='FIXED';scene.render.threads=1;scene.render.resolution_x=1280;scene.render.resolution_y=720;scene.render.resolution_percentage=100;scene.render.pixel_aspect_x=1;scene.render.pixel_aspect_y=1
 scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB';scene.render.image_settings.color_depth='8';scene.render.film_transparent=False;scene.render.use_file_extension=True;scene.render.use_compositing=False;scene.render.use_sequencer=False
 scene.view_settings.view_transform='AgX';scene.view_settings.exposure=0;scene.view_settings.gamma=1
 return {'engine':scene.render.engine,'device':scene.cycles.device,'threads':scene.render.threads,'resolution':[1280,720],'samples':scene.cycles.samples,'seed':scene.cycles.seed,'denoise':scene.cycles.use_denoising,'adaptive':scene.cycles.use_adaptive_sampling,'maxBounces':scene.cycles.max_bounces,'diffuseBounces':scene.cycles.diffuse_bounces,'glossyBounces':scene.cycles.glossy_bounces,'transmissionBounces':scene.cycles.transmission_bounces,'viewTransform':scene.view_settings.view_transform,'look':scene.view_settings.look,'exposure':scene.view_settings.exposure,'gamma':scene.view_settings.gamma,'pixelAspect':1,'output':'PNG RGB8','lightingPreset':PRESET}
def main():
 p=argparse.ArgumentParser()
 for k in ('gate-driver','scripts-root','geometry-helper','native-dir','producer-dir','package','preflight-receipt','ledger-root','handoff','geometry-receipt','triangle-lineage-receipt','initial-static-hold','permit','out'):
  p.add_argument('--'+k,type=Path,required=True)
 p.add_argument('--expected-geometry-receipt-sha256',required=True);p.add_argument('--expected-permit-sha256',required=True)
 a=p.parse_args(sys.argv[sys.argv.index('--')+1:])
 need(not a.out.exists()and not a.out.is_symlink(),'fresh-render-output')
 out=a.out.resolve()
 for path in (a.ledger_root,a.native_dir,a.producer_dir,a.scripts_root):
  need(out!=path.resolve()and path.resolve()not in out.parents,'output-not-private-staging')
 # Permit must be supplied by authorized operator after the actual static
 # result; this is a local SHA pin, NOT transferable/cryptographic authority.
 gate=module(a.gate_driver)
 need(a.expected_geometry_receipt_sha256==GEOMETRY_RECEIPT,'exact-collision-v2-receipt')
 old=json.loads(exact(a.geometry_receipt,GEOMETRY_RECEIPT))
 need(old['terminal']=='OFFLINE_V3_STATIC_COLLISION_V2_PASS_ONLY'and old['visualFidelity']==VISUAL_HOLD and old['inverseWindingDuplicatesRemoved']==64 and old['triangleLineageReceiptSha256']==gate.LINEAGE and old['initialStaticHoldSha256']==gate.INITIAL_HOLD and all(old[k]is False for k in ('rendererAdmission','packageAdmission','videoAdmission')),'static-gate-not-pass')
 permit=json.loads(exact(a.permit,a.expected_permit_sha256))
 expected={'schema':'floorplan-offline-v3-one-frame-collision-v2-local-diagnostic-permit-v1','action':'render-one-private-diagnostic-frame','scope':'exact-frame120-no-ledger-write-no-encoding-visual-fidelity-hold','visualFidelityAcknowledgement':VISUAL_HOLD,'triangleLineageReceiptSha256':gate.LINEAGE,'initialStaticHoldSha256':gate.INITIAL_HOLD,'jobFingerprintSha256':gate.JOB,'sceneSha256':gate.SCENE,'handoffSha256':gate.HANDOFF,'geometryReceiptSha256':a.expected_geometry_receipt_sha256,'benchmarkDriverSha256':gate.hashfile(Path(__file__)),'blenderBinarySha256':old['blenderBinarySha256'],'frameIndex':gate.FRAME,'settings':{'width':1280,'height':720,'samples':32,'threads':1},'lightingPreset':PRESET}
 need(canonical(permit)==canonical(expected),'one-frame-permit-mismatch')
 # Create staging only after permit and static proof match; no ledger paths.
 a.out.mkdir(parents=False);receipt_path=a.out/'receipt.json'
 receipt={'terminal':'HOLD','scope':'one private offline-v3 collision-v2 frame candidate, no accepted producer receipt or ledger update; visual/physical operation not assessed','visualFidelity':VISUAL_HOLD,'triangleLineageReceiptSha256':gate.LINEAGE,'initialStaticHoldSha256':gate.INITIAL_HOLD,'inverseWindingDuplicatesRemoved':64,'permitSha256':a.expected_permit_sha256,'geometryReceiptSha256':a.expected_geometry_receipt_sha256,**FLAGS}
 write_receipt(receipt_path,receipt)
 try:
  fresh,base,imported,selected=gate.static_gate(a)
  need(fresh['terminal']=='OFFLINE_V3_STATIC_COLLISION_V2_PASS_ONLY'and canonical(fresh)==canonical(old),'static-gate-fresh-mismatch')
  scene=bpy.context.scene;initial=base.digest(imported);mesh_count=sum(x.type=='MESH'for x in imported)
  scene.world=bpy.data.worlds.new('REFERENCE neutral world');scene.world.use_nodes=True
  bg=scene.world.node_tree.nodes['Background'];bg.inputs[0].default_value=(.65,.65,.65,1);bg.inputs[1].default_value=.45
  # Exact historical reference rig, not measured actual lighting. No ceiling,
  # interior proxy, sign, material, world geometry or extra mesh editing.
  W,D,H=9.,11.5,2.8
  lights=[light(scene,'REFERENCE W1 exterior key',(W*.5,-D*.85,H*2.1),2600,8,(0,0,1)),light(scene,'REFERENCE W1 overhead fill',(-W*.35,D*.2,H*3),1800,9,(0,0,0)),light(scene,'REFERENCE W1 rear fill',(W*.4,D*.7,H*2),1100,7,(0,0,1))]
  frozen=[serial_light(x)for x in lights];cam=camera_settings(scene,selected['selected']['pose']);render_settings=settings(scene)
  need(base.digest(imported)==initial and sum(x.type=='MESH'for x in scene.objects)==mesh_count and sum(x.type=='LIGHT'for x in scene.objects)==3,'source-before-render')
  configuration={'render':render_settings,'cameraPose':selected['selected']['pose'],'worldReferenceColor':[.65,.65,.65],'worldReferenceStrength':.45,'referenceLights':frozen,'sceneSha256':gate.SCENE,'sourceGeometryAdditions':0,'visualFidelity':VISUAL_HOLD,'rawTriangleCount':fresh['rawMeshTriangles'],'importedTriangleCount':fresh['importedUnorientedMeshTriangles'],'inverseWindingDuplicatesRemoved':64}
  receipt.update({'stage':'BEFORE_RENDER','source':fresh['source'],'importedFingerprint':initial,'blenderBinarySha256':fresh['blenderBinarySha256'],'blenderVersion':bpy.app.version_string,'configuration':configuration,'configurationSha256':sha(canonical(configuration))});write_receipt(receipt_path,receipt)
  png=a.out/'candidate-frame-000120.png';need(not png.exists(),'candidate-frame-exists');scene.render.filepath=str(png)
  start=time.monotonic();bpy.ops.render.render(write_still=True);duration=time.monotonic()-start
  need(png.is_file(),'actual-frame-missing')
  import walkthrough_frame_ledger_v1 as ledger
  data=ledger.safe_read(png,ledger.PNG_MAX);png_structure=ledger.png_structure(data,1280,720)
  need(base.digest(imported)==initial and [serial_light(x)for x in lights]==frozen and sum(x.type=='MESH'for x in scene.objects)==mesh_count and gate.hashfile(Path(bpy.app.binary_path))==fresh['blenderBinarySha256'],'source-after-render')
  # Read-only fresh source/job/journal handoff re-check after render.
  gate.inputs(a);exact(a.triangle_lineage_receipt,gate.LINEAGE);exact(a.initial_static_hold,gate.INITIAL_HOLD);exact(a.geometry_receipt,GEOMETRY_RECEIPT)
  receipt.update({'terminal':'UNVERIFIED_OFFLINE_V3_DIAGNOSTIC_FRAME_CAPTURED','stage':'AFTER_RENDER','frame':{'relativeStagingPath':png.name,**png_structure,'index':gate.FRAME},'durationSecondsObserved':duration,'sourceGeometryUnchanged':True,'visualReview':'PENDING independent diagnostic image review; inverse-winding visual fidelity remains HOLD; no accepted frame/producer receipt emitted'})
 except Exception as e:
  receipt.update({'terminal':'HOLD_FRAME_RENDER_OR_CAPTURE','issue':str(e)})
 write_receipt(receipt_path,receipt);print(receipt['terminal'])
 if receipt['terminal']!='UNVERIFIED_OFFLINE_V3_DIAGNOSTIC_FRAME_CAPTURED':raise SystemExit(2)
if __name__=='__main__':main()
