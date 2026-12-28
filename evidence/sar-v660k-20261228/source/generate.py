"""Root CPU1 only: SAR-V660K nominal source OFF/empty static reference.
blender -b -t 1 --factory-startup --python generate.py -- --output DIR --explicit-nominal-only
"""
import bpy,sys,json,argparse,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from geometry import combine,check
p=argparse.ArgumentParser();p.add_argument('--output',required=True);p.add_argument('--explicit-nominal-only',action='store_true');a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);assert a.explicit_nominal_only
out=pathlib.Path(a.output);out.mkdir(parents=True,exist_ok=False)
def material(role):
 m=bpy.data.materials.new(role);m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF')
 c,r={'white_cabinet_approx':((.82,.84,.83,1),.58),'white_shelf_approx':((.83,.85,.83,1),.61),'grey_trim_support_approx':((.64,.66,.65,1),.52),'dark_vent_and_display_approx':((.055,.061,.063,1),.48),'side_transparency_proxy':((.52,.59,.60,.27),.24)}[role]
 bs.inputs['Base Color'].default_value=c;bs.inputs['Roughness'].default_value=r;bs.inputs['Metallic'].default_value=0.;bs.inputs['Emission Strength'].default_value=0.;bs.inputs['Alpha'].default_value=c[3]
 if role=='side_transparency_proxy':m.surface_render_method='BLENDED'
 return m
receipt=[]
for lod in ('near','mid','far'):
 bpy.ops.wm.read_factory_settings(use_empty=True)
 d=combine(lod);proof=check(lod)
 for role,(v,f)in d.items():
  me=bpy.data.meshes.new(role);me.from_pydata([[q/1000 for q in p]for p in v],[],f);me.update();assert not me.validate(verbose=False,clean_customdata=False)
  ob=bpy.data.objects.new(role,me);bpy.context.collection.objects.link(ob);me.materials.append(material(role));ob['bodySKU']='Panasonic SAR-V660K';ob['scope']='Nominal D650/body, canopy D670, OFF empty 5x2 shelves and deck; approximate vent/side transparency/support; no fixture registration';ob['localOpenFrontSide']='-Y';ob['sourcePrice']= 'unknown';ob.select_set(True);bpy.context.view_layer.objects.active=ob
 assert not [o for o in bpy.context.scene.objects if o.type=='LIGHT']
 bpy.ops.wm.save_as_mainfile(filepath=str(out/(lod+'.blend')))
 bpy.ops.export_scene.gltf(filepath=str(out/(lod+'.glb')),export_format='GLB',export_yup=True,export_materials='EXPORT',export_animations=False,export_extras=True,export_apply=True)
 size=(out/(lod+'.glb')).stat().st_size;assert size<=1048576,size
 receipt.append(dict(proof,glbBytes=size,off=True,sourceBodySku='SAR-V660K',price=None,exactSecondaryGeometry=False,operationalAdmission=False,nominalMm=[1790,650,1650],modeledBoundsMm=[1790,670,1650]))
(out/'generation.json').write_text(json.dumps(receipt,indent=2)+'\n')
