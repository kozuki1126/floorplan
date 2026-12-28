"""CPU1 Blender generation, explicitly approved CG-only neutral capped PET exterior."""
import bpy,sys,json,argparse,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from geometry import mesh,check,MAT,BODY,CAP,SCOPE
p=argparse.ArgumentParser();p.add_argument('--output',required=True);p.add_argument('--explicit-cg-only',action='store_true');a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);assert a.explicit_cg_only
out=pathlib.Path(a.output);out.mkdir(parents=True,exist_ok=False);receipt=[]
for lod in ('near','mid','far'):
 bpy.ops.wm.read_factory_settings(use_empty=True);proof=check(lod)
 for role,(v,f,ns) in mesh(lod).items():
  me=bpy.data.meshes.new(role);me.from_pydata([[q/1000 for q in p]for p in v],[],f);me.update();assert not me.validate(verbose=False,clean_customdata=False)
  assert len(me.polygons)==len(f)
  for poly,face in zip(me.polygons,f):
   assert tuple(poly.vertices)==face;poly.use_smooth=True
  me.normals_split_custom_set([n for face in ns for n in face]);me.update()
  m=bpy.data.materials.new(role);m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF');c,r,metal=MAT[role]
  bs.inputs['Base Color'].default_value=c;bs.inputs['Roughness'].default_value=r;bs.inputs['Metallic'].default_value=metal;bs.inputs['Emission Strength'].default_value=0;bs.inputs['Alpha'].default_value=c[3]
  if role==BODY:m.surface_render_method='BLENDED'
  ob=bpy.data.objects.new(role,me);bpy.context.collection.objects.link(ob);me.materials.append(m);ob['referenceId']='neutral-pet-dia60-h184-capped-art-only-v1';ob['scope']=SCOPE
 assert len(bpy.context.scene.objects)==2 and all(o.type=='MESH'for o in bpy.context.scene.objects)
 bpy.ops.wm.save_as_mainfile(filepath=str(out/(lod+'.blend')))
 bpy.ops.export_scene.gltf(filepath=str(out/(lod+'.glb')),export_format='GLB',export_yup=True,export_materials='EXPORT',export_animations=False,export_extras=True,export_apply=True)
 size=(out/(lod+'.glb')).stat().st_size;assert size<=1048576
 receipt.append(dict(proof,glbBytes=size,emission=0,cgOnly=True,brand=None,sku=None,price=None,optics='opacity proxy only'))
(out/'generation.json').write_text(json.dumps(receipt,indent=2)+'\n')
