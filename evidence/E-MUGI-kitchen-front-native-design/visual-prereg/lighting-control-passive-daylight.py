# Blender -b -t 1 --python-exit-code 23 --python walkthrough.py -- PROJECT GLB RAW_JSON OUTPUT STAGE [START END]
# Actual only after adopted authored-entry P0 fix + original strict full raw PASS.
import bpy,sys,json,hashlib,pathlib,struct,math,time,os
from mathutils import Vector
from mathutils.bvhtree import BVHTree
HERE=pathlib.Path(__file__).resolve().parent
sys.path.insert(0,str(HERE))
from path import camera,obstruction_samples,DURATION,CUT,LENS,SENSOR,H_FOV,V_FOV,EYE
cli_args=sys.argv[sys.argv.index('--')+1:]
assert len(cli_args)==8
lighting_mode=cli_args.pop()
assert lighting_mode in ('control','proposed')
assert len(cli_args)==7 and cli_args[4:] == ['stills','1','1']
lighting_plan_file=HERE/'lighting-plan.json'
lighting_plan=json.loads(lighting_plan_file.read_text())
assert len(lighting_plan['positions'])==9
assert len(cli_args) in (5,7)
project,glb,raw,out=map(pathlib.Path,cli_args[:4]);stage=cli_args[4]
assert stage in ('stills','preview','final')
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
d=json.loads(project.read_text());r=json.loads(raw.read_text());p=d['project']
# Exact KPA2 independent raw admission, no fabricated new fixture receipt.
# A0 historical screenshot is actual E24. B visual first, optional fresh A1
# control repeat from exact old E raw. Same geometry/camera/light renderer.
arm='B' # same authored KPA2 native geometry; only exported passive ceiling differs
daylight_arm=os.environ.get('KPA2_PASSIVE_DAYLIGHT_ARM');assert daylight_arm=='B-south35';energy_w=18.0
old_root=pathlib.Path('/tmp/cafe-E-checkout-actual-W900');oldraw=old_root/'B/cg-direct-raw.json';oldceiling=old_root/'B/cg-ceiling-raw.json';oldstill=old_root/'studio/frame-000001.png';oldreceipt=old_root/'studio/walkthrough-receipt.json'
assert H(oldraw)=='289606bb20c70222c0e6f9483f55e2410cb81e82c2301d217f0b5feb8dfe3805' and H(oldceiling)=='81b1545fc2aeb45706f5734a12d81a4e9783539b76c194364034bb71e5644069' and H(oldstill)=='57c9b3a1d0716ac60a14e6bdbb112a2d0e1b34364586897679a15455bc035d13' and H(oldreceipt)=='cd9e333f4613ec710af66ee12720848d1865b967a68095a4076b836267eb5fe9'
o=json.loads(oldraw.read_text());c=json.loads(oldceiling.read_text());prev=json.loads(oldreceipt.read_text())
assert o['terminal']=='RAW_DETAILED_EXPORT_FIXTURE_AND_AUTHORED_OPENING_PASS_ONLY' and o['fixtureCount']==40 and o['uniqueSourceAssets']==14 and o['allNativeNear'] and len(o['authoredOpeningIds'])==3
assert c['terminal']=='ONE_SOURCE_AUTHORED_CEILING_RAW_PASS_ONLY' and c['triangles']==12 and abs(c['bboxMeters'][0][1]-2.740)<1e-6 and abs(c['bboxMeters'][1][1]-2.800)<1e-6
assert o['glbSha256']==c['glbSha256']=='6782ae7ed6a2d078a909d5c4643b121db113d3b051bd04253dc61006e9e5a663'
assert prev['terminal']=='PARTIAL_CHECKPOINT' and prev['frames'][0]['sha256']==H(oldstill) and prev['frames'][0]['timeSeconds']==5.4 and prev['header']['sourceFingerprint']=='d36ab5ad50c3b3c0d13be17782b01704e0effc7558e12d7ac0b2b4402b010dc1'
assert H(raw)=='e066bab38195aa717a17e7081fafabd23b6eb169a76e3389dc8c4d52a58f6c1c'
terminal=raw.parent/'terminal.json';native=raw.parent/'native-proof.json'
assert H(terminal)=='1c912ef207879738427441ec9d2418b86bc6361e14baabfae64e7caa7607dde8' and H(native)=='79125736a5b79c68c4a1fa6b5ebfd1c82b821501a760be558929694a3064ac33'
triplet=json.loads(terminal.read_text());nat=json.loads(native.read_text())
assert triplet['terminal']==r['terminal']=='KPA2_PUBLIC_CAD_CG_EXACT_AUTHORED_FRONT_PASS_ONLY' and triplet['screenTerminal']=='HOLD_SCREEN_CAPTURE_ONLY'
assert triplet['rawCadProofSHA']==H(raw) and triplet['nativeProofSHA']==H(native) and nat['terminal']=='KPA2_NATIVE_SOURCE_AUTHORITY_OPENING_GEOMETRY_PASS_ONLY' and nat['authority']
assert [a['publicChecks']for a in triplet['arms']]==[27,27,27]
g=r['raw']['cg-visible-include.glb'];assert g['A0']==g['A1']==o['glbSha256'] and g['B']=='f0651b954cf332577229a14ef039c3f2b4b0f08271a2751ce82e10889d8b6541' and g['oldNonTargetNodesExact']==1279
assert r['raw']['ordinary-visible.glb']['oldNonTargetNodesExact']==1290 and g['roles'][1]['targetSubtreeNodes']==8
assert r['cad']['fixtureSvg40Exact'] and r['cad']['DXFNewLineCount']==10 and r['cad']['DXFNonTargetExact']
assert r['probes'][1]['localFirstHits']['clear-center'] is None and r['probes'][1]['localFirstHits']['new-header']['sourceId']=='wall-fictional-cafe-E-kitchen-front-authored'
expected_project='28d550e18ba202a99c0064eac0415dd5b1c18ec9110626aea927bb61039ecbdc'if arm=='B'else'56557e6d7ec132e4b7744a74bdb7d9809b0d6b497296b19385f3abde2b19d8e7'
assert H(project)==expected_project and H(glb)=='2a4f33fdc32b8d707c63ed51b82931b21ac0a8aa3908e9bc4293e9a0105567a1'
passive_dir=pathlib.Path('/tmp/E-MUGI-kitchen-front-passive-actual');passive_receipt=passive_dir/'compare.json';assert H(passive_receipt)=='6d8019051812b2cce1b554183a6ef03d72374275a472926d36b84982b6b52987'
pc=json.loads(passive_receipt.read_text());assert pc['status']=='PASS_PUBLIC_PASSIVE_CEILING_ONLY' and pc['actualArmChecks']=={'A0':60,'B':84,'A1':60} and pc['screenTerminal']=='HOLD_SCREEN_CAPTURE_ONLY'
assert pc['raw']['status']=='PASS_RAW_PASSIVE_CEILING_ONLY' and pc['raw']['sourceSha256']==H(project) and pc['raw']['passiveSha256']==H(glb) and pc['raw']['legacySha256']==g['B'] and pc['raw']['binSha256']=='f470900bb0708364511d643d4453fd6b6284d87692c792ae05a8e7ce1bb8bd87'
assert pc['raw']['node']==855 and pc['raw']['material']==187 and pc['raw']['fixtureCount']==40 and pc['raw']['evidence']=={'policy':'passive-registered-white','changedCeilingIds':['ceiling-fictional-cafe-morning-light-reference-v1'],'untouchedCeilingIds':[]}
def read_glb(p):
 with p.open('rb') as f:
  magic,ver,total=struct.unpack('<4sII',f.read(12));assert (magic,ver,total)==(b'glTF',2,p.stat().st_size)
  n,t=struct.unpack('<II',f.read(8));assert t==0x4e4f534a;j=json.loads(f.read(n));n,t=struct.unpack('<II',f.read(8));assert t==0x004e4942 and f.tell()+n==total
  return j,hashlib.file_digest(f,'sha256').hexdigest()
