"""Future Blender CPU1 standalone KZ board W626 reference. No link, shelf or installation."""
import bpy,sys,json,hashlib
from pathlib import Path
P=Path(__file__).resolve().parent;sys.path.insert(0,str(P));assert hashlib.sha256((P/'geometry.py').read_bytes()).hexdigest()=='b37eb170fa31b60af0357ee9426f39c669cdb7036a63a234ca4dacb24cef98ad'
from geometry import ID,LODS,MATS,build,stats,mat_for
a=sys.argv[sys.argv.index('--')+1:];assert len(a)==2 and a[1]=='--standalone-no-shelves';O=Path(a[0]);assert not O.exists();O.mkdir()
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
for lod in LODS:
 bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene
 batch={k:[[],[]]for k in MATS}
 for c in build(lod):
  for tr in c['triangles']:
   name=mat_for(c,tr);v,f=batch[name];o=len(v);v.extend(tuple(x*.001 for x in p)for p in tr);f.append((o,o+1,o+2))
 root=bpy.data.objects.new(ID,None);s.collection.objects.link(root);root['assetId']=ID;root['lod']=lod;root['scope']='KZ standalone one bay, standard two D400 decks; no shelf/link/endcap, no load/support/fixing proof'
 for name,(v,f)in batch.items():
  assert v and f
  color,metal,rough=MATS[name];m=bpy.data.materials.new(name);m.diffuse_color=color;m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=color;bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough;bs.inputs['Alpha'].default_value=1.;bs.inputs['Emission Strength'].default_value=0.
  me=bpy.data.meshes.new(name);me.from_pydata(v,[],f);me.update();assert not me.validate(verbose=True)
  ob=bpy.data.objects.new(name,me);s.collection.objects.link(ob);ob.parent=root;ob.data.materials.append(m);assert len(me.polygons)==len(f)
 s.unit_settings.system='METRIC';s.unit_settings.scale_length=1;s['source_version']='Store Express 61-535-27-1 KZ W60 black double board';s['source_nominal_WDH_mm']=[626,876,1200];s['standalone']=True
 if lod=='near':bpy.ops.wm.save_as_mainfile(filepath=str(O/(ID+'.blend')))
 g=O/(ID+'-'+lod+'.glb');bpy.ops.export_scene.gltf(filepath=str(g),export_format='GLB',export_yup=True,export_apply=False,export_extras=True);assert g.exists()and g.stat().st_size<1048576
 m={'id':ID,'lod':lod,'sourceWDH':[626,876,1200],'sourceSlitCentreMm':588,'sourceDeckDepthMm':400,'sourceDeckFLMm':110,'sourceListedPriceExTaxYenReference':25390,'actualPrice':None,'actualInstalledEnvelope':None,'manufacturerSupportVerified':False,'sourceSKU':'61-535-27-1','standalone':True,'noOptionalShelfLinkEndcap':True,'sourceGeometry':stats(lod),'glbSHA':sha(g)}
 (O/(ID+'-'+lod+'.json')).write_text(json.dumps(m,indent=2)+'\n');print('KZ626_RAW_REFERENCE',lod,g.stat().st_size,flush=True)
