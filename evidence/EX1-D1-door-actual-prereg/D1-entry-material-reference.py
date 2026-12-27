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
arm='B';d1arm=os.environ['EX1_D1_ARM'];assert d1arm in ('A0','B','A1')
d1root=pathlib.Path('/tmp/ex1-door-actual')
a0_dir=pathlib.Path('/tmp/ex1-s2-actual/A0');bmask_dir=pathlib.Path('/tmp/ex1-s2-actual/B')
lighting_mode='proposed'
lighting_plan_file=HERE/'lighting-plan.json'
lighting_plan=json.loads(lighting_plan_file.read_text())
assert len(lighting_plan['positions'])==9
project,glb,raw,out=map(pathlib.Path,cli_args);assert not out.exists();stage='EX1-fixed-exterior-still'
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
d=json.loads(project.read_text());r=json.loads(raw.read_text());p=d['project']
# Independent acquired raw accent scope: original V1 Undo HOLD remains.
mode=os.environ.get('KPA2_EX1_ACCENT_ARM');assert mode=='B-active';energy_w=18.0
assert H(project)=='83120d016dafd987866159de119c2a395d1a9e2058220d6c94e6c462d94a8218' and H(glb)=='0af20295deeba17e2c9e00f1c91e401b5d8230c58a282743046e6e0e9b325c37' and H(raw)=='383afa0c134c2486594babe62ac552730cc3219a313e38c3ebde4c876e2da55e'
assert r['terminal']=='PASS_KPA2_ACQUIRED_ACTIVE_RAW_ACCENT_ONLY_SCOPE' and r['originalUndoHold']=='PRESERVED' and r['A1']=='NOT_RUN_AFTER_ORIGINAL_UNDO_HOLD' and r['sourceGeometryAndNonTargetExact']
old_glb=pathlib.Path('/tmp/E-MUGI-kitchen-front-passive-actual/B/cg-passive.glb');old_project=HERE.parent/'cafe-E-KPA2-MUGI-native-front-design.floorplan.json';assert H(old_glb)=='2a4f33fdc32b8d707c63ed51b82931b21ac0a8aa3908e9bc4293e9a0105567a1'and H(old_project)=='28d550e18ba202a99c0064eac0415dd5b1c18ec9110626aea927bb61039ecbdc'
old_native=pathlib.Path('/tmp/KPA2-accent-v1-actual-1440/A0/before.json');old_doc=json.loads(old_native.read_bytes());old_doc['project']['facade']['accentColor']='#6b452b';old_doc['project']['facade']['authoredAccentTintV1']={'schemaVersion':1,'mode':'authored-accent-color'};assert old_doc==d
# Recheck exact raw material delta independently, not simply a receipt assertion.
def read_glb(p):
 with p.open('rb')as f:
  magic,v,total=struct.unpack('<4sII',f.read(12));assert(magic,v,total)==(b'glTF',2,p.stat().st_size);n,t=struct.unpack('<II',f.read(8));assert t==0x4e4f534a;j=json.loads(f.read(n));n,t=struct.unpack('<II',f.read(8));assert t==0x004e4942 and f.tell()+n==total;return j,hashlib.file_digest(f,'sha256').hexdigest()
A,ab=read_glb(old_glb);B,bb=read_glb(glb);assert ab==bb=='f470900bb0708364511d643d4453fd6b6284d87692c792ae05a8e7ce1bb8bd87'
TARGET_MAT='FacadeMaterial_facade-pbr-v1_timber_accent';old_factor=[0.5332764040016892,0.25818285291079235,0.08865558627723595,1];new_factor=[0.14702726648767014,0.059511238155621766,0.024157632443547246,1];f32=lambda x:struct.unpack('<f',struct.pack('<f',x))[0];OLD32=tuple(map(f32,old_factor));NEW32=tuple(map(f32,new_factor))
assert A['materials'][172]['name']==B['materials'][172]['name']==TARGET_MAT and A['materials'][172]['pbrMetallicRoughness'].pop('baseColorFactor')==old_factor and B['materials'][172]['pbrMetallicRoughness'].pop('baseColorFactor')==new_factor
for k,v in {'facadeMaterialTintAuthority':'authored-accent-v1','facadeMaterialAuthoredTint':'#6b452b','facadeMaterialEffectiveTint':'#6b452b'}.items():assert B['materials'][172]['extras'].pop(k)==v and k not in A['materials'][172]['extras']
revision=[]
for x,y in zip(A['nodes'],B['nodes']):
 xe=x.get('extras',{});ye=y.get('extras',{})
 if 'facadeRevision'in xe:revision.append((xe.pop('facadeRevision'),ye.pop('facadeRevision')))
 else:assert 'facadeRevision'not in ye