legacy=raw.parent/'B/cg-visible-include.glb';assert H(legacy)==g['B'] and triplet['arms'][1]['cgSHA']==H(legacy)
L,lb=read_glb(legacy);P,pb=read_glb(glb);assert lb==pb==pc['raw']['binSha256']
mid=pc['raw']['material'];node=pc['raw']['node'];assert L['nodes'][node]['extras']['selectableId']=='ceiling-fictional-cafe-morning-light-reference-v1' and L['materials'][mid]['extras']['materialDefinitionId']=='mat_ceiling_white'
assert L['materials'][mid].pop('emissiveFactor')==[0.6583748172725346,0.5972017883558645,0.4969329950515914] and P['materials'][mid].pop('emissiveFactor',[0,0,0])==[0,0,0]
roots=[i for i,n in enumerate(P['nodes'])if 'cgExport'in n.get('extras',{})];assert len(roots)==1 and P['nodes'][roots[0]]['extras']['cgExport'].pop('passiveCeiling')==pc['raw']['evidence'];assert L==P, 'non-target raw delta HOLD'
control_dir=pathlib.Path('/tmp/E-MUGI-kitchen-front-E24-B-actual');control_image=control_dir/'frame-000001.png';control_receipt=control_dir/'walkthrough-receipt.json';assert H(control_image)=='4507cf2d6b793ef74af369ffe9b63d111020783712f2513e85a5176f6a432af8' and H(control_receipt)=='e748ce431c73258b9120dc286f0f10643b4ffbf1965633c2bef2bd8247ea1988'
ctl=json.loads(control_receipt.read_text());ch=ctl['header'];assert ctl['terminal']=='PARTIAL_CHECKPOINT' and len(ctl['frames'])==1 and ctl['frames'][0]['sha256']==H(control_image) and ctl['frames'][0]['timeSeconds']==5.4 and ctl['frames'][0]['sourceFingerprintUnchanged']
assert ch['projectSHA']==H(project) and ch['glbSHA']==H(legacy) and ch['sourceFingerprint']=='ad6f38b9d57043964f8d0bce960679022edaeed1a09e3aeef81e7f6d3919d622'
# Exact integrated passive B historical actual is the 18W control for this new scenario.
passive_control_dir=pathlib.Path('/tmp/E-MUGI-kitchen-front-E24-passive-B-actual');passive_control_image=passive_control_dir/'frame-000001.png';passive_control_receipt=passive_control_dir/'walkthrough-receipt.json';assert H(passive_control_image)=='4e7acd076b41242f6f7343698f1c0e6ed80ed99df42950808363dbd850863989' and H(passive_control_receipt)=='a18784a9eb8a8696c607c8edb2e2d5d2308515002ae3a7531db51e5f19f7de4b'
pctl=json.loads(passive_control_receipt.read_text());pch=pctl['header'];assert pctl['terminal']=='PARTIAL_CHECKPOINT' and len(pctl['frames'])==1 and pctl['frames'][0]['sha256']==H(passive_control_image) and pctl['frames'][0]['timeSeconds']==5.4 and pctl['frames'][0]['sourceFingerprintUnchanged']
assert pch['projectSHA']==H(project) and pch['glbSHA']==H(glb) and pch['passivePublicReceiptSHA']==H(passive_receipt) and pch['importedPassiveCeilingEmission']['strength']==0
assert len(pch['proposedInternalLights'])==9 and all(x['energyW']==18 for x in pch['proposedInternalLights'])
scenario_path=HERE.parent/'daylight-prereg/SCENARIO.json';rays_path=HERE.parent/'daylight-prereg/raw-south-sun-rays.json';assert H(scenario_path)=='2a1d50483ab8fb459ebc5bbc6f48e95a262f5a5ebd131747be228b5f763cb0ed' and H(rays_path)=='b2f8a74191c783e840401fa3764fdd0cb378e0ef49d74b4e0c158e924bf4b25c'
scenario=json.loads(scenario_path.read_text());rays=json.loads(rays_path.read_text());assert scenario['sourceGLBSHA']==rays['sourceGLBSHA']==H(glb) and scenario['sourceProjectSHA']==rays['sourceProjectSHA']==H(project) and scenario['rawSouthRayProofSHA']==H(rays_path)
assert rays['terminal']=='KPA2_PROPOSED_SOUTH35_NATIVE_GLAZING_RAY_GEOMETRY_PASS_ONLY' and rays['glazingRayCount']==6 and rays['firstOpaqueFloorAfterGlass']==5 and rays['firstOpaqueSeatAfterGlass']==1 and rays['opaqueClosedDoorRay']==1
assert scenario['control18WImageSHA']==H(passive_control_image) and scenario['control18WReceiptSHA']==H(passive_control_receipt)


