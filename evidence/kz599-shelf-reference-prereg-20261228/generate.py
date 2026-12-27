"""Future Blender CPU1 W599 D355 shelf plate only, unmounted no brackets."""
import bpy,sys,json,hashlib
from pathlib import Path
P=Path(__file__).resolve().parent;sys.path.insert(0,str(P));assert hashlib.sha256((P/'geometry.py').read_bytes()).hexdigest()=='203e2d328bbacef2a5d40db1e7795cdc652f3884439eec2d3898988c53d30319'
from geometry import ID,LODS,MATS,build,stats,mat_for
a=sys.argv[sys.argv.index('--')+1:];assert len(a)==2 and a[1]=='--plate-only-no-brackets';O=Path(a[0]);assert not O.exists();O.mkdir()
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
for lod in LODS:
 bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene
 batch={k:[[],[]]for k in MATS}
 for c in build(lod):
  for tr in c['triangles']:
   name=mat_for(c,tr);v,f=batch[name];o=len(v);v.extend(tuple(x*.001 for x in p)for p in tr);f.append((o,o+1,o+2))
 root=bpy.data.objects.new(ID,None);s.collection.objects.link(root);root['assetId']=ID;root['lod']=lod;root['componentOnly']=True;root['floorPlaceable']=False;root['mountVerified']=False;root['loadVerified']=False;root['supportSurface']=False;root['applicationIntegrated']=False;root['scope']='UNADOPTED shelf plate only; componentOnly no bracket/load/support/fixing proof'
 for name,(v,f)in batch.items():
  assert v and f
  color,metal,rough=MATS[name];m=bpy.data.materials.new(name);m.diffuse_color=color;m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=color;bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough;bs.inputs['Alpha'].default_value=1.;bs.inputs['Emission Strength'].default_value=0.
  me=bpy.data.meshes.new(name);me.from_pydata(v,[],f);me.update();assert not me.validate(verbose=True)
  ob=bpy.data.objects.new(name,me);s.collection.objects.link(ob);ob.parent=root;ob.data.materials.append(m);assert len(me.polygons)==len(f)
 s.unit_settings.system='METRIC';s.unit_settings.scale_length=1;s['source_version']='Store Express 61-535-45-3 KZ/KS W60 D35 black shelf plate only';s['source_nominal_plate_WDT_mm']=[599,355,27];s['component_only']=True
 if lod=='near':bpy.ops.wm.save_as_mainfile(filepath=str(O/(ID+'.blend')))
 g=O/(ID+'-'+lod+'.glb');bpy.ops.export_scene.gltf(filepath=str(g),export_format='GLB',export_yup=True,export_apply=False,export_extras=True);assert g.exists()and g.stat().st_size<1048576
 m={'id':ID,'lod':lod,'sourceSKU':'61-535-45-3','sourcePlateWDT':[599,355,27],'sourceSlitCentreMmReference':588,'sourceKitListedPriceExTaxYenReference':1920,'sourceKitIncludesPlateAndTwoBrackets':True,'modelBracketCount':0,'sourceAngleDegrees':0,'componentOnly':True,'floorPlaceable':False,'mountVerified':False,'loadVerified':False,'supportSurface':False,'applicationIntegrated':False,'actualPrice':None,'actualInstalledEnvelope':None,'sourceGeometry':stats(lod),'glbSHA':sha(g)}
 (O/(ID+'-'+lod+'.json')).write_text(json.dumps(m,indent=2)+'\n');print('KV599_PLATE_ONLY_RAW_REFERENCE',lod,g.stat().st_size,flush=True)
