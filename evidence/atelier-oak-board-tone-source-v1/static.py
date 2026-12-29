import bpy,sys,json,hashlib,pathlib,importlib.util,numpy as np
P=pathlib.Path;D=P('/tmp/atelier-oak-board-tone-source-v1');G=P('/tmp/atelier-xfx6-native-1317-v1-b-raw/offline-diagnostic.glb')
assert hashlib.sha256(G.read_bytes()).hexdigest()=='0da8929e82eaef8971205caad746eea4c17113836ab229694f3e69e6c78c85b0'
spec=importlib.util.spec_from_file_location('oak',D/'oak-board.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(G));bpy.context.view_layer.update();ob=bpy.data.objects['Shell_Floor'];mat=ob.material_slots[0].material
before_other={x.name:m.snap(x)for x in bpy.data.materials if x.use_nodes and x!=mat};before_img=sorted((x.name,tuple(x.size),x.colorspace_settings.name)for x in bpy.data.images);before_mesh=sorted((o.name,len(o.data.vertices),len(o.data.polygons),tuple(map(tuple,o.matrix_world)))for o in bpy.context.scene.objects if o.type=='MESH')
r=m.apply(mat)
assert before_other=={x.name:m.snap(x)for x in bpy.data.materials if x.use_nodes and x!=mat};assert before_img==sorted((x.name,tuple(x.size),x.colorspace_settings.name)for x in bpy.data.images);assert before_mesh==sorted((o.name,len(o.data.vertices),len(o.data.polygons),tuple(map(tuple,o.matrix_world)))for o in bpy.context.scene.objects if o.type=='MESH')
r.update({'terminal':'PASS_STATIC_OAK_BOARD_ALBEDO_ONLY_NODE_GRAPH','otherMaterialsExact':True,'imageRosterExact':True,'geometryRosterExact':True,'rendered':False,'nativeMutation':False,'wholeVisualAdmission':False})
P('/tmp/atelier-oak-board-tone-static-v1.json').write_text(json.dumps(r,indent=2,ensure_ascii=False,allow_nan=False)+'\n')
