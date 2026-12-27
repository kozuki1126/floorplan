"""Future Blender-only target package mesh replacement; no materials or original vertices touched."""
import bpy
from fold1 import geom,original,analyze
TARGET='CG_ONLY_BAKERY_PROP_2_1_2_3'
def box(o):
 q=[o.matrix_world@v.co for v in o.data.vertices];return [min(v[i]for v in q)for i in range(3)]+[max(v[i]for v in q)for i in range(3)]
def snap(o):
 m=o.data
 return (o.name,m.name,tuple(tuple(x)for x in o.matrix_world),tuple(tuple(v.co)for v in m.vertices),tuple((tuple(p.vertices),p.material_index,p.use_smooth)for p in m.polygons),tuple(s.material.name for s in o.material_slots))
def attach(objects):
 assert len(objects)==48;t=next(x for x in objects if x.name==TARGET);assert t['authoredRole']=='wrapped'and t['visualHostReference']=='fixture-fictional-bakery-mugi-20261227-bread-b'and t.get('selectableId')is None and t.get('importedAssetId')is None
 old=t.data;old.calc_loop_triangles();assert len(old.vertices)==40 and len(old.loop_triangles)==76 and old.users>1 and len(old.materials)==5
 ov,of,omi=original();assert all(max(abs(a-b)for a,b in zip(x.co,y))<2e-6 for x,y in zip(old.vertices,ov))and [tuple(p.vertices)for p in old.polygons]==of and [p.material_index for p in old.polygons]==omi and not any(p.use_smooth for p in old.polygons)
 other={o.name:snap(o)for o in objects if o!=t};target0=snap(t);bounds=box(t);mats=list(old.materials)
 info=analyze();v,f,mi,_=geom();new=bpy.data.meshes.new('CG_ONLY_WRAP_FOLD1_SINGLE_NEAR');new.from_pydata(v,[],f);new.update();assert not new.validate(verbose=True)
 for m in mats:new.materials.append(m)
 for p,i in zip(new.polygons,mi):p.material_index=i;p.use_smooth=False
 new.calc_loop_triangles();assert len(new.vertices)==169 and len(new.loop_triangles)==334 and list(new.materials)==mats
 t.data=new;bpy.context.view_layer.update()
 assert all(abs(a-b)<2e-6 for a,b in zip(bounds,box(t)))and {o.name:snap(o)for o in objects if o!=t}==other
 assert tuple(tuple(x)for x in t.matrix_world)==target0[2]and tuple(s.material.name for s in t.material_slots)==target0[-1]
 assert all((new.vertices[i].co-old.vertices[i].co).length<2e-6 for i in range(40))and all(tuple(new.polygons[i].vertices)==tuple(old.polygons[i].vertices)and new.polygons[i].material_index==old.polygons[i].material_index for i in range(33))
 return t,old,new,other,target0,{'target':TARGET,'bbox':bounds,'geometry':info,'oldMesh':old.name,'newMesh':new.name,'materialPointersUnchanged':True,'original40Vertices33SideBottomFacesExact':True}
def detach(objects,state):
 t,old,new,other,target0,_=state;t.data=old;assert new.users==0;bpy.data.meshes.remove(new);bpy.context.view_layer.update()
 assert snap(t)==target0 and {o.name:snap(o)for o in objects if o!=t}==other
