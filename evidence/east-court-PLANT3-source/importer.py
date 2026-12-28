"""Source-exact private PLANT3 geometry; isolated studio or future independently admitted east-court context."""
import pathlib,hashlib,json,math,collections,struct
import numpy as np
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
D=pathlib.Path(__file__).parent;H=lambda p:hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()
assert H(D/'static.json')=='f9c81e0341cd35e6d99fd3a8b6b62dec4064b77ee98607dba61025c854499d2b'
S=json.loads((D/'static.json').read_text());assert S['terminal']=='PASS_PLANT3_STATIC_FULLNESS_REFERENCE_ONLY' and S['counts']['triangles']==9132
assert all(H(p)==h for p,h in S['sourcePins'].items())
def bl(p):return (p[0]/1000,-p[2]/1000,p[1]/1000)
def linear(c):
 x=int(c,16)/255;return x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4
def digest(objects):
 h=hashlib.sha256()
 for o in sorted(objects,key=lambda x:x.name):
  h.update(json.dumps([o.name,o.type,[[float(t)for t in row]for row in o.matrix_world],o.hide_render,sorted(o.keys())],separators=(',',':')).encode())
  if o.type!='MESH':continue
  for v in o.data.vertices:h.update(struct.pack('<3d',*v.co))
  for q in o.data.polygons:h.update(json.dumps([list(q.vertices),q.material_index,q.use_smooth],separators=(',',':')).encode())
  for m in o.data.materials:
   h.update(m.name.encode())
   for n in sorted(m.node_tree.nodes,key=lambda n:n.name):
    h.update((n.name+n.bl_idname).encode())
    for q in n.inputs:
     if hasattr(q,'default_value'):
      v=q.default_value;h.update(str(tuple(v)if hasattr(v,'__len__')and not isinstance(v,str)else v).encode())
   for l in sorted(m.node_tree.links,key=lambda x:(x.from_node.name,x.from_socket.name,x.to_node.name,x.to_socket.name)):h.update((l.from_node.name+l.from_socket.name+l.to_node.name+l.to_socket.name).encode())
 return h.hexdigest()
def realize(scene):
 col=bpy.data.collections.new('EAST_COURT_PLANT3_FICTIONAL_CG_ONLY');scene.collection.children.link(col);objs=[]
 for q in S['roles']:
  name=q['role'];assert bpy.data.objects.get(name)is None and bpy.data.materials.get(name+'__mat')is None
  v=[bl(p)for p in q['verticesGltfMm']];t=q['triangles'];mesh=bpy.data.meshes.new(name+'__mesh');mesh.from_pydata(v,[],t);mesh.update();mesh.calc_loop_triangles()
  o=bpy.data.objects.new(name,mesh);col.objects.link(o);o['presentationContextOnly']=True;o['sourceRole']=name;o['sourceStaticSHA']=H(D/'static.json')
  mat=bpy.data.materials.new(name+'__mat');mat.use_nodes=True;m=q['material'];c=m['baseColorSRGB'];rgb=tuple(linear(c[i:i+2])for i in (1,3,5));n=mat.node_tree.nodes['Principled BSDF'];n.inputs['Base Color'].default_value=(*rgb,1);n.inputs['Metallic'].default_value=m['metalness'];n.inputs['Roughness'].default_value=m['roughness'];mat.diffuse_color=(*rgb,1);mat.use_backface_culling=False
  mesh.materials.append(mat);objs.append(o)
 bpy.context.view_layer.update();assert len(objs)==4 and len(col.objects)==4 and sum(len(o.data.loop_triangles)for o in objs)==9132
 return objs