assert len(d['fixtures'])==40 and len(d['assets'])==14 and len(d['ceilings'])==1 and len(d['project']['planningReference']['gaps'])==4
assert len(d['walls'])==(2 if arm=='B'else 1) and len(d['openings'])==(4 if arm=='B'else 3)
assert H(HERE/'path.py')=='d073736898556920de0bf4877d3cac0a1b280c1f37124268574dbc7410fba41c' and H(lighting_plan_file)=='22e2989bcbc75ef4df2ac88b67c30b0a7dc5d85326af01e36e446e6c306b6fe8'
assert lighting_plan['sourceProjectSHA']=='6ecfe2f4bc02e9c2ccdaa4c9dc61aa6be6993cf356b8298d6a0e5c1d5685a602'
assert lighting_plan['sourceGLBSHA']=='b80289026718843ce8af8ad536030b8a55ff84f223612379ed5e290dd35bc394'
assert lighting_mode=='proposed' and bpy.app.version_string=='4.3.2'

# Require separately recorded review of actual previous stage before any larger render.
reviewGate=None
if stage!='stills':
 previous='stills' if stage=='preview' else 'preview'
 previousDir=out.parent/previous
 previousReceipt=previousDir/'walkthrough-receipt.json'
 gate=previousDir/'quality-gate.json'
 reviewGate=json.loads(gate.read_text())
 prev=json.loads(previousReceipt.read_text())
 assert prev['terminal']=='ALL_EXPECTED_FRAMES_RENDERED'
 assert prev['header']['glbSHA']==H(glb) and prev['header']['projectSHA']==H(project)
 assert reviewGate['stage']==previous and reviewGate['glbSHA']==H(glb)
 assert reviewGate['receiptSHA']==H(previousReceipt)
 assert reviewGate['decision']=='PASS_CONTROL_TO_NEXT_STAGE_NOT_AAA'
 assert reviewGate['reviewer'] and isinstance(reviewGate['residualIssues'],list)
 if stage=='final':
  videoAudit=previousDir/'video-audit.json';va=json.loads(videoAudit.read_text())
  assert va['terminal']=='ACTUAL_SILENT_VIDEO_SEQUENCE_INTEGRITY_PASS_ONLY' and va['sourceGLBSHA']==H(glb)
  assert va['frames']==104 and va['noAudio'] and va['mp4SHA']==H(previousDir/'preview-silent.mp4')
  assert reviewGate['decodedVideoAuditSHA']==H(videoAudit)
 reviewGate['gateSHA']=H(gate)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(glb))
