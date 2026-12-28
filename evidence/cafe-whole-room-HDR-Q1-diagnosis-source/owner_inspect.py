"""Native full-raster first-hit mask admission, no rendering or pixel feedback."""
import numpy as np,hashlib,json,pathlib,math
W,HH=1280,720;H=lambda b:hashlib.sha256(b).hexdigest()
ROLES={1:'ceiling',2:'floor',3:'wall',4:'checkout',5:'table',6:'chair',7:'glass',8:'pendant'}
def inspect(scene,allobj,tree,e,direction,base,out):
 # Exact actual static BVH triangle order and imported source material slot.
 owners=[];trirole=[];tripure=[];triplane=[];triflat=[];meshRecords=[];matRecords={};planeIds={};ownerIds={}
 def material(m):
  if m.name in matRecords:return matRecords[m.name]
  nt=m.node_tree;bs=[n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'] if nt else []
  row={'name':m.name,'images':sorted({n.image.name for n in nt.nodes if getattr(n,'image',None)})if nt else [],'opaque':False,'flat':False,'glass':False}
  if len(bs)==1:
   n=bs[0]
   def sock(k):
    q=n.inputs[k];return float(q.default_value),bool(q.is_linked)
   alpha,al=sock('Alpha');tx,tl=sock('Transmission Weight');metal,ml=sock('Metallic');rough,rl=sock('Roughness')
   row.update({'alpha':[alpha,al],'transmission':[tx,tl],'metal':[metal,ml],'roughness':[rough,rl]})
   row['opaque']=not al and not tl and alpha==1 and tx==0
   row['glass']=not tl and tx>0 or not al and alpha<1
   row['flat']=row['opaque'] and not row['images'] and not ml and not rl and metal<=.2 and rough>=.3 and not n.inputs['Normal'].is_linked
  matRecords[m.name]=row;return row
 def role(o,mat):
  b=base.object_role(o);sid=b['sourceId'];r=b['role']
  if r=='ceiling' and sid=='ceiling-fictional-cafe-P0-service-reference-v1':return 1
  if o.name=='Shell_Floor':return 2
  if r=='wall' or o.get('exteriorShellSolid')==True:return 3
  if sid=='fixture-fictional-cafe-service-redesign-bl005-reference':return 4
  if isinstance(sid,str) and sid.startswith('fixture-fictional-cafe-morning-light-seat') and sid.endswith('-t'):return 5
  if isinstance(sid,str) and sid.startswith('fixture-fictional-cafe-morning-light-seat') and '-c' in sid:return 6
  if mat['glass'] and ('glazing' in str(o.get('facadeRole','')).lower() or 'glazing' in o.name.lower()):return 7
  if o.get('cgReferenceId') and 'dining-pendant' in o['cgReferenceId']:return 8
  return 0
 for o in allobj:
  if o.type!='MESH':continue
  o.data.calc_loop_triangles();m=o.data;wm=o.matrix_world;normalmat=wm.to_3x3().inverted().transposed();meshRecords.append({'object':o.name,'role':base.object_role(o),'triangles':len(m.loop_triangles)})
  for tri in m.loop_triangles:
   slot=tri.material_index
   assert slot<len(o.material_slots) and o.material_slots[slot].material,('triangleMaterialSlot',o.name,tri.index,slot,len(o.material_slots))
   ma=o.material_slots[slot].material;mr=material(ma);r=role(o,mr);oi=ownerIds.setdefault((o.name,ma.name),len(ownerIds)+1)
   n=(normalmat@tri.normal).normalized();p=wm@m.vertices[tri.vertices[0]].co
   pl=planeIds.setdefault((oi,tuple(round(float(x),5)for x in n),round(float(n.dot(p)),4)),len(planeIds)+1)
   owners.append(oi);trirole.append(r);tripure.append(mr['opaque']);triplane.append(pl);triflat.append(mr['flat'])
 expected=[q['object']for q in meshRecords];actual=list(dict.fromkeys(tree[2]));nz=[q['object']for q in meshRecords if q['triangles']>0]
 g={'triangleCountsExact':len(owners)==tree[3]==len(tree[1]),'allMeshRosterOrderExact':expected==actual,'nonemptyMeshRosterOrderExact':nz==actual}
 result={'terminal':'PASS_Q1_DIAGNOSIS_ORIGINAL_OWNER_ASSERTIONS'if all(g.values())else'HOLD_Q1_DIAGNOSIS_OWNER_ASSERTIONS','gates':g,'ownerTriangles':len(owners),'sourceTriangles':tree[3],'roleTriangles':len(tree[1]),'expectedMeshCount':len(expected),'actualUniqueBVHTriangleOwnerCount':len(actual),'nonemptyMeshCount':len(nz),'zeroTriangleMeshes':[q for q in meshRecords if q['triangles']==0],'expectedMissingFromActual':[k for k in expected if k not in set(actual)],'unexpectedActual':[k for k in actual if k not in set(expected)],'expectedFirstMismatch':next(([i,x,y]for i,(x,y)in enumerate(zip(expected,actual))if x!=y),None),'meshRecords':meshRecords,'materialRecords':list(matRecords.values()),'scope':'original source assertion diagnostic only, no mask/raster/render or gate change'}
 (out/'owner-assertion-diagnosis.json').write_text(json.dumps(result,indent=2)+'\n')
 return result
