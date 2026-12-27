"""Future Blender use only, no executed render. One dedicated target mesh."""
import bpy,math,hashlib,sys
from pathlib import Path
P=Path(__file__).resolve().parent;sys.path.insert(0,str(P))
from shape1 import geom,audit
TARGET='CG_ONLY_BAKERY_PROP_2_1_1_4'
def box(o):
 q=[o.matrix_world@v.co for v in o.data.vertices];return [min(v[i]for v in q)for i in range(3)]+[max(v[i]for v in q)for i in range(3)]
def snap(o):
 m=o.data
 return (o.name,m.name,tuple(tuple(x)for x in o.matrix_world),tuple(tuple(v.co)for v in m.vertices),tuple((tuple(p.vertices),p.material_index,p.use_smooth)for p in m.polygons),tuple(s.material.name for s in o.material_slots))
def attach(objects):
 assert len(objects)==48;target=next(x for x in objects if x.name==TARGET)
 assert target['authoredRole']=='baton' and target['visualHostReference']=='fixture-fictional-bakery-mugi-20261227-bread-b' and target.get('selectableId')is None and target.get('importedAssetId')is None
 old=target.data;old.calc_loop_triangles();assert len(old.vertices)==80 and len(old.loop_triangles)==156 and len(old.materials)==5 and old.users>1
 other={o.name:snap(o)for o in objects if o!=target};target0=snap(target);bounds=box(target);mats=list(old.materials)
 info=audit();v,f,mi,_=geom();new=bpy.data.meshes.new('CG_ONLY_SHAPE1_SINGLE_BATON_NEAR');new.from_pydata(v,[],f);new.update();assert not new.validate(verbose=True)
 for m in mats:new.materials.append(m)
 for p,i in zip(new.polygons,mi):p.material_index=i;p.use_smooth=True
 new.calc_loop_triangles();assert len(new.vertices)==1602 and len(new.loop_triangles)==3200 and list(new.materials)==mats
 target.data=new;bpy.context.view_layer.update()
 assert all(abs(a-b)<2e-6 for a,b in zip(bounds,box(target))) and {o.name:snap(o)for o in objects if o!=target}==other
 assert target.name==target0[0] and tuple(tuple(x)for x in target.matrix_world)==target0[2] and tuple(s.material.name for s in target.material_slots)==target0[-1]
 # Original bottom rim vertices coincide exactly with the new subdivided cap rim.
 assert all((new.vertices[i*4].co-old.vertices[i].co).length<2e-6 for i in range(16))
 return target,old,new,other,target0,{'target':TARGET,'bbox':bounds,'geometry':info,'oldMesh':old.name,'newMesh':new.name,'materialObjectPointersUnchanged':True}
def detach(objects,state):
 target,old,new,other,target0,_=state;target.data=old;assert new.users==0;bpy.data.meshes.remove(new);bpy.context.view_layer.update()
 assert snap(target)==target0 and {o.name:snap(o)for o in objects if o!=target}==other
