"""Root-only isolated actual Blender GLTF material socket probe. No render or source edits."""
import bpy,sys,json,hashlib,struct
from pathlib import Path
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
args=sys.argv[sys.argv.index('--')+1:];assert len(args)==2
g,out=map(Path,args);assert g.is_file()and not out.exists()and bpy.app.version_string=='4.3.2'
assert H(g)=='b3ff51d1d05c8f04f1559daf1c99e697373e34ef67d6ab5007385090fbcf72b6'
I=Path('/usr/share/blender/scripts/addons_core/io_scene_gltf2/blender/imp');pins={'pbrMetallicRoughness.py':'424d0dbb82c23cb09c8296e08302c499a63fc3932ee2b1e1df01fe128a9d465f','material_utils.py':'917ec6db3e7d87c8aa9e1649280829d2ada23771e0a09e772509efdbfa2f4190'}
assert all(H(I/k)==v for k,v in pins.items())
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(g));bpy.context.view_layer.update()
mat=bpy.data.materials.get('Milky polycarbonate inactive diffuser');assert mat is not None and mat.use_nodes
def ancestor(o,k):
 while o:
  q=o.get(k)
  if q is not None:return q
  o=o.parent
users=[o for o in bpy.context.scene.objects if o.type=='MESH'and any(s.material==mat for s in o.material_slots)]
assert len(users)==12 and len({ancestor(o,'selectableId')for o in users})==12 and all(ancestor(o,'selectableId').startswith('fixture-fictional-bakery-mugi-xfx-') for o in users)
for o in users:o.data.calc_loop_triangles();assert len(o.data.loop_triangles)==212
n=mat.node_tree.nodes['Principled BSDF'];ec=n.inputs['Emission Color'];es=n.inputs['Emission Strength'];color=list(ec.default_value);strength=float(es.default_value)
effective=[x*strength for x in color[:3]];gates={'colorWhiteExact':color==[1.,1.,1.,1.],'strengthZeroExact':strength==0.,'bothSocketsUnlinked':not ec.is_linked and not es.is_linked,'effectiveZeroExact':effective==[0.,0.,0.]}
r={'terminal':'PASS_ACTUAL_GLTF_IMPORTED_EFFECTIVE_OFF_SOCKET_EXACT'if all(gates.values())else'HOLD_ACTUAL_GLTF_IMPORTED_OFF_SOCKET_MISMATCH','sourceGLBSHA':H(g),'renderer':bpy.app.version_string,'importerFiles':pins,'material':mat.name,'users':[{'name':o.name,'fixtureId':ancestor(o,'selectableId'),'triangles':212}for o in sorted(users,key=lambda x:x.name)],'emissionColor':color,'emissionStrength':strength,'colorLinked':bool(ec.is_linked),'strengthLinked':bool(es.is_linked),'effectiveRGB':effective,'emissionSampling':mat.cycles.emission_sampling,'baseColor':list(n.inputs['Base Color'].default_value),'roughness':float(n.inputs['Roughness'].default_value),'metallic':float(n.inputs['Metallic'].default_value),'links':sorted([[l.from_node.name,l.from_socket.name,l.to_node.name,l.to_socket.name]for l in mat.node_tree.links]),'gates':gates,'scope':'actual material socket read only in newly imported private Blender scene; no render, no source graph edit'}
out.write_text(json.dumps(r,indent=2)+'\n');print(json.dumps(r,indent=2));assert all(gates.values())
