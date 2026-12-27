# Blender -b -t 1 --python-exit-code 23 --python walkthrough.py -- PROJECT GLB RAW_JSON OUTPUT STAGE [START END]
# Actual only after adopted authored-entry P0 fix + original strict full raw PASS.
import bpy,sys,json,hashlib,pathlib,struct,math,time,os,itertools,importlib.util
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
HERE=pathlib.Path(__file__).resolve().parent
sys.path.insert(0,str(HERE))
from path import camera,obstruction_samples,DURATION,CUT,LENS,SENSOR,H_FOV,V_FOV,EYE
cli_args=sys.argv[sys.argv.index('--')+1:]
assert len(cli_args)==4
lighting_mode='proposed'
lighting_plan_file=HERE/'lighting-plan.json'
lighting_plan=json.loads(lighting_plan_file.read_text())
assert len(lighting_plan['positions'])==9
project,glb,raw,out=map(pathlib.Path,cli_args);assert not out.exists();stage='EX1-fixed-exterior-still'
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
d=json.loads(project.read_text());r=json.loads(raw.read_text());p=d['project']
# Exact KPA2 independent raw admission, no fabricated new fixture receipt.
# A0 historical screenshot is actual E24. B visual first, optional fresh A1
# control repeat from exact old E raw. Same geometry/camera/light renderer.
arm='B' # same authored KPA2 native geometry; only exported passive ceiling differs
mode=os.environ.get('KPA2_EX1_ARM');assert mode in ('A0','B','A1');energy_w=18.0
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

# Explicit EX1 separate site context/40mm shot and prior south sky actual reference.
ext_dir=HERE.parent/'exterior-prereg';descriptor_path=ext_dir/'E-KPA2-B2-context.json';static_path=ext_dir/'static-exterior-site-receipt.json';helper_path=ext_dir/'exterior-site-context.py'
assert H(descriptor_path)=='de9c8615e0156572b339ed827fb9c03a5ed34229f232f5fac2881483c9315bbc' and H(static_path)=='15f7d4cfa2cf93a5e9e92611945bf6b4bef2fde02bf927911b33b4e92b641189' and H(helper_path)=='0fd766e8d49541d4162afb84f139d619d9c914b39ed76c8195fc826c4a00e08d'
descriptor=json.loads(descriptor_path.read_text());static=json.loads(static_path.read_text());assert descriptor['source']['projectSHA256']==H(project) and descriptor['source']['cgGLBSHA256']==H(glb) and descriptor['source']['passivePublicReceiptSHA256']==H(passive_receipt)
assert static['terminal']=='KPA2_EXTERIOR_SITE_SOURCE_STATIC_PASS_ONLY' and static['positiveOverlapCount']==0 and static['sourceMeshBounds']==1104 and static['sourceSitePairChecks']==6624 and static['projection']['margin']>=.08
shot=static['shot'];assert shot['id']=='KPA2-E-EX1-front40' and shot['planEyeM']==[4.5,24.75,1.62] and shot['planTargetM']==[4.5,11.5,1.62] and shot['lensMm']==40 and shot['sensorMm']==36 and shot['nearClipM']==.05
src_south=pathlib.Path('/tmp/E-MUGI-kitchen-front-E24-south35-B-actual');south_receipt=src_south/'walkthrough-receipt.json';south_image=src_south/'frame-000001.png';south_compare=src_south/'comparison.json';assert H(south_receipt)=='74b4bb263adfbb0df3f9960e642db5681cc44dbc8a927e1d5e481e65cad94819' and H(south_image)=='06ebaed9cd40705a88d8d09f6baa6bc4cde5d92c1c05136406c501bdc552f2ab' and H(south_compare)=='435311ea02e1efb4954a8958cbfa02b06bc71968456366e079f840588a6191c0'
sh=json.loads(south_receipt.read_text())['header'];assert sh['glbSHA']==H(glb)and sh['projectSHA']==H(project) and sh['sourceFingerprint']==pch['sourceFingerprint'] and sh['exteriorLightingScenario']['arm']=='B-south35' and json.loads(south_compare.read_text())['terminal']=='HOLD_KPA2_SOUTH35_DAYLIGHT_RESPONSE'
sp=importlib.util.spec_from_file_location('ex1context',helper_path);site=importlib.util.module_from_spec(sp);sp.loader.exec_module(site)
out.mkdir();preflight_path=out/'preflight.json';preflight={'terminal':'HOLD','mode':mode,'sourceGLBSHA':H(glb),'sourceProjectSHA':H(project),'descriptorSHA':H(descriptor_path),'staticSHA':H(static_path),'skyPriorReceiptSHA':H(south_receipt),'checks':{}}
def persist():preflight_path.write_text(json.dumps(preflight,ensure_ascii=False,indent=2)+'\n')
def req(ok,why):
 preflight['checks'][why]=bool(ok)
 if not ok:preflight['terminal']='HOLD'
 persist();assert ok,why
