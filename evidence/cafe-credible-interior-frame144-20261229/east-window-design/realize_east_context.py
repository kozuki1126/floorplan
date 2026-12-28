"""Actual Blender context mesh realization only; exact old SITE3 + authored east court."""
import hashlib,json,itertools,math
from pathlib import Path
import bpy,numpy as np
from mathutils import Vector
SITE_SHA='9124a88799e6c1dd6aba4ce0d332c083b5f1d17d5f16224920e4815db670f501'
SITE_ACTUAL_SHA='071e02564f8274cd61dcddc3cdc9f8464b8554ea4de05a8eaa4ee0473698c72a'
COURT_SHA='dd1c7422c4a74daa7bf6f1eb6f91b00e100bbeeacfae5bf2f24b0635af679559'
RAW_B='dbdc485f8c71ca4479fb4d0d4e828ca508bcd778f9abd0ab7777acaa555f5f30'
def req(v,m):
 if not v:raise ValueError(m)
def exact(p,h):
 b=Path(p).read_bytes();req(hashlib.sha256(b).hexdigest()==h,'input-pin '+str(p));return json.loads(b)
def pos(v):return (v[0]/1000,-v[2]/1000,v[1]/1000)
def reverse(v):return [v[0]*1000,v[2]*1000,-v[1]*1000]
def bounds(vs):
 q=[reverse(v)for v in vs];return [[min(p[k]for p in q)for k in range(3)],[max(p[k]for p in q)for k in range(3)]]
def lin(c):return c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4
def close(a,b,eps=.01):return max(abs(x-y)for x,y in zip(a,b))<eps
def nearbounds(a,b):return close(a[0]+a[1],b[0]+b[1])
def overlap(a,b):return [min(a[1][i],b[1][i])-max(a[0][i],b[0][i])for i in range(3)]
def old_shape(row):
 verts=[];faces=[]
 if row['shape']=='closed-graded-approach-mesh':
  return row['meshMm']['vertices'],row['meshMm']['triangles'],16
 for lo,hi in row['boundsMm']:
  i=len(verts);x,y,z=lo;X,Y,Z=hi
  if row['shape']=='plane':
   verts += [(x,y,z),(x,y,Z),(X,y,Z),(X,y,z)];faces += [[i+k for k in (0,1,2,3)]]
  else:
   req(row['shape']=='closed-box-parts','old shape')
   verts += [(x,y,z),(X,y,z),(X,Y,z),(x,Y,z),(x,y,Z),(X,y,Z),(X,Y,Z),(x,Y,Z)]
   faces += [[i+k for k in f]for f in [(0,1,5,4),(3,7,6,2),(0,3,2,1),(4,5,6,7),(0,4,7,3),(1,2,6,5)]]
 return verts,faces,4 if row['shape']=='plane' else 8