assert len(revision)==646 and set(revision)=={('facade-revision-19u8d3r1mzbsav','facade-revision-00np3qe1fx4ym6')} and A==B
assert r['raw']['cg-passive.glb']['newSHA']==H(glb) and r['raw']['cg-passive.glb']['oldSHA']==H(old_glb) and r['raw']['cg-passive.glb']['binSHA']==bb
# Exact prior EX1 B image/context, same fictional south35 world and technical source fingerprints.
control_dir=pathlib.Path('/tmp/E-KPA2-EX1-B-actual');control_receipt=control_dir/'EX1-receipt.json';control_preflight=control_dir/'preflight.json';control_image=control_dir/'frame-EX1.png';assert H(control_receipt)=='24d4ca128e94041aedf513585ab99568bf75b94d965341d48bdad9736286ccb1'and H(control_preflight)=='8f79563ae748377a240f446533d81cdd51b36be2fc1205aa7f0fbc9b6fd45b14'and H(control_image)=='ebb242acbf6446c4f13d7c95fe5ff594ba41936c46bfa970759ae22795c43783'
ctl=json.loads(control_receipt.read_bytes());cpre=json.loads(control_preflight.read_bytes());assert ctl['terminal']=='EX1_B_ONLY_ACTUAL_PARTIAL_DIAGNOSTIC_A0_A1_PENDING' and ctl['sourceUnchanged'] and ctl['contextUnchanged'] and ctl['glbSHA']==H(old_glb) and ctl['projectSHA']==H(old_project) and cpre['terminal']=='PASS_EX1_ACTUAL_SOURCE_CONTEXT_GEOMETRY_ONLY' and all(cpre['checks'].values())
pch={'proposedInternalLights':ctl['internalLights'],'importedPassiveCeilingEmission':ctl['nativePassiveEmission']};sh={'exteriorLightingScenario':{'actualSky':ctl['actualSky'],'sceneToSunWorldXYZ':cpre['sceneToSunWorldXYZ']}}
assert H(lighting_plan_file)=='22e2989bcbc75ef4df2ac88b67c30b0a7dc5d85326af01e36e446e6c306b6fe8' and bpy.app.version_string=='4.3.2'
ext_dir=HERE.parent/'exterior-prereg';descriptor_path=ext_dir/'E-KPA2-B2-context-accent-active.json';static_path=ext_dir/'static-exterior-site-receipt.json';helper_path=ext_dir/'exterior-site-context.py';old_descriptor=ext_dir/'E-KPA2-B2-context.json'
assert H(descriptor_path)=='9113a4bb9d2c105930017f2dea4a45b8bb2e5ca69c02741646bd1961c0ad5f0d'and H(static_path)=='15f7d4cfa2cf93a5e9e92611945bf6b4bef2fde02bf927911b33b4e92b641189'and H(helper_path)=='0fd766e8d49541d4162afb84f139d619d9c914b39ed76c8195fc826c4a00e08d'and H(old_descriptor)==ctl['descriptorSHA']
descriptor=json.loads(descriptor_path.read_bytes());prior_descriptor=json.loads(old_descriptor.read_bytes());static=json.loads(static_path.read_bytes());assert descriptor['source']['projectSHA256']==H(project)and descriptor['source']['cgGLBSHA256']==H(glb)and descriptor['source']['passivePublicReceiptSHA256']==H(raw)
for key in ['roles','geometryBudget','sourceSlabReference','entryReference','notIncluded']:assert descriptor[key]==prior_descriptor[key]
assert static['terminal']=='KPA2_EXTERIOR_SITE_SOURCE_STATIC_PASS_ONLY'and static['sourceSitePairChecks']==6624
shot=static['shot'];assert shot==ctl['camera']['shot']
sp=importlib.util.spec_from_file_location('ex1context',helper_path);site=importlib.util.module_from_spec(sp);sp.loader.exec_module(site)
out.mkdir();preflight_path=out/'preflight.json';preflight={'terminal':'HOLD','mode':mode,'sourceGLBSHA':H(glb),'sourceProjectSHA':H(project),'descriptorSHA':H(descriptor_path),'staticSHA':H(static_path),'acquiredRawReceiptSHA':H(raw),'priorEX1ReceiptSHA':H(control_receipt),'checks':{}}
def persist():preflight_path.write_text(json.dumps(preflight,ensure_ascii=False,indent=2)+'\n')
def req(ok,why):
 preflight['checks'][why]=bool(ok)
 if not ok:preflight['terminal']='HOLD'
 persist();assert ok,why
persist()
bpy.ops.wm.read_factory_settings(use_empty=True)
actual_glb=glb if arm!='B' else pathlib.Path('/tmp/ex1-s2-source/B-S2-proper-outward-CG-only.glb')
if arm=='B':
 assert H(actual_glb)=='a89389071afaa82d8d001cfa6bedb8894a7b6e1769f68dff9fb9d9d0e098d9ef'
 aj,abin=read_glb(glb);bj,bbin=read_glb(actual_glb);assert abin==bbin
 arow=aj['nodes'][367];brow=bj['nodes'][367];assert arow['name']==brow['name']=='Facade_Signage_facade-signage-1bngwpt1cb4q70'
 assert [brow['matrix'][i] for i in (8,9,10,11)]==[-arow['matrix'][i] for i in (8,9,10,11)]
 brow['matrix']=arow['matrix'];assert aj==bj
