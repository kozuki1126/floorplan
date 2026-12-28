"""Root CPU1 only: NTS00207B LE1 static horizontal OFF source head/reference.
blender -b -t 1 --factory-startup --python generate.py -- --output DIR --explicit-nominal-only
"""
import bpy,sys,json,argparse,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from geometry import combine,check
p=argparse.ArgumentParser();p.add_argument('--output',required=True);p.add_argument('--explicit-nominal-only',action='store_true');a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);assert a.explicit_nominal_only
out=pathlib.Path(a.output);out.mkdir(parents=True,exist_ok=False)
def material(role):
 m=bpy.data.materials.new(role);m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF')
 c,r={'black_diecast_shell_arm_approx':((.026,.026,.028,1),.48),'black_pbt_rotor_approx':((.017,.017,.018,1),.62),'black_pc_plug_approx':((.032,.032,.035,1),.56),'transparent_acrylic_off_proxy':((.76,.79,.79,.22),.24),'inactive_lens_reflector_proxy':((.61,.63,.62,1),.32)}[role]
 bs.inputs['Base Color'].default_value=c;bs.inputs['Roughness'].default_value=r;bs.inputs['Metallic'].default_value=0.;bs.inputs['Emission Strength'].default_value=0.;bs.inputs['Alpha'].default_value=c[3]
 if role=='transparent_acrylic_off_proxy':m.surface_render_method='BLENDED'
 return m
receipt=[]
for lod in ('near','mid','far'):
 bpy.ops.wm.read_factory_settings(use_empty=True)
 d=combine(lod);proof=check(lod)
 for role,(v,f)in d.items():
  me=bpy.data.meshes.new(role);me.from_pydata([[q/1000 for q in p]for p in v],[],f);me.update();assert not me.validate(verbose=False,clean_customdata=False)
  ob=bpy.data.objects.new(role,me);bpy.context.collection.objects.link(ob);me.materials.append(material(role));ob['bodySKU']='Panasonic NTS00207B LE1';ob['scope']='Static horizontal OFF nominal head phi75 x149, drawing construction axis/front118 and plug width32; approximate arm/plug top and lens; no actual optic/mount/registry';ob['localOpticFront']='-X';ob['drawingLowerDatumFLmm']=138.5;ob['drawingPivotMarkerFLmm']=59.5;ob['sourcePriceExTaxYen']=36700;ob['priceScope']='source only excluded from estimate';ob.select_set(True);bpy.context.view_layer.objects.active=ob
 assert not [o for o in bpy.context.scene.objects if o.type=='LIGHT']
 bpy.ops.wm.save_as_mainfile(filepath=str(out/(lod+'.blend')))
 bpy.ops.export_scene.gltf(filepath=str(out/(lod+'.glb')),export_format='GLB',export_yup=True,export_materials='EXPORT',export_animations=False,export_extras=True,export_apply=True)
 size=(out/(lod+'.glb')).stat().st_size;assert size<=1048576,size
 receipt.append(dict(proof,glbBytes=size,off=True,sourceBodySku='NTS00207B LE1',referencePriceExTaxYen=36700,exactSecondaryGeometry=False,operationalAdmission=False,nominalHeadLWDHmm=[149,75,75],modeledApproximateBoundsMm=[149,75,144.5]))
(out/'generation.json').write_text(json.dumps(receipt,indent=2)+'\n')
