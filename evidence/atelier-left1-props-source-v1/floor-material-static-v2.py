"""Read-only Blender import of exact native GLB floor material; no render or edits."""
import bpy,json,hashlib,pathlib
P=pathlib.Path;G=P('/tmp/atelier-xfx6-native-1317-v1-b-raw/offline-diagnostic.glb');N=P('/tmp/atelier-facility-xfx6-source-v1/candidate-private-native-v2.floorplan.json')
def sha(b):return hashlib.sha256(b).hexdigest()
assert sha(G.read_bytes())=='0da8929e82eaef8971205caad746eea4c17113836ab229694f3e69e6c78c85b0';assert sha(N.read_bytes())=='241bb112e42ccf440687757b1dafd6045be5e379084f38249e341ad8c1df4465'
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(G));bpy.context.view_layer.update()
ob=bpy.data.objects.get('Shell_Floor');assert ob and ob.type=='MESH' and len(ob.material_slots)==1 and ob.data.uv_layers
m=ob.material_slots[0].material;assert m.use_nodes
def val(v):
 if isinstance(v,(bool,int,float,str)):return v
 try:return list(v)
 except TypeError:return str(v)
nodes=[]
for node in m.node_tree.nodes:
 row={'name':node.name,'type':node.bl_idname,'socketRows':[{'name':s.name,'identifier':s.identifier,'enabled':s.enabled,'linked':s.is_linked,'value':val(s.default_value)if hasattr(s,'default_value')else None}for s in node.inputs]};row.update({k:getattr(node,k)for k in ('data_type','blend_type','operation','uv_map','vector_type')if hasattr(node,k)})
 if getattr(node,'image',None):
  im=node.image;row['image']={'name':im.name,'size':list(im.size),'colorSpace':im.colorspace_settings.name,'packed':bool(im.packed_file)}
 if node.type=='TEX_IMAGE':row.update(interpolation=node.interpolation,extension=node.extension,projection=node.projection)
 nodes.append(row)
links=[{'from':[l.from_node.name,l.from_socket.name],'to':[l.to_node.name,l.to_socket.name]}for l in m.node_tree.links]
j=json.loads(N.read_bytes());r={'terminal':'PASS_READ_ONLY_IMPORTED_FLOOR_MATERIAL_GRAPH','nativeFinish':j['project']['floorFinish'],'nativeMaterial':next(x for x in j['materials']if x['id']=='mat_floor_oak'),'actualFloorMesh':ob.name,'actualMaterialName':m.name,'uvLayers':[x.name for x in ob.data.uv_layers],'nodes':nodes,'links':links,'sourceMutation':False,'rendered':False,'macroShaderRecreated':False,'wholeVisualAdmission':False}
P('/tmp/atelier-left1-floor-material-static-v2.json').write_text(json.dumps(r,indent=2,ensure_ascii=False,allow_nan=False)+'\n')