s2glb=actual_glb
if d1arm=='B':
 actual_glb=pathlib.Path('/tmp/ex1-door-source/B-D1-explicit-glazing-reference-only.glb')
 assert H(actual_glb)=='ff2fd8beaec005ddc6243b34567d5a59b9338fd131f4450546e3538d928a581f'
 aj,abin=read_glb(s2glb);bj,bbin=read_glb(actual_glb);assert abin==bbin
 for node in (174,175):
  assert aj['nodes'][node]==bj['nodes'][node];m=aj['nodes'][node]['mesh']
  assert aj['meshes'][m]['primitives'][0]['material']==167 and bj['meshes'][m]['primitives'][0]['material']==168
  bj['meshes'][m]['primitives'][0]['material']=167
 assert aj==bj
bpy.ops.import_scene.gltf(filepath=str(actual_glb))
scene=bpy.context.scene
imported=list(scene.objects)
assert any(o.type=='MESH' for o in imported)
assert not any(o.type in {'LIGHT','CAMERA'} for o in imported)
scene.unit_settings.system='METRIC';scene.unit_settings.scale_length=1
W,D,Ht=p['frontage'],p['depth'],p['ceilingHeight']
assert (W,D,Ht)==(9,11.5,2.8)
def matrixrows(o):
 return [[float(v)for v in row]for row in o.matrix_world]
def target(o):
 a=o
 while a:
  if a.get('facadeRole')=='signage' and a.get('facadeSignText')=='MORNING LIGHT':return True
  a=a.parent
 return False
def world_matrix(o,normalizeS2=False):
 return a0_matrices[o.name] if normalizeS2 and arm=='B' and target(o) else matrixrows(o)
bpy.context.view_layer.update()
roots=[o for o in imported if o.get('facadeRole')=='signage' and o.get('facadeSignText')=='MORNING LIGHT'];assert len(roots)==1;sign_root=roots[0]
current_matrices={o.name:matrixrows(o)for o in imported if target(o)}
assert len(current_matrices)==25
if arm=='A0':
 a0_matrices=current_matrices
 (out/'S2-matrices.json').write_text(json.dumps(current_matrices,sort_keys=True,separators=(',',':'))+'\n')
else:
 a0_matrices=json.loads((a0_dir/'S2-matrices.json').read_text());assert set(a0_matrices)==set(current_matrices)
 if arm=='A1':assert current_matrices==a0_matrices
 else:
  # Actual virtual-source reflection about the source sign plane; test all 25 target world matrices.
  ar=np.array(a0_matrices[sign_root.name]);br=np.array(current_matrices[sign_root.name]);assert np.linalg.det(ar[:3,:3])<-.999 and np.linalg.det(br[:3,:3])>.999
  reflect=np.eye(4);reflect[1,1]=-1;reflect[1,3]=2*ar[1,3]
  for key in current_matrices:assert np.max(np.abs(np.array(current_matrices[key])-reflect@np.array(a0_matrices[key])))<=.000002,key
face_mat=bpy.data.materials.get('FacadeSignLetters_facade-signage-1bngwpt1cb4q70');return_mat=bpy.data.materials.get('FacadeSignReturns_facade-signage-1bngwpt1cb4q70')
for material,expected in ((face_mat,.88),(return_mat,.72)):
 assert material and material.use_nodes
 nodes=[q for q in material.node_tree.nodes if q.label=='Metallic Factor'];assert len(nodes)==1 and nodes[0].bl_idname=='ShaderNodeMath' and nodes[0].operation=='MULTIPLY' and not nodes[0].inputs[1].is_linked and nodes[0].inputs[1].default_value==f32(expected)
preflight['S2MatrixScope']={'arm':arm,'actualGLBSHA':H(actual_glb),'targetWorldMatrixCount':len(current_matrices),'signedRootDet':float(np.linalg.det(np.array(current_matrices[sign_root.name])[:3,:3]))};persist()
def digest(normalizeAccent=False,normalizeS2=False):
 h=hashlib.sha256()
 for o in sorted(imported,key=lambda x:x.name):
  h.update(o.name.encode());h.update(o.type.encode());h.update(struct.pack('<16d',*(v for row in world_matrix(o,normalizeS2) for v in row)))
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
    for i,s in enumerate(node.inputs):
     if hasattr(s,'default_value'):
      v=OLD32 if normalizeAccent and mat.name==TARGET_MAT and node.label=='Color Factor' and i==7 else s.default_value;h.update(str(tuple(v) if hasattr(v,'__len__') and not isinstance(v,str) else v).encode())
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
assert emission_values==pch['importedPassiveCeilingEmission'], 'same passive imported source emission HOLD'
# Actual Blender GLTF importer pbrMetallicRoughness.py label Color Factor, RGBA MULTIPLY, input[7] stores linear factor; normalize only in hash, no source mutation.
accent=[m for m in bpy.data.materials if m.name==TARGET_MAT];assert len(accent)==1 and accent[0].use_nodes
accent_nodes=[n for n in accent[0].node_tree.nodes if n.label=='Color Factor'];assert len(accent_nodes)==1
accent_node=accent_nodes[0];assert accent_node.bl_idname=='ShaderNodeMix' and accent_node.data_type=='RGBA' and accent_node.blend_type=='MULTIPLY' and not accent_node.inputs[7].is_linked and tuple(accent_node.inputs[7].default_value)==NEW32
preflight['actualAccentFactorSocket']={'material':TARGET_MAT,'node':accent_node.name,'label':accent_node.label,'inputIndex':7,'oldNativeFloat32':list(OLD32),'actualNativeFloat32':list(accent_node.inputs[7].default_value),'noMaterialMutation':True};persist()
def canon(x):return json.dumps(x,sort_keys=True,ensure_ascii=False,allow_nan=False,separators=(",",":")).encode()

