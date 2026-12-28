"""Original fictional sealed packaging only; no native fixture/SKU/stock/price/hygiene semantics."""
import bpy,math,hashlib,json
from mathutils import Vector
from pathlib import Path
R=Path(__file__).with_name('static-receipt.json')
def build(scene,source_bvh,source_owners,ancestor_value):
 assert hashlib.sha256(R.read_bytes()).hexdigest()=='7559fd4851e1c91aeeb07824dca8e4f71ba59a9584a324d959c6bb2ac77a5770';data=json.loads(R.read_text())
 assert data['terminal']=='PASS_STATIC_PROP_ENVELOPE_RAW_SUPPORT_ONLY_NOT_ACTUAL'and data['sourceGLBSHA']=='8d6ad1d2b52ec053a34c5eaedf9a1449e653539560ec17e8328da1bd8075f69a'and len(data['props'])==48
 assert all(s['sourceSupportStatus']=='excluded-reference-only'for s in data['shelves'].values())
 C=bpy.data.collections.new('CG_ONLY_MUGI_SEALED_PACKAGES_NOT_STOCK');scene.collection.children.link(C)
 def material(name,c,r):
  m=bpy.data.materials.new('CG_ONLY_PACK_'+name);m.use_nodes=True;n=m.node_tree.nodes['Principled BSDF'];n.inputs['Base Color'].default_value=(*c,1);n.inputs['Roughness'].default_value=r;n.inputs['Metallic'].default_value=0.;n.inputs['Emission Strength'].default_value=0.;return m
 pal=[material('unprinted_kraft',(.50,.32,.16),.78),material('unprinted_cream',(.78,.73,.54),.72),material('unprinted_sage',(.31,.42,.32),.74),material('unprinted_buff',(.68,.48,.24),.78),material('sealed_cover_matte',(.58,.63,.64),.60)]
 cache={}
 def shape(role,w,d,h):
  if role in cache:return cache[role]
  # Original convex octagonal section, dimensions exact at widest ring. No real packaging, brand, label or exposed food.
  rings={'carton':[(0,.45,.45),(.06,.50,.50),(.44,.50,.50),(.68,.48,.48),(1,.44,.44)],'sealed_pouch':[(0,.43,.43),(.15,.50,.50),(.61,.47,.44),(.86,.43,.32),(1,.39,.12)],'covered_tray':[(0,.45,.43),(.12,.50,.50),(.27,.50,.50),(.89,.46,.46),(1,.44,.44)]}[role]
  material_bands={'carton':[0,0,1,0,1],'sealed_pouch':[1,1,2,1,2],'covered_tray':[3,3,4,4,4]}[role]
  n=8;vertices=[];faces=[];faceM=[]
  for z,rx,ry in rings:
   for i in range(n):
    a=2*math.pi*i/n;xx,yy=math.cos(a),math.sin(a)
    xx=math.copysign(abs(xx)**.35,xx);yy=math.copysign(abs(yy)**.35,yy)
    vertices.append((xx*rx*w,yy*ry*d,(z-.5)*h))
  for j in range(len(rings)-1):
   for i in range(n):
    a=j*n+i;b=j*n+(i+1)%n;c=(j+1)*n+(i+1)%n;d0=(j+1)*n+i;faces.append((a,b,c,d0));faceM.append(material_bands[j])
  faces.append(tuple(reversed(range(n))));faceM.append(material_bands[0]);faces.append(tuple(range((len(rings)-1)*n,len(rings)*n)));faceM.append(material_bands[-1])
  me=bpy.data.meshes.new('CG_ONLY_PACKAGE_'+role);me.from_pydata(vertices,[],faces);me.update();assert not me.validate(verbose=True)
  for m in pal:me.materials.append(m)
  for poly,i in zip(me.polygons,faceM):poly.material_index=i;poly.use_smooth=False
  me.calc_loop_triangles();assert len(me.loop_triangles)==76
  edges={};vol=0
  for p in me.polygons:
   a=list(p.vertices)
   for x,y in zip(a,a[1:]+a[:1]):edges.setdefault(tuple(sorted((x,y))),[]).append((x,y))
  assert all(len(q)==2 and q[0]==q[1][::-1]for q in edges.values())
  for tr in me.loop_triangles:
   a,b,c=[me.vertices[i].co for i in tr.vertices];vol+=a.dot(b.cross(c))/6
  assert vol>0;cache[role]=me;return me
 props=[];rows=[]
 for p in data['props']:
  w,d,h=p['widthDepthHeight'];me=shape(p['role'],w,d,h);o=bpy.data.objects.new(p['id'],me);C.objects.link(o);o.location=p['worldBlenderCenter']
  o['scope']='CG-only original fictional sealed packaging; no SKU, stock, equipment, price, support or hygiene';o['visualHostReference']=p['host'];o['authoredRole']=p['role'];assert o.get('selectableId')is None and o.get('importedAssetId')is None
  props.append(o)
 bpy.context.view_layer.update()
 for o,p in zip(props,data['props']):
  q=[o.matrix_world@v.co for v in o.data.vertices];a=[min(v[k]for v in q)for k in range(3)];b=[max(v[k]for v in q)for k in range(3)];rawA,rawB=p['boxGlTF'];expectA=[rawA[0],-rawB[2],rawA[1]];expectB=[rawB[0],-rawA[2],rawB[1]]
  assert all(abs(x-y)<2e-6 for x,y in zip(a+b,expectA+expectB)),(o.name,a,b,expectA,expectB)
  x,y,z=o.location;w,d,h=p['widthDepthHeight'];hits=[]
  for u in (-.4,0,.4):
   for v in (-.4,0,.4):
    ray=source_bvh.ray_cast(Vector((x+w*u,y+d*v,a[2]+.001)),Vector((0,0,-1)),.005);assert ray[2]is not None
    owner=source_owners[ray[2]];assert ancestor_value(owner,'selectableId')==p['host']and 'wood'in owner.name.lower()and abs(ray[0].z-p['platformFL'])<1e-6
    hits.append(ray[3]*1000)
  rows.append({'id':o.name,'role':p['role'],'host':p['host'],'bbox':[a,b],'triangles':len(o.data.loop_triangles),'supportRayDistancesMm':hits})
 assert len(rows)==48 and sum(len(r['supportRayDistancesMm'])for r in rows)==432 and sum(r['triangles']for r in rows)==3648 and len(cache)==3 and len(pal)==5
 for i,r in enumerate(rows):
  a,b=r['bbox']
  for q in rows[:i]:
   c,d=q['bbox'];assert not all(min(b[k],d[k])-max(a[k],c[k])>1e-7 for k in range(3))
 return C,props,rows
def remove(scene,C,props):
 meshes={o.data for o in props};materials={m for me in meshes for m in me.materials}
 for o in props:bpy.data.objects.remove(o,do_unlink=True)
 for me in meshes:assert me.users==0;bpy.data.meshes.remove(me)
 for m in materials:assert m.users==0;bpy.data.materials.remove(m)
 bpy.data.collections.remove(C)