def realize(imported,base,sitepath,siteactualpath,courtpath):
 site=exact(sitepath,SITE_SHA);prior=exact(siteactualpath,SITE_ACTUAL_SHA);court=exact(courtpath,COURT_SHA)
 req(prior['terminal']=='PASS_SITE3_ACTUAL_CONTEXT_GEOMETRY_ONLY'and prior['contextTriangles']==90,'old context terminal')
 req(court['terminal']=='EAST_COURT_CONTEXT_SOURCE_MESH_ONLY'and court['sourceNativeRawGlbSha']==RAW_B and court['contextTriangles']==720 and court['pairsNativeChecked']==58680,'new pure source terminal')
 req(len(site['roles'])==6 and len(court['newRoleSourceMesh'])==3,'context schema')
 fingerprint=base.digest(imported);scene=bpy.context.scene
 oldcol=bpy.data.collections.new('EAST_COURT_V1_PRIOR_SITE3_CG_ONLY');scene.collection.children.link(oldcol)
 newcol=bpy.data.collections.new('EAST_COURT_V1_DESIGN_CONTEXT_CG_ONLY');scene.collection.children.link(newcol)
 old=[];new=[];rows=[];parts=[]
 srcbounds=[(o.name,bounds([o.matrix_world@v.co for v in o.data.vertices]))for o in imported if o.type=='MESH'];req(len(srcbounds)==978,'new source mesh objects')
 floors=[b for n,b in srcbounds if n=='Shell_Floor'];req(len(floors)==1 and nearbounds(floors[0],[[-4500,-160,-5750],[4500,0,5750]]),'actual native floor')
 def build(role,col,verts,faces,partsb,nv,m,classification,expected_tri):
  name='EAST_COURT_V1_'+role
  req(bpy.data.objects.get(name) is None and bpy.data.materials.get(name+'__mat')is None,'name collision')
  mesh=bpy.data.meshes.new(name+'__mesh');mesh.from_pydata([pos(v)for v in verts],[],faces);mesh.update();mesh.calc_loop_triangles()
  obj=bpy.data.objects.new(name,mesh);col.objects.link(obj);obj['presentationContextOnly']=True;obj['sourceRole']=role;obj['contextClassification']=classification
  mat=bpy.data.materials.new(name+'__mat');mat.use_nodes=True;p=mat.node_tree.nodes.get('Principled BSDF')
  rgb=tuple(lin(int(m['baseColorSRGB'][i:i+2],16)/255)for i in (1,3,5));p.inputs['Base Color'].default_value=(*rgb,1);p.inputs['Roughness'].default_value=m['roughness'];p.inputs['Metallic'].default_value=m['metalness'];mat.diffuse_color=(*rgb,1)
  if 'sourceEnvMapIntensity'in m:mat['sourceEnvMapIntensityReference']=m['sourceEnvMapIntensity']
  mesh.materials.append(mat);bpy.context.view_layer.update()
  req(len(mesh.vertices)==len(verts)and len(mesh.loop_triangles)==expected_tri,'actual mesh counts')
  req(all(close(reverse(obj.matrix_world@v.co),ref)for v,ref in zip(mesh.vertices,verts)),'actual ordered vertices exact .01mm')
  q=[]
  for j,b in enumerate(partsb):
   z=bounds([obj.matrix_world@mesh.vertices[k].co for k in range(j*nv,(j+1)*nv)]);req(nearbounds(z,b),'actual part .01mm');q.append(z)
   if nv!=4:parts.append((classification,role,z))
  req(len(mesh.materials)==1 and mesh.materials[0] is mat and close(p.inputs['Base Color'].default_value,(*rgb,1),1e-6)and abs(p.inputs['Roughness'].default_value-m['roughness'])<1e-6 and abs(p.inputs['Metallic'].default_value-m['metalness'])<1e-6,'material actual readback')
  req(not obj.hide_render and not obj.hide_viewport and (not hasattr(obj,'visible_shadow')or obj.visible_shadow),'actual visible/shadow')
  if nv==4:req(all(t.normal.z>.9999 for t in mesh.loop_triangles),'ground normal')
  else:
   tri=np.array([tuple(t.vertices)for t in mesh.loop_triangles],int);xyz=np.array([reverse(v.co)for v in mesh.vertices]);a,b,c=(xyz[tri[:,k]]for k in range(3));area=np.linalg.norm(np.cross(b-a,c-a),axis=1)/2
   edges={}
   for t in tri.tolist():
    for e,f in zip(t,t[1:]+t[:1]):edges[e,f]=edges.get((e,f),0)+1
   vol=float(np.einsum('ij,ij->i',a,np.cross(b,c)).sum()/6)
   req(min(area)>0 and vol>0 and all(n==1 and edges.get((f,e))==1 for (e,f),n in edges.items()),'closed positive oriented context')
   if classification=='new-court':req(tri.tolist()==faces,'new directed triangle order exact')
   if nv==16:req(tri.tolist()==faces,'old grade exact directed')
  row={'role':role,'classification':classification,'actualPartsMm':q,'triangles':len(mesh.loop_triangles),'material':mat.name,'actualLinearBaseColor':list(p.inputs['Base Color'].default_value),'actualRoughness':p.inputs['Roughness'].default_value,'actualMetallic':p.inputs['Metallic'].default_value,'shadowVisibility':True}
  rows.append(row);return obj
 for r,prev in zip(site['roles'],prior['contextReceipt']['actualContext']):
  v,f,nv=old_shape(r);o=build(r['role'],oldcol,v,f,r['boundsMm'],nv,r['materialInheritedFromB1'],'prior-SITE3',prev['triangles']);old.append(o);cur=rows[-1]
  req(cur['role']==prev['role']and len(cur['actualPartsMm'])==len(prev['actualPartsMm'])and all(nearbounds(a,b)for a,b in zip(cur['actualPartsMm'],prev['actualPartsMm']))and close(cur['actualLinearBaseColor'],prev['actualLinearBaseColor'],1e-6)and abs(cur['actualRoughness']-prev['actualRoughness'])<1e-6 and abs(cur['actualMetallic']-prev['actualMetallic'])<1e-6,'old context actual role/material')
 for r in court['newRoleSourceMesh']:
  o=build(r['id'],newcol,r['verticesGltfMm'],r['triangles'],r['partsGltfMm'],8,r['material'],'new-court',len(r['triangles']));new.append(o)
 contacts=[]
 for name,b in srcbounds:
  for typ,role,q in parts:
   ov=overlap(b,q)
   if all(x>0 for x in ov):
    allowed=typ=='prior-SITE3' and name=='Shell_Floor'and ((role=='site-apron' and ov[1]<.01)or(role in ('sidewalk','entrance-approach')and ov[2]<.01))
    req(allowed,('source intersects context',name,role,ov));contacts.append([name,role,ov])
 req(all(not all(x>0 for x in overlap(a[2],b[2]))for a,b in itertools.combinations(parts,2)),'actual context solid overlaps')
 req(len(old)==6 and len(new)==3 and sum(r['triangles']for r in rows[:6])==90 and sum(r['triangles']for r in rows[6:])==720 and base.digest(imported)==fingerprint,'actual context/source invariant')
 return old,new,{'oldTriangles':90,'newTriangles':720,'sourceBoundsChecks':len(srcbounds)*len(parts),'sourceFingerprint':fingerprint,'oldContextFingerprint':base.digest(old),'newContextFingerprint':base.digest(new),'rows':rows,'seamNumericContacts':contacts,'contextClassification':'fictional CG-only; not real property, installation, circulation or optical quality'}
