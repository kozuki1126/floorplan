"""One CPU lane only, exact source-authored YORU counter reference; no native placement."""
import bpy,sys,json,hashlib,math
from pathlib import Path
HERE=Path(__file__).resolve().parent;sys.path.insert(0,str(HERE))
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(HERE/'geometry.py')=='fba8e1e4faeab418ffdbfce5b417758006090ab712d4d10eeaad95708273ea6c'
from geometry import ID,LODS,MATS,FAR,build,triangles,preflight,texture,uv,srgb
args=sys.argv[sys.argv.index('--')+1:];assert len(args)==2 and args[1]=='--explicit-authored-unregistered-concept'
out=Path(args[0]);out.mkdir(parents=True,exist_ok=False)
pins={'near':'b32acb233c12f585db537449ab46044c2ffea66ab48098dcc1f8b098d6bfee80','mid':'757a6d6989c9931b475fbe74294c7207db501a4ddea09bf8a6301e9e0b7e9ca7'}
receipt=[]
for lod in LODS:
 proof=preflight(lod);bpy.ops.wm.read_factory_settings(use_empty=True);scene=bpy.context.scene
 im=None
 if lod!='far':
  path=out/(lod+'-source.png');path.write_bytes(texture(lod));assert sha(path)==pins[lod]
  im=bpy.data.images.load(str(path),check_existing=False);im.colorspace_settings.name='sRGB';im.pack()
 batch={m:[[],[],[]] for m in MATS}
 for role,v,f in build(lod):
  for name,tr in triangles(v,f):
   vv,ff,uu=batch[name];i=len(vv);vv.extend(tuple(q*.001 for q in p)for p in tr);ff.append((i,i+1,i+2));uu.append([uv(role,tr,p)for p in tr])
 root=bpy.data.objects.new(ID,None);scene.collection.objects.link(root);root['assetId']=ID;root['lod']=lod;root['scope']='authored custom concept; brand/SKU/price/support/operation/install unknown; not native'
 root['nominalMm']=[3300,600,900];root['topThicknessMm']=28;root['planningGapRetained']=True;root['productionRegistered']=False
 for name,(vv,ff,uu)in batch.items():
  color,metal,rough=MATS[name]
  if lod=='far' and name in FAR:color=(*[srgb(v)for v in FAR[name]],1.)
  mat=bpy.data.materials.new(name);mat.use_nodes=True;mat.diffuse_color=color;nt=mat.node_tree;bs=nt.nodes.get('Principled BSDF')
  bs.inputs['Base Color'].default_value=color;bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough;bs.inputs['Alpha'].default_value=1.;bs.inputs['Emission Strength'].default_value=0.
  me=bpy.data.meshes.new(name);me.from_pydata(vv,[],ff);me.update();assert not me.validate(verbose=False)
  if im is not None and name in FAR:
   lay=me.uv_layers.new(name='PhysicalVeneerUV')
   for poly,coords in zip(me.polygons,uu):
    for i,q in zip(poly.loop_indices,coords):lay.data[i].uv=q
   tx=nt.nodes.new('ShaderNodeTexImage');tx.name='Original_Authored_sRGB_Veneer_Not_Maker_Sample';tx.image=im;tx.extension='REPEAT';nt.links.new(tx.outputs['Color'],bs.inputs['Base Color'])
  ob=bpy.data.objects.new(name,me);scene.collection.objects.link(ob);ob.parent=root;me.materials.append(mat)
 scene.unit_settings.system='METRIC';scene.unit_settings.scale_length=1
 scene['sourceReference']='YORU reservation BL-005/006 custom authored, AICA Value Edge T28 family dimensional reference only';scene['productionRegistered']=False;scene['supportVerified']=False
 bpy.ops.wm.save_as_mainfile(filepath=str(out/(lod+'.blend')))
 path=out/(lod+'.glb');bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',export_yup=True,export_materials='EXPORT',export_animations=False,export_extras=True,export_apply=True);assert path.stat().st_size<=1048576
 receipt.append(dict(proof,assetId=ID,brand=None,sku=None,price=None,productionRegistered=False,nativePlaced=False,supportVerified=False,operationVerified=False,installationVerified=False,sourceTextureSHA256=pins.get(lod),glbBytes=path.stat().st_size,glbSHA256=sha(path),blendSHA256=sha(out/(lod+'.blend'))))
(out/'generation.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n')
print('RAW_YORU_CUSTOM_COUNTER_CANDIDATE_ONLY_NOT_ADOPTED')