scene=bpy.context.scene
imported=list(scene.objects)
assert any(o.type=='MESH' for o in imported)
assert not any(o.type in {'LIGHT','CAMERA'} for o in imported)
scene.unit_settings.system='METRIC';scene.unit_settings.scale_length=1
W,D,Ht=p['frontage'],p['depth'],p['ceilingHeight']
assert (W,D,Ht)==(9,11.5,2.8)
def digest():
 h=hashlib.sha256()
 for o in sorted(imported,key=lambda x:x.name):
  h.update(o.name.encode());h.update(o.type.encode());h.update(struct.pack('<16d',*(v for row in o.matrix_world for v in row)))
  h.update(str(o.hide_render).encode())
  if o.type=='MESH':
   h.update(o.data.name.encode());h.update(str(len(o.data.vertices)).encode());h.update(str(len(o.data.polygons)).encode())
   for v in o.data.vertices:h.update(struct.pack('<3d',*v.co))
   for poly in o.data.polygons:h.update(struct.pack('<II',poly.material_index,len(poly.vertices)));h.update(struct.pack('<'+'I'*len(poly.vertices),*poly.vertices))
   for s in o.material_slots:h.update((s.material.name if s.material else '').encode())
 for mat in sorted({s.material for o in imported if o.type=='MESH' for s in o.material_slots if s.material},key=lambda x:x.name):
  h.update(mat.name.encode());h.update(bytes([mat.use_nodes]))
  if mat.node_tree:
   for node in sorted(mat.node_tree.nodes,key=lambda x:x.name):
    h.update((node.name+'|'+node.bl_idname).encode())
    for s in node.inputs:
     if hasattr(s,'default_value'):
      v=s.default_value;h.update(str(tuple(v) if hasattr(v,'__len__') and not isinstance(v,str) else v).encode())
    if getattr(node,'image',None):h.update(node.image.name.encode())
   for l in sorted(mat.node_tree.links,key=lambda x:(x.from_node.name,x.from_socket.name,x.to_node.name,x.to_socket.name)):
    h.update((l.from_node.name+'|'+l.from_socket.name+'|'+l.to_node.name+'|'+l.to_socket.name).encode())
 return h.hexdigest()

bpy.context.view_layer.update()
initial=digest()
# Imported ceiling emission is actually zero; no material mutation to force it.
def ceiling_source(o):
 while o:
  if o.get('selectableId')=='ceiling-fictional-cafe-morning-light-reference-v1':return True
  o=o.parent
 return False