persist()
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
def canon(x):return json.dumps(x,sort_keys=True,ensure_ascii=False,allow_nan=False,separators=(",",":")).encode()

def stable(v):
 if isinstance(v,(str,bool,int,float)) or v is None:return v
 try:return tuple(v)
 except TypeError:return str(v)

def supplementary(objects):
 """Independent imported source fingerprint, including UVs/colors/packed images and visibility."""
 h=hashlib.sha256()
 def add(x):h.update(canon(x));h.update(b"\n")
 mats=set();images=set()
 for o in sorted(objects,key=lambda x:x.name):
  add([o.name,o.type,o.parent.name if o.parent else None,o.hide_render,o.hide_viewport,o.hide_get(),list(o.users_collection[i].name for i in range(len(o.users_collection))),[[float(v) for v in r] for r in o.matrix_world]])
  if o.type!="MESH":continue
  m=o.data
  add([m.name,len(m.vertices),len(m.polygons),len(m.edges),len(m.loops),m.uv_layers.active.name if m.uv_layers.active else None])
  for v in m.vertices:h.update(struct.pack("<3d",*v.co))
  for p in m.polygons:add([list(p.vertices),p.material_index,p.use_smooth])
  for uv in m.uv_layers:
   add([uv.name,uv.active_render,len(uv.data)])
   for q in uv.data:h.update(struct.pack("<2d",*q.uv))
  for a in m.color_attributes:
   add([a.name,a.domain,a.data_type,len(a.data)])
   for q in a.data:h.update(struct.pack("<4d",*q.color))
  for s in o.material_slots:
   add([s.link,s.material.name if s.material else None])
   if s.material:mats.add(s.material)
 for mat in sorted(mats,key=lambda x:x.name):
  add([mat.name,mat.use_nodes,list(mat.diffuse_color),mat.metallic,mat.roughness])
  if mat.node_tree:
   for node in sorted(mat.node_tree.nodes,key=lambda x:x.name):
    add([node.name,node.bl_idname,[(q.name,stable(q.default_value)) for q in node.inputs if hasattr(q,"default_value")]])
    im=getattr(node,"image",None)
    if im:images.add(im);add([node.name,im.name])
   add(sorted([(q.from_node.name,q.from_socket.name,q.to_node.name,q.to_socket.name) for q in mat.node_tree.links]))
 for im in sorted(images,key=lambda x:x.name):
  add([im.name,im.source,list(im.size),im.colorspace_settings.name,im.alpha_mode,len(im.packed_files)])
  # GLB's embedded textures must remain packed: no external lookup or replacement.
  assert len(im.packed_files)>0,"unpacked source texture HOLD "+im.name
  for p in im.packed_files:
   h.update(hashlib.sha256(p.packed_file.data).digest())
 return h.hexdigest()

