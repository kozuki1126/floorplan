"""Actual future Blender generation, one CPU lane after explicit root grant."""
import bpy,sys,json,hashlib,math
from pathlib import Path
HERE=Path(__file__).resolve().parent;sys.path.insert(0,str(HERE))
assert hashlib.sha256((HERE/'geometry.py').read_bytes()).hexdigest()=='b11f2d650c65de5f2083128ee0a2a952df60c67385feca6f54776293d4ab52ce'
from geometry import ID,LODS,MATS,FAR_WOOD_SRGB,build,stats,uv_for
args=sys.argv[sys.argv.index('--')+1:];assert len(args)==3 and args[2]=='--empty-no-installation'
OUT,TEX=map(Path,args[:2]);assert not OUT.exists();OUT.mkdir()
pins={'near':'39e1b6947aac3538b881b108c19f904e90d9c07208c87b3a66c127c42475fea9','mid':'eaa5b5ffa74ceec472de0e60bc705fcb7c3c32af3ff3c4dabb1c01297901ab33'}
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
for l,h in pins.items():assert sha(TEX/(l+'.png'))==h
def srgb(v):
 v=v/255;return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
for lod in LODS:
 bpy.ops.wm.read_factory_settings(use_empty=True);scene=bpy.context.scene
 batch={k:[[],[],[]]for k in MATS}
 for c in build(lod):
  v,f,uv=batch[c['material']];off=len(v);v.extend(tuple(x*.001 for x in p)for p in c['vertices'])
  for p in c['faces']:
   for i in range(1,len(p)-1):
    idx=(p[0],p[i],p[i+1]);f.append(tuple(off+k for k in idx));tr=tuple(c['vertices'][k]for k in idx);uv.append([uv_for(c['name'],tr,x)for x in tr])
 root=bpy.data.objects.new(ID,None);scene.collection.objects.link(root);root['assetId']=ID;root['lod']=lod;root['scope']='empty basic straight high counter, no load/POS/connection/operation/installation approval'
 for name,(vv,ff,uv)in batch.items():
  assert vv and ff
  color,metal,rough=MATS[name]
  if name=='rustic_laminate'and lod=='far':color=(*[srgb(v)for v in FAR_WOOD_SRGB],1.)
  mat=bpy.data.materials.new(name);mat.diffuse_color=color;mat.use_nodes=True;nt=mat.node_tree
  bs=nt.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=color;bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough;bs.inputs['Alpha'].default_value=1.;bs.inputs['Emission Strength'].default_value=0.
  me=bpy.data.meshes.new(name);me.from_pydata(vv,[],ff);me.update();assert not me.validate(verbose=True)
  if name=='rustic_laminate'and lod!='far':
   lay=me.uv_layers.new(name='PhysicalPaperUV')
   for p,coords in zip(me.polygons,uv):
    assert len(p.loop_indices)==3
    for i,q in zip(p.loop_indices,coords):lay.data[i].uv=q
   tex=nt.nodes.new('ShaderNodeTexImage');tex.name='Original_Procedural_sRGB_Not_Maker_Photo';im=bpy.data.images.load(str(TEX/(lod+'.png')),check_existing=False);im.colorspace_settings.name='sRGB';im.pack();tex.image=im;tex.extension='EXTEND';nt.links.new(tex.outputs['Color'],bs.inputs['Base Color'])
  ob=bpy.data.objects.new(name,me);scene.collection.objects.link(ob);ob.parent=root;ob.data.materials.append(mat)
  assert len(me.polygons)==len(ff)
 scene.unit_settings.system='METRIC';scene.unit_settings.scale_length=1
 scene['source_product']='61-828-82-4 rustic W600 high';scene['source_nominal_mm']=[600,600,1012];scene['source_inner_mm']=[564,568,993];scene['optional_shelves']=0;scene['manufacturerSupportVerified']=False
 if lod=='near':bpy.ops.wm.save_as_mainfile(filepath=str(OUT/(ID+'.blend')))
 path=OUT/(ID+'-'+lod+'.glb');bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',export_yup=True,export_apply=False,export_extras=True)
 assert path.exists()and path.stat().st_size<1048576
 meta={'id':ID,'lod':lod,'sourceNominalMm':[600,600,1012],'sourceInsideMm':[564,568,993],'sourceTitleHeightMm':1000,'sourceTopThicknessMm':18,'sourceShelfPitchMm':96,'sourceOptionalShelfPositions':8,'actualShelfCount':0,'sourceCatalogPriceReferenceExTaxYen':18000,'actualPrice':None,'actualInstalledEnvelope':None,'manufacturerSupportVerified':False,'sourceCatalogMaxLoadKgReference':30,'sourceMassKgReference':17,'emptyStraightModule':True,'sourceGeometry':stats(lod),'sourceTexturePNG_SHA256':pins.get(lod),'glbSHA':sha(path)}
 (OUT/(ID+'-'+lod+'.json')).write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n');print('HIGH600_RAW_CANDIDATE',lod,path.stat().st_size,flush=True)
