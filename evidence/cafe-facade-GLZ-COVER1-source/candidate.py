"""Offline one-pane coverage clone adapter; no renderer or source registry change."""
import bpy,json,hashlib,struct,copy,importlib.util
from pathlib import Path
P=Path(__file__).resolve().parent;H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest();f32=lambda x:struct.unpack('<f',struct.pack('<f',x))[0]
assert H(P/'static.json')=='c2c8410de0c37ffc09aaf5ab5849ad6e99de2e020be63c198e36ad7eef22b2cd' and H(P/'owners.json')=='67921f1df6ea60ab49420cf81d4fa2fd2e1e32e882b0f25b5a854dba42a7bb76'
S=json.loads((P/'static.json').read_text());O=json.loads((P/'owners.json').read_text());assert H(O['importerPath'])==O['importerSHA'];RAW=S['selectedRaw'];Q=Path('/tmp/cafe-oak-FOH-ROWPHASE1-prereg/candidate.py');assert H(Q)=='d6e54d606373309ab6e8e40a413ced0cc9e41fafd53dfb262a759452ac8d1709'
sp=importlib.util.spec_from_file_location('glz_exact_source_shapes',Q);c=importlib.util.module_from_spec(sp);sp.loader.exec_module(c)
NAME='CG_GLZ_COVER1__single_808'
def geometry(imported):
 # Same exact geometry/UV/normal/edge/face fingerprint as prior source adapter, only slot binding names excluded.
 h=hashlib.sha256()
 for o in sorted(imported,key=lambda x:x.name):
  h.update(json.dumps([o.name,o.type,[list(x)for x in o.matrix_world],o.hide_render],separators=(',',':')).encode())
  if o.type!='MESH':continue
  m=o.data;h.update(json.dumps([m.name,len(o.material_slots),m.has_custom_normals,m.normals_domain],separators=(',',':')).encode())
  for v in m.vertices:h.update(struct.pack('<3d',*v.co))
  for e in m.edges:h.update(struct.pack('<2I',*e.vertices))
  for f in m.polygons:h.update(json.dumps([list(f.vertices),f.material_index,f.use_smooth],separators=(',',':')).encode())
  for uv in m.uv_layers:
   h.update(uv.name.encode())
   for x in uv.data:h.update(struct.pack('<2d',*x.uv))
  for n in m.corner_normals:h.update(struct.pack('<3d',*n.vector))
 return h.hexdigest()
def layout(imported):return {o.name:[[s.link,s.material.name if s.material else None]for s in o.material_slots]for o in imported if o.type=='MESH'}
def val(v):
 if isinstance(v,(str,int,float,bool)) or v is None:return v
 if hasattr(v,'keys'):return {k:val(v[k])for k in v.keys()}
 if hasattr(v,'__iter__'):return [val(x)for x in v]
 return str(v)
def extras(m):
 # Custom source material metadata and native display flags copied as-is (name intentionally separate).
 attrs=('use_nodes','diffuse_color','metallic','roughness','surface_render_method','use_backface_culling','use_backface_culling_shadow','use_transparency_overlap','use_raytrace_refraction','use_thickness_from_shadow','thickness_mode','use_fake_user')
 return {'custom':{k:val(v)for k,v in m.items()},'properties':{k:val(getattr(m,k))for k in attrs if hasattr(m,k)},'nodeGroupAndImagePointers':{n.name:[getattr(getattr(n,'node_tree',None),'name',None),getattr(getattr(n,'image',None),'name',None)]for n in m.node_tree.nodes}}