ceiling_mesh=[o for o in imported if o.type=='MESH' and ceiling_source(o)]
assert len(ceiling_mesh)==1
ceiling_materials={slot.material for o in ceiling_mesh for slot in o.material_slots if slot.material};assert len(ceiling_materials)==1
ceiling_mat=next(iter(ceiling_materials));assert ceiling_mat.use_nodes and ceiling_mat.node_tree
principled=[n for n in ceiling_mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED'];assert len(principled)==1
emission_color=principled[0].inputs['Emission Color'];emission_strength=principled[0].inputs['Emission Strength'];assert not emission_color.is_linked and not emission_strength.is_linked
emission_values={'material':ceiling_mat.name,'colorRGB':list(emission_color.default_value)[:3],'strength':emission_strength.default_value}
assert all(v*emission_values['strength']==0 for v in emission_values['colorRGB']), 'imported passive effective emission HOLD'
assert initial==pch['sourceFingerprint'] and emission_values==pch['importedPassiveCeilingEmission'], 'exact same passive imported source HOLD'
# All imported meshes, including glass, treated as physical camera obstacles; no hiding/cut.
verts=[];triangles=[];triangle_owners=[]
for obj in imported:
 if obj.type!='MESH':continue
 assert not obj.hide_render,'unexpected hidden mesh in exact artifact'
 start=len(verts);mesh=obj.data;mesh.calc_loop_triangles()
 verts.extend(tuple(obj.matrix_world@v.co) for v in mesh.vertices)
 triangles.extend(tuple(start+i for i in tri.vertices)for tri in mesh.loop_triangles)
 triangle_owners.extend([obj]*len(mesh.loop_triangles))
assert verts and triangles
bvh=BVHTree.FromPolygons(verts,triangles,all_triangles=True)
nearest_margin=math.inf;min_forward=math.inf;segments=0;frustum_probes=0
for shot in obstruction_samples():
 for a,b in zip(shot,shot[1:]):
  x,y=Vector(a['blenderXYZm']),Vector(b['blenderXYZm']);length=(y-x).length
  assert length<=.05
  if length>0:
   hit=bvh.ray_cast(x,(y-x).normalized(),length)[0]
   assert hit is None,('continuous camera segment mesh intersection',a['seconds'],b['seconds'])
  segments+=1
 for sample in shot:
  pos=Vector(sample['blenderXYZm']);target=Vector(sample['blenderTargetXYZm'])
  hit=bvh.find_nearest(pos)
  assert hit[0] is not None and hit[3]>=.23,('camera sample clearance HOLD',sample,hit[3])
  nearest_margin=min(nearest_margin,hit[3])
  # camera sphere .20m + half max step .025m < .23m static mesh margin.
  forward=(target-pos).normalized();right=forward.cross(Vector((0,0,1))).normalized();up=right.cross(forward).normalized()
  for h,v in [(0,0),(-1,-1),(-1,1),(1,-1),(1,1)]:
   direction=(forward+right*(h*math.tan(math.radians(H_FOV)/2))+up*(v*math.tan(math.radians(V_FOV)/2))).normalized()
   hit=bvh.ray_cast(pos,direction,.35)
   assert hit[0] is None,('near-frustum obstruction HOLD',sample,h,v,hit[3])
   frustum_probes+=1
  f=bvh.ray_cast(pos,forward,100)
  if f[0] is not None:min_forward=min(min_forward,f[3])
# The authored door is closed: no segment/BVH test spans the deliberate edit cut.
# No real human accessibility, operational clearance, or egress certification.
static_bvh={'terminal':'SYNTHETIC_CAMERA_BVH_PATH_PASS_ONLY','meshTriangles':len(triangles),'segments':segments,'nearFrustumProbes':frustum_probes,'minEyeToMeshSurfaceM':nearest_margin,'minForwardHitM':min_forward if math.isfinite(min_forward)else None,'hardCutSeconds':CUT,'cameraRadiusM':.20,'sampleMarginM':.23,'scope':'solid imported surfaces only, not real body/egress/door motion'}
def point(obj,target):obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
def light(name,loc,power,size,target):
 ld=bpy.data.lights.new(name,'AREA');ld.energy=power;ld.shape='DISK';ld.size=size
 o=bpy.data.objects.new(name,ld);scene.collection.objects.link(o);o.location=loc;point(o,target)
# One changed exterior illumination scenario: no 3 studio area light objects.
# The sky model defaults are explicit and no empirical intensity or exposure tuning.
world=bpy.data.worlds.new('DIAGNOSTIC fictional south 35deg clear sky');world.use_nodes=True;scene.world=world
bg=world.node_tree.nodes['Background'];sky=world.node_tree.nodes.new('ShaderNodeTexSky');sky.sky_type='NISHITA';sky.sun_disc=True;sky.sun_elevation=math.radians(35);sky.sun_rotation=math.pi;sky.sun_size=.00951204;sky.sun_intensity=1;sky.altitude=0;sky.air_density=1;sky.dust_density=1;sky.ozone_density=1
bg.inputs['Strength'].default_value=1;world.node_tree.links.new(sky.outputs['Color'],bg.inputs['Color']);assert len(world.node_tree.links)==2 and bg.inputs['Color'].is_linked
actual_sky={'skyType':sky.sky_type,'sunDisc':sky.sun_disc,'sunElevationRad':sky.sun_elevation,'sunRotationRad':sky.sun_rotation,'sunSizeRad':sky.sun_size,'sunIntensity':sky.sun_intensity,'altitudeM':sky.altitude,'airDensity':sky.air_density,'dustDensity':sky.dust_density,'ozoneDensity':sky.ozone_density,'worldStrength':bg.inputs['Strength'].default_value}
assert actual_sky['skyType']=='NISHITA'and actual_sky['sunDisc'] and abs(sky.sun_elevation-math.radians(35))<1e-6 and abs(sky.sun_rotation-math.pi)<1e-6 and abs(sky.sun_size-.00951204)<1e-8 and all(x==1 for x in [sky.sun_intensity,sky.air_density,sky.dust_density,sky.ozone_density,bg.inputs['Strength'].default_value]) and sky.altitude==0
# Blender 4.3.2 Cycles sky.h Nishita rotation+pi/2: vector from scene to sun is (0,-cos35,sin35) in world coordinates; project south is world -Y.
expected_sun=Vector((0,-math.cos(math.radians(35)),math.sin(math.radians(35))));actual_sun=Vector((math.cos(sky.sun_elevation)*math.cos(sky.sun_rotation+math.pi/2),math.cos(sky.sun_elevation)*math.sin(sky.sun_rotation+math.pi/2),math.sin(sky.sun_elevation)));assert (actual_sun-expected_sun).length<1e-6
# Nine prior 18W internal diagnostic lamps remain exactly unchanged, no sun object and no fill through openings.
def serial_light(o):
 return {'name':o.name,'type':o.data.type,'position':list(o.location),'rotationEuler':list(o.rotation_euler),'energyW':o.data.energy,'colorLinearRGB':list(o.data.color),'shape':o.data.shape,'sizeM':o.data.size,'sizeYM':o.data.size_y}
old_light_objects=[o for o in scene.objects if o.type=='LIGHT']
existing_lights=[serial_light(o) for o in sorted(old_light_objects,key=lambda x:x.name)]
proposal=[]
if lighting_mode=='proposed':
 spec=lighting_plan['proxyLight']
 for pos in lighting_plan['positions']:
  cx,cy=pos['centerXYm'];name='DIAGNOSTIC XFX position '+pos['key']
  ld=bpy.data.lights.new(name,'AREA');assert spec['radiantPowerW']==18;ld.energy=energy_w;ld.shape='RECTANGLE';ld.size=spec['widthM'];ld.size_y=spec['depthM'];ld.color=spec['colorLinearRGB']
  o=bpy.data.objects.new(name,ld);scene.collection.objects.link(o);o.location=(cx-W/2,-(cy-D/2),spec['planeFLM']);o.rotation_euler=(0,0,0)
  row=serial_light(o);row['sourcePlacementKey']=pos['key'];row['scope']='illustrative analytic area emitter, not installed product or calibrated photometry'
  proposal.append(row)
assert [serial_light(o) for o in sorted(old_light_objects,key=lambda x:x.name)]==existing_lights
assert len([o for o in scene.objects if o.type=='MESH'])==sum(o.type=='MESH' for o in imported)
assert digest()==initial


camdata=bpy.data.cameras.new('DIAGNOSTIC walkthrough camera')
cam=bpy.data.objects.new('DIAGNOSTIC walkthrough camera',camdata);scene.collection.objects.link(cam);scene.camera=cam
camdata.type='PERSP';camdata.sensor_fit='HORIZONTAL';camdata.sensor_width=SENSOR;camdata.lens=LENS;camdata.clip_start=.05;camdata.clip_end=1000
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.seed=17
scene.cycles.max_bounces=6;scene.cycles.diffuse_bounces=3;scene.cycles.glossy_bounces=3;scene.cycles.transmission_bounces=4
scene.cycles.use_denoising=False;scene.render.threads_mode='FIXED';scene.render.threads=1
scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB';scene.render.film_transparent=False
scene.view_settings.view_transform='AgX';scene.view_settings.exposure=0;scene.view_settings.gamma=1
if stage=='stills':
 resolution=(960,540);samples=24;fps=None;timeline=[0,5.4,12.6]
elif stage=='preview':
 resolution=(320,180);samples=4;fps=8;timeline=[i/fps for i in range(int(DURATION*fps))]
else:
 resolution=(1920,1080);samples=64;fps=24;timeline=[i/fps for i in range(int(DURATION*fps))]
scene.render.resolution_x,scene.render.resolution_y=resolution;scene.cycles.samples=samples
scene.cycles.use_adaptive_sampling=(stage=='final');scene.cycles.adaptive_threshold=.01
if fps:scene.render.fps=fps
indices=range(len(timeline)) if len(cli_args)==5 else range(int(cli_args[5]),int(cli_args[6])+1)
assert len(indices)>0 and min(indices)>=0 and max(indices)<len(timeline)
out.mkdir(parents=True,exist_ok=True)
receiptPath=out/'walkthrough-receipt.json'
header={'stage':stage,'projectSHA':H(project),'glbSHA':H(glb),'rawReceiptSHA':H(raw),'renderer':bpy.app.version_string,'scriptSHA':H(pathlib.Path(__file__)),'pathRecipeSHA':H(HERE/'path.py'),'sourceFingerprint':initial,'resolution':resolution,'samples':samples,'denoise':False,'denoiseReason':'actual Blender 4.3.2 build has no OpenImageDenoise support; root authorized single-variable OFF fallback','fps':fps,'durationSeconds':DURATION,'cutSeconds':CUT,'eyeHeightM':EYE,'lensMm':LENS,'sensorMm':SENSOR,'horizontalFovDeg':H_FOV,'verticalFovDeg':V_FOV,'expectedFrameCount':len(timeline),'cameraBvh':static_bvh,'lighting':'same fixed diagnostic area lamps (2600 W/8m,1800 W/9m,1100 W/7m) and neutral world strength.45; illustrative energy settings, not lux/actual luminaire photometry','lightingPlanSHA':H(lighting_plan_file),'lightingMode':lighting_mode,'unchangedExternalLights':existing_lights,'proposedInternalLights':proposal,'addedGeometryCount':0,'silent':True,'priorIndependentVisualReview':reviewGate,'method':'actual exported KPA2 authored native front or legacy A1 geometry/material/transforms unchanged during render; fixed historical E24 camera/light only, no Blender architecture/product additions or hidden mesh'}
assert not receiptPath.exists(),'new passive diagnostic only'
for key in ['renderer','pathRecipeSHA','resolution','samples','denoise','durationSeconds','cutSeconds','eyeHeightM','lensMm','sensorMm','horizontalFovDeg','verticalFovDeg','cameraBvh','lightingPlanSHA','lightingMode','addedGeometryCount']:
 assert json.loads(json.dumps(header[key]))==ch[key], ('fixed control setup HOLD',key)
for key in ['renderer','pathRecipeSHA','resolution','samples','denoise','durationSeconds','cutSeconds','eyeHeightM','lensMm','sensorMm','horizontalFovDeg','verticalFovDeg','cameraBvh','lightingPlanSHA','lightingMode','addedGeometryCount']:
 assert json.loads(json.dumps(header[key]))==pch[key], ('fixed passive control setup HOLD',key)
assert len(header['proposedInternalLights'])==9
for before,after in zip(pch['proposedInternalLights'],header['proposedInternalLights']):
 assert before['energyW']==18 and after['energyW']==energy_w and {k:v for k,v in before.items()if k!='energyW'}=={k:v for k,v in after.items()if k!='energyW'}, 'non-exterior internal lamp change HOLD'
assert existing_lights==[] and len([o for o in scene.objects if o.type=='LIGHT'])==9 and header['proposedInternalLights']==pch['proposedInternalLights']
header['method']='KPA2 exact passive exported GLB unchanged; replace exterior studio rig/world only by one fictional south35 Nishita sky; nine 18W internal settings unchanged, no geometry or photometry claim'
header['lighting']='fictional open-sky south 35deg, Nishita procedural sky defaults and existing 9 illustrative interior area lights at 18W; no actual site or calibrated optical/lux claim'
header['exteriorLightingScenario']={'arm':daylight_arm,'scenarioSHA':H(scenario_path),'rawSouthRayProofSHA':H(rays_path),'ambientAssumption':'fictional clear unobstructed sky only, no added site/ground geometry or external area fill','removedExteriorLights':pch['unchangedExternalLights'],'actualSky':actual_sky,'sceneToSunWorldXYZ':list(actual_sun),'baseline18WImageSHA':H(passive_control_image),'baseline18WReceiptSHA':H(passive_control_receipt)}
header['passivePublicReceiptSHA']=H(passive_receipt);header['legacyKPA2ControlImageSHA']=H(control_image);header['legacyKPA2ControlReceiptSHA']=H(control_receipt);header['importedPassiveCeilingEmission']=emission_values

if receiptPath.exists():
 receipt=json.loads(receiptPath.read_text());assert receipt['header']==json.loads(json.dumps(header)),'resume config/source mismatch'
else:receipt={'header':header,'frames':[]}
saved={x['frame']:x for x in receipt['frames']};assert len(saved)==len(receipt['frames'])
for i in indices:
 t=timeline[i];sample=camera(t);f=out/f'frame-{i:06d}.png'
 if i in saved:
  assert f.exists() and H(f)==saved[i]['sha256'] and json.loads(json.dumps(sample))==saved[i]['camera'] # exact source/path camera
  continue
 assert not f.exists(),'unmanifested frame exists; do not silently reuse'
 cam.location=sample['blenderXYZm'];point(cam,sample['blenderTargetXYZm'])
 # deterministic sparse camera ray grid before rendering: identify visible native
 # XFX source OFF fixture triangle first hits, not analytic emitters or ceiling.
 pos=Vector(sample['blenderXYZm']);target=Vector(sample['blenderTargetXYZm']);forward=(target-pos).normalized();right=forward.cross(Vector((0,0,1))).normalized();up=right.cross(forward).normalized()
 def target_owner(obj):
  while obj:
   value=obj.get('selectableId')
   if isinstance(value,str) and value.startswith('fixture-fictional-cafe-light-reference-'):return value
   # glTF import may preserve root name even if extras absent; exact authored ID suffix.
   for f in d['fixtures']:
    if not f['id'].startswith('fixture-fictional-cafe-light-reference-'):continue
    if obj.name.endswith(f['id']):return f['id']
   obj=obj.parent
  return None
 hits={}
 for y in range(4,180,4):
  for x in range(4,960,4):
   h=(x+.5)/960*2-1;v=1-(y+.5)/540*2
   direction=(forward+right*(h*math.tan(math.radians(H_FOV)/2))+up*(v*math.tan(math.radians(V_FOV)/2))).normalized()
   ray=bvh.ray_cast(pos,direction,100)
   if ray[2] is None:continue
   owner=target_owner(triangle_owners[ray[2]])
   if owner:hits.setdefault(owner,[]).append([x,y])
 assert len(hits)>=1 and sum(len(v)for v in hits.values())>=3,('actual XFX first-hit visible upper image ray HOLD',hits)
 header['nativeOFFUpperImageFirstHitSamples']=hits
 def is_checkout(obj):
  key='fixture-fictional-cafe-checkout-only-reference-v1'
  while obj:
   if obj.get('selectableId')==key or obj.name.endswith(key):return True
   obj=obj.parent
  return False
 checkout_hits=[]
 for y in range(180,540,4):
  for x in range(4,960,4):
   h=(x+.5)/960*2-1;v=1-(y+.5)/540*2
   direction=(forward+right*(h*math.tan(math.radians(H_FOV)/2))+up*(v*math.tan(math.radians(V_FOV)/2))).normalized()
   ray=bvh.ray_cast(pos,direction,100)
   if ray[2] is not None and is_checkout(triangle_owners[ray[2]]):checkout_hits.append([x,y])
 assert len(checkout_hits)>=3,('checkout visible target first-hit HOLD',len(checkout_hits))
 header['nativeCheckoutLowerImageFirstHitSamples']=checkout_hits
 # fixed t5.4 actual source-ID/legacy name visibility witness, no screenshot
 # color heuristic. Record sparse first-hit mask and depth; no new lights/camera.
 def wall_owner(obj):
  while obj:
   if arm=='B' and obj.get('selectableId')=='wall-fictional-cafe-E-kitchen-front-authored':return True
   if arm=='A1' and obj.name in {'厨房_kitchen_FrontLeftPartition','厨房_kitchen_FrontRightPartition','厨房_kitchen_PortalHead','厨房_kitchen_PortalJamb','厨房_kitchen_PortalJamb.001'}:return True
   obj=obj.parent
  return False
 wall_hits={'left':[],'right':[],'header':[]}
 for y in range(4,540,4):
  for x in range(4,960,4):
   h=(x+.5)/960*2-1;v=1-(y+.5)/540*2
   direction=(forward+right*(h*math.tan(math.radians(H_FOV)/2))+up*(v*math.tan(math.radians(V_FOV)/2))).normalized()
   ray=bvh.ray_cast(pos,direction,100)
   if ray[2] is None or not wall_owner(triangle_owners[ray[2]]):continue
   X=ray[0].x+4.5;FL=ray[0].z
   role='left'if X<=2.935+1e-4 else'right'if X>=6.065-1e-4 else'header'
   if role=='header' and arm=='B':assert FL>=2.065-1e-4,'unexpected aperture obstruction'
   wall_hits[role].append([x,y,round(ray[3],6)])
 assert len(wall_hits['left'])>=3 and len(wall_hits['right'])>=3,('fixed wall visual target not visible', {k:len(v)for k,v in wall_hits.items()})
 header['kpa2NativeWallFirstHitMask']={'arm':arm,'roles':wall_hits,'counts':{k:len(v)for k,v in wall_hits.items()},'scope':'fixed sparse visible-source rays, not occlusion or clearance certification; header count reported, no camera change'}
 header['historicalE24ImageSHA']=H(oldstill)
 header['KPA2TerminalSHA']=H(terminal)
 for key in ['nativeOFFUpperImageFirstHitSamples','nativeCheckoutLowerImageFirstHitSamples','kpa2NativeWallFirstHitMask']:
  assert header[key]==ch[key]==pch[key],('fixed camera actual source first-hit mask HOLD',key)
 assert json.loads(json.dumps(sample))==ctl['frames'][0]['camera']==pctl['frames'][0]['camera'], 'fixed camera sample HOLD'



 bpy.context.view_layer.update();assert digest()==initial
 scene.render.filepath=str(f);start=time.monotonic();bpy.ops.render.render(write_still=True)
 assert f.stat().st_size>1000 and digest()==initial
 item={'frame':i,'timeSeconds':t,'shot':sample['shot'],'camera':sample,'file':f.name,'sha256':H(f),'bytes':f.stat().st_size,'elapsedSeconds':round(time.monotonic()-start,3),'sourceFingerprintUnchanged':True}
 receipt['frames'].append(item);receipt['frames'].sort(key=lambda x:x['frame'])
 receipt['terminal']='ALL_EXPECTED_FRAMES_RENDERED' if len(receipt['frames'])==len(timeline)else 'PARTIAL_CHECKPOINT'
 temp=receiptPath.with_suffix('.tmp');temp.write_text(json.dumps(receipt,indent=2)+'\n');os.replace(temp,receiptPath)
 print('ACTUAL_FRAME',i,stage,item['elapsedSeconds'],flush=True)
print(receipt.get('terminal'),stage,len(receipt['frames']),'expected',len(timeline))