def stable(v):
 if isinstance(v,(str,bool,int,float)) or v is None:return v
 try:return tuple(v)
 except TypeError:return str(v)

def supplementary(objects,normalizeAccent=False,normalizeS2=False):
 """Independent imported source fingerprint, including UVs/colors/packed images and visibility."""
 h=hashlib.sha256()
 def add(x):h.update(canon(x));h.update(b"\n")
 mats=set();images=set()
 for o in sorted(objects,key=lambda x:x.name):
  add([o.name,o.type,o.parent.name if o.parent else None,o.hide_render,o.hide_viewport,o.hide_get(),list(o.users_collection[i].name for i in range(len(o.users_collection))),world_matrix(o,normalizeS2)])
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
    add([node.name,node.bl_idname,[(q.name,stable(OLD32 if normalizeAccent and mat.name==TARGET_MAT and node.label=='Color Factor' and i==7 else q.default_value)) for i,q in enumerate(node.inputs) if hasattr(q,"default_value")]])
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
active_prior=json.loads(pathlib.Path('/tmp/E-KPA2-EX1-accent-active-B-actual/preflight.json').read_text())
s2priorpath=pathlib.Path('/tmp/ex1-s2-actual/B-still/EX1-accent-receipt.json')
s2prior=json.loads(s2priorpath.read_text());assert s2prior['frame']['sha256']=='4b2c1c69016b79809209cd9f4ebcec5882961122eb5ce9dc010caab2c2aef011'
assert s2prior['glbSHA']==H(s2glb) and s2prior['sourceUnchanged'] and s2prior['contextUnchanged'] and s2prior['sourceFingerprint']=='00026270d550103e08fd90056a1af641f412f54fd67f460c9a012b49bb66afe3' and s2prior['sourceSupplementaryFingerprint']=='b8976d4bc0d0b5d7e0c8d1dcca700ad11269c2f102ae7582b732c838b5762e7e'
if d1arm!='B':
 req(digest()==s2prior['sourceFingerprint'] and supplementary(imported)==s2prior['sourceSupplementaryFingerprint'],'unchanged exact S2 actual native source')
 req(digest(False,True)==active_prior['sourceFingerprint'] and supplementary(imported,False,True)==active_prior['sourceSupplementaryFingerprint'],'prior active normalized sign exact')
# Canonical actual per-owner graph comparison independent of autogenerated material names.
def anc(o,key,val):
 while o:
  if o.get(key)==val:return True
  o=o.parent
 return False
def leaf(o):return bool(o.get('openingDoorLeaf')) and bool(o.get('sliding')) and anc(o,'selectableId','opening-fictional-cafe-morning-light-entry')
def window(o):return any(anc(o,'selectableId',x)for x in ('opening-fictional-cafe-morning-light-left','opening-fictional-cafe-morning-light-right'))
def item_value(x):
 if isinstance(x,(str,int,float,bool)) or x is None:return x
 if hasattr(x,'to_dict'):return {str(k):item_value(v)for k,v in x.to_dict().items()}
 try:return [item_value(v)for v in x]
 except TypeError:return str(x)
def props(o):return {k:item_value(o[k])for k in o.keys() if k!='_RNA_UI'}
mat_cache={}
def mat_graph(mat):
 if mat.name in mat_cache:return mat_cache[mat.name]
 q={'useNodes':mat.use_nodes,'diffuseColor':list(mat.diffuse_color),'metallic':mat.metallic,'roughness':mat.roughness,'custom':props(mat),'settings':{k:item_value(getattr(mat,k))for k in ('surface_render_method','use_backface_culling','use_transparency_overlap','blend_method','shadow_method','alpha_threshold')if hasattr(mat,k)}}
 if mat.node_tree:
  nodes=[]
  for n in sorted(mat.node_tree.nodes,key=lambda x:x.name):
   row={'name':n.name,'type':n.bl_idname,'label':n.label,'inputs':[(i,a.name,item_value(a.default_value),a.is_linked)for i,a in enumerate(n.inputs)if hasattr(a,'default_value')],'settings':{k:item_value(getattr(n,k))for k in ('operation','blend_type','data_type','clamp_type','use_clamp','extension','interpolation','projection','vector_type','uv_map','attribute_name','space','convert_from','convert_to','rotation_type','invert','mode')if hasattr(n,k)}}
   im=getattr(n,'image',None)
   if im:
    assert len(im.packed_files)>0
    row['image']=[im.source,list(im.size),im.colorspace_settings.name,im.alpha_mode,[hashlib.sha256(f.packed_file.data).hexdigest()for f in im.packed_files]]
   nodes.append(row)
  q['nodes']=nodes
  q['links']=sorted([(l.from_node.name,l.from_socket.name,l.to_node.name,l.to_socket.name)for l in mat.node_tree.links])
 h=hashlib.sha256(canon(q)).hexdigest();mat_cache[mat.name]=(h,q);return h,q
