"""Root CPU1 only: DH0222 nominal bare black track static OFF reference.
blender -b -t 1 --factory-startup --python generate.py -- --output DIR --explicit-nominal-only
"""
import bpy,sys,json,argparse,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from geometry import combine,check
p=argparse.ArgumentParser();p.add_argument('--output',required=True);p.add_argument('--explicit-nominal-only',action='store_true');a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);assert a.explicit_nominal_only
out=pathlib.Path(a.output);out.mkdir(parents=True,exist_ok=False)
def material(role):
 m=bpy.data.materials.new(role);m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF')
 c,r,metal={'black_pvc_sheath_approx':((.018,.018,.020,1),.55,0.),'steel_core_cutface_approx':((.30,.31,.30,1),.43,.55),'copper_visible_strips_approx':((.34,.14,.055,1),.46,.65)}[role]
 bs.inputs['Base Color'].default_value=c;bs.inputs['Roughness'].default_value=r;bs.inputs['Metallic'].default_value=metal;bs.inputs['Emission Strength'].default_value=0.
 return m
receipt=[]
for lod in ('near','mid','far'):
 bpy.ops.wm.read_factory_settings(use_empty=True)
 d=combine(lod);proof=check(lod)
 for role,(v,f)in d.items():
  me=bpy.data.meshes.new(role);me.from_pydata([[q/1000 for q in p]for p in v],[],f);me.update();assert not me.validate(verbose=False,clean_customdata=False)
  ob=bpy.data.objects.new(role,me);bpy.context.collection.objects.link(ob);me.materials.append(material(role));ob['bodySKU']='Panasonic DH0222';ob['scope']='Bare unenergized DH0222 exact nominal body L2000 W33 H19 / unmarked H17; open channel/hole source references, approximate internal layer/contact/marker; no actual electrical/mount/fit or registry';ob['localSlotDown']='-Z';ob['nominalTopEnvelopeZmm']=19;ob['sourcePriceExTaxYen']=6600;ob['priceScope']='source metadata only, excluded from estimate';ob.select_set(True);bpy.context.view_layer.objects.active=ob
 assert not [o for o in bpy.context.scene.objects if o.type=='LIGHT']
 bpy.ops.wm.save_as_mainfile(filepath=str(out/(lod+'.blend')))
 bpy.ops.export_scene.gltf(filepath=str(out/(lod+'.glb')),export_format='GLB',export_yup=True,export_materials='EXPORT',export_animations=False,export_extras=True,export_apply=True)
 size=(out/(lod+'.glb')).stat().st_size;assert size<=1048576,size
 receipt.append(dict(proof,glbBytes=size,off=True,sourceBodySku='DH0222',referencePriceExTaxYen=6600,exactSecondaryGeometry=False,operationalAdmission=False,nominalLWHmm=[2000,33,19],unmarkedBodyLWHmm=[2000,33,17]))
(out/'generation.json').write_text(json.dumps(receipt,indent=2)+'\n')
