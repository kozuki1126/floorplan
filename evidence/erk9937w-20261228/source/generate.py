"""Root CPU1 only: OFF nominal ERK9937W housing + explicit unverified FAD985LA strip proxy.
blender -b -t 1 --factory-startup --python generate.py -- --output DIR --explicit-nominal-only
"""
import bpy,sys,json,argparse,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from geometry import combine,check
p=argparse.ArgumentParser();p.add_argument('--output',required=True);p.add_argument('--explicit-nominal-only',action='store_true');a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);assert a.explicit_nominal_only
out=pathlib.Path(a.output);out.mkdir(parents=True,exist_ok=False)
def material(role):
 m=bpy.data.materials.new(role);m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF')
 c,r={'white_aluminium_carrier_approx':((.78,.78,.76,1),.62),'white_room_side_shield_approx':((.78,.78,.76,1),.62),'white_end_cap_approx':((.78,.78,.76,1),.62),'unverified_optical_unit_housing_approx':((.73,.73,.72,1),.59),'unverified_off_visible_strip_approx':((.69,.68,.63,1),.52)}[role]
 bs.inputs['Base Color'].default_value=c;bs.inputs['Roughness'].default_value=r;bs.inputs['Metallic'].default_value=0.;bs.inputs['Emission Strength'].default_value=0.
 return m
receipt=[]
for lod in ('near','mid','far'):
 bpy.ops.wm.read_factory_settings(use_empty=True)
 d=combine(lod);proof=check(lod)
 for role,(v,f)in d.items():
  me=bpy.data.meshes.new(role);me.from_pydata([[q/1000 for q in p]for p in v],[],f);me.update();assert not me.validate(verbose=False,clean_customdata=False)
  ob=bpy.data.objects.new(role,me);bpy.context.collection.objects.link(ob);me.materials.append(material(role));ob['bodySKU']='ENDO ERK9937W';ob['unitMetadataOnly']='FAD985LA';ob['scope']='OFF nominal source body and approximate unverified optical-strip display proxy; no optical profile or light beam, no fixture registration';ob['localWallSide']='-Y approximate intended body orientation';ob['localCeilingContactZmm']=95;ob.select_set(True);bpy.context.view_layer.objects.active=ob
 assert not [o for o in bpy.context.scene.objects if o.type=='LIGHT']
 bpy.ops.wm.save_as_mainfile(filepath=str(out/(lod+'.blend')))
 bpy.ops.export_scene.gltf(filepath=str(out/(lod+'.glb')),export_format='GLB',export_yup=True,export_materials='EXPORT',export_animations=False,export_extras=True,export_apply=True)
 size=(out/(lod+'.glb')).stat().st_size;assert size<=1048576,size
 receipt.append(dict(proof,glbBytes=size,off=True,sourceBodySku='ERK9937W',sourceCompatibleUnitMetadataOnly='FAD985LA',exactUnitGeometry=False,photometricDataAcquired=False))
(out/'generation.json').write_text(json.dumps(receipt,indent=2)+'\n')
