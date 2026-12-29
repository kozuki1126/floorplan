"""Prepared Blender generation only; do not run pending memory/CPU coordination."""
import bpy,bmesh,sys,json,math
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from geometry import ASSET,SPECS,MATS,geometry
args=sys.argv[sys.argv.index('--')+1:];assert len(args)==2 and args[1]=='--closed-reference-only'
out=Path(args[0]);assert not out.exists();out.mkdir()
for lod in SPECS:
 available=int(next(x.split()[1]for x in Path('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')));assert available>=5000000
 bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;sc.unit_settings.system='METRIC';sc['assetId']=ASSET;sc['scope']='Closed OFF exterior reference, no support/use/cooling/installation';sc['source']='Hoshizaki D06152 rev4 2013.10.17 + current product photo';sc['nominalMm']='630 x 450 x 800';sc['closedProjectionMm']='handle +15 front only; occupied/door/air/utility separate'
 parts=geometry(lod);(out/(lod+'-parts.json')).write_text(json.dumps([{'role':p['role'],'material':p['mat'],'boundsMm':[[min(v[i]for v in p['v']),max(v[i]for v in p['v'])]for i in range(3)]}for p in parts],indent=2)+'\n')
 for name,(rgba,metal,rough)in MATS.items():
  mat=bpy.data.materials.new(name);mat.use_nodes=True;bs=mat.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=rgba;bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough;mat.diffuse_color=rgba
  vv=[];ff=[];roles=[]
  for p in [q for q in parts if q['mat']==name]:
   k=len(vv);vv+=[tuple(v*.001 for v in xyz)for xyz in p['v']];ff+=[tuple(k+i for i in f)for f in p['f']];roles.append(p['role'])
  msh=bpy.data.meshes.new(name);msh.from_pydata(vv,[],ff);msh.update();assert not msh.validate(verbose=False,clean_customdata=False),name
  bm=bmesh.new();bm.from_mesh(msh);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));assert all(e.is_manifold and e.is_contiguous for e in bm.edges);bm.to_mesh(msh);bm.free();msh.update()
  o=bpy.data.objects.new(name,msh);sc.collection.objects.link(o);o.data.materials.append(mat);o['assetId']=ASSET;o['sourceRoles_JSON']=json.dumps(roles);o['scope']='Closed appliance, static grille cues, no operation/air/utility'
 g=out/(ASSET+'-'+lod+'.glb');b=out/(ASSET+'-'+lod+'.blend')
 bpy.ops.wm.save_as_mainfile(filepath=str(b));bpy.ops.export_scene.gltf(filepath=str(g),export_format='GLB',export_apply=True,export_extras=True)
 print('RT63_CLOSED_REFERENCE_ONLY',lod,'MEM_AVAILABLE_KIB',available,'GLB_BYTES',g.stat().st_size,flush=True)
