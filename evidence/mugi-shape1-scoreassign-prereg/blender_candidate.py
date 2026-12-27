"""Future Blender module: existing SHAPE1 mesh, only face material index 1/2."""
import sys,hashlib,json
from pathlib import Path
P=Path(__file__).resolve().parent;sys.path.insert(0,str(P))
from full_support_score import candidate,audit
TARGET='CG_ONLY_BAKERY_PROP_2_1_1_4'
def geometry(o):
 m=o.data
 return (tuple(tuple(x)for x in o.matrix_world),tuple(tuple(v.co)for v in m.vertices),tuple(tuple(p.vertices)for p in m.polygons),tuple(p.use_smooth for p in m.polygons),tuple(s.material.name for s in o.material_slots))
def attach(objects):
 assert len(objects)==48
 t=next(o for o in objects if o.name==TARGET);m=t.data
 assert m.name=='CG_ONLY_SHAPE1_SINGLE_BATON_NEAR' and m.users==1 and len(m.vertices)==1602 and len(m.polygons)==3200 and t['authoredRole']=='baton'
 v,f,old,new,ds,groups=candidate();assert all(tuple(p.vertices)==q for p,q in zip(m.polygons,f)) and all(max(abs(a-b)for a,b in zip(p.co,q))<2e-6 for p,q in zip(m.vertices,v))
 assert [p.material_index for p in m.polygons]==old
 frozen={o.name:geometry(o)for o in objects};others={o.name:tuple(p.material_index for p in o.data.polygons)for o in objects if o!=t}
 for p,i in zip(m.polygons,new):p.material_index=i
 assert [p.material_index for p in m.polygons]==new and {o.name:geometry(o)for o in objects}==frozen and {o.name:tuple(p.material_index for p in o.data.polygons)for o in objects if o!=t}==others
 return t,old,new,frozen,others,audit()
def detach(objects,state):
 t,old,new,frozen,others,_=state
 for p,i in zip(t.data.polygons,old):p.material_index=i
 assert [p.material_index for p in t.data.polygons]==old and {o.name:geometry(o)for o in objects}==frozen and {o.name:tuple(p.material_index for p in o.data.polygons)for o in objects if o!=t}==others