supplementaryInitial=supplementary(imported)
req(initial=='42d98605ab2e9b2903b408a8babdc24adfaff4b4aadec3e6da26d2d02b9027f6' and initial==sh['sourceFingerprint'],'exact native imported source fingerprint')
req(len([o for o in imported if o.type=='MESH'])==1104 and all(not o.hide_render and not o.hide_viewport and not o.hide_get() for o in imported),'all native source objects visible and count')
contextObjects,contextReceipt=site.realize(imported,descriptor) if mode=='B' else ([],{})
contextFingerprint=supplementary(contextObjects)
req(digest()==initial and supplementary(imported)==supplementaryInitial,'source unchanged after context creation')
req((len(contextObjects)==6 and contextReceipt['sourceAabbPairChecks']==6624) if mode=='B' else not contextObjects,'exact context role count or absent control')
preflight['context']=contextReceipt;preflight['sourceFingerprint']=initial;preflight['sourceSupplementaryFingerprint']=supplementaryInitial;preflight['contextFingerprint']=contextFingerprint;persist()
def build_bvh(objects):
 vv=[];tt=[];owners=[]
 for o in objects:
  if o.type!='MESH':continue
  start=len(vv);o.data.calc_loop_triangles();vv.extend(tuple(o.matrix_world@v.co) for v in o.data.vertices)
  for t in o.data.loop_triangles:tt.append(tuple(start+i for i in t.vertices));owners.append(o)
 return (BVHTree.FromPolygons(vv,tt,all_triangles=True),owners,len(tt)) if tt else (None,[],0)
source_bvh,source_owners,source_tris=build_bvh(imported);context_bvh,context_owners,context_tris=build_bvh(contextObjects);combined,combined_owners,total_tris=build_bvh(imported+contextObjects)
req(source_tris==199574 and context_tris==(74 if mode=='B'else 0) and total_tris==source_tris+context_tris,'exact native/context triangle counts')
# Source world corners projected with actual camera, no context used to disguise crop.
from mathutils import Vector
E=shot['planEyeM'];T=shot['planTargetM'];eye=Vector((E[0]-4.5,-(E[1]-5.75),E[2]));target=Vector((T[0]-4.5,-(T[1]-5.75),T[2]));forward=(target-eye).normalized();right=forward.cross(Vector((0,0,1))).normalized();up=right.cross(forward).normalized();hF=shot['horizontalFovDeg'];vF=shot['verticalFovDeg'];htan=math.tan(math.radians(hF)/2);vtan=math.tan(math.radians(vF)/2)
corners=[]
for o in imported:
 if o.type!='MESH':continue
 vv=[o.matrix_world@v.co for v in o.data.vertices];lo=[min(v[i]for v in vv)for i in range(3)];hi=[max(v[i]for v in vv)for i in range(3)];corners.extend(itertools.product(*zip(lo,hi)))
req(len(corners)==8832,'actual projected world source corner count');q=np.asarray(corners,dtype=float)-np.asarray(eye);dep=q@np.asarray(forward);req(bool(np.all(dep>.05)),'all source corners beyond near plane')
x=.5+(q@np.asarray(right))/(2*dep*htan);y=.5+(q@np.asarray(up))/(2*dep*vtan);bounds=[[float(x.min()),float(y.min())],[float(x.max()),float(y.max())]];margin=min(*bounds[0],*(1-np.array(bounds[1])));req(margin>=.08,'fixed full source 8 percent exterior framing margin')
nearest=combined.find_nearest(eye);req(nearest[0] is not None and nearest[3]>=.23,'fixed virtual eye static minimum .23m')
for h,v in [(0,0),(-1,-1),(-1,1),(1,-1),(1,1)]:
 ray=(forward+right*(h*htan)+up*(v*vtan)).normalized();req(combined.ray_cast(eye,ray,.35)[0] is None,f'fixed camera near-frustum {h},{v} clear')