def verify(objs):
 assert len(objs)==4 and set(o.name for o in objs)==set(q['role']for q in S['roles']);rows=[];verts=[];tris=[];owners=[]
 for q in S['roles']:
  o=next(o for o in objs if o.name==q['role']);m=o.data;assert o.get('presentationContextOnly')and o.get('sourceRole')==q['role'] and o.get('sourceStaticSHA')==H(D/'static.json')and not o.hide_render and o.parent is None and o.data.users==1 and len(o.material_slots)==1
  V=np.array([tuple(o.matrix_world@v.co)for v in m.vertices]);E=np.array([bl(p)for p in q['verticesGltfMm']]);T=np.array([tuple(t.vertices)for t in m.loop_triangles]);assert V.shape==E.shape and np.max(abs(V-E))<=2e-6 and np.array_equal(T,np.array(q['triangles']))
  normal=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);expectedNormal=np.cross(E[T[:,1]]-E[T[:,0]],E[T[:,2]]-E[T[:,0]]);assert np.min(np.linalg.norm(normal,axis=1))>1e-11 and np.min(np.einsum('ij,ij->i',normal,expectedNormal)/(np.linalg.norm(normal,axis=1)*np.linalg.norm(expectedNormal,axis=1)))>.9999
  mat=o.material_slots[0].material;n=mat.node_tree.nodes['Principled BSDF'];p=q['material'];c=p['baseColorSRGB'];rgb=tuple(linear(c[i:i+2])for i in (1,3,5));assert mat.name==o.name+'__mat' and np.max(abs(np.array(n.inputs['Base Color'].default_value)-[ *rgb,1]))<1e-7 and abs(n.inputs['Metallic'].default_value-p['metalness'])<1e-7 and abs(n.inputs['Roughness'].default_value-p['roughness'])<1e-7 and not mat.use_backface_culling and not n.inputs['Base Color'].is_linked
  # Each original soil/stem is closed, each leaf is an open disk with a closed perimeter (physical thin surface).
  boundaries=[];closedVolumes=[];offset=0
  for part in q['parts']:
   count=part['triangles'];i=part['start'];j=i+part['vertices'];tp=T[offset:offset+count];offset+=count;assert np.min(tp)>=i and np.max(tp)<j
   ed=collections.Counter((min(a,b),max(a,b))for t in tp.tolist()for a,b in zip(t,t[1:]+t[:1]));direct=collections.Counter((a,b)for t in tp.tolist()for a,b in zip(t,t[1:]+t[:1]))
   if 'leaf'not in o.name:
    assert all(n0==2 and direct[(a,b)]==direct[(b,a)]==1 for (a,b),n0 in ed.items())
    v=V[tp]-V[i];a,b,c0=v[:,0],v[:,1],v[:,2];vol=float(np.einsum('ij,ij->i',a,np.cross(b,c0)).sum()/6);assert vol>0;closedVolumes.append(vol)
   else:
    edge=[ab for ab,c0 in ed.items()if c0==1];cnt=collections.Counter(x for ab in edge for x in ab);assert all(c0<=2 for c0 in ed.values())and all(v0==2 for v0 in cnt.values())and len(cnt)==len(edge) and part['vertices']-len(ed)+len(tp)==1 
    assert all(c0==1 and (ed[(min(a,b),max(a,b))]==1 or direct[(b,a)]==1)for (a,b),c0 in direct.items());boundaries.append(len(edge))
  assert offset==len(T)
  
  for part in q['parts']:
   if part['tag']=='bed':continue
   k=int(part['tag'].split('-')[0].replace('plant',''));B=np.array(S['originalSixEnvelopesNativeMm'][k]);partV=V[part['start']:part['start']+part['vertices']];nativeV=np.stack([partV[:,0]*1000+4500,-partV[:,1]*1000+5750,partV[:,2]*1000],axis=1);assert np.all(nativeV.min(0)>=B[0]-.002)and np.all(nativeV.max(0)<=B[1]+.002)
  a=len(verts);verts+=V.tolist();tris+=(T+a).tolist();owners.extend([o.name]*len(T));rows.append({'role':o.name,'triangles':len(T),'vertices':len(V),'maxVertexDriftM':float(np.max(abs(V-E))),'boundsBlenderM':[V.min(0).tolist(),V.max(0).tolist()],'closedVolumesM3':closedVolumes,'leafClosedPerimeterEdgeCounts':boundaries,'minimumTriangleCrossM2':float(np.min(np.linalg.norm(normal,axis=1))),'actualMaterial':{'name':mat.name,'linearRGBA':list(n.inputs['Base Color'].default_value),'roughness':n.inputs['Roughness'].default_value,'metallic':n.inputs['Metallic'].default_value,'backfaceCulling':mat.use_backface_culling}})
 tree=BVHTree.FromPolygons(verts,tris,all_triangles=True);rays=[]
 for q in S['rays']:
  e=Vector(bl([9080-4500,q['flMm'],q['stationMm']-5750]));p,n,i,t=tree.ray_cast(e,Vector((1,0,0)),1000);expected=q['plant3FirstXmm'];actual=None if p is None else float(p[0]*1000+4500);ok=(actual is None)==(expected is None)and(actual is None or (abs(actual-expected)<=.03 and owners[i]==q['plant3FirstRole']))
  rays.append({'id':q['id'],'stationMm':q['stationMm'],'flMm':q['flMm'],'expectedXmm':expected,'actualXmm':actual,'actualOwner':owners[i]if i is not None else None,'ok':ok})
 gates={'roleCount':len(rows)==4,'triangleCount':sum(q['triangles']for q in rows)==9132,'stemSolidCount':sum(len(q['closedVolumesM3'])for q in rows)==121,'leafClosedPerimeterCount':sum(len(q['leafClosedPerimeterEdgeCounts'])for q in rows)==660,'sourceRays54':len(rays)==54 and all(q['ok']for q in rays),'upper36Unblocked':sum(q['flMm']>1250 for q in rays)==36 and not any(q['actualXmm']is not None for q in rays if q['flMm']>1250),'lower6LeafWitnesses':sum(q['actualXmm']is not None for q in rays if q['flMm']<=1250)==6 and all('leaf-'in q['actualOwner']for q in rays if q['actualXmm']is not None)}
 receipt={'terminal':'PASS_PLANT3_ACTUAL_ISOLATED_SOURCE_GEOMETRY_ONLY'if all(gates.values())else'HOLD_PLANT3_ACTUAL_SOURCE_GEOMETRY','gates':gates,'sourceStaticSHA':H(D/'static.json'),'geometrySHA':digest(objs),'roles':rows,'rays':rays,'scope':'actual isolated source geometry and direct axial plant BVH only; no combined east-court admission, no optical or species/quality claim'}
 return receipt
