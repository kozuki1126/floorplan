"""Blender OFF nominal static reference. Root CPU1 explicit permission only.
blender -b -t 1 --factory-startup --python generate.py -- --output DIR --explicit-nominal-reference
"""
import bpy,sys,json,argparse,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from geometry import geometry,check
p=argparse.ArgumentParser();p.add_argument('--output',required=True);p.add_argument('--explicit-nominal-reference',action='store_true');a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);assert a.explicit_nominal_reference
out=pathlib.Path(a.output);out.mkdir(parents=True,exist_ok=False)
def material(role):
 m=bpy.data.materials.new(role);m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF')
 c,r,metal={'white_powder_body_approx':((.78,.78,.76,1),.62,0.),'off_diffuser_approx':((.69,.68,.63,1),.52,0.)}[role]
 bs.inputs['Base Color'].default_value=c;bs.inputs['Roughness'].default_value=r;bs.inputs['Metallic'].default_value=metal
 bs.inputs['Emission Strength'].default_value=0.
 return m
receipts=[]
for lod in ('near','mid','far'):
 bpy.ops.wm.read_factory_settings(use_empty=True)
 d=geometry(lod);proof=check(lod)
 for role,(v,f) in d.items():
  me=bpy.data.meshes.new(role);me.from_pydata([[q/1000 for q in p]for p in v],[],f);me.update();assert not me.validate(verbose=False,clean_customdata=False)
  ob=bpy.data.objects.new(role,me);bpy.context.collection.objects.link(ob);me.materials.append(material(role));ob['manufacturerModel']='ENDO EFG5670W';ob['scope']='OFF nominal exterior unregistered, no mount/operation or light source';ob['localCeilingContactZmm']=155;ob.select_set(True);bpy.context.view_layer.objects.active=ob
 assert not [o for o in bpy.context.scene.objects if o.type=='LIGHT']
 bpy.ops.wm.save_as_mainfile(filepath=str(out/(lod+'.blend')))
 bpy.ops.export_scene.gltf(filepath=str(out/(lod+'.glb')),export_format='GLB',export_yup=True,export_materials='EXPORT',export_animations=False,export_extras=True,export_apply=True)
 size=(out/(lod+'.glb')).stat().st_size;assert size<=1048576,size
 receipts.append(dict(proof,glbBytes=size,sourceMetadataOnly=dict(model='EFG5670W',manufacturerLumens=1222,CCTK=3000,Ra=83,halfIlluminanceAngle=65,beamAngle=83,electricNominalW=9.7),off=True))
(out/'generation.json').write_text(json.dumps(receipts,indent=2)+'\n')
