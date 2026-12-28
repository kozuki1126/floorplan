"""CPU1 Blender generation, only explicitly allowed original CG prop."""
import bpy,sys,json,argparse,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from geometry import mesh,check,ROLE,COLOR,ROUGHNESS,METALLIC,SCOPE
p=argparse.ArgumentParser();p.add_argument('--output',required=True);p.add_argument('--explicit-cg-only',action='store_true');a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);assert a.explicit_cg_only
out=pathlib.Path(a.output);out.mkdir(parents=True,exist_ok=False);receipt=[]
for lod in ('near','mid','far'):
 bpy.ops.wm.read_factory_settings(use_empty=True)
 v,f,ns=mesh(lod);proof=check(lod)
 me=bpy.data.meshes.new(ROLE);me.from_pydata([[q/1000 for q in p]for p in v],[],f);me.update();assert not me.validate(verbose=False,clean_customdata=False)
 assert len(me.polygons)==len(f)
 for poly,face in zip(me.polygons,f):
  assert tuple(poly.vertices)==face;poly.use_smooth=True
 me.normals_split_custom_set([n for face in ns for n in face]);me.update()
 m=bpy.data.materials.new(ROLE);m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=COLOR;bs.inputs['Roughness'].default_value=ROUGHNESS;bs.inputs['Metallic'].default_value=METALLIC;bs.inputs['Emission Strength'].default_value=0
 ob=bpy.data.objects.new(ROLE,me);bpy.context.collection.objects.link(ob);me.materials.append(m);ob['referenceId']='neutral-can-dia66-h122-art-only-v1';ob['scope']=SCOPE
 assert len(bpy.context.scene.objects)==1 and ob.type=='MESH'
 bpy.ops.wm.save_as_mainfile(filepath=str(out/(lod+'.blend')))
 bpy.ops.export_scene.gltf(filepath=str(out/(lod+'.glb')),export_format='GLB',export_yup=True,export_materials='EXPORT',export_animations=False,export_extras=True,export_apply=True)
 size=(out/(lod+'.glb')).stat().st_size;assert size<=1048576
 receipt.append(dict(proof,glbBytes=size,emission=0,cgOnly=True,brand=None,sku=None,price=None))
(out/'generation.json').write_text(json.dumps(receipt,indent=2)+'\n')