def obj_geometry(o):
 h=hashlib.sha256()
 def add(x):h.update(canon(x));h.update(b"\n")
 add([o.name,o.type,o.parent.name if o.parent else None,o.hide_render,o.hide_viewport,o.hide_get(),[c.name for c in o.users_collection],matrixrows(o),props(o)])
 if o.type=='MESH':
  m=o.data
  add([len(m.vertices),len(m.polygons),len(m.edges),len(m.loops),m.uv_layers.active.name if m.uv_layers.active else None])
  for v in m.vertices:h.update(struct.pack("<3d",*v.co))
  for p in m.polygons:add([list(p.vertices),p.material_index,p.use_smooth])
  for uv in m.uv_layers:
   add([uv.name,uv.active_render,len(uv.data)])
   for q in uv.data:h.update(struct.pack("<2d",*q.uv))
  for a in m.color_attributes:
   add([a.name,a.domain,a.data_type,len(a.data)])
   for q in a.data:h.update(struct.pack("<4d",*q.color))
  for q in m.corner_normals:h.update(struct.pack("<3d",*q.vector))
  for e in m.edges:add(list(e.vertices))
  for sl in o.material_slots:add(sl.link)
 return h.hexdigest()
def canonical_rows():
 mat_cache.clear()
 rows={};graphs={};leaves=[];refs=[]
 for o in sorted(imported,key=lambda x:x.name):
  mats=[]
  if o.type=='MESH':
   for sl in o.material_slots:
    g,q=mat_graph(sl.material) if sl.material else (None,None);mats.append(g)
    if g:graphs[g]=q
    if window(o) and q and q['custom'].get('materialDefinitionId')=='mat_glass_clear':refs.append([o.name,g])
  rows[o.name]={'geometry':obj_geometry(o),'materials':mats,'leaf':leaf(o)}
  if leaf(o):leaves.append(o.name)
 assert len(leaves)==2 and len(refs)>=2 and len(set(g for _,g in refs))==1
 target_graph=refs[0][1]
 assert all(len(rows[name]['materials'])==1 for name in leaves)
 if d1arm=='B':assert all(rows[name]['materials']==[target_graph]for name in leaves)
 else:assert all(rows[name]['materials']!=[target_graph]for name in leaves)
 # Read physical source shader defaults in addition to resolved graph equality.
 def principled(graph):
  n=[n for n in graph['nodes']if n['type']=='ShaderNodeBsdfPrincipled'];assert len(n)==1
  return {x[1]:[x[2],x[3]]for x in n[0]['inputs'] if x[1] in ('Alpha','Transmission Weight','Roughness','Metallic','Base Color')}
 glass_sockets=principled(graphs[target_graph])
 assert abs(glass_sockets['Transmission Weight'][0]-.9048)<1e-5 and abs(glass_sockets['Alpha'][0]-.28)<1e-5 and abs(glass_sockets['Roughness'][0]-.12)<1e-5
 assert all(not glass_sockets[k][1] for k in ('Alpha','Transmission Weight','Roughness'))
 if d1arm!='B':
  for name in leaves:
   sockets=principled(graphs[rows[name]['materials'][0]])
   assert sockets['Alpha']==[1.0,False] and sockets['Transmission Weight']==[0.0,False] and abs(sockets['Roughness'][0]-.62)<1e-5
 data={'rows':rows,'leafNames':leaves,'glassRefs':refs,'glassGraphSHA':target_graph,'glassSockets':glass_sockets}
 return data
canon_data=canonical_rows();canon_path=out/'D1-source-owners.json';canon_path.write_bytes(canon(canon_data)+b'\n')
if d1arm!='A0':
 ca=json.loads((d1root/'A0/D1-source-owners.json').read_text());assert ca['leafNames']==canon_data['leafNames'] and ca['glassRefs']==canon_data['glassRefs'] and ca['glassGraphSHA']==canon_data['glassGraphSHA']
 aa=ca['rows'];bb=canon_data['rows'];assert aa.keys()==bb.keys()
 changed=[k for k in aa if aa[k]!=bb[k]]
 req(changed==canon_data['leafNames'] if d1arm=='B' else not changed,'actual per-owner source only two entry leaf material slots change')
 for k in changed:assert aa[k]['geometry']==bb[k]['geometry'] and aa[k]['leaf']==bb[k]['leaf']
