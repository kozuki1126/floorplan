"""Read-only pre-render image roster on exact source Blender import; no render."""
import bpy,hashlib,pathlib,json
P=pathlib.Path;G=P('/tmp/atelier-xfx6-native-1317-v1-b-raw/offline-diagnostic.glb');assert hashlib.sha256(G.read_bytes()).hexdigest()=='0da8929e82eaef8971205caad746eea4c17113836ab229694f3e69e6c78c85b0'
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(G));bpy.context.view_layer.update()
def row(im):
 return {'name':im.name,'type':im.type,'source':im.source,'size':list(im.size),'colorSpace':im.colorspace_settings.name,'packedSha256':hashlib.sha256(bytes(im.packed_file.data)).hexdigest()if im.packed_file else None}
rows=sorted((row(i)for i in bpy.data.images),key=lambda x:x['name']);linked=sorted({n.image.name for ma in bpy.data.materials if ma.use_nodes for n in ma.node_tree.nodes if getattr(n,'image',None)})
P('/tmp/atelier-oak-image-roster-static-v1.json').write_text(json.dumps({'terminal':'READ_ONLY_EXACT_IMPORTED_IMAGE_ROSTER_NO_RENDER','rows':rows,'materialLinkedImages':linked,'runtimeRenderResultPresent':bpy.data.images.get('Render Result')is not None,'rendered':False},indent=2)+'\n')
