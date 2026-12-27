"""Blender source-only generator for exact reviewed MBKH-5ME closed reference.
Future explicit CPU grant only; no actual placement, operation, stock or registry.
"""
import bpy,sys,json,hashlib
from pathlib import Path
HERE=Path(__file__).resolve().parent;sys.path.insert(0,str(HERE))
from geometry import ID,LODS,MATS,build,stats
assert hashlib.sha256((HERE/'geometry.py').read_bytes()).hexdigest()=='6bdcc9639ef299959d2276a6d4782f0e4f1a0a39ad14846d906e2407c3ff087a'
args=sys.argv[sys.argv.index('--')+1:];assert len(args)==2 and args[1]=='--closed-reference-only'
OUT=Path(args[0]);assert not OUT.exists();OUT.mkdir(parents=True)
for lod in LODS:
 bpy.ops.wm.read_factory_settings(use_empty=True);scene=bpy.context.scene
 batch={k:[[],[]]for k in MATS}
 for c in build(lod):
  v,f=batch[c['material']];off=len(v);v.extend(tuple(x*.001 for x in p)for p in c['vertices'])
  # Pretriangulate exactly as independent static plan, including nonconvex handle cap.
  for p in c['faces']:
   for i in range(1,len(p)-1):f.append((off+p[0],off+p[i],off+p[i+1]))
 root=bpy.data.objects.new(ID,None);scene.collection.objects.link(root);root['assetId']=ID;root['lod']=lod;root['scope']='historical exact drawing closed reference, not actual installed envelope, no support/operation/registration'
 for name,(vv,ff)in batch.items():
  assert vv and ff
  color,metal,rough=MATS[name];mat=bpy.data.materials.new(name);mat.diffuse_color=color;mat.use_nodes=True
  bs=mat.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*color[:3],1.);bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough;bs.inputs['Alpha'].default_value=color[3];bs.inputs['Emission Strength'].default_value=0.
  if name=='glass_proxy':mat.surface_render_method='BLENDED'
  me=bpy.data.meshes.new(name);me.from_pydata(vv,[],ff);me.update();assert not me.validate(verbose=True)
  ob=bpy.data.objects.new(name,me);scene.collection.objects.link(ob);ob.parent=root;ob.data.materials.append(mat);assert len(me.polygons)==len(ff)
 scene.unit_settings.system='METRIC';scene.unit_settings.scale_length=1
 scene['source_model']='MBKH-5ME standard (not L)';scene['source_nominal_WDH_mm']=[700,800,880];scene['historical_closed_WDH_mm']=[700,835,880];scene['installed_envelope_verified']=False
 if lod=='near':bpy.ops.wm.save_as_mainfile(filepath=str(OUT/(ID+'.blend')))
 path=OUT/(ID+'-'+lod+'.glb');bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',export_yup=True,export_apply=False,export_extras=True)
 assert path.exists() and path.stat().st_size<1048576
 meta=dict(id=ID,lod=lod,sourceNominalMm=[700,800,880],historicalClosedMm=[700,835,880],sourceDrawing='06938 2017.2',sourceCurrentCatalog='2026.7 p28',sourceFixedHandleProjectionMm=35,sourceDoorOpenProjectionMm=525,sourceFootPitchMm=[590,651],sourceCavityMm=[490,715,550],sourceRailCount=8,sourceRailPitchMm=65,railAbsoluteFLModeledReferenceMm=[305+i*65 for i in range(8)]if lod!='far'else [],actualInstalledEnvelope=None,manufacturerSupportVerified=False,manufacturerPriceReferenceExTaxYen=568000,actualPrice=None,electricalBreakerUnresolved='web5A vs catalog/drawing15A; do not select or infer',closedOFF=True,standardNotL=True,sourceGeometry=stats(lod),glbSHA=hashlib.sha256(path.read_bytes()).hexdigest())
 (OUT/(ID+'-'+lod+'.json')).write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n');print('MBKH5ME_CLOSED_REFERENCE_RAW',lod,path.stat().st_size,flush=True)