preflight['D1ActualSource']={'arm':d1arm,'sourceGLBSHA':H(actual_glb),'ownerCanonicalSHA':H(canon_path),'glassSourceGraph':canon_data['glassGraphSHA'],'leafOwners':canon_data['leafNames'],'glassSockets':canon_data['glassSockets'],'approximateReferenceOnly':True};persist()
req(len([o for o in imported if o.type=='MESH'])==1104 and all(not o.hide_render and not o.hide_viewport and not o.hide_get() for o in imported),'all native source objects visible and count')
contextObjects,contextReceipt=site.realize(imported,descriptor)
contextFingerprint=supplementary(contextObjects)
req(digest()==initial and supplementary(imported)==supplementaryInitial,'source unchanged after context creation')
req(len(contextObjects)==6 and contextReceipt['sourceAabbPairChecks']==6624 and contextFingerprint==ctl['contextFingerprint'] and contextReceipt==cpre['context'],'exact prior context role count, geometry/material fingerprint and receipt')
preflight['context']=contextReceipt;preflight['sourceFingerprint']=initial;preflight['sourceSupplementaryFingerprint']=supplementaryInitial;preflight['contextFingerprint']=contextFingerprint;persist()
def build_bvh(objects):
 vv=[];tt=[];owners=[]
 for o in objects:
  if o.type!='MESH':continue
  start=len(vv);o.data.calc_loop_triangles();vv.extend(tuple(o.matrix_world@v.co) for v in o.data.vertices)
  for t in o.data.loop_triangles:tt.append(tuple(start+i for i in t.vertices));owners.append(o)
 return (BVHTree.FromPolygons(vv,tt,all_triangles=True),owners,len(tt)) if tt else (None,[],0)
source_bvh,source_owners,source_tris=build_bvh(imported);context_bvh,context_owners,context_tris=build_bvh(contextObjects);combined,combined_owners,total_tris=build_bvh(imported+contextObjects)
req(source_tris==199574 and context_tris==74 and total_tris==source_tris+context_tris,'exact native/context triangle counts')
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
roles={'entry':[],'left-window':[],'right-window':[],'sign':[]};finishRoles={k:[]for k in ('band','sign-face','sign-return','canopy-fascia','canopy-top')};contextHits={x['role']:[]for x in descriptor['roles']};counts={'sourceFront':0,'newContextInBackground':0,'allowedSubFloorOnlyOcclusion':0,'background':0,'forbiddenSourceOcclusion':0}
sourceIDs={'opening-fictional-cafe-morning-light-entry':'entry','opening-fictional-cafe-morning-light-left':'left-window','opening-fictional-cafe-morning-light-right':'right-window'}
def source_role(o):
 a=o
 while a:
  sid=a.get('selectableId')
  if sid in sourceIDs:return sourceIDs[sid]
  if (a.get('primaryFacade') and a.get('facadeSignText')=='MORNING LIGHT' and a.get('facadeRole') in ('signage-glyph-face','signage-glyph-return')):return 'sign'
  a=a.parent
 return None
def finish_role(o):
 a=o
 while a:
  if a.get('primaryFacade'):
   role=a.get('facadeRole')
   if role in ['sign-band','signage-glyph','signage-glyph-return','assembly-canopy-fascia','entrance-canopy']:
    return {'sign-band':'band','signage-glyph':'sign-face','signage-glyph-return':'sign-return','assembly-canopy-fascia':'canopy-fascia','entrance-canopy':'canopy-top'}[role]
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
   finish=finish_role(so)
   if finish:finishRoles[finish].append([px,py,round(a[3],6)])
  else:counts['background']+=1
preflight['sourceFirstHitMasks']=roles;preflight['contextFirstHitMasks']=contextHits;preflight['finishFirstHitMasks']=finishRoles;preflight['visibilityCounts']=counts;persist()
req(contextHits==cpre['contextFirstHitMasks'] and preflight['camera']==cpre['camera'],'all prior EX1 context masks and fixed camera exact')
if arm!='B':req(roles==cpre['sourceFirstHitMasks'] and counts==cpre['visibilityCounts'],'old source/context masks exact')
else:req(all(roles[k]==cpre['sourceFirstHitMasks'][k] for k in ('entry','left-window','right-window')) and counts['forbiddenSourceOcclusion']==0,'B exact non-target opening masks, no forbidden context occlusion')
req(len(finishRoles['band'])>=3 and len(finishRoles['sign-face'])>=3 and len(finishRoles['sign-return'])>=3,'new predeclared actual native source finish band, sign face, return first-hit masks; before render')
req(sum(counts.values())==240*135 and counts['forbiddenSourceOcclusion']==0,'fixed actual source visibility; no forbidden context occlusion')
for role,rows in roles.items():req(len(rows)>=3,f'actual visible native {role} source first-hit minimum three')
req(counts['newContextInBackground']>0,'context grounding background actually visible')
for role in ('shadow-receiving-ground','entrance-approach','street'):req(len(contextHits[role])>=3,f'actual visible context {role} first-hit minimum three')
req(digest()==initial and supplementary(imported)==supplementaryInitial and supplementary(contextObjects)==contextFingerprint,'source and context unchanged after actual geometry checks')