def select(scene,imported):
 rows=O['owners'];expected={x['sourceElementId']:x for x in rows};assert len(expected)==30
 target=[o for o in imported if o.type=='MESH' and o.get('facadeElementId')==RAW['sourceElementId']];assert len(target)==1;o=target[0]
 assert o.name==S['selectedOwner']['owner'] and o.data.name=='Mesh_792' and o.get('facadeAssemblyElementId')==RAW['sourceAssemblyElementId'] and o.get('facadeElevationId')=='facade-elevation-1pjavfs114ibp9' and o.get('facadeRole')=='glazing'
 assert o.data.users==1 and len(o.material_slots)==1 and len(o.data.polygons)==12 and all(len(p.vertices)==3 for p in o.data.polygons) and not o.hide_render
 m=o.material_slots[0].material;assert m and m.name==RAW['materialRecord']['name'] and m.use_nodes
 users=[x for x in scene.objects if x.type=='MESH' and any(s.material==m for s in x.material_slots)];assert len(users)==30 and set(x.get('facadeElementId')for x in users)==set(expected) and all(x in imported and len(x.material_slots)==1 for x in users)
 for x in users:
  z=expected[x['facadeElementId']];assert x.get('facadeAssemblyElementId')==z['sourceAssemblyElementId'] and x.get('facadeElevationId')==z['elevationId'] and x.get('facadeRole')=='glazing'
 n=m.node_tree.nodes['Principled BSDF'];p=RAW['materialRecord']['pbrMetallicRoughness'];ext=RAW['materialRecord']['extensions'];scalar={'Alpha':p['baseColorFactor'][3],'Transmission Weight':ext['KHR_materials_transmission']['transmissionFactor'],'Roughness':p['roughnessFactor'],'Metallic':0.,'IOR':1.5,'Coat Weight':ext['KHR_materials_clearcoat']['clearcoatFactor'],'Coat Roughness':ext['KHR_materials_clearcoat']['clearcoatRoughnessFactor']}
 for k,v in scalar.items():assert not n.inputs[k].is_linked and float(n.inputs[k].default_value)==f32(v),(k,float(n.inputs[k].default_value),f32(v))
 assert not n.inputs['Base Color'].is_linked and list(n.inputs['Base Color'].default_value)[:3]==[f32(x)for x in p['baseColorFactor'][:3]]
 vol=[v for v in m.node_tree.nodes if v.type=='VOLUME_ABSORPTION'];assert len(vol)==1 and list(vol[0].inputs[0].default_value)==[1.,1.,1.,1.] and float(vol[0].inputs[1].default_value)==0 and not vol[0].inputs[0].is_linked and not vol[0].inputs[1].is_linked
 assert any(l.from_node==vol[0] and l.to_node.type=='OUTPUT_MATERIAL' and l.to_socket.name=='Volume' for l in m.node_tree.links)
 groups=[v for v in m.node_tree.nodes if v.type=='GROUP' and 'Thickness'in v.inputs];assert len(groups)==1 and not groups[0].inputs['Thickness'].is_linked and float(groups[0].inputs['Thickness'].default_value)==f32(.012)
 evidence={'targetObject':o.name,'targetDataName':o.data.name,'targetElementId':o['facadeElementId'],'targetAssemblyElementId':o['facadeAssemblyElementId'],'materialName':m.name,'sharedOwnerIds':sorted(x['facadeElementId']for x in users),'sharedOwnerNames':sorted(x.name for x in users),'dataUsers':o.data.users,'slotCount':len(o.material_slots),'slotLink':o.material_slots[0].link,'scalarSockets':{k:float(n.inputs[k].default_value)for k in scalar},'baseColor':list(n.inputs['Base Color'].default_value),'volumeColor':list(vol[0].inputs[0].default_value),'volumeDensity':float(vol[0].inputs[1].default_value),'thicknessSocket':float(groups[0].inputs['Thickness'].default_value),'volumeNodeLinked':True,'sourceGeneratorExtras':extras(m)}
 return o,m,n,users,evidence
def attach(scene,imported):
 o,m,n,users,source=select(scene,imported);assert bpy.data.materials.get(NAME) is None
 before=c.snapshot(imported);geo=geometry(imported);nativeShape=c.shape(imported);bindings=layout(imported);origExtras=extras(m)
 cl=m.copy();cl.name=NAME;assert cl.name==NAME and cl.node_tree!=m.node_tree and extras(cl)==origExtras
 alpha=cl.node_tree.nodes[n.name].inputs['Alpha'];assert not alpha.is_linked and float(alpha.default_value)==f32(.28);alpha.default_value=1.
 o.material_slots[0].material=cl
 after=c.snapshot(imported);expected=copy.deepcopy(before[m.name]);expected['base'][0]=NAME;ins=expected['nodes'][n.name][1];ix=[i for i,x in enumerate(ins)if x[0]=='Alpha'];assert len(ix)==1 and ins[ix[0]][1]==f32(.28);ins[ix[0]][1]=1.
 expectedBindings=copy.deepcopy(bindings);expectedBindings[o.name][0][1]=NAME
 assert after[NAME]==expected and all(after[k]==v for k,v in before.items())and set(after)==set(before)|{NAME} and extras(cl)==origExtras and extras(m)==origExtras
 assert geometry(imported)==geo and layout(imported)==expectedBindings and [x for x in users if x!=o and x.material_slots[0].material==m]==[x for x in users if x!=o] and o.material_slots[0].material==cl
 evidence={'sourceSocketProof':source,'clone':NAME,'oldCoverage':f32(.28),'newCoverage':1.,'changedSourceOwnerCount':1,'otherSharedOwnersUnchanged':29,'sameGeometryUVNormal':True,'sameOriginalMaterialGraphs':True,'sameCloneGraphExceptAlpha':True,'sameSourceCustomMetadataAndNativeFlags':True,'nativeGraphSlotOnly':True,'sourceGLBUnchanged':True}
 return o,m,cl,before,geo,nativeShape,bindings,evidence
def detach(scene,imported,state):
 o,m,cl,before,geo,nativeShape,bindings,_=state;o.material_slots[0].material=m;assert cl.users==0;bpy.data.materials.remove(cl)
 assert c.snapshot(imported)==before and geometry(imported)==geo and c.shape(imported)==nativeShape and layout(imported)==bindings and bpy.data.materials.get(NAME) is None
 select(scene,imported)