preflight['camera']={'shot':shot,'eyeWorld':list(eye),'targetWorld':list(target),'boundsNormalizedBottomOrigin':bounds,'margin':float(margin),'nearSourceDepthM':float(dep.min()),'nearestCombinedM':nearest[3],'nearFrustumProbes':5,'sourceTriangles':source_tris,'contextTriangles':context_tris,'combinedTriangles':total_tris,'scope':'fixed synthetic virtual eye and source corner projection only, no human route/accessibility'};persist()
# Fixed sparse 4px actual source first-hit sample at 960x540. Source geometry and
# context independently intersected; transparent surfaces counted as geometry only.
roles={'entry':[],'left-window':[],'right-window':[],'sign':[]};contextHits={x['role']:[]for x in descriptor['roles']};counts={'sourceFront':0,'newContextInBackground':0,'allowedSubFloorOnlyOcclusion':0,'background':0,'forbiddenSourceOcclusion':0}
sourceIDs={'opening-fictional-cafe-morning-light-entry':'entry','opening-fictional-cafe-morning-light-left':'left-window','opening-fictional-cafe-morning-light-right':'right-window'}
def source_role(o):
 a=o
 while a:
  sid=a.get('selectableId')
  if sid in sourceIDs:return sourceIDs[sid]
  if (a.get('primaryFacade') and a.get('facadeSignText')=='MORNING LIGHT' and a.get('facadeRole') in ('signage-glyph-face','signage-glyph-return')):return 'sign'
  a=a.parent
 return None
for py in range(2,540,4):
 for px in range(2,960,4):
  h=(px+.5)/960*2-1;v=1-(py+.5)/540*2;ray=(forward+right*(h*htan)+up*(v*vtan)).normalized();a=source_bvh.ray_cast(eye,ray,1000);b=context_bvh.ray_cast(eye,ray,1000) if context_bvh else (None,None,None,None)
  so=source_owners[a[2]] if a[2] is not None else None;co=context_owners[b[2]] if b[2] is not None else None
  if co is not None and (so is None or b[3]<a[3]):
   if so is None:counts['newContextInBackground']+=1
   elif so.name=='Shell_Floor' and a[0].z<0:counts['allowedSubFloorOnlyOcclusion']+=1
   else:counts['forbiddenSourceOcclusion']+=1
   role=co.get('sourceRole');assert role in contextHits;contextHits[role].append([px,py,round(b[3],6)])
  elif so is not None:
   counts['sourceFront']+=1;role=source_role(so)
   if role:roles[role].append([px,py,round(a[3],6)])
  else:counts['background']+=1
preflight['sourceFirstHitMasks']=roles;preflight['contextFirstHitMasks']=contextHits;preflight['visibilityCounts']=counts;persist()
req(sum(counts.values())==240*135 and counts['forbiddenSourceOcclusion']==0,'fixed actual source visibility; no forbidden context occlusion')
for role,rows in roles.items():req(len(rows)>=3,f'actual visible native {role} source first-hit minimum three')
if mode=='B':
 req(counts['newContextInBackground']>0,'context grounding background actually visible')
 for role in ('shadow-receiving-ground','entrance-approach','street'):req(len(contextHits[role])>=3,f'actual visible context {role} first-hit minimum three')
else:req(not any(contextHits.values()),'no context first hit in control')
req(digest()==initial and supplementary(imported)==supplementaryInitial and supplementary(contextObjects)==contextFingerprint,'source and context unchanged after actual geometry checks')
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
req(len([o for o in scene.objects if o.type=='MESH'])==sum(o.type=='MESH'for o in imported)+len(contextObjects),'no extra geometry beyond explicit context')
req(digest()==initial and supplementary(imported)==supplementaryInitial and supplementary(contextObjects)==contextFingerprint,'source and context unchanged after world and lights')