import collections
class cKDTree:
 def __init__(self,xy):self.xy=np.asarray(xy,dtype=float)
 def query_ball_point(self,xy,r):return np.flatnonzero(np.sum((self.xy-np.array(xy))**2,axis=1)<=r*r).tolist()
 def query(self,xy):
  d=np.array([np.min(np.sum((self.xy-r)**2,axis=1))for r in xy]);return np.sqrt(d),None
def hit_at(px,py):
 ray=(forward+right*((px/3840*2-1)*htan)+up*((1-py/2160*2)*vtan)).normalized()
 loc,norm,idx,dist=combined.ray_cast(eye,ray,1000)
 if idx is None:return None
 o=combined_owners[idx];a=o
 while a and not a.get('primaryFacade'):a=a.parent
 role=a.get('facadeRole') if a else None
 return (role,a.get('facadeSignGlyphIndex') if a else None,a.name if a else o.name,list(loc),float(norm.dot(-ray)))
faces=[];band=[];returns=[];face_any=[];countsByRole=collections.Counter();centerOwners=[]
for y in range(608,880,2):
 for x in range(512,1728,2):
  a=hit_at(x+.5,y+.5)
  if a is None:countsByRole['no-hit']+=1;centerOwners.append([x,y,None,None]);continue
  role,gid,owner,loc,nd=a;countsByRole[str(role)]+=1;centerOwners.append([x,y,role,owner])
  row=[x,y,gid,owner,loc,nd]
  if role=='signage-glyph':face_any.append(row)
  if role=='signage-glyph-return':returns.append(row);continue
  if role not in ('signage-glyph','sign-band') or (role=='signage-glyph' and nd<.7):continue
  rays=[hit_at(x+.5+dx,y+.5+dy)for dx in (-.25,.25)for dy in (-.25,.25)]
  if not all(b and b[:3]==a[:3] for b in rays):continue
  (faces if role=='signage-glyph' else band).append(row)
bxy=np.array([r[:2]for r in band]);pair=[]
if band:
 tree=cKDTree(bxy)
 for f in faces:
  near=tree.query_ball_point(f[:2],40)
  if near:
   v=min(near,key=lambda i:((f[0]-band[i][0])**2+(f[1]-band[i][1])**2,band[i][1],band[i][0]));pair.append([f,band[v]])
cnt=collections.Counter(f[2]for f,b in pair);qual={g for g,c in cnt.items()if c>=4};paired=[z for z in pair if z[0][2]in qual]
far=[r for r,dd in zip(band,cKDTree([r[:2]for r in faces]).query(bxy)[0])if dd>=80] if faces else band
m={'centerOwners':centerOwners,'allFaceFirstHits':face_any,'allAcceptedFace':faces,'qualifiedFacePairs':paired,'return':returns,'farBand':far}
mp=out/'S2-actual-mask.json';mp.write_text(json.dumps(m,separators=(',',':'),allow_nan=False)+'\n')
checks={'pairs64':len(pair)>=64,'glyph8':len(qual)>=8,'qual64':len(paired)>=64,'return64':len(returns)>=64,'farBand64':len(far)>=64}
receipt={'terminal':'PASS_S2_B_ACTUAL_MASK_ONLY' if arm=='B' and all(checks.values()) and len(qual)==12 else 'PASS_S2_LEGACY_CONTROL_MASK' if arm!='B' and len(faces)==0 and len(face_any)==241 and len(returns)==10914 and len(band)==29133 else 'HOLD_S2_ACTUAL_MASK','checks':checks,'roleCounts':dict(countsByRole),'faceAny':len(face_any),'faceNormalRange':[min(x[-1]for x in face_any),max(x[-1]for x in face_any)]if face_any else None,'acceptedFace':len(faces),'acceptedBand':len(band),'pairedFace':len(pair),'qualifiedGlyphCounts':dict(cnt),'qualifiedFacePairs':len(paired),'return':len(returns),'farBand':len(far),'maskSHA256':H(mp),'sourceFingerprint':initial,'sourceSupplementaryFingerprint':supplementaryInitial,'contextFingerprint':contextFingerprint,'sourceTris':source_tris,'contextTris':context_tris,'renderExecuted':False,'arm':arm}
assert digest()==initial and supplementary(imported)==supplementaryInitial and supplementary(contextObjects)==contextFingerprint
(out/'S2-actual-mask-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n');print(json.dumps(receipt),flush=True)