def verify_integration(imported,siteCourt,objs,expectedNativeDigest,expectedContextDigest,sourceDigest):
 # Only after actual east-court combined source admission and explicit exact digest pins supplied by root.
 assert sourceDigest(imported)==expectedNativeDigest and sourceDigest(siteCourt)==expectedContextDigest
 assert len(siteCourt)==9 and len(objs)==4 and not set(imported+siteCourt)&set(objs)
 r=verify(objs);assert all(r['gates'].values())
 def bounds(o):
  p=np.array([tuple(o.matrix_world@v.co)for v in o.data.vertices]);return np.array([p.min(0),p.max(0)])
 n=0
 for p in objs:
  a=bounds(p)
  for q in imported+siteCourt:
   if q.type!='MESH'or not len(q.data.vertices):continue
   b=bounds(q);n+=1
   assert not np.all(np.minimum(a[1],b[1])-np.maximum(a[0],b[0])>2e-6),(p.name,q.name)
 assert sourceDigest(imported)==expectedNativeDigest and sourceDigest(siteCourt)==expectedContextDigest
 return {'terminal':'PASS_PLANT3_COMBINED_AABB_ONLY','nativeDigest':expectedNativeDigest,'oldContextDigest':expectedContextDigest,'plantGeometrySHA':r['geometrySHA'],'newPairCount':n,'sourceUnchanged':True,'scope':'requires independent accepted combined source/route/camera/optical gates; no renderer or scene adoption'}
