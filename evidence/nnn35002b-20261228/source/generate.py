"""Root CPU1 only: NNN35002B LE1 nominal black track luminaire OFF reference.
blender -b -t 1 --factory-startup --python generate.py -- --output DIR --explicit-nominal-only
"""
import bpy,sys,json,argparse,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from geometry import combine,check
p=argparse.ArgumentParser();p.add_argument('--output',required=True);p.add_argument('--explicit-nominal-only',action='store_true');a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);assert a.explicit_nominal_only
out=pathlib.Path(a.output);out.mkdir(parents=True,exist_ok=False)
def material(role):
 m=bpy.data.materials.new(role);m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF')
 c,r={'black_aluminium_shell_approx':((.022,.022,.024,1),.47),'offblack_ASA_end_approx':((.026,.026,.028,1),.58),'milky_polycarbonate_off_approx':((.70,.70,.67,1),.58),'mount_plate_t08_reference':((.16,.16,.15,1),.55),'adapter_lever_envelope_approx':((.032,.032,.034,1),.62)}[role]
 bs.inputs['Base Color'].default_value=c;bs.inputs['Roughness'].default_value=r;bs.inputs['Metallic'].default_value=0.;bs.inputs['Emission Strength'].default_value=0.
 return m
receipt=[]
for lod in ('near','mid','far'):
 bpy.ops.wm.read_factory_settings(use_empty=True)
 d=combine(lod);proof=check(lod)
 for role,(v,f)in d.items():
  me=bpy.data.meshes.new(role);me.from_pydata([[q/1000 for q in p]for p in v],[],f);me.update();assert not me.validate(verbose=False,clean_customdata=False)
  ob=bpy.data.objects.new(role,me);bpy.context.collection.objects.link(ob);me.materials.append(material(role));ob['bodySKU']='Panasonic NNN35002B LE1';ob['scope']='OFF black source nominal body L1200 W44 H57/full64; source mount zones and approximate opal/adapter; no physical optic, mount, circuit or fixture registration';ob['localLightDown']='-Z';ob['nominalTopEnvelopeZmm']=64;ob['sourcePriceExTaxYen']=63000;ob['priceScope']='source metadata only, excluded from estimate';ob.select_set(True);bpy.context.view_layer.objects.active=ob
 assert not [o for o in bpy.context.scene.objects if o.type=='LIGHT']
 bpy.ops.wm.save_as_mainfile(filepath=str(out/(lod+'.blend')))
 bpy.ops.export_scene.gltf(filepath=str(out/(lod+'.glb')),export_format='GLB',export_yup=True,export_materials='EXPORT',export_animations=False,export_extras=True,export_apply=True)
 size=(out/(lod+'.glb')).stat().st_size;assert size<=1048576,size
 receipt.append(dict(proof,glbBytes=size,off=True,sourceBodySku='NNN35002B LE1',referencePriceExTaxYen=63000,exactSecondaryGeometry=False,operationalAdmission=False,nominalLWHmm=[1200,44,64],bodyLWHmm=[1200,44,57]))
(out/'generation.json').write_text(json.dumps(receipt,indent=2)+'\n')