req(actual_sky==sh['exteriorLightingScenario']['actualSky'] and list(actual_sun)==sh['exteriorLightingScenario']['sceneToSunWorldXYZ'],'exact prior actual fictional south35 sky settings')
req(proposal==pch['proposedInternalLights'] and existing_lights==[] and len([o for o in scene.objects if o.type=='LIGHT'])==9,'same nine internal renderer settings; no studio/exterior lamps')
camdata=bpy.data.cameras.new('DIAGNOSTIC EX1 fixed exterior camera');cam=bpy.data.objects.new('DIAGNOSTIC EX1 fixed exterior camera',camdata);scene.collection.objects.link(cam);scene.camera=cam
camdata.type='PERSP';camdata.sensor_fit='HORIZONTAL';camdata.sensor_width=36;camdata.lens=40;camdata.clip_start=.05;camdata.clip_end=1000;cam.location=eye;cam.rotation_euler=(target-eye).to_track_quat('-Z','Y').to_euler()
scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.seed=17;scene.cycles.max_bounces=6;scene.cycles.diffuse_bounces=3;scene.cycles.glossy_bounces=3;scene.cycles.transmission_bounces=4;scene.cycles.use_denoising=False;scene.render.threads_mode='FIXED';scene.render.threads=1;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB';scene.render.film_transparent=False;scene.view_settings.view_transform='AgX';scene.view_settings.exposure=0;scene.view_settings.gamma=1;scene.render.resolution_x=960;scene.render.resolution_y=540;scene.cycles.samples=24;scene.cycles.use_adaptive_sampling=False;scene.cycles.adaptive_threshold=.01
bpy.context.view_layer.update();req(digest()==initial and supplementary(imported)==supplementaryInitial and supplementary(contextObjects)==contextFingerprint,'source and context exact immediately before render')
preflight['terminal']='PASS_EX1_ACTUAL_SOURCE_CONTEXT_GEOMETRY_ONLY';preflight['actualSky']=actual_sky;preflight['sceneToSunWorldXYZ']=list(actual_sun);preflight['internalLights']=proposal;preflight['exteriorLights']=existing_lights;preflight['nativePassiveEmission']=emission_values;persist()
f=out/'frame-EX1.png';assert not f.exists();scene.render.filepath=str(f);start=time.monotonic();bpy.ops.render.render(write_still=True);elapsed=time.monotonic()-start
req(f.stat().st_size>1000 and digest()==initial and supplementary(imported)==supplementaryInitial and supplementary(contextObjects)==contextFingerprint,'source and context unchanged after render')
result={'terminal':'EX1_B_ONLY_ACTUAL_PARTIAL_DIAGNOSTIC_A0_A1_PENDING'if mode=='B'else'EX1_CONTROL_ACTUAL_STILL_ONLY','mode':mode,'projectSHA':H(project),'glbSHA':H(glb),'rawCADProofSHA':H(raw),'descriptorSHA':H(descriptor_path),'staticSHA':H(static_path),'scriptSHA':H(pathlib.Path(__file__)),'preflightSHA':H(preflight_path),'sourceFingerprint':initial,'sourceSupplementaryFingerprint':supplementaryInitial,'contextFingerprint':contextFingerprint,'sourceUnchanged':True,'contextUnchanged':True,'sourceFirstHitCounts':{k:len(v)for k,v in roles.items()},'contextFirstHitCounts':{k:len(v)for k,v in contextHits.items()},'camera':preflight['camera'],'actualSky':actual_sky,'internalLights':proposal,'nativePassiveEmission':emission_values,'renderSettings':{'renderer':bpy.app.version_string,'resolution':[960,540],'samples':24,'seed':17,'denoise':False,'adaptive':False,'exposure':0,'gamma':1,'AgX':True,'threads':1},'frame':{'file':f.name,'sha256':H(f),'bytes':f.stat().st_size,'elapsedSeconds':round(elapsed,3)},'independentVisualReviewPending':True,'scope':'fixed exterior sightline and fictional source context only; not actual site/photometry/accessibility/AAA or interior daylight gate'}
(out/'EX1-receipt.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n');print(result['terminal'],result['frame'],flush=True)
