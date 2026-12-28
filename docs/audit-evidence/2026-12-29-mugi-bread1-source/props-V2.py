"""Presentation-only CG props, generic authored shapes. Never catalog/equipment/stock."""
import bpy, math, hashlib, json
from mathutils import Vector
from pathlib import Path
from mathutils.bvhtree import BVHTree
RECEIPT=Path(__file__).with_name('static-V2-receipt.json')
def build(scene,source_bvh,source_owners,ancestor_value):
 assert hashlib.sha256(RECEIPT.read_bytes()).hexdigest()=='2e74d78c9ab4d7d85f1943eced41d361df5e0a07134a98be975136b620d3d475'
 data=json.loads(RECEIPT.read_text());assert data['terminal']=='PASS_STATIC_BREAD1_ENVELOPES_RAW_SUPPORT_ONLY_NOT_ACTUAL'
 assert data['sourceGLBSHA']=='c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09'
 assert len(data['props'])==32 and all(s['sourceSupportStatus']=='excluded-reference-only' for s in data['shelves'].values())
 C=bpy.data.collections.new('CG_ONLY_BAKERY_DRESSING_NOT_STOCK');scene.collection.children.link(C)
 def material(name,c,r):
  m=bpy.data.materials.new('CG_PROP_'+name);m.use_nodes=True;n=m.node_tree.nodes['Principled BSDF'];n.inputs['Base Color'].default_value=(*c,1);n.inputs['Roughness'].default_value=r;n.inputs['Metallic'].default_value=0.;n.inputs['Emission Strength'].default_value=0.;return m
 pal=[material('crust_golden',(.53,.225,.065),.68),material('crust_brown',(.34,.105,.035),.72),material('score_crumb',(.64,.34,.11),.79),material('kraft_blank',(.52,.34,.17),.77),material('paper_blank',(.75,.67,.49),.74)]
 # Geometries are closed lofts over convex horizontal rings; unique roles, no logos,
 # no external images. Each normalized object uses exact authored W/D/H bounds.
 # Ring radii at broadest .5 are exact for x/y. Planar caps have outward winding.
 mesh_cache={}
 def shape(role,w,d,h):
  if role in mesh_cache:return mesh_cache[role]
  n=16 if role!='paper_sleeve' else 8
  rings={'round_roll':[(0,.39,.39),(.15,.5,.5),(.55,.46,.46),(.86,.30,.32),(1,.09,.10)],
         'elongated_loaf':[(0,.40,.37),(.14,.5,.5),(.58,.48,.46),(.88,.33,.30),(1,.085,.09)],
         'paper_sleeve':[(0,.42,.43),(.13,.50,.50),(.70,.44,.45),(.88,.39,.33),(1,.37,.13)]}[role]
  v=[];f=[];mi=[]
  for j,(z,rx,ry)in enumerate(rings):
   for i in range(n):
    a=2*math.pi*i/n;X=math.cos(a);Y=math.sin(a)
    if role=='paper_sleeve': # softened rectangular octagon, not branded packaging
     X=math.copysign(abs(X)**.45,X);Y=math.copysign(abs(Y)**.45,Y)
    zz=z
    # Authored bread score depressions on upper ring, no decals or arbitrary artistic source copy.
    if role=='elongated_loaf' and j in (2,3) and i in (2,5,10,13):zz-=.055
    v.append((X*rx*w,Y*ry*d,(zz-.5)*h))
  for j in range(len(rings)-1):
   for i in range(n):
    a=j*n+i;b=j*n+(i+1)%n;c=(j+1)*n+(i+1)%n;d0=(j+1)*n+i
    f.append((a,b,c,d0))
    if role=='paper_sleeve':mi.append(3 if j<3 else 4)
    elif role=='elongated_loaf':mi.append(1 if j<2 else 0)
    else:mi.append(1 if j==0 else 0)
  f.append(tuple(reversed(range(n))));mi.append(3 if role=='paper_sleeve'else 1)
  f.append(tuple(range((len(rings)-1)*n,len(rings)*n)));mi.append(4 if role=='paper_sleeve'else 0)
  me=bpy.data.meshes.new('CG_ONLY_'+role);me.from_pydata(v,[],f);me.update();assert not me.validate(verbose=True)
  for m in pal:me.materials.append(m)
  for poly,i in zip(me.polygons,mi):poly.material_index=i;poly.use_smooth=role!='paper_sleeve'
  me.calc_loop_triangles();assert len(me.loop_triangles)==(156 if role!='paper_sleeve'else 76)
  # Per-edge topology/winding and positive closed volume.
  edges={};vol=0.
  for p in me.polygons:
   a=list(p.vertices)
   for x,y in zip(a,a[1:]+a[:1]):edges.setdefault(tuple(sorted((x,y))),[]).append((x,y))
  assert all(len(q)==2 and q[0]==q[1][::-1]for q in edges.values())
  for tr in me.loop_triangles:
   a,b,c=[me.vertices[i].co for i in tr.vertices];vol+=a.dot(b.cross(c))/6
  assert vol>0
  mesh_cache[role]=me;return me
 props=[];rows=[]
 for p in data['props']:
  w,d,h=p['widthDepthHeight'];me=shape(p['role'],w,d,h);o=bpy.data.objects.new(p['id'],me);C.objects.link(o);o.location=p['worldBlenderCenter']
  o['scope']='presentation-only fictional prop, not SKU, stock, equipment, budget, fulfillment or support';o['visualHostReference']=p['host'];o['authoredRole']=p['role']
  assert o.get('selectableId')is None and o.get('importedAssetId')is None;props.append(o)
 bpy.context.view_layer.update()
 for o,p in zip(props,data['props']):
  q=[o.matrix_world@v.co for v in o.data.vertices];a=[min(v[i]for v in q)for i in range(3)];b=[max(v[i]for v in q)for i in range(3)]
  rawA,rawB=p['boxGlTF'];expectedA=[rawA[0],-rawB[2],rawA[1]];expectedB=[rawB[0],-rawA[2],rawB[1]]
  assert all(abs(x-y)<2e-6 for x,y in zip(a+b,expectedA+expectedB)),(o.name,a,b,expectedA,expectedB)
  # Re-check actual imported Blender host ray 9× per product; no source edits.
  x,y,z=o.location;w,d,h=p['widthDepthHeight'];rs=[]
  for u in (-.4,0,.4):
   for v in (-.4,0,.4):
    ray=source_bvh.ray_cast(Vector((x+w*u,y+d*v,a[2]+.001)),Vector((0,0,-1)),.005);assert ray[2]is not None
    source=source_owners[ray[2]];assert ancestor_value(source,'selectableId')==p['host'] and 'wood' in source.name.lower() and abs(ray[0].z-p['platformFL'])<1e-6
    rs.append(ray[3]*1000)
  rows.append(dict(id=o.name,role=p['role'],host=p['host'],bbox=[a,b],triangles=len(o.data.loop_triangles),supportRayDistancesMm=rs))
 assert len(rows)==32 and sum(len(r['supportRayDistancesMm'])for r in rows)==288
 for i,r in enumerate(rows):
  a,b=r['bbox']
  for q in rows[:i]:
   c,d=q['bbox'];assert not all(min(b[k],d[k])-max(a[k],c[k])>1e-7 for k in range(3))
 assert sum(r['triangles']for r in rows)<=4992 and len(mesh_cache)==3 and len(pal)==5
 return C,props,rows
def remove(scene,C,props):
 meshes={o.data for o in props};materials={m for data in meshes for m in data.materials}
 for o in props:bpy.data.objects.remove(o,do_unlink=True)
 for m in meshes:
  assert m.users==0;bpy.data.meshes.remove(m)
 for m in materials:
  assert m.users==0;bpy.data.materials.remove(m)
 bpy.data.collections.remove(C)
