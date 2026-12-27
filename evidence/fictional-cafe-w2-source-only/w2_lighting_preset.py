"""W2 L1 lighting-only module; do not run as Blender entry point.
Integrate into independently verified W1 still harness after corrected raw
architecture/fixture gate and W1 visual review. No rendering or source import
in this module, no material/geometry/camera changes. A0/A1 fresh W1 process.
"""
from pathlib import Path
import json,hashlib
PROFILE='morning-light-w2-l1-v1'
ORIGINAL_PROJECT='e95789f17a4b1c99762decba0dc460683cb89130fa88758569343e4a370fd2b7'
OLD_HOLD_GLB='802450db1befdf8448bcc8f0aafab6ca4656645f9ef926f43c7e00f8159f05f6'
W1_LIGHTS=('DIAGNOSTIC exterior key','DIAGNOSTIC overhead fill','DIAGNOSTIC rear fill')
WORLD={'color':[.65,.65,.65,1],'strength':.30}
# Blender coordinates, meters, illustrative diagnostic watts/RGB, NOT
# actual installed luminaire positions, photometry or measured lux.
LIGHTS=[
 {'name':'front-diffuse-daylight','loc':[.55,-6.85,2.2],'aim':[.55,-1.5,1.25],'width':6.5,'height':1.8,'watts':1200,'rgb':[.94,.98,1]},
 {'name':'dining-west','loc':[-1.5,-1.75,2.62],'aim':[-1.5,-1.75,.7],'width':2,'height':.9,'watts':180,'rgb':[1,.86,.72]},
 {'name':'dining-east','loc':[2.5,-1.25,2.62],'aim':[2.5,-1.25,.7],'width':2,'height':.9,'watts':180,'rgb':[1,.86,.72]},
 {'name':'kitchen-task','loc':[-3.2,3.25,2.62],'aim':[-3.2,3.25,.85],'width':2.3,'height':.7,'watts':230,'rgb':[1,.95,.87]},
 {'name':'rear-diffuse-fill','loc':[0,5.9,3.6],'aim':[0,2,1.1],'width':4,'height':2,'watts':300,'rgb':[.92,.96,1]},
]
def H(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def need(v,m):
 if not v:raise RuntimeError('W2 HOLD: '+m)
def verify_gate(project,glb,raw,w1_receipt,w1_review):
 """Exact source and independently recorded W1 control review required."""
 p=Path(project);g=Path(glb);r=Path(raw);wr=Path(w1_receipt);wg=Path(w1_review)
 rr=json.loads(r.read_text());ww=json.loads(wr.read_text());gg=json.loads(wg.read_text())
 need(H(p)==ORIGINAL_PROJECT,'cafe authored source hash')
 need(H(g)!=OLD_HOLD_GLB,'obsolete architecture HOLD GLB cannot render')
 need(rr['terminal']=='RAW_DETAILED_EXPORT_FIXTURE_AND_AUTHORED_OPENING_PASS_ONLY' and rr['projectSha256']==H(p) and rr['glbSha256']==H(g) and rr['fixtureCount']==30 and rr['allNativeNear'] is True,'W0 exact full raw gate')
 need(ww['terminal']=='ALL_EXPECTED_FRAMES_RENDERED' and ww['header']['glbSHA']==H(g) and ww['header']['projectSHA']==H(p),'W1 complete exact control')
 need(gg['stage'] in {'stills','w1-stills'} and gg['glbSHA']==H(g) and gg['receiptSHA']==H(wr) and gg['decision']=='PASS_CONTROL_TO_NEXT_STAGE_NOT_AAA' and gg['reviewer'] and isinstance(gg['residualIssues'],list),'independent W1 visual review')
 return {'projectSHA':H(p),'glbSHA':H(g),'rawReceiptSHA':H(r),'w1ReceiptSHA':H(wr),'w1ReviewSHA':H(wg),'w1Reviewer':gg['reviewer'],'architectureRawTerminal':rr['terminal'],'w1ResidualIssues':gg['residualIssues']}
def camera_signature(scene):
 cam=scene.camera;need(cam is not None,'W1 camera exists')
 return {'name':cam.name,'matrixWorld':[float(v) for row in cam.matrix_world for v in row],'type':cam.data.type,'lens':float(cam.data.lens),'orthoScale':float(cam.data.ortho_scale),'sensorWidth':float(cam.data.sensor_width),'sensorFit':cam.data.sensor_fit,'shift':[float(cam.data.shift_x),float(cam.data.shift_y)],'clip':[float(cam.data.clip_start),float(cam.data.clip_end)],'dof':bool(cam.data.dof.use_dof),'resolution':[scene.render.resolution_x,scene.render.resolution_y,scene.render.resolution_percentage],'engine':scene.render.engine,'exposure':float(scene.view_settings.exposure),'gamma':float(scene.view_settings.gamma),'viewTransform':scene.view_settings.view_transform,'look':scene.view_settings.look,'samples':int(scene.cycles.samples),'seed':int(scene.cycles.seed),'device':scene.cycles.device}
def apply_l1(scene, imported, source_digest, gate):
 """Return render-only receipt and restoration state.
 source_digest must hash exact imported geometry, UV, COLOR_0, world TRS,
 material graph/slots and visibility independently. W1 existing digest is
 useful but extend it to UV/color image data for W2 mapping fidelity.
 No call to bpy.ops.render or write to disk here.
 """
 import bpy
 from mathutils import Vector
 need(gate.get('architectureRawTerminal')=='RAW_DETAILED_EXPORT_FIXTURE_AND_AUTHORED_OPENING_PASS_ONLY' and gate.get('glbSHA')!=OLD_HOLD_GLB and gate.get('w1ReviewSHA'),'verify_gate receipt')
 need(not any(o.type in {'LIGHT','CAMERA'} for o in imported),'source contains unexpected light/camera')
 need(len({o.name for o in imported})==len(imported),'unique imported object names')
 before=source_digest()
 cam=camera_signature(scene)
 need(cam['viewTransform']=='AgX' and cam['exposure']==0 and cam['gamma']==1 and cam['engine']=='CYCLES','fixed W1 color pipeline')
 need(scene.unit_settings.system=='METRIC' and scene.unit_settings.scale_length==1,'metric world')
 need(not any(o.name.startswith('W2 L1 ') for o in scene.objects),'fresh W1 state, no leftover W2 light')
 controls=[]
 for name in W1_LIGHTS:
  o=scene.objects.get(name);need(o is not None and o.type=='LIGHT' and o not in imported and not o.hide_render,'exact W1 light '+name);controls.append(o)
 other=[o.name for o in scene.objects if o.type=='LIGHT' and o not in controls]
 need(not other,'unexpected light controls: '+str(other))
 oldworld=scene.world;need(oldworld is not None and oldworld.use_nodes,'W1 world')
 background=oldworld.node_tree.nodes.get('Background')
 need(background is not None and abs(background.inputs[1].default_value-.45)<1e-6,'W1 world strength')
 for o in controls:o.hide_render=True
 # Fresh world and new lights only, no source/object/material mutation.
 world=bpy.data.worlds.new('W2 L1 diffuse neutral world');world.use_nodes=True
 bg=world.node_tree.nodes['Background'];bg.inputs[0].default_value=WORLD['color'];bg.inputs[1].default_value=WORLD['strength'];scene.world=world
 lights=[]
 for spec in LIGHTS:
  name='W2 L1 '+spec['name'];ld=bpy.data.lights.new(name,'AREA');ld.shape='RECTANGLE';ld.size=spec['width'];ld.size_y=spec['height'];ld.energy=spec['watts'];ld.color=spec['rgb']
  ob=bpy.data.objects.new(name,ld);scene.collection.objects.link(ob);ob.location=spec['loc'];ob.rotation_euler=(Vector(spec['aim'])-ob.location).to_track_quat('-Z','Y').to_euler();lights.append(ob)
 bpy.context.view_layer.update()
 need(source_digest()==before,'imported geometry/UV/material/visibility changed')
 need(camera_signature(scene)==cam,'W1 camera/render/color settings changed')
 receipt={'profile':PROFILE,'gate':gate,'sourceFingerprintBefore':before,'sourceFingerprintAfter':source_digest(),'cameraUnchanged':True,'camera':cam,'disabledW1Lights':list(W1_LIGHTS),'newLights':LIGHTS,'world':WORLD,'scope':'diagnostic lighting only; no authored luminaire, actual lux, formal JIS, source material or geometry claim'}
 return receipt,{'oldworld':oldworld,'world':world,'controls':controls,'lights':lights,'sourceDigest':before,'camera':cam}
def restore_l1(scene,source_digest,state):
 """Optional restoration preflight. A1 still fresh W1 process for comparison."""
 import bpy
 for o in state['lights']:
  data=o.data;bpy.data.objects.remove(o,do_unlink=True)
  if data.users==0:bpy.data.lights.remove(data)
 scene.world=state['oldworld'];world=state['world']
 if world.users==0:bpy.data.worlds.remove(world)
 for o in state['controls']:o.hide_render=False
 bpy.context.view_layer.update();need(source_digest()==state['sourceDigest'],'restore source fingerprint')
 need(camera_signature(scene)==state['camera'],'restore camera fingerprint')
 return {'restored':True,'sourceFingerprint':source_digest(),'freshA1StillRequired':True}
