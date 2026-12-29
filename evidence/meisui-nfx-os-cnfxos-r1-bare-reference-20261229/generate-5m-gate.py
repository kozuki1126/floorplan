"""Source-only Blender3LOD candidate. Do not execute without memory grant."""
import bpy,bmesh,sys,json,math
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from geometry import ASSET,SPECS,MATS,geometry
args=sys.argv[sys.argv.index('--')+1:];assert len(args)==2 and args[1]=='--bare-reference-only'
p=Path(args[0]);assert not p.exists();p.mkdir()
for lod in SPECS:
 m=int(next(s.split()[1]for s in Path('/proc/meminfo').read_text().splitlines()if s.startswith('MemAvailable:')));assert m>=5000000,('LOW_MEMORY_GATE',lod,m)
 bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;sc.unit_settings.system='METRIC';sc['assetId']=ASSET;sc['scope']='bare source reference only; no clamp/hanger, flow path, pressure/installation, native registration';sc['sourceDrawing']='CNFXOS R1 2005-04-20';sc['sourceDimMm']='bare phi104 H415 ports center35, height27';sc['envelopeConflict']='104x150 vs 120x160 x415, actual installed W/D unresolved'
 parts=geometry(lod)
 (p/(lod+'-parts.json')).write_text(json.dumps([{'role':q['role'],'material':q['mat'],'boundsMm':[[min(v[i]for v in q['v']),max(v[i]for v in q['v'])]for i in range(3)]}for q in parts],indent=2)+'\n')
 for name,(rgba,metal,rough) in MATS.items():
  mat=bpy.data.materials.new(name);mat.use_nodes=True;bs=mat.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=rgba;bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough;mat.diffuse_color=rgba
  vv=[];ff=[];roles=[]
  for q in [x for x in parts if x['mat']==name]:
   k=len(vv);vv+=[tuple(v*.001 for v in xyz)for xyz in q['v']];ff+=[tuple(k+i for i in f)for f in q['f']];roles.append(q['role'])
  msh=bpy.data.meshes.new(name);msh.from_pydata(vv,[],ff);msh.update();assert not msh.validate(verbose=False,clean_customdata=False)
  bm=bmesh.new();bm.from_mesh(msh);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
  assert all(e.is_manifold and e.is_contiguous for e in bm.edges)
  bm.to_mesh(msh);bm.free();msh.update()
  o=bpy.data.objects.new(name,msh);sc.collection.objects.link(o);o.data.materials.append(mat);o['assetId']=ASSET;o['sourceRoles_JSON']=json.dumps(roles);o['scope']='bare reference, no install'
 g=p/(ASSET+'-'+lod+'.glb');b=p/(ASSET+'-'+lod+'.blend')
 bpy.ops.wm.save_as_mainfile(filepath=str(b));bpy.ops.export_scene.gltf(filepath=str(g),export_format='GLB',export_apply=True,export_extras=True)
 print('BARE_NFX_OS_REFERENCE_ONLY',lod,'MEM_AVAILABLE_KIB',m,'GLB_BYTES',g.stat().st_size,flush=True)
