"""COVER1 source-only independent Blender coverage scalar policy; no render."""
import bpy,json,hashlib,struct,copy,importlib.util
from pathlib import Path
P=Path(__file__).resolve().parent;H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
R=json.loads((P/'prereg.json').read_text());Q=Path('/tmp/mugi-diffuser-hybrid-H1-prereg/candidate.py');assert H(Q)=='11b55913331b1e9ba3d92d4a05f710b2270192b3a939f7de17ef9439cdefdc9c'
sp=importlib.util.spec_from_file_location('h1_cover_source',Q);h1=importlib.util.module_from_spec(sp);sp.loader.exec_module(h1);l3=h1.l3;l5=h1.l5
f32=lambda x:struct.unpack('<f',struct.pack('<f',x))[0]
def attach(scene,imported,ancestor):
 # H1 B64 exact already established. Keep source native material identity; one imported socket changes offline only.
 roleRows=[]
 for row in R['priorProbeHOLD']['rawSourceRoles']:
  found=[o for o in imported if o.type=='MESH'and o.name==row['object'] and ancestor(o,'selectableId')==row['owner']]
  assert len(found)==1 and len(found[0].material_slots)==1 and found[0].material_slots[0].material is not None
  ob=found[0];mm=ob.material_slots[0].material;assert mm.name.startswith(R['rawMaterial']['name']) and mm.use_nodes
  assert [z for z in scene.objects if z.type=='MESH'and any(slot.material==mm for slot in z.material_slots)]==[ob]
  roleRows.append((row,ob,mm))
 assert len({mm.as_pointer()for _,_,mm in roleRows})==3
 _,o,m=next(z for z in roleRows if z[0]['rawMaterial']==R['rawMaterialIndex']);name=m.name
 assert len(o.data.polygons)==12 and all(len(p.vertices)==3 for p in o.data.polygons)
 geom=l5.shape_digest(imported);layout=l5.material_layout(imported);base=l3.material_snapshot(imported);lights=l3.light_snapshot(scene)
 n=m.node_tree.nodes['Principled BSDF'];alpha=n.inputs['Alpha'];trans=n.inputs['Transmission Weight']
 assert not alpha.is_linked and float(alpha.default_value)==f32(R['oneScalar']['oldSourceCoverage']) and not trans.is_linked and abs(float(trans.default_value)-R['rawMaterial']['extensions']['KHR_materials_transmission']['transmissionFactor'])<1e-6
 assert not n.inputs['Roughness'].is_linked and abs(float(n.inputs['Roughness'].default_value)-R['rawMaterial']['pbrMetallicRoughness']['roughnessFactor'])<1e-6
 assert any(x.bl_idname=='ShaderNodeVolumeAbsorption' for x in m.node_tree.nodes)
 old=float(alpha.default_value);alpha.default_value=1.
 B=l3.material_snapshot(imported);expected=copy.deepcopy(base[name]);s=expected['nodes'][n.name][1];v=[i for i,x in enumerate(s)if x[0]=='Alpha'];assert len(v)==1 and s[v[0]][1]==old;s[v[0]][1]=1.
 assert B[name]==expected and all(B[k]==w for k,w in base.items()if k!=name) and set(B)==set(base)
 assert l5.shape_digest(imported)==geom and l5.material_layout(imported)==layout and l3.light_snapshot(scene)==lights
 return m,alpha,old,geom,layout,base,lights,{'material':name,'object':o.name,'owner':R['owner'],'alphaBefore':old,'alphaAfter':1.,'transmissionUnchanged':float(trans.default_value),'roughnessUnchanged':float(n.inputs['Roughness'].default_value),'iorUnchanged':float(n.inputs['IOR'].default_value),'nodesLinksExceptAlphaExact':True,'otherMaterialsExact':True,'geometryUVNormalExact':True,'lightsExact':True,'nativeSourceGLBUnchanged':True}
def detach(scene,imported,state):
 m,alpha,old,geom,layout,base,lights,e=state;alpha.default_value=old
 assert l3.material_snapshot(imported)==base and l5.shape_digest(imported)==geom and l5.material_layout(imported)==layout and l3.light_snapshot(scene)==lights
