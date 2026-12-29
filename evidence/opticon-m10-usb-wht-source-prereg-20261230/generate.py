"""Blender model candidate. Execute only separately authorized CPU1 fresh output."""
import bpy,sys,json
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from geometry import ASSET,SKU,FAMILY,TARGET,MATS,LODS,SOURCES,BASE_GUARD,geometry
assert '--' in sys.argv and len(sys.argv[sys.argv.index('--')+1:])==1
out=Path(sys.argv[sys.argv.index('--')+1]);assert not out.exists();out.mkdir(parents=True)
for lod in LODS:
 bpy.ops.wm.read_factory_settings(use_empty=True)
 scene=bpy.context.scene;scene.unit_settings.system='METRIC';scene.unit_settings.scale_length=1
 root=bpy.data.objects.new(ASSET,None);bpy.context.collection.objects.link(root)
 root['assetId']=ASSET;root['model']=SKU;root['lod']=lod
 root['sourceScope']='M-10-USB-WHT source W76 D70 H139.5 upright OFF, body H120 D41.2/baseW72; details inferred'
 root['pose']='upright-off-detached-cable-static';root['sourceTiltForwardDeg']=60;root['sourceTiltBackwardDeg']=15;root['sourceCableLengthMm']=2100;root['nativeAdmission']=False;root['physicalSupport']=False;root['functionalOptics']=False
 g=geometry(lod)
 for role,m in g.items():
  mat=bpy.data.materials.new(role);mat.use_nodes=True;color,rough,metal=MATS[role]
  bs=mat.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*color,1);bs.inputs['Roughness'].default_value=rough;bs.inputs['Metallic'].default_value=metal;mat.diffuse_color=(*color,1)
  mesh=bpy.data.meshes.new(role);mesh.from_pydata([tuple(x*.001 for x in p)for p in m.vertices],[],m.tris);mesh.update();assert not mesh.validate(verbose=False)
  obj=bpy.data.objects.new(role,mesh);bpy.context.collection.objects.link(obj);obj.parent=root;obj['referenceRole']=role
  mesh.materials.append(mat)
  for f in mesh.polygons:f.use_smooth=False
 bpy.ops.object.select_all(action='SELECT');bpy.context.view_layer.objects.active=root
 if lod=='near':bpy.ops.wm.save_as_mainfile(filepath=str(out/(ASSET+'.blend')))
 bpy.ops.export_scene.gltf(filepath=str(out/(ASSET+'-'+lod+'.glb')),export_format='GLB',use_selection=True,export_yup=True,export_apply=True,export_extras=True,export_animations=False,export_materials='EXPORT',export_normals=True)
 (out/(ASSET+'-'+lod+'.json')).write_text(json.dumps({'sku':SKU,'family':FAMILY,'assetId':ASSET,'lod':lod,'sources':SOURCES,**BASE_GUARD,'roles':{k:{'triangles':len(v.tris),'parts':v.parts}for k,v in g.items()}},ensure_ascii=False,indent=2)+'\n')
 print(SKU,lod,sum(len(m.tris)for m in g.values()),len(g),flush=True)