assert receipt['terminal'].startswith('PASS'),receipt
if arm=='B':
 old_centers=json.loads((a0_dir/'S2-actual-mask.json').read_text())['centerOwners']
 changes=[(a,b) for a,b in zip(old_centers,centerOwners) if a!=b]
 target_roles={'signage-glyph','signage-glyph-return'}
 assert len(old_centers)==len(centerOwners)==82688 and changes
 assert all(a[:2]==b[:2] and (a[2] in target_roles or b[2] in target_roles) for a,b in changes),'non-target center first-hit owner changed'
 receipt['changedCenterHitCount']=len(changes);receipt['nonTargetOnlyChanges']=0
 (out/'S2-actual-mask-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
if arm=='A1':assert H(mp)==json.loads((a0_dir/'S2-actual-mask-receipt.json').read_text())['maskSHA256']
assert H(mp)==json.loads((bmask_dir/'S2-actual-mask-receipt.json').read_text())['maskSHA256'],'D1 exact S2 full signage source mask'
prior_pre=json.loads(pathlib.Path('/tmp/ex1-s2-actual/B-still/preflight.json').read_text())
assert all(preflight[k]==prior_pre[k]for k in ('camera','context','sourceFirstHitMasks','contextFirstHitMasks','finishFirstHitMasks','visibilityCounts'))
entry_rows=[];behind_rows=[]
# Geometric rays: unchanged opaque/glass first hit; behind-target oracle excludes leaves from ray BVH only, never rendering or source.
behind_bvh,behind_owners,_=build_bvh([o for o in imported+contextObjects if not leaf(o)])
for px,py,_ in preflight['sourceFirstHitMasks']['entry']:
 ray=(forward+right*(((px+.5)/960*2-1)*htan)+up*((1-(py+.5)/540*2)*vtan)).normalized()
 loc,norm,idx,dd=combined.ray_cast(eye,ray,1000);assert idx is not None
 o=combined_owners[idx];isleaf=leaf(o);entry_rows.append([px,py,o.name,round(dd,6),isleaf])
 if isleaf:
  l,n,i,t=behind_bvh.ray_cast(eye,ray,1000);assert i is not None and t>dd
  behind_rows.append([px,py,behind_owners[i].name,round(t,6)])
assert len(entry_rows)==1314 and len(behind_rows)==1200
entrydata={'entry':entry_rows,'behindOracleOnly':behind_rows};ep=out/'D1-entry-mask.json';ep.write_bytes(canon(entrydata)+b'\n')
if d1arm!='A0':assert H(ep)==H(d1root/'A0/D1-entry-mask.json')
preflight['D1EntryMaskSHA']=H(ep);persist()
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
preflight['terminal']='PASS_EX1_ACCENT_ACTUAL_SOURCE_TEXTURE_GEOMETRY_ONLY';preflight['actualSky']=actual_sky;preflight['sceneToSunWorldXYZ']=list(actual_sun);preflight['internalLights']=proposal;preflight['exteriorLights']=existing_lights;preflight['nativePassiveEmission']=emission_values;persist()
f=out/'frame-EX1.png';assert not f.exists();scene.render.filepath=str(f);start=time.monotonic();bpy.ops.render.render(write_still=True);elapsed=time.monotonic()-start
req(f.stat().st_size>1000 and digest()==initial and supplementary(imported)==supplementaryInitial and supplementary(contextObjects)==contextFingerprint,'source and context unchanged after render')
req(canonical_rows()==canon_data,'all actual canonical owner mesh/material source unchanged after render')
result={'terminal':'EX1_D1_ACTUAL_OPTIONAL_REFERENCE_ARM','D1Arm':d1arm,'ownerCanonicalSHA':H(canon_path),'entryMaskSHA':H(ep),'mode':mode,'projectSHA':H(project),'glbSHA':H(actual_glb),'acquiredRawReceiptSHA':H(raw),'priorEX1ReceiptSHA':H(control_receipt),'priorEX1ImageSHA':H(control_image),'descriptorSHA':H(descriptor_path),'staticSHA':H(static_path),'scriptSHA':H(pathlib.Path(__file__)),'preflightSHA':H(preflight_path),'sourceFingerprint':initial,'sourceSupplementaryFingerprint':supplementaryInitial,'normalizedSourceFingerprint':digest(True),'normalizedSourceSupplementaryFingerprint':supplementary(imported,True),'contextFingerprint':contextFingerprint,'sourceUnchanged':True,'contextUnchanged':True,'sourceFirstHitCounts':{k:len(v)for k,v in roles.items()},'contextFirstHitCounts':{k:len(v)for k,v in contextHits.items()},'finishFirstHitCounts':{k:len(v)for k,v in finishRoles.items()},'camera':preflight['camera'],'actualSky':actual_sky,'internalLights':proposal,'nativePassiveEmission':emission_values,'actualAccentFactorSocket':preflight['actualAccentFactorSocket'],'renderSettings':ctl['renderSettings'],'frame':{'file':f.name,'sha256':H(f),'bytes':f.stat().st_size,'elapsedSeconds':round(elapsed,3)},'sourceLifecycle':'ORIGINAL_UNDO_HOLD_PRESERVED','independentVisualReviewPending':True,'scope':'fixed prior EX1 scene; exact acquired explicit source accent material only, actual source fingerprint normalized for hash only, no material mutation; no A1, source lifecycle, actual site or AAA certification'}
(out/'D1-receipt.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n');print(result['terminal'],result['frame'],flush=True)
